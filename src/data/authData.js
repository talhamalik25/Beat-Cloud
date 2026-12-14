export const BRAND_LOGO = require('../../assets/logo-full-transparent.png');
export const BRAND_WORDMARK = require('../../assets/wordmark-transparent.png');
export const SPLASH_ARTWORK = require('../../assets/logo-full-transparent.png');

const AFTER_HOURS_SYNTH = require('../../assets/images/after-hours-synth.jpg');
const MIDNIGHT_PULSE = require('../../assets/images/midnight-pulse.jpg');
const AMBIENT_DRIFT = require('../../assets/images/ambient-drift.jpg');

export const ONBOARDING_SLIDES = [
  {
    id: 'slide-1',
    title: 'Music tuned to every moment',
    body: 'Discover curated mixes, lossless streams, and personalized daily rotations built around your mood.',
    cta: 'Get Started',
    artworkUrl: AFTER_HOURS_SYNTH,
  },
  {
    id: 'slide-2',
    title: 'Studio-grade sound anywhere',
    body: 'Download playlists for offline flights and switch seamlessly between phone, car, and desktop.',
    cta: 'Continue',
    artworkUrl: MIDNIGHT_PULSE,
  },
  {
    id: 'slide-3',
    title: 'Follow the global pulse',
    body: 'Track rising artists and BeatCloud community charts updated live from listeners worldwide.',
    cta: 'Start Listening',
    artworkUrl: AMBIENT_DRIFT,
  },
];
