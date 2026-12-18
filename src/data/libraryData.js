const AFTER_HOURS_SYNTH = require('../../assets/images/after-hours-synth.jpg');
const AMBIENT_DRIFT = require('../../assets/images/ambient-drift.jpg');
const ARTIST_KAELEN = require('../../assets/images/artist-kaelen.jpg');
const AVATAR_ALEX = require('../../assets/images/avatar-alex.jpg');
const CONCRETE_GOLD = require('../../assets/images/concrete-gold.jpg');
const GLASS_AMPLIFIER = require('../../assets/images/glass-amplifier.jpg');
const MIDNIGHT_PULSE = require('../../assets/images/midnight-pulse.jpg');
const VELVET_STATIC = require('../../assets/images/velvet-static.jpg');

export const LIBRARY_USER = {
  name: 'Alex Rivera',
  avatarUrl: AVATAR_ALEX,
};

export const LIBRARY_FILTERS = ['All', 'Playlists', 'Albums', 'Artists'];

export const LIKED_SONGS_SUMMARY = {
  id: 'liked-songs',
  title: 'Liked Songs',
  subtitle: 'Pinned · 148 songs',
  type: 'playlist',
  artworkUrl: AFTER_HOURS_SYNTH,
};

export const INITIAL_LIBRARY_ITEMS = [
  {
    id: 'after-hours-synth',
    title: 'After Hours Synth',
    subtitle: 'Playlist · Alex Rivera · 42 songs',
    type: 'playlist',
    order: 0,
    artworkUrl: AFTER_HOURS_SYNTH,
  },
  {
    id: 'midnight-pulse',
    title: 'Midnight Pulse',
    subtitle: 'Album · Kaelen Vance',
    type: 'album',
    order: 1,
    artworkUrl: MIDNIGHT_PULSE,
  },
  {
    id: 'late-night-focus',
    title: 'Late Night Focus',
    subtitle: 'Playlist · Alex Rivera · 28 songs',
    type: 'playlist',
    order: 2,
    artworkUrl: AMBIENT_DRIFT,
  },
  {
    id: 'concrete-gold',
    title: 'Concrete Gold',
    subtitle: 'Album · J. Mercer',
    type: 'album',
    order: 3,
    artworkUrl: CONCRETE_GOLD,
  },
];

export const LIBRARY_RECENTLY_PLAYED = [
  {
    id: 'recent-artist-kaelen',
    title: 'Kaelen Vance',
    subtitle: 'Artist · Played 12m ago',
    type: 'artist',
    artworkUrl: ARTIST_KAELEN,
  },
  {
    id: 'signal-fire',
    title: 'Signal Fire',
    subtitle: 'Album · Soren & The Echoes',
    type: 'album',
    artworkUrl: GLASS_AMPLIFIER,
  },
];

export const DEFAULT_PLAYLIST_TRACKS = [
  {
    id: 'track-1',
    title: 'Solaris Drift',
    artist: 'Kaelen Vance',
    duration: '3:48',
    artworkUrl: MIDNIGHT_PULSE,
  },
  {
    id: 'track-2',
    title: 'Amber Horizon',
    artist: 'Nora Solis',
    duration: '4:05',
    artworkUrl: AMBIENT_DRIFT,
  },
  {
    id: 'track-3',
    title: 'Neon Silhouette',
    artist: 'Maya Lin',
    duration: '3:19',
    artworkUrl: VELVET_STATIC,
  },
  {
    id: 'track-4',
    title: 'Glass Amplifier',
    artist: 'Soren & The Echoes',
    duration: '4:12',
    artworkUrl: GLASS_AMPLIFIER,
  },
  {
    id: 'track-5',
    title: 'Concrete Gold',
    artist: 'J. Mercer',
    duration: '3:31',
    artworkUrl: CONCRETE_GOLD,
  },
];

export const PLAYLIST_DETAILS_MAP = {
  'after-hours-synth': {
    id: 'after-hours-synth',
    title: 'After Hours Synth',
    description:
      'Warm analog arpeggios and late-night electronic cuts for deep focus.',
    stats: '42 songs · 2h 38m',
    artworkUrl: AFTER_HOURS_SYNTH,
    tracks: DEFAULT_PLAYLIST_TRACKS,
  },
  'liked-songs': {
    id: 'liked-songs',
    title: 'Liked Songs',
    description: 'Your pinned favorites and most-played BeatCloud tracks.',
    stats: '148 songs · 8h 42m',
    artworkUrl: AFTER_HOURS_SYNTH,
    tracks: DEFAULT_PLAYLIST_TRACKS,
  },
  'midnight-pulse': {
    id: 'midnight-pulse',
    title: 'Midnight Pulse',
    description: 'Driving synthwave basslines and nocturnal modular grooves.',
    stats: '11 songs · 44m',
    artworkUrl: MIDNIGHT_PULSE,
    tracks: DEFAULT_PLAYLIST_TRACKS.slice(0, 4),
  },
  'late-night-focus': {
    id: 'late-night-focus',
    title: 'Late Night Focus',
    description: 'Minimal ambient textures and steady instrumental rhythms.',
    stats: '28 songs · 1h 52m',
    artworkUrl: AMBIENT_DRIFT,
    tracks: DEFAULT_PLAYLIST_TRACKS.slice(1, 5),
  },
  'concrete-gold': {
    id: 'concrete-gold',
    title: 'Concrete Gold',
    description: 'Crisp drums, brass samples, and heavyweight production by J. Mercer.',
    stats: '14 songs · 51m',
    artworkUrl: CONCRETE_GOLD,
    tracks: DEFAULT_PLAYLIST_TRACKS.slice(0, 3),
  },
  'signal-fire': {
    id: 'signal-fire',
    title: 'Signal Fire',
    description: 'Arena-sized indie rock and analog tape echoes by Soren & The Echoes.',
    stats: '10 songs · 39m',
    artworkUrl: GLASS_AMPLIFIER,
    tracks: DEFAULT_PLAYLIST_TRACKS.slice(2, 5),
  },
};
