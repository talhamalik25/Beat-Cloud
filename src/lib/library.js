import {
  getFavoriteSongs,
  getFollowedArtists,
  getSavedAlbums,
} from './favorites';
import { getMyPlaylists, getSavedPlaylists } from './playlists';
import { getRecentlyPlayedSongs } from './listening';

export async function getUserLibrary({ limit = 50 } = {}) {
  const [
    ownedPlaylists,
    savedPlaylists,
    albums,
    followedArtists,
    favorites,
    recentlyPlayed,
  ] = await Promise.all([
    getMyPlaylists({ limit }),
    getSavedPlaylists({ limit }),
    getSavedAlbums({ limit }),
    getFollowedArtists({ limit }),
    getFavoriteSongs({ limit }),
    getRecentlyPlayedSongs({ limit }),
  ]);

  const playlistsById = new Map();
  for (const playlist of [...savedPlaylists.items, ...ownedPlaylists.items]) {
    playlistsById.set(playlist.id, playlist);
  }

  return {
    playlists: [...playlistsById.values()].map((playlist) => ({
      ...playlist,
      type: 'playlist',
      subtitle: `${playlist.isPublic ? 'Public' : 'Private'} playlist`,
    })),
    albums: albums.map((album) => ({
      ...album,
      type: 'album',
      subtitle: album.artist ? `Album · ${album.artist}` : 'Album',
    })),
    artists: followedArtists.items.map((artist) => ({
      ...artist,
      type: 'artist',
      subtitle: 'Followed artist',
    })),
    favoriteSongs: favorites.items,
    unavailableFavoriteCount: favorites.unavailableCount,
    unavailableFollowedArtistCount: followedArtists.unavailableCount,
    recentlyPlayed: recentlyPlayed.map((track) => ({
      ...track,
      subtitle: track.artist ? `Played · ${track.artist}` : 'Recently played',
    })),
  };
}
