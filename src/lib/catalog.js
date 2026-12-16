import { supabase } from './supabase';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
export const SONG_RELATIONS = `
  id, title, artist_id, album_id, duration_seconds, audio_url, audio_provider,
  provider_track_id, cover_url, release_date, track_number, is_explicit,
  created_at, updated_at,
  artist:artists!songs_artist_id_fkey(id, name, avatar_url),
  album:albums!songs_album_id_fkey(id, title, cover_url, release_date),
  song_genres(genre_id, genre:genres(id, name)),
  song_play_counts(play_count)
`;
const RANKED_SONG_COLUMNS = `
  id, title, artist_id, artist_name, album_id, album_title,
  duration_seconds, audio_url, cover_url, play_count, audio_provider,
  provider_track_id, release_date, track_number, is_explicit, created_at,
  updated_at, artist_avatar_url, album_cover_url
`;

function getPagination(page = 1, pageSize = DEFAULT_PAGE_SIZE) {
  if (!Number.isInteger(page) || page < 1) {
    throw new Error('Page must be a positive integer.');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new Error(`Page size must be between 1 and ${MAX_PAGE_SIZE}.`);
  }

  const start = (page - 1) * pageSize;
  return { page, pageSize, start, end: start + pageSize - 1 };
}

function assertId(id, label) {
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new Error(`${label} is required.`);
  }
}

