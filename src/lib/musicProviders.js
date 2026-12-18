import { resolveAudiusStream } from './audius';

export class MusicProviderError extends Error {
  constructor(message, code = 'provider_error') {
    super(message);
    this.name = 'MusicProviderError';
    this.code = code;
  }
}

const providers = new Map([
  [
    'audius',
    (track) => {
      const id = track.providerTrackId ?? track.audiusId;
      if (!id) {
        throw new MusicProviderError(
          'This Audius track is missing its provider ID.',
          'missing_track_id'
        );
      }
      if (track.isStreamable === false) {
        throw new MusicProviderError(
          'This Audius track is not available for streaming.',
          'not_streamable'
        );
      }
      return resolveAudiusStream(id);
    },
  ],
  [
    'itunes',
    (track) => {
      if (!track.previewUrl) {
        throw new MusicProviderError(
          'This iTunes track has no playable preview.',
          'preview_unavailable'
        );
      }
      if (track.isPreview !== true) {
        throw new MusicProviderError(
          'Only iTunes preview playback is supported.',
          'preview_required'
        );
      }
      return track.previewUrl;
    },
  ],
]);

export function registerMusicProvider(name, resolver) {
  if (
    typeof name !== 'string' ||
    !/^[a-z][a-z0-9_-]*$/.test(name) ||
    typeof resolver !== 'function'
  ) {
    throw new Error('A provider name and stream resolver are required.');
  }
  if (providers.has(name)) {
    throw new Error(`Music provider "${name}" is already registered.`);
  }
  providers.set(name, resolver);
}

function validateStreamUrl(streamUrl) {
  if (typeof streamUrl !== 'string') {
    throw new MusicProviderError(
      'The selected track has no playable audio source.',
      'missing_audio_source'
    );
  }

  let url;
  try {
    url = new URL(streamUrl);
  } catch {
    throw new MusicProviderError(
      'The selected track has an invalid audio source.',
      'invalid_audio_source'
    );
  }
  if (url.protocol !== 'https:') {
    throw new MusicProviderError(
      'The selected track audio source is not secure.',
      'insecure_audio_source'
    );
  }
  return url.toString();
}

export async function resolvePlayableStream(track) {
  if (!track || typeof track !== 'object') {
    throw new MusicProviderError('No track was selected.', 'missing_track');
  }
  if (track.isAvailable === false) {
    throw new MusicProviderError(
      'This track is no longer available.',
      'track_unavailable'
    );
  }

  const providerName =
    track.audioProvider ?? (track.audiusId ? 'audius' : null);
  if (providerName === 'youtube' || track.type === 'video') {
    throw new MusicProviderError(
      'YouTube videos must be played in the dedicated embedded video player.',
      'unsupported_audio_provider'
    );
  }
  if (providerName) {
    const resolver = providers.get(providerName);
    if (!resolver) {
      throw new MusicProviderError(
        `The "${providerName}" music provider is not supported.`,
        'unsupported_provider'
      );
    }
    return validateStreamUrl(await resolver(track));
  }

  return validateStreamUrl(track.streamUrl ?? track.audioUrl);
}
