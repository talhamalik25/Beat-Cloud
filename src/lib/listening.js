import { supabase } from './supabase';

const MEANINGFUL_PLAY_SECONDS = 30;

function getRequiredUserId() {
  return supabase.auth.getUser().then(({ data, error }) => {
    if (error) throw error;
    if (!data.user) throw new Error('Sign in to save listening history.');
    return data.user.id;
  });
}

export function createPlaySessionId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export async function recordCatalogSongPlay({
  songId,
  durationSeconds,
  playSessionId,
}) {
  await getRequiredUserId();
  if (
    typeof songId !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(songId)
  ) {
    return false;
  }
  if (
    !Number.isFinite(durationSeconds)
    || durationSeconds < MEANINGFUL_PLAY_SECONDS
  ) {
    return false;
  }
  if (
    typeof playSessionId !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(playSessionId)
  ) {
    throw new Error('A valid play session ID is required.');
  }

  const { data, error } = await supabase.rpc('record_song_play', {
    p_song_id: songId,
    p_duration_listened_seconds: Math.round(durationSeconds),
    p_play_session_id: playSessionId,
  });
  if (error) throw error;
  return data === true;
}

export async function recordProviderSongPlay({
  provider,
  providerTrackId,
  durationSeconds,
  playSessionId,
  track,
}) {
  await getRequiredUserId();
  if (
    provider !== 'audius'
    || typeof providerTrackId !== 'string'
    || !providerTrackId.trim()
  ) {
    return false;
  }
  if (
    !Number.isFinite(durationSeconds)
    || durationSeconds < MEANINGFUL_PLAY_SECONDS
  ) {
    return false;
  }
  if (
    typeof playSessionId !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(playSessionId)
  ) {
    throw new Error('A valid play session ID is required.');
  }

  const { data, error } = await supabase.rpc('record_provider_song_play', {
    p_provider: provider,
    p_provider_track_id: providerTrackId.trim(),
    p_duration_listened_seconds: Math.round(durationSeconds),
    p_play_session_id: playSessionId,
    p_track_snapshot: track && typeof track === 'object'
      ? JSON.parse(JSON.stringify(track))
      : {},
  });
  if (error) throw error;
  return data === true;
}

export async function getRecentlyPlayedSongs({ limit = 20, offset = 0 } = {}) {
  await getRequiredUserId();
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error('Recently played limit must be between 1 and 100.');
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('Recently played offset must be a non-negative integer.');
  }
  const { data, error } = await supabase.rpc('get_recently_played_songs', {
    p_limit: limit,
    p_offset: offset,
  });
  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Recently played query returned an invalid result.');
  }
  return data.map((row) => ({
    id: row.id,
    type: 'song',
    title: row.title,
    artist: row.artist_name,
    artistId: null,
    albumTitle: row.album_title,
    artworkUrl: row.cover_url,
    durationSeconds: row.duration_seconds,
    duration:
      Number.isFinite(row.duration_seconds)
        ? `${Math.floor(row.duration_seconds / 60)}:${String(Math.round(row.duration_seconds % 60)).padStart(2, '0')}`
        : null,
    audioProvider: row.audio_provider,
    providerTrackId: row.provider_track_id,
    playedAt: row.played_at,
  }));
}

export async function getPersonalizedRecommendations({ limit = 20, offset = 0 } = {}) {
  await getRequiredUserId();
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error('Recommendation limit must be between 1 and 100.');
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('Recommendation offset must be a non-negative integer.');
  }
  const { data, error } = await supabase.rpc(
    'get_personalized_song_recommendations',
    { p_limit: limit, p_offset: offset }
  );
  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Recommendation query returned an invalid result.');
  }
  return data.map((row) => ({
    id: row.id,
    type: 'song',
    title: row.title,
    artist: row.artist_name,
    artistId: null,
    albumTitle: row.album_title,
    artworkUrl: row.cover_url,
    durationSeconds: row.duration_seconds,
    duration:
      Number.isFinite(row.duration_seconds)
        ? `${Math.floor(row.duration_seconds / 60)}:${String(Math.round(row.duration_seconds % 60)).padStart(2, '0')}`
        : null,
    audioProvider: row.audio_provider,
    providerTrackId: row.provider_track_id,
    relevanceScore: Number(row.relevance_score ?? 0),
    playCount: Number(row.play_count ?? 0),
  }));
}
