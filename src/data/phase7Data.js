const AFTER_HOURS_SYNTH = require('../../assets/images/after-hours-synth.jpg');
const AMBIENT_DRIFT = require('../../assets/images/ambient-drift.jpg');
const ARTIST_KAELEN = require('../../assets/images/artist-kaelen.jpg');
const ARTIST_MAYA = require('../../assets/images/artist-maya.jpg');
const ARTIST_SOREN = require('../../assets/images/artist-soren.jpg');
const AVATAR_ALEX = require('../../assets/images/avatar-alex.jpg');
const CONCRETE_GOLD = require('../../assets/images/concrete-gold.jpg');
const GLASS_AMPLIFIER = require('../../assets/images/glass-amplifier.jpg');
const MIDNIGHT_PULSE = require('../../assets/images/midnight-pulse.jpg');
const VELVET_STATIC = require('../../assets/images/velvet-static.jpg');

export const ARTIST_PROFILES_MAP = {
  'Kaelen Vance': {
    id: 'artist-kaelen',
    name: 'Kaelen Vance',
    listeners: '1.4M monthly listeners · Berlin',
    avatarUrl: ARTIST_KAELEN,
    popularSongs: [
      {
        id: 'track-1',
        title: 'Solaris Drift',
        artist: 'Kaelen Vance',
        plays: '4.8M plays',
        duration: '3:48',
        artworkUrl: MIDNIGHT_PULSE,
      },
      {
        id: 'artist-kaelen-2',
        title: 'Analog Rain',
        artist: 'Kaelen Vance',
        plays: '2.9M plays',
        duration: '4:14',
        artworkUrl: AFTER_HOURS_SYNTH,
      },
      {
        id: 'artist-kaelen-3',
        title: 'Subzero Echo',
        artist: 'Kaelen Vance',
        plays: '1.7M plays',
        duration: '3:55',
        artworkUrl: AMBIENT_DRIFT,
      },
    ],
    albums: [
      {
        id: 'midnight-pulse',
        title: 'Midnight Pulse',
        subtitle: '2026 · Album',
        artworkUrl: MIDNIGHT_PULSE,
      },
      {
        id: 'after-hours-synth',
        title: 'Modular Sessions',
        subtitle: '2024 · EP',
        artworkUrl: AFTER_HOURS_SYNTH,
      },
    ],
    relatedArtists: [
      { id: 'rel-soren', name: 'Soren', avatarUrl: ARTIST_SOREN },
      { id: 'rel-maya', name: 'Maya Lin', avatarUrl: ARTIST_MAYA },
    ],
  },
  'Maya Lin': {
    id: 'artist-maya',
    name: 'Maya Lin',
    listeners: '980K monthly listeners · Tokyo',
    avatarUrl: ARTIST_MAYA,
    popularSongs: [
      {
        id: 'track-3',
        title: 'Neon Silhouette',
        artist: 'Maya Lin',
        plays: '4.2M plays',
        duration: '3:19',
        artworkUrl: VELVET_STATIC,
      },
      {
        id: 'artist-maya-2',
        title: 'Velvet Static',
        artist: 'Maya Lin',
        plays: '2.1M plays',
        duration: '3:42',
        artworkUrl: VELVET_STATIC,
      },
      {
        id: 'artist-maya-3',
        title: 'Amber Horizon',
        artist: 'Maya Lin',
        plays: '1.5M plays',
        duration: '4:05',
        artworkUrl: AMBIENT_DRIFT,
      },
    ],
    albums: [
      {
        id: 'late-night-focus',
        title: 'Velvet Static',
        subtitle: '2026 · Album',
        artworkUrl: VELVET_STATIC,
      },
      {
        id: 'midnight-pulse',
        title: 'Night Bloom',
        subtitle: '2025 · EP',
        artworkUrl: AMBIENT_DRIFT,
      },
    ],
    relatedArtists: [
      { id: 'rel-kaelen', name: 'Kaelen Vance', avatarUrl: ARTIST_KAELEN },
      { id: 'rel-soren', name: 'Soren', avatarUrl: ARTIST_SOREN },
    ],
  },
  Soren: {
    id: 'artist-soren',
    name: 'Soren',
    listeners: '760K monthly listeners · Stockholm',
    avatarUrl: ARTIST_SOREN,
    popularSongs: [
      {
        id: 'track-4',
        title: 'Glass Amplifier',
        artist: 'Soren & The Echoes',
        plays: '3.1M plays',
        duration: '4:12',
        artworkUrl: GLASS_AMPLIFIER,
      },
      {
        id: 'artist-soren-2',
        title: 'Signal Fire',
        artist: 'Soren & The Echoes',
        plays: '1.9M plays',
        duration: '3:58',
        artworkUrl: GLASS_AMPLIFIER,
      },
      {
        id: 'artist-soren-3',
        title: 'Concrete Gold',
        artist: 'Soren & J. Mercer',
        plays: '1.2M plays',
        duration: '3:31',
        artworkUrl: CONCRETE_GOLD,
      },
    ],
    albums: [
      {
        id: 'signal-fire',
        title: 'Signal Fire',
        subtitle: '2026 · Album',
        artworkUrl: GLASS_AMPLIFIER,
      },
      {
        id: 'concrete-gold',
        title: 'Concrete Gold',
        subtitle: '2025 · Album',
        artworkUrl: CONCRETE_GOLD,
      },
    ],
    relatedArtists: [
      { id: 'rel-kaelen', name: 'Kaelen Vance', avatarUrl: ARTIST_KAELEN },
      { id: 'rel-maya', name: 'Maya Lin', avatarUrl: ARTIST_MAYA },
    ],
  },
};

