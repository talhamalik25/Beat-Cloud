import { getArtist, getTrack } from './audius';
import { getSongsByIds, mapAlbum, mapArtist } from './catalog';
import { supabase } from './supabase';

async function getRequiredUserId() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) {
    throw new Error('Sign in to manage your favorites.');
  }
  return data.user.id;
}

function isUuid(value) {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

export async function getFavoriteIds() {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) return {};
  const userId = userData.user.id;
  const [songsResult, providerResult] = await Promise.all([
    supabase
      .from('favorites')
      .select('song_id')
      .eq('user_id', userId),
    supabase
      .from('provider_favorites')
      .select('provider, provider_track_id')
      .eq('user_id', userId),
  ]);
  if (songsResult.error) throw songsResult.error;
  if (providerResult.error) throw providerResult.error;
  if (!Array.isArray(songsResult.data) || !Array.isArray(providerResult.data)) {
    throw new Error('Favorite lookup returned an invalid result.');
  }

  const ids = {};
  for (const favorite of songsResult.data) {
    ids[favorite.song_id] = true;
  }
  for (const favorite of providerResult.data) {
    ids[`${favorite.provider}-track-${favorite.provider_track_id}`] = true;
  }
  return ids;
}

export async function toggleFavorite(track) {
  if (!track || typeof track !== 'object') {
    throw new Error('Choose a track to favorite.');
  }
  const userId = await getRequiredUserId();
  const provider = track.audioProvider ?? null;

  if (provider) {
    const providerTrackId = track.providerTrackId ?? track.audiusId;
    if (typeof providerTrackId !== 'string' || !providerTrackId) {
      throw new Error('This provider track is missing its track ID.');
    }

    const { data, error } = await supabase
      .from('provider_favorites')
      .select('provider_track_id')
      .eq('user_id', userId)
      .eq('provider', provider)
      .eq('provider_track_id', providerTrackId)
      .maybeSingle();
    if (error) throw error;

    if (data) {
      const { error: deleteError } = await supabase
        .from('provider_favorites')
        .delete()
        .eq('user_id', userId)
        .eq('provider', provider)
        .eq('provider_track_id', providerTrackId);
      if (deleteError) throw deleteError;
      return false;
    }

    const { error: insertError } = await supabase
      .from('provider_favorites')
      .insert({
        user_id: userId,
        provider,
        provider_track_id: providerTrackId,
      });
    if (insertError) throw insertError;
    return true;
  }

  const songId = track.id;
  if (!isUuid(songId)) {
    throw new Error('Only catalog songs with a valid ID can be saved.');
  }

  const { data, error } = await supabase
    .from('favorites')
    .select('song_id')
    .eq('user_id', userId)
    .eq('song_id', songId)
    .maybeSingle();
  if (error) throw error;

  if (data) {
    const { error: deleteError } = await supabase
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('song_id', songId);
    if (deleteError) throw deleteError;
    return false;
  }

  const { error: insertError } = await supabase
    .from('favorites')
    .insert({ user_id: userId, song_id: songId });
  if (insertError) throw insertError;
  return true;
}