function formatDuration(durationSeconds) {
  if (durationSeconds == null) return null;
  const totalSeconds = Number(durationSeconds);
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return null;

  const safeSeconds = Math.round(totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function getPlayCount(relation) {
  const row = Array.isArray(relation) ? relation[0] : relation;
  return Number(row?.play_count ?? 0);
}

export function mapSong(row) {
  const genres = (row.song_genres ?? [])
    .map((item) => item.genre)
    .filter(Boolean)
    .map((genre) => ({ id: genre.id, name: genre.name }));
  const coverUrl =
    row.cover_url ?? row.album?.cover_url ?? row.artist?.avatar_url ?? null;

  return {
    id: row.id,
    type: 'song',
    title: row.title,
    artist: row.artist?.name ?? null,
    artistId: row.artist_id,
    artistArtworkUrl: row.artist?.avatar_url ?? null,
    albumId: row.album_id,
    albumTitle: row.album?.title ?? null,
    albumCoverUrl: row.album?.cover_url ?? null,
    genre: genres[0]?.name ?? null,
    genres,
    durationSeconds: row.duration_seconds,
    duration: formatDuration(row.duration_seconds),
    audioUrl: row.audio_url,
    streamUrl: row.audio_url,
    audioProvider: row.audio_provider,
    providerTrackId: row.provider_track_id,
    audiusId: row.audio_provider === 'audius' ? row.provider_track_id : null,
    artworkUrl: coverUrl,
    coverUrl,
    releaseDate: row.release_date,
    trackNumber: row.track_number,
    isExplicit: row.is_explicit,
    playCount: getPlayCount(row.song_play_counts),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapRankedSong(row) {
  const coverUrl = row.cover_url ?? row.album_cover_url ?? row.artist_avatar_url ?? null;
  return {
    id: row.id,
    type: 'song',
    title: row.title,
    artist: row.artist_name,
    artistId: row.artist_id,
    artistArtworkUrl: row.artist_avatar_url,
    albumId: row.album_id,
    albumTitle: row.album_title,
    albumCoverUrl: row.album_cover_url,
    genre: null,
    genres: [],
    durationSeconds: row.duration_seconds,
    duration: formatDuration(row.duration_seconds),
    audioUrl: row.audio_url,
    streamUrl: row.audio_url,
    audioProvider: row.audio_provider,
    providerTrackId: row.provider_track_id,
    audiusId: row.audio_provider === 'audius' ? row.provider_track_id : null,
    artworkUrl: coverUrl,
    coverUrl,
    releaseDate: row.release_date,
    trackNumber: row.track_number,
    isExplicit: row.is_explicit,
    playCount: Number(row.play_count ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapAlbum(row) {
  const coverUrl = row.cover_url ?? null;
  return {
    id: row.id,
    type: 'album',
    title: row.title,
    artist: row.artist?.name ?? row.artist_name ?? null,
    artistId: row.artist_id,
    artistArtworkUrl: row.artist?.avatar_url ?? null,
    coverUrl,
    artworkUrl: coverUrl,
    releaseDate: row.release_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    songCount: row.song_count ?? null,
    playCount: Number(row.play_count ?? 0),
  };
}

export function mapArtist(row) {
  return {
    id: row.id,
    type: 'artist',
    name: row.name,
    title: row.name,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    artworkUrl: row.avatar_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    songCount: row.song_count ?? null,
    playCount: Number(row.play_count ?? 0),
  };
}

async function runPagedQuery(query, pagination, mapRow) {
  const { data, error, count } = await query
    .range(pagination.start, pagination.end);

  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Catalog query returned an invalid result.');
  }

  return {
    items: data.map(mapRow),
    page: pagination.page,
    pageSize: pagination.pageSize,
    totalCount: count,
    hasMore:
      count == null
        ? data.length === pagination.pageSize
        : pagination.end + 1 < count,
  };
}

function applySongOrder(query, orderBy) {
  switch (orderBy) {
    case 'recent':
      return query
        .order('created_at', { ascending: false })
        .order('id', { ascending: true });
    case 'releaseDate':
      return query
        .order('release_date', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false });
    case 'track':
      return query
        .order('track_number', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: true });
    case 'title':
      return query.order('title', { ascending: true });
    default:
      throw new Error('Unsupported song ordering.');
  }
}

export async function getSongs({
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  orderBy = 'recent',
  artistId,
  albumId,
  genreId,
} = {}) {
  const pagination = getPagination(page, pageSize);
  let select = SONG_RELATIONS;
  if (genreId) {
    assertId(genreId, 'Genre ID');
    select = select.replace('song_genres(', 'song_genres!inner(');
  }

  let query = supabase
    .from('songs')
    .select(select, { count: 'exact' });

  if (artistId) {
    assertId(artistId, 'Artist ID');
    query = query.eq('artist_id', artistId);
  }
  if (albumId) {
    assertId(albumId, 'Album ID');
    query = query.eq('album_id', albumId);
  }
  if (genreId) {
    query = query.eq('song_genres.genre_id', genreId);
  }

  return runPagedQuery(applySongOrder(query, orderBy), pagination, mapSong);
}

export function getRecentlyAddedSongs(options = {}) {
  return getSongs({ ...options, orderBy: 'recent' });
}

export function getSongsByGenre(genreId, options = {}) {
  assertId(genreId, 'Genre ID');
  return getSongs({ ...options, genreId });
}

export async function getSongById(songId) {
  assertId(songId, 'Song ID');
  const { data, error } = await supabase
    .from('songs')
    .select(SONG_RELATIONS)
    .eq('id', songId)
    .single();

  if (error) throw error;
  return mapSong(data);
}

export async function getSongsByIds(songIds) {
  if (!Array.isArray(songIds)) {
    throw new Error('Song IDs must be provided as an array.');
  }
  const uniqueIds = [...new Set(songIds)];
  if (uniqueIds.some((songId) => typeof songId !== 'string' || !songId.trim())) {
    throw new Error('Every song ID must be a non-empty string.');
  }
  if (uniqueIds.length === 0) return [];

  const { data, error } = await supabase
    .from('songs')
    .select(SONG_RELATIONS)
    .in('id', uniqueIds);

  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Song lookup returned an invalid result.');
  }

  const orderById = new Map(uniqueIds.map((id, index) => [id, index]));
  return data
    .sort((left, right) => orderById.get(left.id) - orderById.get(right.id))
    .map(mapSong);
}

export async function getPopularSongs({
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
} = {}) {
  const pagination = getPagination(page, pageSize);
  const query = supabase
    .from('song_rankings')
    .select(RANKED_SONG_COLUMNS, { count: 'exact' })
    .gt('play_count', 0)
    .order('play_count', { ascending: false })
    .order('created_at', { ascending: false });

  return runPagedQuery(query, pagination, mapRankedSong);
}

export async function getArtists({
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  orderBy = 'name',
} = {}) {
  const pagination = getPagination(page, pageSize);
  const ordering = {
    name: ['name', true],
    recent: ['created_at', false],
  }[orderBy];
  if (!ordering) throw new Error('Unsupported artist ordering.');

  const query = supabase
    .from('artists')
    .select('id, name, bio, avatar_url, created_at, updated_at', {
      count: 'exact',
    })
    .order(ordering[0], { ascending: ordering[1] });

  return runPagedQuery(query, pagination, mapArtist);
}

export async function getArtistById(artistId) {
  assertId(artistId, 'Artist ID');
  const { data, error } = await supabase
    .from('artists')
    .select('id, name, bio, avatar_url, created_at, updated_at')
    .eq('id', artistId)
    .single();

  if (error) throw error;
  return mapArtist(data);
}

export function getArtistDiscography(artistId, options = {}) {
  assertId(artistId, 'Artist ID');
  return getSongs({ ...options, artistId, orderBy: 'releaseDate' });
}

export async function getAlbums({
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  orderBy = 'releaseDate',
  artistId,
} = {}) {
  const pagination = getPagination(page, pageSize);
  if (!['releaseDate', 'recent', 'title'].includes(orderBy)) {
    throw new Error('Unsupported album ordering.');
  }

  let query = supabase
    .from('albums')
    .select(
      `id, title, artist_id, cover_url, release_date, created_at, updated_at,
       artist:artists!albums_artist_id_fkey(id, name, avatar_url)`,
      { count: 'exact' }
    );

  if (artistId) {
    assertId(artistId, 'Artist ID');
    query = query.eq('artist_id', artistId);
  }

  if (orderBy === 'title') {
    query = query.order('title', { ascending: true });
  } else if (orderBy === 'recent') {
    query = query.order('created_at', { ascending: false });
  } else {
    query = query
      .order('release_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
  }

  return runPagedQuery(query, pagination, mapAlbum);
}

export function getArtistAlbums(artistId, options = {}) {
  assertId(artistId, 'Artist ID');
  return getAlbums({ ...options, artistId });
}

export async function getAlbumById(albumId) {
  assertId(albumId, 'Album ID');
  const { data, error } = await supabase
    .from('albums')
    .select(
      `id, title, artist_id, cover_url, release_date, created_at, updated_at,
       artist:artists!albums_artist_id_fkey(id, name, avatar_url)`
    )
    .eq('id', albumId)
    .single();

  if (error) throw error;
  return mapAlbum(data);
}

export function getAlbumTracks(albumId, options = {}) {
  assertId(albumId, 'Album ID');
  return getSongs({ ...options, albumId, orderBy: 'track' });
}

export async function getPopularAlbums({
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
} = {}) {
  const pagination = getPagination(page, pageSize);
  const query = supabase
    .from('popular_albums')
    .select(
      'id, title, artist_id, artist_name, cover_url, release_date, created_at, updated_at, song_count, play_count',
      { count: 'exact' }
    )
    .order('play_count', { ascending: false })
    .order('release_date', { ascending: false, nullsFirst: false });

  return runPagedQuery(query, pagination, mapAlbum);
}

export async function getPopularArtists({
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
} = {}) {
  const pagination = getPagination(page, pageSize);
  const query = supabase
    .from('popular_artists')
    .select(
      'id, name, bio, avatar_url, created_at, updated_at, song_count, play_count',
      { count: 'exact' }
    )
    .order('play_count', { ascending: false })
    .order('name', { ascending: true });

  return runPagedQuery(query, pagination, mapArtist);
}

export async function getGenres() {
  const { data, error } = await supabase
    .from('genres')
    .select('id, name, created_at, updated_at')
    .order('name', { ascending: true });

  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Genre query returned an invalid result.');
  }

  return data.map((genre) => ({
    id: genre.id,
    name: genre.name,
    createdAt: genre.created_at,
    updatedAt: genre.updated_at,
  }));
}
