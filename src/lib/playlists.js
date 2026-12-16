import { getSongsByIds } from './catalog';
import { supabase } from './supabase';

const COVER_BUCKET = 'playlist-covers';
const COVER_TTL_SECONDS = 60 * 60;
const MAX_COVER_BYTES = 5 * 1024 * 1024;
const PLAYLIST_COLUMNS =
  'id, owner_id, title, description, cover_url, is_public, created_at, updated_at';

function assertId(id, label) {
  if (
    typeof id !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      id
    )
  ) {
    throw new Error(`${label} is invalid.`);
  }
}

function getPagination({ limit = 50, offset = 0 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error('Playlist page size must be between 1 and 100.');
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('Playlist offset must be a non-negative integer.');
  }
  return { limit, offset };
}

async function getRequiredUserId() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) {
    throw new Error('Sign in to manage playlists.');
  }
  return data.user.id;
}

async function getCoverDisplayUrl(coverPath) {
  if (!coverPath) return null;
  if (/^https:\/\//i.test(coverPath)) return coverPath;

  const { data, error } = await supabase.storage
    .from(COVER_BUCKET)
    .createSignedUrl(coverPath, COVER_TTL_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}

async function mapPlaylist(row) {
  if (!row) return null;
  const coverDisplayUrl = await getCoverDisplayUrl(row.cover_url);
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    description: row.description,
    coverPath: row.cover_url,
    coverUrl: coverDisplayUrl,
    artworkUrl: coverDisplayUrl,
    isPublic: row.is_public,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function validateTitle(title) {
  if (typeof title !== 'string') {
    throw new Error('Playlist name must be text.');
  }
  const value = title.trim();
  if (!value || value.length > 100) {
    throw new Error('Playlist name must be between 1 and 100 characters.');
  }
  return value;
}

function validateDescription(description) {
  if (description == null) return null;
  if (typeof description !== 'string' || description.trim().length > 500) {
    throw new Error('Playlist description must be 500 characters or fewer.');
  }
  return description.trim() || null;
}

export async function createPlaylist({
  title,
  description = null,
  isPublic = false,
} = {}) {
  const userId = await getRequiredUserId();
  if (typeof isPublic !== 'boolean') {
    throw new Error('Playlist visibility must be public or private.');
  }
  const { data, error } = await supabase
    .from('playlists')
    .insert({
      owner_id: userId,
      title: validateTitle(title),
      description: validateDescription(description),
      is_public: isPublic,
    })
    .select(PLAYLIST_COLUMNS)
    .single();
  if (error) throw error;
  return mapPlaylist(data);
}

export async function updatePlaylist(playlistId, updates = {}) {
  assertId(playlistId, 'Playlist ID');
  const values = {};
  if (Object.hasOwn(updates, 'title')) {
    values.title = validateTitle(updates.title);
  }
  if (Object.hasOwn(updates, 'description')) {
    values.description = validateDescription(updates.description);
  }
  if (Object.hasOwn(updates, 'isPublic')) {
    if (typeof updates.isPublic !== 'boolean') {
      throw new Error('Playlist visibility must be public or private.');
    }
    values.is_public = updates.isPublic;
  }
  if (Object.keys(values).length === 0) {
    throw new Error('No playlist changes were provided.');
  }

  const { data, error } = await supabase
    .from('playlists')
    .update(values)
    .eq('id', playlistId)
    .select(PLAYLIST_COLUMNS)
    .single();
  if (error) throw error;
  return mapPlaylist(data);
}

export async function deletePlaylist(playlistId) {
  assertId(playlistId, 'Playlist ID');
  const { error } = await supabase
    .from('playlists')
    .delete()
    .eq('id', playlistId);
  if (error) throw error;
}

export async function getMyPlaylists(options = {}) {
  const userId = await getRequiredUserId();
  const { limit, offset } = getPagination(options);
  const { data, error, count } = await supabase
    .from('playlists')
    .select(PLAYLIST_COLUMNS, { count: 'exact' })
    .eq('owner_id', userId)
    .order('updated_at', { ascending: false })
    .order('id', { ascending: true })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Playlist query returned an invalid result.');
  }
  return {
    items: await Promise.all(data.map(mapPlaylist)),
    hasMore:
      count == null ? data.length === limit : offset + data.length < count,
    totalCount: count,
    limit,
    offset,
  };
}

export async function getSavedPlaylists(options = {}) {
  const userId = await getRequiredUserId();
  const { limit, offset } = getPagination(options);
  const { data, error, count } = await supabase
    .from('saved_playlists')
    .select(
      `created_at,
       playlist:playlists!saved_playlists_playlist_id_fkey(${PLAYLIST_COLUMNS})`,
      { count: 'exact' }
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Saved playlist query returned an invalid result.');
  }

  const items = await Promise.all(
    data
      .filter((row) => row.playlist)
      .map(async (row) => ({
        ...(await mapPlaylist(row.playlist)),
        savedAt: row.created_at,
      }))
  );
  return {
    items,
    hasMore:
      count == null ? data.length === limit : offset + data.length < count,
    totalCount: count,
    limit,
    offset,
  };
}

export async function getPlaylistDetails(playlistId) {
  assertId(playlistId, 'Playlist ID');
  const { data: playlistRow, error: playlistError } = await supabase
    .from('playlists')
    .select(PLAYLIST_COLUMNS)
    .eq('id', playlistId)
    .single();
  if (playlistError) throw playlistError;

  const { data: trackRows, error: tracksError } = await supabase
    .from('playlist_tracks')
    .select('song_id, position, added_at')
    .eq('playlist_id', playlistId)
    .order('position', { ascending: true });
  if (tracksError) throw tracksError;
  if (!Array.isArray(trackRows)) {
    throw new Error('Playlist tracks returned an invalid result.');
  }

  const songs = await getSongsByIds(trackRows.map((row) => row.song_id));
  const addedAt = new Map(trackRows.map((row) => [row.song_id, row.added_at]));
  const playlist = await mapPlaylist(playlistRow);
  return {
    ...playlist,
    tracks: songs.map((song) => ({
      ...song,
      addedAt: addedAt.get(song.id) ?? null,
    })),
  };
}

export async function isPlaylistSaved(playlistId) {
  assertId(playlistId, 'Playlist ID');
  const userId = await getRequiredUserId();
  const { data, error } = await supabase
    .from('saved_playlists')
    .select('playlist_id')
    .eq('user_id', userId)
    .eq('playlist_id', playlistId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function savePlaylist(playlistId) {
  assertId(playlistId, 'Playlist ID');
  const userId = await getRequiredUserId();
  const { error } = await supabase
    .from('saved_playlists')
    .insert({ user_id: userId, playlist_id: playlistId });
  if (error) throw error;
}

export async function unsavePlaylist(playlistId) {
  assertId(playlistId, 'Playlist ID');
  const userId = await getRequiredUserId();
  const { error } = await supabase
    .from('saved_playlists')
    .delete()
    .eq('user_id', userId)
    .eq('playlist_id', playlistId);
  if (error) throw error;
}

export async function addPlaylistTrack(playlistId, songId) {
  assertId(playlistId, 'Playlist ID');
  assertId(songId, 'Song ID');
  const { error } = await supabase.rpc('append_playlist_track', {
    p_playlist_id: playlistId,
    p_song_id: songId,
  });
  if (error) throw error;
}

export async function removePlaylistTrack(playlistId, songId) {
  assertId(playlistId, 'Playlist ID');
  assertId(songId, 'Song ID');
  const { error } = await supabase
    .from('playlist_tracks')
    .delete()
    .eq('playlist_id', playlistId)
    .eq('song_id', songId);
  if (error) throw error;
}

export async function reorderPlaylistTracks(playlistId, songIds) {
  assertId(playlistId, 'Playlist ID');
  if (
    !Array.isArray(songIds) ||
    songIds.some(
      (songId) =>
        typeof songId !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          songId
        )
    )
  ) {
    throw new Error('Playlist order must contain valid song IDs.');
  }
  const { error } = await supabase.rpc('reorder_playlist_tracks', {
    p_playlist_id: playlistId,
    p_song_ids: songIds,
  });
  if (error) throw error;
}

export async function uploadPlaylistCover(playlistId, asset) {
  assertId(playlistId, 'Playlist ID');
  const userId = await getRequiredUserId();
  if (!asset?.uri) {
    throw new Error('Choose an image before uploading.');
  }

  const response = await fetch(asset.uri);
  if (!response.ok) {
    throw new Error('The selected image could not be read.');
  }
  const mimeType = (
    asset.mimeType ??
    response.headers.get('content-type') ??
    ''
  )
    .split(';')[0]
    .toLowerCase();
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
    throw new Error('Choose a JPEG, PNG, or WebP image.');
  }

  const file = await response.arrayBuffer();
  if (file.byteLength === 0 || file.byteLength > MAX_COVER_BYTES) {
    throw new Error('Playlist covers must be smaller than 5 MB.');
  }

  const coverPath = `${userId}/${playlistId}/cover`;
  const { error: uploadError } = await supabase.storage
    .from(COVER_BUCKET)
    .upload(coverPath, file, {
      contentType: mimeType,
      cacheControl: '3600',
      upsert: true,
    });
  if (uploadError) throw uploadError;

  const { error: updateError } = await supabase
    .from('playlists')
    .update({ cover_url: coverPath })
    .eq('id', playlistId);
  if (updateError) throw updateError;

  return getCoverDisplayUrl(coverPath);
}