export async function getFavoriteSongs({ limit = 50 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error('Favorite song limit must be between 1 and 100.');
  }
  const userId = await getRequiredUserId();
  const [songsResult, providerResult] = await Promise.all([
    supabase
      .from('favorites')
      .select('song_id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit),
    supabase
      .from('provider_favorites')
      .select('provider, provider_track_id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit),
  ]);
  if (songsResult.error) throw songsResult.error;
  if (providerResult.error) throw providerResult.error;
  if (!Array.isArray(songsResult.data) || !Array.isArray(providerResult.data)) {
    throw new Error('Favorite song query returned an invalid result.');
  }

  const catalogIds = songsResult.data.map((item) => item.song_id);
  const catalogSongs = await getSongsByIds(catalogIds);
  const catalogCreatedAt = new Map(
    songsResult.data.map((item) => [item.song_id, item.created_at])
  );
  const providerFavorites = providerResult.data;
  const providerResults = await Promise.allSettled(
    providerFavorites.map(async (favorite) => {
      if (favorite.provider !== 'audius') {
        return { unavailable: true };
      }
      const track = await getTrack(favorite.provider_track_id);
      return track
        ? { track: { ...track, favoriteAt: favorite.created_at } }
        : { unavailable: true };
    })
  );

  let unavailableCount = 0;
  const providerTracks = providerResults.flatMap((result) => {
    if (result.status === 'rejected') {
      unavailableCount += 1;
      return [];
    }
    if (result.value.unavailable) {
      unavailableCount += 1;
      return [];
    }
    return [result.value.track];
  });

  const catalogTracks = catalogSongs.map((song) => ({
    ...song,
    favoriteAt: catalogCreatedAt.get(song.id) ?? null,
  }));
  return {
    items: [...catalogTracks, ...providerTracks].sort(
      (left, right) =>
        new Date(right.favoriteAt ?? 0).getTime() -
        new Date(left.favoriteAt ?? 0).getTime()
    ),
    unavailableCount,
  };
}

export async function getSavedAlbums({ limit = 50 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error('Saved album limit must be between 1 and 100.');
  }
  const userId = await getRequiredUserId();
  const { data, error } = await supabase
    .from('saved_albums')
    .select(
      `created_at,
       album:albums!saved_albums_album_id_fkey(
         id, title, artist_id, cover_url, release_date, created_at, updated_at,
         artist:artists!albums_artist_id_fkey(id, name, avatar_url)
       )`
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Saved album query returned an invalid result.');
  }

  return data
    .filter((row) => row.album)
    .map((row) => ({ ...mapAlbum(row.album), savedAt: row.created_at }));
}

export async function saveAlbum(albumId) {
  if (!isUuid(albumId)) throw new Error('Album ID is invalid.');
  const userId = await getRequiredUserId();
  const { error } = await supabase
    .from('saved_albums')
    .insert({ user_id: userId, album_id: albumId });
  if (error) throw error;
}

export async function unsaveAlbum(albumId) {
  if (!isUuid(albumId)) throw new Error('Album ID is invalid.');
  const userId = await getRequiredUserId();
  const { error } = await supabase
    .from('saved_albums')
    .delete()
    .eq('user_id', userId)
    .eq('album_id', albumId);
  if (error) throw error;
}

export async function getFollowedArtists({ limit = 50 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error('Followed artist limit must be between 1 and 100.');
  }
  const userId = await getRequiredUserId();
  const [artistsResult, providerResult] = await Promise.all([
    supabase
      .from('followed_artists')
      .select(
        `created_at,
         artist:artists!followed_artists_artist_id_fkey(
           id, name, bio, avatar_url, created_at, updated_at
         )`
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit),
    supabase
      .from('provider_artist_follows')
      .select('provider, provider_artist_id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit),
  ]);
  if (artistsResult.error) throw artistsResult.error;
  if (providerResult.error) throw providerResult.error;
  if (!Array.isArray(artistsResult.data) || !Array.isArray(providerResult.data)) {
    throw new Error('Followed artist query returned an invalid result.');
  }

  const localArtists = artistsResult.data
    .filter((row) => row.artist)
    .map((row) => ({ ...mapArtist(row.artist), followedAt: row.created_at }));
  const providerResults = await Promise.allSettled(
    providerResult.data.map(async (follow) => {
      if (follow.provider !== 'audius') return { unavailable: true };
      const artist = await getArtist(follow.provider_artist_id);
      return artist
        ? { artist: { ...artist, followedAt: follow.created_at } }
        : { unavailable: true };
    })
  );
  let unavailableCount = 0;
  const providerArtists = providerResults.flatMap((result) => {
    if (result.status === 'rejected' || result.value.unavailable) {
      unavailableCount += 1;
      return [];
    }
    return [result.value.artist];
  });
  return {
    items: [...localArtists, ...providerArtists].sort(
      (left, right) =>
        new Date(right.followedAt ?? 0).getTime() -
        new Date(left.followedAt ?? 0).getTime()
    ),
    unavailableCount,
  };
}

export async function getFollowedArtistIds() {
  const userId = await getRequiredUserId();
  const [artistsResult, providerResult] = await Promise.all([
    supabase
      .from('followed_artists')
      .select('artist_id')
      .eq('user_id', userId),
    supabase
      .from('provider_artist_follows')
      .select('provider, provider_artist_id')
      .eq('user_id', userId),
  ]);
  if (artistsResult.error) throw artistsResult.error;
  if (providerResult.error) throw providerResult.error;
  if (!Array.isArray(artistsResult.data) || !Array.isArray(providerResult.data)) {
    throw new Error('Followed artist lookup returned an invalid result.');
  }
  const ids = {};
  for (const artist of artistsResult.data) ids[artist.artist_id] = true;
  for (const artist of providerResult.data) {
    ids[`${artist.provider}-user-${artist.provider_artist_id}`] = true;
  }
  return ids;
}

export async function followArtist(artistOrId) {
  const userId = await getRequiredUserId();
  const provider = typeof artistOrId === 'object' ? artistOrId?.audioProvider : null;
  const providerArtistId =
    typeof artistOrId === 'object'
      ? artistOrId?.providerArtistId ?? artistOrId?.audiusId
      : null;

  if (provider && providerArtistId) {
    const { error } = await supabase
      .from('provider_artist_follows')
      .insert({
        user_id: userId,
        provider,
        provider_artist_id: String(providerArtistId),
      });
    if (error) throw error;
    return;
  }

  const artistId =
    typeof artistOrId === 'string' ? artistOrId : artistOrId?.id;
  if (!isUuid(artistId)) throw new Error('Artist ID is invalid.');
  const { error } = await supabase
    .from('followed_artists')
    .insert({ user_id: userId, artist_id: artistId });
  if (error) throw error;
}

export async function unfollowArtist(artistOrId) {
  const userId = await getRequiredUserId();
  const provider = typeof artistOrId === 'object' ? artistOrId?.audioProvider : null;
  const providerArtistId =
    typeof artistOrId === 'object'
      ? artistOrId?.providerArtistId ?? artistOrId?.audiusId
      : null;

  if (provider && providerArtistId) {
    const { error } = await supabase
      .from('provider_artist_follows')
      .delete()
      .eq('user_id', userId)
      .eq('provider', provider)
      .eq('provider_artist_id', String(providerArtistId));
    if (error) throw error;
    return;
  }

  const artistId =
    typeof artistOrId === 'string' ? artistOrId : artistOrId?.id;
  if (!isUuid(artistId)) throw new Error('Artist ID is invalid.');
  const { error } = await supabase
    .from('followed_artists')
    .delete()
    .eq('user_id', userId)
    .eq('artist_id', artistId);
  if (error) throw error;
}
