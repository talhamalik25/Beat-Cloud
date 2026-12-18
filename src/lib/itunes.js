const ITUNES_SEARCH_URL = 'https://itunes.apple.com/search';
const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 25;

export class ITunesProviderError extends Error {
  constructor(message, { status = null } = {}) {
    super(message);
    this.name = 'ITunesProviderError';
    this.status = status;
  }
}

function assertQuery(query) {
  if (typeof query !== 'string' || !query.trim()) {
    throw new Error('An iTunes search query is required.');
  }
  if (query.trim().length > 200) {
    throw new Error('iTunes search queries must be 200 characters or fewer.');
  }
  return query.trim();
}

function getLimit(limit) {
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new Error(`iTunes page size must be between 1 and ${MAX_LIMIT}.`);
  }
  return limit;
}

function normalizeArtworkUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return null;
  return url
    .trim()
    .replace(/100x100bb\.jpg(?:\?.*)?$/i, '600x600bb.jpg')
    .replace(/(\d+)x(\d+)bb\.(jpg|png)/i, '600x600bb.$3');
}

export function mapITunesTrack(track) {
  if (!track || typeof track !== 'object') return null;

  const trackId =
    track.trackId == null ? null : String(track.trackId).trim();
  const title =
    typeof track.trackName === 'string' ? track.trackName.trim() : '';
  const artist =
    typeof track.artistName === 'string' ? track.artistName.trim() : '';
  if (!trackId || !title || !artist) return null;

  const previewUrl =
    typeof track.previewUrl === 'string' && /^https:\/\//i.test(track.previewUrl)
      ? track.previewUrl
      : null;
  const durationSeconds =
    Number.isFinite(Number(track.trackTimeMillis)) &&
    Number(track.trackTimeMillis) > 0
      ? Math.round(Number(track.trackTimeMillis) / 1000)
      : null;
  const safeDuration =
    durationSeconds == null
      ? null
      : `${Math.floor(durationSeconds / 60)}:${String(durationSeconds % 60).padStart(2, '0')}`;
  const artworkUrl = normalizeArtworkUrl(track.artworkUrl100);

  return {
    id: `itunes-track-${trackId}`,
    itunesTrackId: trackId,
    audioProvider: 'itunes',
    providerTrackId: trackId,
    type: 'song',
    title,
    subtitle: previewUrl
      ? `Preview · ${artist}`
      : `iTunes · ${artist} · Preview unavailable`,
    artist,
    artistId: track.artistId == null ? null : String(track.artistId),
    albumId: track.collectionId == null ? null : String(track.collectionId),
    albumTitle:
      typeof track.collectionName === 'string'
        ? track.collectionName.trim()
        : null,
    genre:
      typeof track.primaryGenreName === 'string'
        ? track.primaryGenreName.trim()
        : null,
    artworkUrl,
    artworkMirrors: [],
    duration: safeDuration,
    durationSeconds,
    previewUrl,
    audioUrl: previewUrl,
    streamUrl: previewUrl,
    isPreview: true,
    isStreamable: Boolean(previewUrl),
    isAvailable: true,
    releaseDate: track.releaseDate ?? null,
    isExplicit: track.trackExplicitness === 'explicit',
    sourceLabel: 'iTunes Preview',
  };
}

export async function searchITunes(query, options = {}) {
  const term = assertQuery(query);
  const limit = getLimit(options.limit ?? DEFAULT_LIMIT);
  const country =
    typeof options.country === 'string' &&
    /^[A-Za-z]{2}$/.test(options.country)
      ? options.country
      : 'pk';
  const url = new URL(ITUNES_SEARCH_URL);
  url.searchParams.set('term', term);
  url.searchParams.set('entity', 'song');
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('country', country);

  let response;
  const controller =
    typeof AbortController !== 'undefined'
      ? new AbortController()
      : null;
  const timeout = controller
    ? setTimeout(() => controller.abort(), 15000)
    : null;
  try {
    response = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });
  } catch (error) {
    throw new ITunesProviderError(
      'iTunes Search is temporarily unavailable.',
      { status: null }
    );
  } finally {
    if (timeout) clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new ITunesProviderError(
      `iTunes Search failed with status ${response.status}.`,
      { status: response.status }
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ITunesProviderError('iTunes returned an invalid response.');
  }

  if (!payload || !Array.isArray(payload.results)) {
    throw new ITunesProviderError('iTunes returned an invalid search result.');
  }

  return payload.results
    .map(mapITunesTrack)
    .filter(Boolean);
}
