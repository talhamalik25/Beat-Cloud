const YOUTUBE_BASE_URL = 'https://www.googleapis.com/youtube/v3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Expose-Headers': 'Retry-After',
};

// Read-only YouTube Data API v3 endpoints BeatCloud is allowed to call.
const ALLOWED_PATHS = [/^\/search$/, /^\/videos$/];

const MAX_RESULTS = 25;
const VIDEO_IDS_PATTERN = /^[A-Za-z0-9_-]{11}(,[A-Za-z0-9_-]{11}){0,49}$/;

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      ...extraHeaders,
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const apiKey = Deno.env.get('YOUTUBE_API_KEY');
    if (!apiKey) {
      return jsonResponse({ error: 'YouTube proxy is not configured' }, 500);
    }

    let body;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body' }, 400);
    }

    const path = typeof body?.path === 'string' ? body.path : '';
    if (
      body?.params !== undefined &&
      (!body.params || typeof body.params !== 'object' || Array.isArray(body.params))
    ) {
      return jsonResponse({ error: 'YouTube parameters must be an object' }, 400);
    }
    const params = body?.params ?? {};

    if (!path.startsWith('/') || !ALLOWED_PATHS.some((pattern) => pattern.test(path))) {
      return jsonResponse({ error: 'YouTube path is not allowed' }, 403);
    }

    const url = new URL(YOUTUBE_BASE_URL + path);

    for (const [key, value] of Object.entries(params)) {
      if (!/^[a-zA-Z0-9_]+$/.test(key)) {
        return jsonResponse({ error: 'YouTube parameter name is invalid' }, 400);
      }
      if (key === 'key') {
        continue;
      }
      if (
        typeof value !== 'string' &&
        typeof value !== 'number' &&
        typeof value !== 'boolean'
      ) {
        return jsonResponse({ error: 'YouTube parameter value is invalid' }, 400);
      }
      url.searchParams.set(key, String(value));
    }

    if (path === '/search') {
      const maxResultsParam = url.searchParams.get('maxResults');
      if (maxResultsParam !== null) {
        const parsed = Number(maxResultsParam);
        if (!Number.isInteger(parsed) || parsed < 1) {
          return jsonResponse(
            { error: 'YouTube maxResults must be a positive integer' },
            400
          );
        }
        url.searchParams.set('maxResults', String(Math.min(parsed, MAX_RESULTS)));
      }
      if (!url.searchParams.has('type')) {
        url.searchParams.set('type', 'video');
      }
    }

    if (path === '/videos') {
      const idsParam = url.searchParams.get('id') ?? '';
      if (!VIDEO_IDS_PATTERN.test(idsParam)) {
        return jsonResponse({ error: 'YouTube video id list is invalid' }, 400);
      }
    }

    url.searchParams.set('key', apiKey);

    const upstream = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });

    if (upstream.status === 429) {
      const retryAfter = upstream.headers.get('retry-after');
      return jsonResponse(
        { error: 'YouTube is rate limiting requests. Try again shortly.' },
        429,
        retryAfter ? { 'Retry-After': retryAfter } : {}
      );
    }

    const text = await upstream.text();
    const responseHeaders = {
      ...corsHeaders,
      'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
    };
    const retryAfter = upstream.headers.get('retry-after');
    if (retryAfter) {
      responseHeaders['Retry-After'] = retryAfter;
    }

    return new Response(text, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('YouTube proxy request failed', error);
    return jsonResponse({ error: 'YouTube proxy request failed' }, 500);
  }
});
