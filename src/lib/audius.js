import { supabase } from './supabase';

const PROXY_FUNCTION = 'audius-proxy';
const MAX_LIMIT = 50;
const TRENDING_TIMES = ['week', 'month', 'year', 'allTime'];

export class AudiusProviderError extends Error {
  constructor(message, { status = null, retryAfter = null } = {}) {
    super(message);
    this.name = 'AudiusProviderError';
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function requestError(error) {
  const status = Number.isInteger(error?.context?.status)
    ? error.context.status
    : null;
  const retryAfter = error?.context?.headers?.get?.('retry-after') ?? null;

  if (status === 404 || status === 410) {
    return new AudiusProviderError(
      'Audius content was not found or is no longer available.',
      { status, retryAfter }
    );
  }
  if (status === 429) {
    return new AudiusProviderError(
      'Audius is rate limiting requests. Try again shortly.',
      { status, retryAfter }
    );
  }
  if (status !== null && status >= 500) {
    return new AudiusProviderError(
      'Audius is temporarily unavailable. Try again shortly.',
      { status, retryAfter }
    );
  }

  return new AudiusProviderError(
    status === null
      ? error?.message ?? 'Audius request failed.'
      : `Audius request failed with status ${status}.`,
    { status, retryAfter }
  );
}

async function audiusRequest(path, params = {}) {
  const { data, error } = await supabase.functions.invoke(PROXY_FUNCTION, {
    body: { path, params },
  });

  if (error) throw requestError(error);
  if (!data || typeof data !== 'object') {
    throw new AudiusProviderError('Audius returned an invalid response.');
  }

  return data;
}

function artworkDetails(artwork, preferredSize = '480x480') {
  if (!artwork || typeof artwork !== 'object') {
    return { url: null, mirrors: [] };
  }
  const url =
    artwork[preferredSize] ??
    artwork['1000x1000'] ??
    artwork['150x150'] ??
    artwork._480x480 ??
    artwork._1000x1000 ??
    artwork._150x150 ??
    null;

  return {
    url: typeof url === 'string' ? url : null,
    mirrors: Array.isArray(artwork.mirrors)
      ? artwork.mirrors.filter((mirror) => typeof mirror === 'string')
      : [],
  };
}

function responseList(response, label) {
  if (!Array.isArray(response?.data)) {
    throw new AudiusProviderError(`Audius returned an invalid ${label} list.`);
  }
  return response.data;
}

function responseRecord(response, label) {
  const record = Array.isArray(response?.data)
    ? response.data[0]
    : response?.data;
  if (record == null) return null;
  if (typeof record !== 'object') {
    throw new AudiusProviderError(`Audius returned an invalid ${label}.`);
  }
  return record;
}

function nullableNumber(value) {
  if (value == null || value === '') return null;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : null;
}

export function formatDuration(totalSeconds) {
  if (totalSeconds == null || totalSeconds === '') return null;
  const numericSeconds = Number(totalSeconds);
  if (!Number.isFinite(numericSeconds) || numericSeconds < 0) return null;
  const safe = Math.round(numericSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function validId(value, label) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9]+$/.test(value)) {
    throw new Error(`${label} is invalid.`);
  }
  return value;
}

function getPageOptions({ limit = 20, offset = 0 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new Error(`Audius page size must be between 1 and ${MAX_LIMIT}.`);
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('Audius offset must be a non-negative integer.');
  }
  return { limit, offset };
}

function assertQuery(query) {
  if (typeof query !== 'string' || query.trim().length === 0) {
    throw new Error('An Audius search query is required.');
  }
  if (query.trim().length > 200) {
    throw new Error('Audius search queries must be 200 characters or fewer.');
  }
  return query.trim();
}

export function mapAudiusTrack(track) {
  if (!track || typeof track !== 'object') return null;

  const audiusId = track.id == null ? null : String(track.id);
  const title = typeof track.title === 'string' ? track.title.trim() : '';
  const artistName =
    track.user?.name ??
    track.user?.handle ??
    track.artists?.[0]?.name ??
    null;
  if (!audiusId || !title || !artistName) return null;

  const isAvailable = track.is_available !== false;
  const isStreamable = track.is_streamable === true && isAvailable;
  const artwork = artworkDetails(track.artwork);
  const durationSeconds =
    Number.isFinite(Number(track.duration)) && Number(track.duration) > 0
      ? Number(track.duration)
      : null;

  return {
    id: `audius-track-${audiusId}`,
    audiusId,
    audioProvider: 'audius',
    providerTrackId: audiusId,
    type: 'song',
    title,
    subtitle: `Song · ${artistName}`,
    artist: artistName,
    artistHandle: track.user?.handle ?? track.artists?.[0]?.handle ?? null,
    artistId: track.user?.id == null ? null : String(track.user.id),
    genre: track.genre ?? null,
    tags: track.tags ?? null,
    artworkUrl: artwork.url,
    artworkMirrors: artwork.mirrors,
    duration: formatDuration(durationSeconds),
    durationSeconds,
    audioUrl: null,
    streamUrl: null,
    streamMirrors: Array.isArray(track.stream?.mirrors) ? track.stream.mirrors : [],
    isStreamable,
    isAvailable,
    playCount: nullableNumber(track.play_count),
    favoriteCount: nullableNumber(track.favorite_count),
    repostCount: nullableNumber(track.repost_count),
    releaseDate: track.release_date ?? null,
    isExplicit: track.is_explicit === true,
    permalink: track.permalink ?? null,
  };
}

export function mapAudiusArtist(user) {
  if (!user || typeof user !== 'object') return null;

  const audiusId = user.id == null ? null : String(user.id);
  const name =
    (typeof user.name === 'string' && user.name.trim()) ||
    (typeof user.handle === 'string' && user.handle.trim()) ||
    null;
  if (!audiusId || !name) return null;
  const artwork = artworkDetails(user.profile_picture, '_480x480');

  return {
    id: `audius-user-${audiusId}`,
    audiusId,
    audioProvider: 'audius',
    providerArtistId: audiusId,
    type: 'artist',
    title: name,
    subtitle: user.handle ? `Artist · @${user.handle}` : 'Artist',
    handle: user.handle ?? null,
    artworkUrl: artwork.url,
    artworkMirrors: artwork.mirrors,
    trackCount: nullableNumber(user.track_count),
    followerCount: nullableNumber(user.follower_count),
    isAvailable: user.is_available !== false,
    location: user.location ?? null,
    permalink: user.handle ? `https://audius.co/${user.handle}` : null,
  };
}

export function mapAudiusAlbum(playlist) {
  if (!playlist || typeof playlist !== 'object' || playlist.is_album !== true) {
    return null;
  }
  const audiusId = playlist.id ?? playlist.playlist_id;
  const title = playlist.playlist_name ?? playlist.title;
  if (!audiusId || typeof title !== 'string' || !title.trim()) return null;

  const user = playlist.user ?? playlist.owner ?? null;
  const artwork = artworkDetails(playlist.artwork);
  const trackCount = nullableNumber(
    playlist.total_tracks ?? playlist.track_count
  );

  return {
    id: `audius-album-${audiusId}`,
    audiusId: String(audiusId),
    type: 'album',
    title: title.trim(),
    artist: user?.name ?? user?.handle ?? null,
    artistId: user?.id == null ? playlist.user_id ?? null : String(user.id),
    artistHandle: user?.handle ?? null,
    artworkUrl: artwork.url,
    artworkMirrors: artwork.mirrors,
    trackCount: Number.isInteger(trackCount) ? trackCount : null,
    isAlbum: true,
    permalink: playlist.permalink ?? null,
  };
}

export async function searchTracks(query, options = {}) {
  const page = getPageOptions(options);
  const response = await audiusRequest('/tracks/search', {
    query: assertQuery(query),
    ...page,
  });
  return responseList(response, 'track').map(mapAudiusTrack).filter(Boolean);
}

export async function searchArtists(query, options = {}) {
  const page = getPageOptions(options);
  const response = await audiusRequest('/users/search', {
    query: assertQuery(query),
    ...page,
  });
  return responseList(response, 'artist').map(mapAudiusArtist).filter(Boolean);
}

export async function searchAudius(query, options = {}) {
  const page = getPageOptions(options);
  const term = assertQuery(query);
  const [trackResponse, artistResponse] = await Promise.all([
    audiusRequest('/tracks/search', { query: term, ...page }),
    audiusRequest('/users/search', { query: term, ...page }),
  ]);

  const tracks = responseList(trackResponse, 'track')
    .map(mapAudiusTrack)
    .filter(Boolean);
  const artists = responseList(artistResponse, 'artist')
    .map(mapAudiusArtist)
    .filter(Boolean);

  return { tracks, artists };
}

export async function searchAudiusAlbums(query, options = {}) {
  const page = getPageOptions(options);
  const response = await audiusRequest('/playlists/search', {
    query: assertQuery(query),
    ...page,
  });
  return responseList(response, 'album')
    .filter((playlist) => playlist.is_album === true)
    .map(mapAudiusAlbum)
    .filter(Boolean);
}

export async function getTrendingTracks({
  limit = 20,
  offset = 0,
  time,
  genre,
} = {}) {
  const page = getPageOptions({ limit, offset });
  if (time && !TRENDING_TIMES.includes(time)) {
    throw new Error('Unsupported Audius trending time range.');
  }
  const params = { ...page };
  if (time) params.time = time;
  if (genre) params.genre = genre;

  const response = await audiusRequest('/tracks/trending', params);
  return responseList(response, 'trending track')
    .map(mapAudiusTrack)
    .filter(Boolean);
}

export async function getRecommendedTracks(options = {}) {
  const page = getPageOptions(options);
  const response = await audiusRequest('/tracks/recommended', page);
  return responseList(response, 'recommended track')
    .map(mapAudiusTrack)
    .filter(Boolean);
}

export async function getLatestTracks({
  limit = 20,
  offset = 0,
  genre,
  userId,
} = {}) {
  const params = getPageOptions({ limit, offset });
  if (genre) params.genre = genre;
  if (userId) params.user_id = userId;

  const response = await audiusRequest('/tracks/latest', params);
  return responseList(response, 'latest track')
    .map(mapAudiusTrack)
    .filter(Boolean);
}

export async function getTrack(audiusId) {
  const id = validId(audiusId, 'Audius track ID');
  const response = await audiusRequest(`/tracks/${encodeURIComponent(id)}`);
  return mapAudiusTrack(responseRecord(response, 'track'));
}

export async function getArtist(audiusId) {
  const id = validId(audiusId, 'Audius artist ID');
  const response = await audiusRequest(`/users/${encodeURIComponent(id)}`);
  return mapAudiusArtist(responseRecord(response, 'artist'));
}

export async function getArtistByHandle(handle) {
  if (typeof handle !== 'string' || !/^[A-Za-z0-9_.-]+$/.test(handle)) {
    throw new Error('Audius artist handle is invalid.');
  }
  const response = await audiusRequest(
    `/users/handle/${encodeURIComponent(handle)}`
  );
  return mapAudiusArtist(responseRecord(response, 'artist'));
}

export async function getArtistTracks(audiusId, options = {}) {
  const id = validId(audiusId, 'Audius artist ID');
  const page = getPageOptions(options);
  const response = await audiusRequest(
    `/users/${encodeURIComponent(id)}/tracks`,
    page
  );
  return responseList(response, 'artist track')
    .map(mapAudiusTrack)
    .filter(Boolean);
}

export async function getArtistTracksByHandle(handle, options = {}) {
  if (typeof handle !== 'string' || !/^[A-Za-z0-9_.-]+$/.test(handle)) {
    throw new Error('Audius artist handle is invalid.');
  }
  const page = getPageOptions(options);
  const response = await audiusRequest(
    `/users/handle/${encodeURIComponent(handle)}/tracks`,
    page
  );
  return responseList(response, 'artist track')
    .map(mapAudiusTrack)
    .filter(Boolean);
}

export async function getAudiusAlbum(playlistId) {
  const id = validId(playlistId, 'Audius playlist ID');
  const response = await audiusRequest(
    `/playlists/${encodeURIComponent(id)}`
  );
  const playlist = responseRecord(response, 'playlist');
  if (!playlist) return null;
  if (playlist.is_album !== true) {
    throw new AudiusProviderError(
      'The requested Audius playlist is not marked as an album.'
    );
  }
  return mapAudiusAlbum(playlist);
}

export async function getAudiusAlbumTracks(playlistId, options = {}) {
  const id = validId(playlistId, 'Audius album ID');
  const page = getPageOptions(options);
  const response = await audiusRequest(
    `/playlists/${encodeURIComponent(id)}/tracks`,
    page
  );
  return responseList(response, 'album track')
    .map(mapAudiusTrack)
    .filter(Boolean);
}

export async function resolveAudiusStream(audiusId) {
  const id = validId(audiusId, 'Audius track ID');
  const response = await audiusRequest(
    `/tracks/${encodeURIComponent(id)}/stream`
  );
  const streamUrl = response.streamUrl;
  if (typeof streamUrl !== 'string') {
    throw new AudiusProviderError(
      'Audius did not return a playable stream for this track.'
    );
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(streamUrl);
  } catch {
    throw new AudiusProviderError('Audius returned an invalid stream URL.');
  }
  if (parsedUrl.protocol !== 'https:') {
    throw new AudiusProviderError('Audius returned an unsupported stream URL.');
  }
  return parsedUrl.toString();
}
