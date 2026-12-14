const MIDNIGHT_PULSE = require('../../assets/images/midnight-pulse.jpg');
const AMBIENT_DRIFT = require('../../assets/images/ambient-drift.jpg');
const CONCRETE_GOLD = require('../../assets/images/concrete-gold.jpg');
const VELVET_STATIC = require('../../assets/images/velvet-static.jpg');
const AFTER_HOURS_SYNTH = require('../../assets/images/after-hours-synth.jpg');
const GLASS_AMPLIFIER = require('../../assets/images/glass-amplifier.jpg');
const ARTIST_KAELEN = require('../../assets/images/artist-kaelen.jpg');
const ARTIST_MAYA = require('../../assets/images/artist-maya.jpg');
const ARTIST_SOREN = require('../../assets/images/artist-soren.jpg');

export const INITIAL_RECENT_SEARCHES = [
  {
    id: 'recent-1',
    type: 'artist',
    title: 'Kaelen Vance',
    subtitle: 'Artist',
    artworkUrl: ARTIST_KAELEN,
  },
  {
    id: 'recent-2',
    type: 'album',
    title: 'Still Water',
    subtitle: 'Album · Nora Solis',
    artworkUrl: AMBIENT_DRIFT,
  },
];

export const BROWSE_CATEGORIES = [
  {
    id: 'cat-pop',
    name: 'Pop',
    artworkUrl: VELVET_STATIC,
  },
  {
    id: 'cat-hiphop',
    name: 'Hip-Hop',
    artworkUrl: CONCRETE_GOLD,
  },
  {
    id: 'cat-rock',
    name: 'Rock',
    artworkUrl: GLASS_AMPLIFIER,
  },
  {
    id: 'cat-jazz',
    name: 'Jazz',
    artworkUrl: AFTER_HOURS_SYNTH,
  },
  {
    id: 'cat-electronic',
    name: 'Electronic',
    artworkUrl: MIDNIGHT_PULSE,
  },
  {
    id: 'cat-chill',
    name: 'Chill',
    artworkUrl: AMBIENT_DRIFT,
  },
];

export const SEARCH_CATALOG = [
  {
    id: 'song-1',
    type: 'song',
    title: 'Solaris Drift',
    subtitle: 'Song · Kaelen Vance',
    genre: 'Electronic',
    featured: true,
    artworkUrl: MIDNIGHT_PULSE,
  },
  {
    id: 'album-1',
    type: 'album',
    title: 'Concrete Gold',
    subtitle: 'Album · J. Mercer',
    genre: 'Hip-Hop',
    featured: true,
    artworkUrl: CONCRETE_GOLD,
  },
  {
    id: 'song-2',
    type: 'song',
    title: 'Neon Silhouette',
    subtitle: 'Song · Maya Lin',
    genre: 'Pop',
    featured: false,
    artworkUrl: VELVET_STATIC,
  },
  {
    id: 'song-3',
    type: 'song',
    title: 'Glass Amplifier',
    subtitle: 'Song · Soren & The Echoes',
    genre: 'Rock',
    featured: false,
    artworkUrl: GLASS_AMPLIFIER,
  },
  {
    id: 'song-4',
    type: 'song',
    title: 'After Hours Synth',
    subtitle: 'Song · Kaelen Vance',
    genre: 'Electronic',
    featured: false,
    artworkUrl: AFTER_HOURS_SYNTH,
  },
  {
    id: 'song-5',
    type: 'song',
    title: 'Velvet Static',
    subtitle: 'Song · Maya Lin',
    genre: 'Jazz',
    featured: false,
    artworkUrl: VELVET_STATIC,
  },
  {
    id: 'album-2',
    type: 'album',
    title: 'Still Water',
    subtitle: 'Album · Nora Solis',
    genre: 'Chill',
    featured: false,
    artworkUrl: AMBIENT_DRIFT,
  },
  {
    id: 'album-3',
    type: 'album',
    title: 'Signal Fire',
    subtitle: 'Album · Soren & The Echoes',
    genre: 'Rock',
    featured: false,
    artworkUrl: GLASS_AMPLIFIER,
  },
  {
    id: 'artist-1',
    type: 'artist',
    title: 'Kaelen Vance',
    subtitle: 'Artist · Electronic',
    genre: 'Electronic',
    featured: false,
    artworkUrl: ARTIST_KAELEN,
  },
  {
    id: 'artist-2',
    type: 'artist',
    title: 'Maya Lin',
    subtitle: 'Artist · Pop & Jazz',
    genre: 'Pop',
    featured: false,
    artworkUrl: ARTIST_MAYA,
  },
  {
    id: 'artist-3',
    type: 'artist',
    title: 'Soren',
    subtitle: 'Artist · Indie Rock',
    genre: 'Rock',
    featured: false,
    artworkUrl: ARTIST_SOREN,
  },
];
