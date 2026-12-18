import { createElement, useEffect } from 'react';

/**
 * Web official YouTube embedded iframe player.
 */
export function YouTubeEmbedPlayer({
  videoId,
  title,
  onReady,
}) {
  useEffect(() => {
    onReady?.();
  }, [onReady, videoId]);

  return createElement('iframe', {
    title: title ?? 'YouTube Video Player',
    src: `https://www.youtube.com/embed/${videoId}?rel=1&playsinline=1`,
    width: '100%',
    height: '100%',
    style: {
      border: 'none',
      width: '100%',
      height: '100%',
    },
    allow:
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
    allowFullScreen: true,
  });
}
