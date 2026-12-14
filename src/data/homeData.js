const AVATAR_ALEX = require('../../assets/images/avatar-alex.jpg');
const MIDNIGHT_PULSE = require('../../assets/images/midnight-pulse.jpg');
const AMBIENT_DRIFT = require('../../assets/images/ambient-drift.jpg');
const CONCRETE_GOLD = require('../../assets/images/concrete-gold.jpg');
const VELVET_STATIC = require('../../assets/images/velvet-static.jpg');
const AFTER_HOURS_SYNTH = require('../../assets/images/after-hours-synth.jpg');
const GLASS_AMPLIFIER = require('../../assets/images/glass-amplifier.jpg');
const ARTIST_KAELEN = require('../../assets/images/artist-kaelen.jpg');
const ARTIST_MAYA = require('../../assets/images/artist-maya.jpg');
const ARTIST_SOREN = require('../../assets/images/artist-soren.jpg');

export const USER_PROFILE = {
  greeting: 'Good evening',
  name: 'Alex Rivera',
  avatarUrl: AVATAR_ALEX,
};

export const MUSIC_CATEGORIES = [
  'All',
  'Electronic',
  'Chill',
  'Hip-Hop',
  'Pop',
  'Rock',
];

export const RECENTLY_PLAYED = [
  {
    id: 'rp-1',
    title: 'Midnight Pulse',
    subtitle: 'Kaelen Vance',
    artworkUrl: MIDNIGHT_PULSE,
  },
  {
    id: 'rp-2',
    title: 'Ambient Drift',
    subtitle: 'Playlist',
    artworkUrl: AMBIENT_DRIFT,
  },
  {
    id: 'rp-3',
    title: 'Concrete Gold',
    subtitle: 'J. Mercer',
    artworkUrl: CONCRETE_GOLD,
  },
  {
    id: 'rp-4',
    title: 'Velvet Static',
    subtitle: 'Maya Lin',
    artworkUrl: VELVET_STATIC,
  },
];

export const FEATURED_MIX = {
  id: 'featured-1',
  eyebrow: 'FEATURED MIX',
  title: 'After Hours Synth',
  subtitle: '42 songs · Deep analog & melodic focus',
  artworkUrl: AFTER_HOURS_SYNTH,
};

export const RECOMMENDED_SONGS = [
  {
    id: 'song-1',
    title: 'Solaris Drift',
    artist: 'Kaelen Vance',
    duration: '3:48',
    isPlaying: true,
    artworkUrl: MIDNIGHT_PULSE,
  },
  {
    id: 'song-2',
    title: 'Neon Silhouette',
    artist: 'Maya Lin',
    duration: '3:19',
    isPlaying: false,
    artworkUrl: VELVET_STATIC,
  },
  {
    id: 'song-3',
    title: 'Glass Amplifier',
    artist: 'Soren & The Echoes',
    duration: '4:12',
    isPlaying: false,
    artworkUrl: GLASS_AMPLIFIER,
  },
];

export const TRENDING_ALBUMS = [
  {
    id: 'album-1',
    title: 'Concrete Gold',
    subtitle: 'J. Mercer · 2026',
    artworkUrl: CONCRETE_GOLD,
  },
  {
    id: 'album-2',
    title: 'Signal Fire',
    subtitle: 'Soren & The Echoes',
    artworkUrl: GLASS_AMPLIFIER,
  },
  {
    id: 'album-3',
    title: 'Still Water',
    subtitle: 'Nora Solis',
    artworkUrl: AMBIENT_DRIFT,
  },
];

export const POPULAR_ARTISTS = [
  {
    id: 'artist-1',
    name: 'Kaelen Vance',
    avatarUrl: ARTIST_KAELEN,
  },
  {
    id: 'artist-2',
    name: 'Maya Lin',
    avatarUrl: ARTIST_MAYA,
  },
  {
    id: 'artist-3',
    name: 'Soren',
    avatarUrl: ARTIST_SOREN,
  },
];

export const MINI_PLAYER_TRACK = {
  id: 'song-1',
  title: 'Solaris Drift',
  artist: 'Kaelen Vance',
  progress: 0.6,
  artworkUrl: MIDNIGHT_PULSE,
};
