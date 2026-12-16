import { supabase } from './supabase';
import {
  getGenres,
  mapAlbum,
  mapArtist,
  mapSong,
  SONG_RELATIONS,
} from './catalog';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function assertQuery(query) {
  if (typeof query !== 'string') {
    throw new Error('Search query must be text.');
  }
  const trimmedQuery = query.trim();
  if (!trimmedQuery || trimmedQuery.length > 200) {
    throw new Error('Search query must be between 1 and 200 characters.');
  }
  return trimmedQuery;
}

function getPagination({ limit = DEFAULT_LIMIT, offset = 0 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new Error(`Search limit must be between 1 and ${MAX_LIMIT}.`);
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('Search offset must be a non-negative integer.');
  }
  return { limit, offset };
}

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

async function runSearch(query, field, mapper, { limit, offset }) {
  const { data, error, count } = await query
    .order(field, { ascending: true })
    .order('id', { ascending: true })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Search returned an invalid result.');
  }

  return {
    items: data.map(mapper),
    hasMore:
      count == null
        ? data.length === limit
        : offset + data.length < count,
    totalCount: count,
  };
}

export async function searchMusic(query, options = {}) {
  const term = assertQuery(query);
  const page = getPagination(options);
  const pattern = `%${escapeLikePattern(term)}%`;

  const [songs, artists, albums, genres] = await Promise.all([
    runSearch(
      supabase
        .from('songs')
        .select(SONG_RELATIONS, { count: 'exact' })
        .ilike('title', pattern),
      'title',
      mapSong,
      page
    ),
    runSearch(
      supabase
        .from('artists')
        .select('id, name, bio, avatar_url, created_at, updated_at', {
          count: 'exact',
        })
        .ilike('name', pattern),
      'name',
      mapArtist,
      page
    ),
    runSearch(
      supabase
        .from('albums')
        .select(
          `id, title, artist_id, cover_url, release_date, created_at, updated_at,
           artist:artists!albums_artist_id_fkey(id, name, avatar_url)`,
          { count: 'exact' }
        )
        .ilike('title', pattern),
      'title',
      mapAlbum,
      page
    ),
    runSearch(
      supabase
        .from('genres')
        .select('id, name, created_at, updated_at', { count: 'exact' })
        .ilike('name', pattern),
      'name',
      (genre) => ({
        ...genre,
        type: 'genre',
        title: genre.name,
        subtitle: 'Genre',
        artworkUrl: null,
      }),
      page
    ),
  ]);

  return { songs, artists, albums, genres, limit: page.limit, offset: page.offset };
}

export async function getMusicSearchSuggestions(query, { limit = 5 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    throw new Error('Suggestion limit must be between 1 and 20.');
  }
  return searchMusic(query, { limit, offset: 0 });
}

export async function getRecentSearches(limit = 20) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new Error('Recent search limit must be between 1 and 50.');
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) return [];

  const { data, error } = await supabase
    .from('search_history')
    .select('query, created_at')
    .eq('user_id', userData.user.id)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Recent search history returned an invalid result.');
  }

  return data.map((item) => ({
    id: item.query,
    query: item.query,
    title: item.query,
    subtitle: 'Recent search',
    type: 'search',
    artworkUrl: null,
    createdAt: item.created_at,
  }));
}

export async function recordSearch(query) {
  const term = assertQuery(query).replace(/\s+/g, ' ');
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) return false;

  const { error } = await supabase.from('search_history').upsert(
    {
      user_id: userData.user.id,
      query: term,
      created_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,query' }
  );
  if (error) throw error;
  return true;
}

export async function clearSearchHistory() {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) return;

  const { error } = await supabase
    .from('search_history')
    .delete()
    .eq('user_id', userData.user.id);
  if (error) throw error;
}

export async function removeSearchHistory(query) {
  const term = assertQuery(query);
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) {
    throw new Error('Sign in to manage recent searches.');
  }

  const { error } = await supabase
    .from('search_history')
    .delete()
    .eq('user_id', userData.user.id)
    .eq('query', term);
  if (error) throw error;
}

export { getGenres };
