import { supabase } from './supabase';

const PROXY_FUNCTION = 'audius-proxy';

async function audiusRequest(path, params = {}) {
  const { data, error } = await supabase.functions.invoke(PROXY_FUNCTION, {
    body: { path, params },
  });

  if (error) {
    throw new Error('Audius request failed');
  }

  return data;
}

function artworkUrl(artwork, preferredSize = '480x480') {
  if (!artwork || typeof artwork !== 'object') return null;
  return (
    artwork[preferredSize] ??
    artwork['1000x1000'] ??
    artwork['150x150'] ??
    null
  );
}

function profileArtworkUrl(user) {
  return artworkUrl(user?.profile_picture);
}

export function getAudiusStreamUrl(audiusId) {
  if (!audiusId) return null;
  return `https://api.audius.co/v1/tracks/${encodeURIComponent(audiusId)}/stream`;
}

export function formatDuration(totalSeconds) {
  const safe = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function mapAudiusTrack(track) {
  if (!track || typeof track !== 'object') return null;

  const artistName = track.user?.name ?? track.artists?.[0]?.name ?? 'Unknown artist';
  const artistHandle = track.user?.handle ?? track.artists?.[0]?.handle ?? null;
  const streamUrl = track.stream?.url ?? getAudiusStreamUrl(track.id);

  return {
    id: `audius-track-${track.id}`,
    audiusId: track.id,
    type: 'song',
    title: track.title ?? 'Untitled',
    subtitle: `Song · ${artistName}`,
    artist: artistName,
    artistHandle,
    artistId: track.user?.id ?? null,
    genre: track.genre ?? null,
    tags: track.tags ?? null,
    artworkUrl: artworkUrl(track.artwork),
    duration: formatDuration(track.duration),
    durationSeconds: Number(track.duration) || 0,
    streamUrl,
    streamMirrors: Array.isArray(track.stream?.mirrors) ? track.stream.mirrors : [],
    isStreamable: Boolean(track.is_streamable && streamUrl),
    isAvailable: track.is_available !== false,
    playCount: Number(track.play_count) || 0,
    favoriteCount: Number(track.favorite_count) || 0,
    repostCount: Number(track.repost_count) || 0,
    permalink: track.permalink ?? null,
  };
}

export function mapAudiusArtist(user) {
  if (!user || typeof user !== 'object') return null;

  return {
    id: `audius-user-${user.id}`,
    audiusId: user.id,
    type: 'artist',
    title: user.name ?? user.handle ?? 'Unknown artist',
    subtitle: `Artist · @${user.handle ?? 'unknown'}`,
    handle: user.handle ?? null,
    artworkUrl: profileArtworkUrl(user),
    trackCount: Number(user.track_count) || 0,
    followerCount: Number(user.follower_count) || 0,
    isAvailable: user.is_available !== false,
    location: user.location ?? null,
    permalink: user.handle ? `https://audius.co/${user.handle}` : null,
  };
}

export async function searchTracks(query, { limit = 20, offset = 0 } = {}) {
  const data = await audiusRequest('/tracks/search', {
    query,
    limit,
    offset,
  });
  return (data?.data ?? []).map(mapAudiusTrack).filter(Boolean);
}

export async function searchArtists(query, { limit = 20, offset = 0 } = {}) {
  const data = await audiusRequest('/users/search', {
    query,
    limit,
    offset,
  });
  return (data?.data ?? []).map(mapAudiusArtist).filter(Boolean);
}

export async function searchAudius(query, { limit = 20 } = {}) {
  const [tracksData, artistsData] = await Promise.all([
    audiusRequest('/tracks/search', { query, limit }),
    audiusRequest('/users/search', { query, limit }),
  ]);

  const tracks = (tracksData?.data ?? []).map(mapAudiusTrack).filter(Boolean);
  const artists = (artistsData?.data ?? []).map(mapAudiusArtist).filter(Boolean);

  return { tracks, artists };
}

export async function getTrendingTracks({ limit = 20, time, genre } = {}) {
  const params = { limit };
  if (time) params.time = time;
  if (genre) params.genre = genre;

  const data = await audiusRequest('/tracks/trending', params);
  return (data?.data ?? []).map(mapAudiusTrack).filter(Boolean);
}

export async function getRecommendedTracks({ limit = 20 } = {}) {
  const data = await audiusRequest('/tracks/recommended', { limit });
  return (data?.data ?? []).map(mapAudiusTrack).filter(Boolean);
}

export async function getLatestTracks({ limit = 20, genre, userId } = {}) {
  const params = { limit };
  if (genre) params.genre = genre;
  if (userId) params.user_id = userId;

  const data = await audiusRequest('/tracks/latest', params);
  return (data?.data ?? []).map(mapAudiusTrack).filter(Boolean);
}

export async function getTrack(audiusId) {
  const data = await audiusRequest(`/tracks/${encodeURIComponent(audiusId)}`);
  return mapAudiusTrack(data);
}

export async function getArtist(audiusId) {
  const data = await audiusRequest(`/users/${encodeURIComponent(audiusId)}`);
  return mapAudiusArtist(data);
}

export async function getArtistByHandle(handle) {
  const data = await audiusRequest(
    `/users/handle/${encodeURIComponent(handle)}`
  );
  return mapAudiusArtist(data);
}

export async function getArtistTracks(audiusId, { limit = 20, offset = 0 } = {}) {
  const data = await audiusRequest(
    `/users/${encodeURIComponent(audiusId)}/tracks`,
    { limit, offset }
  );
  return (data?.data ?? []).map(mapAudiusTrack).filter(Boolean);
}

export async function getArtistTracksByHandle(handle, options = {}) {
  const data = await audiusRequest(
    `/users/handle/${encodeURIComponent(handle)}/tracks`,
    options
  );
  return (data?.data ?? []).map(mapAudiusTrack).filter(Boolean);
}
