import { supabase } from './supabase';

const PROXY_FUNCTION = 'youtube-proxy';
const DEFAULT_MAX_RESULTS = 20;
const MAX_RESULTS = 25;
const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

export class YouTubeProviderError extends Error {
  constructor(message, { status = null, retryAfter = null } = {}) {
    super(message);
    this.name = 'YouTubeProviderError';
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function requestError(error) {
  const status = Number.isInteger(error?.context?.status)
    ? error.context.status
    : null;
  const retryAfter = error?.context?.headers?.get?.('retry-after') ?? null;

  if (status === 403 || status === 429) {
    return new YouTubeProviderError(
      'YouTube search quota or rate limit reached. Try again shortly.',
      { status, retryAfter }
    );
  }
  if (status === 404) {
    return new YouTubeProviderError(
      'YouTube video was not found or is unavailable.',
      { status, retryAfter }
    );
  }
  if (status !== null && status >= 500) {
    return new YouTubeProviderError(
      'YouTube is temporarily unavailable. Try again shortly.',
      { status, retryAfter }
    );
  }

  return new YouTubeProviderError(
    status === null
      ? error?.message ?? 'YouTube request failed.'
      : `YouTube request failed with status ${status}.`,
    { status, retryAfter }
  );
}

async function youtubeRequest(path, params = {}) {
  const { data, error } = await supabase.functions.invoke(PROXY_FUNCTION, {
    body: { path, params },
  });

  if (error) throw requestError(error);
  if (!data || typeof data !== 'object') {
    throw new YouTubeProviderError('YouTube returned an invalid response.');
  }
  if (data.error) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : data.error?.message ?? 'YouTube API request failed.';
    throw new YouTubeProviderError(message, {
      status: Number.isInteger(data.error?.code) ? data.error.code : null,
    });
  }

  return data;
}

function assertQuery(query) {
  if (typeof query !== 'string' || !query.trim()) {
    throw new Error('A YouTube search query is required.');
  }
  if (query.trim().length > 200) {
    throw new Error('YouTube search queries must be 200 characters or fewer.');
  }
  return query.trim();
}

function decodeHtmlEntities(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/')
    .trim();
}

export function parseIsoDuration(isoDuration) {
  if (typeof isoDuration !== 'string') return null;
  const match = isoDuration.match(
    /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/
  );
  if (!match) return null;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  const total = hours * 3600 + minutes * 60 + seconds;
  return Number.isFinite(total) && total > 0 ? total : null;
}

export function formatDuration(totalSeconds) {
  if (totalSeconds == null || totalSeconds === '') return null;
  const numeric = Number(totalSeconds);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  const safe = Math.round(numeric);
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function pickThumbnailUrl(thumbnails) {
  if (!thumbnails || typeof thumbnails !== 'object') return null;
  const candidates = [
    thumbnails.high?.url,
    thumbnails.medium?.url,
    thumbnails.standard?.url,
    thumbnails.default?.url,
    thumbnails.maxres?.url,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && /^https:\/\//i.test(candidate.trim())) {
      return candidate.trim();
    }
  }
  return null;
}

function isSuitableVideo(video, regionCode = 'PK') {
  if (!video || typeof video !== 'object') return false;

  const status = video.status;
  if (status) {
    if (status.privacyStatus && status.privacyStatus !== 'public') return false;
    if (status.embeddable === false) return false;
    if (
      status.uploadStatus === 'deleted' ||
      status.uploadStatus === 'rejected' ||
      status.uploadStatus === 'failed'
    ) {
      return false;
    }
  }

  const contentDetails = video.contentDetails;
  if (contentDetails?.contentRating?.ytRating === 'ytAgeRestricted') {
    return false;
  }

  const restriction = contentDetails?.regionRestriction;
  if (restriction && regionCode) {
    if (
      Array.isArray(restriction.blocked) &&
      restriction.blocked.includes(regionCode)
    ) {
      return false;
    }
    if (
      Array.isArray(restriction.allowed) &&
      restriction.allowed.length > 0 &&
      !restriction.allowed.includes(regionCode)
    ) {
      return false;
    }
  }

  if (
    video.snippet?.liveBroadcastContent &&
    video.snippet.liveBroadcastContent !== 'none'
  ) {
    return false;
  }

  return true;
}

export function mapYouTubeVideo(item, detailsById = new Map(), regionCode = 'PK') {
  if (!item || typeof item !== 'object') return null;

  const videoId =
    typeof item.id === 'string'
      ? item.id.trim()
      : typeof item.id?.videoId === 'string'
        ? item.id.videoId.trim()
        : null;
  if (!videoId || !VIDEO_ID_REGEX.test(videoId)) return null;

  const detail = detailsById.get(videoId) ?? item;
  if (!isSuitableVideo(detail, regionCode)) return null;

  const snippet = detail.snippet ?? item.snippet;
  const title = decodeHtmlEntities(snippet?.title);
  const channelName = decodeHtmlEntities(snippet?.channelTitle);
  if (!title || !channelName) return null;

  const durationSeconds = parseIsoDuration(detail.contentDetails?.duration);
  if (detail.contentDetails && durationSeconds == null) {
    return null;
  }

  const thumbnailUrl = pickThumbnailUrl(snippet?.thumbnails);

  return {
    id: `youtube-video-${videoId}`,
    youtubeVideoId: videoId,
    videoId,
    audioProvider: 'youtube',
    providerTrackId: videoId,
    type: 'video',
    title,
    subtitle: `YouTube Video · ${channelName}`,
    artist: channelName,
    channelName,
    channelId: snippet?.channelId ?? null,
    artworkUrl: thumbnailUrl,
    thumbnailUrl,
    publishedAt: snippet?.publishedAt ?? null,
    duration: formatDuration(durationSeconds),
    durationSeconds,
    isEmbeddable: detail.status?.embeddable !== false,
    isAvailable: true,
    sourceLabel: 'YouTube',
  };
}

export async function searchYouTubeVideos(query, options = {}) {
  const term = assertQuery(query);
  const maxResults = Number.isInteger(options.maxResults)
    ? Math.min(Math.max(options.maxResults, 1), MAX_RESULTS)
    : DEFAULT_MAX_RESULTS;
  const regionCode =
    typeof options.regionCode === 'string' && /^[A-Za-z]{2}$/.test(options.regionCode)
      ? options.regionCode.toUpperCase()
      : 'PK';

  const searchParams = {
    part: 'snippet',
    q: term,
    type: 'video',
    regionCode,
    maxResults,
    safeSearch: 'moderate',
    videoEmbeddable: 'true',
  };

  if (options.videoCategoryId !== null) {
    searchParams.videoCategoryId = String(options.videoCategoryId ?? '10');
  }
  if (options.relevanceLanguage !== null) {
    searchParams.relevanceLanguage = String(options.relevanceLanguage ?? 'ur');
  }
  if (typeof options.pageToken === 'string' && options.pageToken.trim()) {
    searchParams.pageToken = options.pageToken.trim();
  }

  const searchData = await youtubeRequest('/search', searchParams);
  const searchItems = Array.isArray(searchData?.items) ? searchData.items : [];

  const videoIds = searchItems
    .map((item) =>
      typeof item?.id?.videoId === 'string' ? item.id.videoId.trim() : null
    )
    .filter((id) => id && VIDEO_ID_REGEX.test(id));

  if (videoIds.length === 0) {
    return {
      items: [],
      nextPageToken: searchData?.nextPageToken ?? null,
    };
  }

  const videosData = await youtubeRequest('/videos', {
    part: 'snippet,contentDetails,status',
    id: videoIds.join(','),
  });

  const detailItems = Array.isArray(videosData?.items) ? videosData.items : [];
  const detailsById = new Map();
  for (const detail of detailItems) {
    if (typeof detail?.id === 'string' && VIDEO_ID_REGEX.test(detail.id)) {
      detailsById.set(detail.id, detail);
    }
  }

  const mapped = searchItems
    .map((item) => mapYouTubeVideo(item, detailsById, regionCode))
    .filter(Boolean);

  return {
    items: mapped,
    nextPageToken:
      typeof searchData?.nextPageToken === 'string'
        ? searchData.nextPageToken
        : null,
  };
}

export async function getYouTubeVideoDetails(videoId, { regionCode = 'PK' } = {}) {
  if (typeof videoId !== 'string' || !VIDEO_ID_REGEX.test(videoId.trim())) {
    throw new Error('A valid YouTube video ID is required.');
  }

  const data = await youtubeRequest('/videos', {
    part: 'snippet,contentDetails,status',
    id: videoId.trim(),
  });
  const items = Array.isArray(data?.items) ? data.items : [];
  if (items.length === 0) {
    return null;
  }

  const detailsById = new Map([[items[0].id, items[0]]]);
  return mapYouTubeVideo(items[0], detailsById, regionCode);
}
