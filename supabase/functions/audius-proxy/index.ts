const AUDIUS_BASE_URL = 'https://api.audius.co/v1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Expose-Headers': 'Retry-After',
};

// Read-only Audius endpoints BeatCloud is allowed to call. Anything else is rejected.
const ALLOWED_PATHS = [
  /^\/tracks\/search$/,
  /^\/tracks\/trending$/,
  /^\/tracks\/latest$/,
  /^\/tracks\/recommended$/,
  /^\/tracks\/[A-Za-z0-9]+$/,
  /^\/tracks\/[A-Za-z0-9]+\/stream$/,
  /^\/tracks\/[A-Za-z0-9]+\/related$/,
  /^\/users\/search$/,
  /^\/users\/top$/,
  /^\/users\/[A-Za-z0-9]+$/,
  /^\/users\/[A-Za-z0-9]+\/tracks$/,
  /^\/users\/handle\/[A-Za-z0-9_.-]+$/,
  /^\/users\/handle\/[A-Za-z0-9_.-]+\/tracks$/,
  /^\/playlists\/search$/,
  /^\/playlists\/trending$/,
  /^\/playlists\/[A-Za-z0-9]+$/,
  /^\/playlists\/[A-Za-z0-9]+\/tracks$/,
];

const MAX_LIMIT = 50;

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
      return jsonResponse({ error: 'Audius parameters must be an object' }, 400);
    }
    const params = body?.params ?? {};

    if (!path.startsWith('/') || !ALLOWED_PATHS.some((pattern) => pattern.test(path))) {
      return jsonResponse({ error: 'Audius path is not allowed' }, 403);
    }

    const url = new URL(AUDIUS_BASE_URL + path);

    for (const [key, value] of Object.entries(params)) {
      if (!/^[a-zA-Z0-9_]+$/.test(key)) {
        return jsonResponse({ error: 'Audius parameter name is invalid' }, 400);
      }
      if (
        typeof value !== 'string' &&
        typeof value !== 'number' &&
        typeof value !== 'boolean'
      ) {
        return jsonResponse({ error: 'Audius parameter value is invalid' }, 400);
      }
      url.searchParams.set(key, String(value));
    }

    const limitParam = url.searchParams.get('limit');
    if (limitParam !== null) {
      const parsed = Number(limitParam);
      if (!Number.isInteger(parsed) || parsed < 1) {
        return jsonResponse({ error: 'Audius limit must be a positive integer' }, 400);
      }
      const safe = Math.min(parsed, MAX_LIMIT);
      url.searchParams.set('limit', String(safe));
    }

    const isStreamRequest = /^\/tracks\/[A-Za-z0-9]+\/stream$/.test(path);
    const apiKey = Deno.env.get('AUDIUS_API_KEY');
    const headers = { Accept: 'application/json' };
    if (apiKey) {
      headers['x-api-key'] = apiKey;
    }

    const upstream = await fetch(url.toString(), {
      headers,
      signal: AbortSignal.timeout(15000),
      redirect: isStreamRequest ? 'manual' : 'follow',
    });

    if (isStreamRequest) {
      if (upstream.status === 404 || upstream.status === 410) {
        return jsonResponse(
          { error: 'Track is unavailable or was removed.' },
          upstream.status
        );
      }
      if (upstream.status === 429) {
        const retryAfter = upstream.headers.get('retry-after');
        return jsonResponse(
          { error: 'Audius is rate limiting requests. Try again shortly.' },
          429,
          retryAfter ? { 'Retry-After': retryAfter } : {}
        );
      }
      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get('location');
        if (!location) {
          return jsonResponse(
            { error: 'Audius did not provide a playable stream location.' },
            502
          );
        }

        let streamUrl: URL;
        try {
          streamUrl = new URL(location, url);
        } catch {
          return jsonResponse(
            { error: 'Audius returned an invalid stream location.' },
            502
          );
        }
        if (streamUrl.protocol !== 'https:') {
          return jsonResponse(
            { error: 'Audius returned an unsupported stream URL.' },
            502
          );
        }

        return jsonResponse({ streamUrl: streamUrl.toString() });
      }
      if (upstream.ok) {
        return jsonResponse(
          { error: 'Audius returned an unexpected stream response.' },
          502
        );
      }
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
    console.error('Audius proxy request failed', error);
    return jsonResponse({ error: 'Audius proxy request failed' }, 500);
  }
});
