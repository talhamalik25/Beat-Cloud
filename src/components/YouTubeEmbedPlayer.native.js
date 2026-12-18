import YoutubePlayer from 'react-native-youtube-iframe';

/**
 * Native (iOS/Android) official YouTube embedded player using react-native-youtube-iframe.
 */
export function YouTubeEmbedPlayer({
  videoId,
  width,
  height,
  play,
  onReady,
  onChangeState,
  onError,
}) {
  return (
    <YoutubePlayer
      height={height}
      width={width}
      play={play}
      videoId={videoId}
      initialPlayerParams={{
        controls: true,
        modestbranding: false,
        rel: 1,
      }}
      onReady={onReady}
      onChangeState={onChangeState}
      onError={onError}
    />
  );
}
