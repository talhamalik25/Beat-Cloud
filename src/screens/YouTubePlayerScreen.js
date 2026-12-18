import { MaterialIcons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { YouTubeEmbedPlayer } from '../components/YouTubeEmbedPlayer';
import { useTheme } from '../theme';

const ALL_EDGES = ['top', 'right', 'bottom', 'left'];
const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

function formatPublishedDate(isoString) {
  if (typeof isoString !== 'string' || !isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function mapEmbedError(errorCode) {
  switch (errorCode) {
    case 'embed_not_allowed':
      return 'This video cannot be played in an embedded player by the uploader.';
    case 'video_not_found':
      return 'This YouTube video was removed or is no longer available.';
    case 'invalid_parameter':
      return 'This YouTube video ID is invalid.';
    default:
      return 'Unable to play this YouTube video right now.';
  }
}

/**
 * Dedicated official YouTube embedded video player screen.
 * Keeps the player visible with official YouTube branding and controls,
 * and pauses playback when leaving the screen.
 */
export function YouTubePlayerScreen({ navigation, route }) {
  const { colors, radius, spacing, typography } = useTheme();
  const { width } = useWindowDimensions();
  const isFocused = useIsFocused();

  const video = route?.params?.video ?? null;
  const videoId =
    typeof video?.youtubeVideoId === 'string'
      ? video.youtubeVideoId.trim()
      : typeof route?.params?.videoId === 'string'
        ? route.params.videoId.trim()
        : '';
  const hasValidVideoId =
    VIDEO_ID_REGEX.test(videoId) &&
    video?.isAvailable !== false &&
    video?.isEmbeddable !== false;

  const [isPlaying, setIsPlaying] = useState(true);
  const [isReady, setIsReady] = useState(Platform.OS === 'web');
  const [playerError, setPlayerError] = useState(
    hasValidVideoId ? null : 'This YouTube video is unavailable.'
  );
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    setPlayerError(
      hasValidVideoId ? null : 'This YouTube video is unavailable.'
    );
    setIsReady(Platform.OS === 'web');
    setIsPlaying(hasValidVideoId);
  }, [hasValidVideoId, videoId]);

  // Do not allow background playback when navigating away.
  useEffect(() => {
    if (!isFocused) {
      setIsPlaying(false);
    }
  }, [isFocused]);

  const handleStateChange = useCallback((state) => {
    if (state === 'ended' || state === 'paused') {
      setIsPlaying(false);
    } else if (state === 'playing') {
      setIsPlaying(true);
    }
  }, []);

  const handleError = useCallback((errorCode) => {
    setIsPlaying(false);
    setIsReady(true);
    setPlayerError(mapEmbedError(errorCode));
  }, []);

  const handleRetry = useCallback(() => {
    if (!hasValidVideoId) return;
    setPlayerError(null);
    setIsReady(Platform.OS === 'web');
    setIsPlaying(true);
    setRetryKey((prev) => prev + 1);
  }, [hasValidVideoId]);

  const handleOpenOnYouTube = useCallback(async () => {
    if (!VIDEO_ID_REGEX.test(videoId)) return;
    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
    try {
      await Linking.openURL(watchUrl);
    } catch {
      setPlayerError('Unable to open YouTube in your browser.');
    }
  }, [videoId]);

  const playerWidth = Math.max(280, Math.min(width - spacing.xl * 2, 720));
  const playerHeight = Math.round((playerWidth * 9) / 16);
  const publishedLabel = formatPublishedDate(video?.publishedAt);

  return (
    <SafeAreaView
      edges={ALL_EDGES}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <View
        style={[
          styles.topBar,
          {
            paddingHorizontal: spacing.xl,
            paddingTop: spacing.md,
            paddingBottom: spacing.sm,
          },
        ]}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Back from YouTube player"
          style={({ pressed }) => [
            styles.backButton,
            {
              borderRadius: radius.full,
              backgroundColor: colors.elevatedSurface,
              borderColor: colors.border,
            },
            pressed && styles.pressed,
          ]}
        >
          <MaterialIcons
            name="arrow-back"
            size={22}
            color={colors.primaryText}
          />
        </Pressable>

        <View style={styles.topCenter}>
          <Text
            style={[
              typography.labelSm,
              styles.eyebrow,
              { color: colors.secondaryOrange },
            ]}
            numberOfLines={1}
          >
            YouTube Video
          </Text>
          <Text
            style={[typography.bodySm, { color: colors.secondaryText }]}
            numberOfLines={1}
          >
            Official Embedded Player
          </Text>
        </View>

        <View style={styles.topSpacer} />
      </View>

      <View
        style={[
          styles.content,
          { paddingHorizontal: spacing.xl, gap: spacing.lg },
        ]}
      >
        <View
          style={[
            styles.playerBox,
            {
              width: playerWidth,
              height: playerHeight,
              borderRadius: radius.lg,
              borderColor: colors.border,
              backgroundColor: '#000000',
            },
          ]}
        >
          {playerError ? (
            <View style={[styles.errorContainer, { padding: spacing.lg, gap: spacing.md }]}>
              <MaterialIcons
                name="error-outline"
                size={36}
                color={colors.secondaryOrange}
              />
              <Text
                style={[
                  typography.bodySm,
                  styles.errorText,
                  { color: colors.primaryText },
                ]}
              >
                {playerError}
              </Text>
              <View style={[styles.errorActions, { gap: spacing.sm }]}>
                {hasValidVideoId ? (
                  <Pressable
                    onPress={handleRetry}
                    accessibilityRole="button"
                    accessibilityLabel="Retry YouTube playback"
                    style={({ pressed }) => [
                      styles.actionPill,
                      {
                        borderRadius: radius.full,
                        backgroundColor: colors.primaryOrange,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[typography.labelSm, { color: colors.onPrimary }]}>
                      Retry
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => navigation.goBack()}
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                  style={({ pressed }) => [
                    styles.actionPill,
                    {
                      borderRadius: radius.full,
                      borderColor: colors.border,
                      borderWidth: 1,
                      backgroundColor: colors.elevatedSurface,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[typography.labelSm, { color: colors.primaryText }]}>
                    Back
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <>
              {Platform.OS !== 'web' && !isReady ? (
                <View style={styles.loadingOverlay} pointerEvents="none">
                  <ActivityIndicator color={colors.primaryOrange} size="large" />
                </View>
              ) : null}
              <YouTubeEmbedPlayer
                key={`${videoId}-${retryKey}`}
                height={playerHeight}
                width={playerWidth}
                play={isPlaying && isFocused}
                videoId={videoId}
                title={video?.title}
                onReady={() => setIsReady(true)}
                onChangeState={handleStateChange}
                onError={handleError}
              />
            </>
          )}
        </View>

        <View style={[styles.metaCard, { gap: spacing.xs }]}>
          <Text style={typography.headlineLgMobile} numberOfLines={2}>
            {video?.title ?? 'YouTube Video'}
          </Text>
          <Text
            style={[typography.titleMd, { color: colors.secondaryText }]}
            numberOfLines={1}
          >
            {video?.channelName ?? video?.artist ?? 'YouTube Creator'}
          </Text>
          <View style={[styles.metaChips, { gap: spacing.sm, marginTop: spacing.xs }]}>
            {video?.duration ? (
              <Text style={[typography.monoSm, { color: colors.secondaryText }]}>
                {video.duration}
              </Text>
            ) : null}
            {publishedLabel ? (
              <Text style={[typography.bodySm, { color: colors.secondaryText }]}>
                Published {publishedLabel}
              </Text>
            ) : null}
          </View>
        </View>

        {VIDEO_ID_REGEX.test(videoId) ? (
          <Pressable
            onPress={handleOpenOnYouTube}
            accessibilityRole="link"
            accessibilityLabel="Watch on YouTube"
            style={({ pressed }) => [
              styles.youtubeLinkBtn,
              {
                borderRadius: radius.full,
                borderColor: colors.border,
                backgroundColor: colors.elevatedSurface,
                gap: spacing.xs,
              },
              pressed && styles.pressed,
            ]}
          >
            <MaterialIcons
              name="open-in-new"
              size={16}
              color={colors.primaryOrange}
            />
            <Text style={[typography.labelSm, { color: colors.primaryText }]}>
              Watch on YouTube
            </Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  topSpacer: {
    width: 40,
    height: 40,
  },
  eyebrow: {
    textTransform: 'uppercase',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 16,
  },
  playerBox: {
    borderWidth: 1,
    overflow: 'hidden',
    alignSelf: 'center',
    justifyContent: 'center',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    textAlign: 'center',
  },
  errorActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  metaCard: {
    width: '100%',
    maxWidth: 720,
  },
  metaChips: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  youtubeLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignSelf: 'flex-start',
  },
  pressed: {
    opacity: 0.8,
  },
});