export const SAMPLE_RANKINGS = [
  {
    id: 'track-1',
    rank: '01',
    trend: 'up',
    title: 'Solaris Drift',
    artist: 'Kaelen Vance',
    duration: '3:48',
    weeklyPlays: '482K',
    allTimePlays: '4.8M',
    artworkUrl: MIDNIGHT_PULSE,
  },
  {
    id: 'track-3',
    rank: '02',
    trend: 'flat',
    title: 'Neon Silhouette',
    artist: 'Maya Lin',
    duration: '3:19',
    weeklyPlays: '419K',
    allTimePlays: '4.2M',
    artworkUrl: VELVET_STATIC,
  },
  {
    id: 'track-5',
    rank: '03',
    trend: 'up',
    title: 'Concrete Gold',
    artist: 'J. Mercer',
    duration: '3:31',
    weeklyPlays: '365K',
    allTimePlays: '3.6M',
    artworkUrl: CONCRETE_GOLD,
  },
  {
    id: 'track-4',
    rank: '04',
    trend: 'down',
    title: 'Glass Amplifier',
    artist: 'Soren & The Echoes',
    duration: '4:12',
    weeklyPlays: '298K',
    allTimePlays: '3.1M',
    artworkUrl: GLASS_AMPLIFIER,
  },
  {
    id: 'track-2',
    rank: '05',
    trend: 'up',
    title: 'Amber Horizon',
    artist: 'Nora Solis',
    duration: '4:05',
    weeklyPlays: '241K',
    allTimePlays: '2.5M',
    artworkUrl: AMBIENT_DRIFT,
  },
];

export const USER_SETTINGS_PROFILE = {
  name: 'Alex Rivera',
  handle: '@alex.rivera · BeatCloud HiFi',
  email: 'alex.rivera@beatcloud.audio',
  avatarUrl: AVATAR_ALEX,
  stats: [
    { id: 'stat-streamed', value: '428h', label: 'Streamed', accent: true },
    { id: 'stat-liked', value: '148', label: 'Liked Songs', accent: false },
    { id: 'stat-playlists', value: '14', label: 'Playlists', accent: false },
  ],
};

export const EQUALIZER_PRESETS = [
  'Studio Flat',
  'Bass Boost',
  'Vocal Clarity',
  'Late Night',
];
