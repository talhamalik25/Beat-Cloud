const AUDIUS_BASE_URL = 'https://api.audius.co/v1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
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
    const body = await req.json().catch(() => null);
    const path = typeof body?.path === 'string' ? body.path : '';
    const params =
      body?.params && typeof body.params === 'object' && !Array.isArray(body.params)
        ? body.params
        : {};

    if (!path.startsWith('/') || !ALLOWED_PATHS.some((pattern) => pattern.test(path))) {
      return jsonResponse({ error: 'Audius path is not allowed' }, 403);
    }

    const url = new URL(AUDIUS_BASE_URL + path);

    for (const [key, value] of Object.entries(params)) {
      if (!/^[a-zA-Z0-9_]+$/.test(key)) continue;
      if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
        continue;
      }
      url.searchParams.set(key, String(value));
    }

    const limitParam = url.searchParams.get('limit');
    if (limitParam !== null) {
      const parsed = Number.parseInt(limitParam, 10);
      const safe = Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, MAX_LIMIT) : 20;
      url.searchParams.set('limit', String(safe));
    }

    const apiKey = Deno.env.get('AUDIUS_API_KEY');
    const headers = { Accept: 'application/json' };
    if (apiKey) {
      headers['x-api-key'] = apiKey;
    }

    const upstream = await fetch(url.toString(), {
      headers,
      signal: AbortSignal.timeout(15000),
    });

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        ...corsHeaders,
        'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown proxy error';
    return jsonResponse({ error: 'Audius proxy request failed', detail: message }, 500);
  }
});
