import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatSeconds, usePlayer } from '../context/PlayerContext';
import { useTheme } from '../theme';

const ALL_EDGES = ['top', 'right', 'bottom', 'left'];

/**
 * BeatCloud Full Music Player Screen implementing the Stitch 8._full_music_player layout.
 */
export function FullMusicPlayerScreen({ navigation }) {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    currentTrack,
    sourceTitle,
    isPlaying,
    isLoading,
    playbackError,
    progress,
    elapsedSeconds,
    durationLabel,
    favoriteError,
    isShuffle,
    repeatMode,
    isCurrentFavorite,
    togglePlayPause,
    retryPlayback,
    playNext,
    playPrevious,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    toggleFavorite,
  } = usePlayer();

  const [showActionsModal, setShowActionsModal] = useState(false);
  const [scrubberWidth, setScrubberWidth] = useState(1);

  if (!currentTrack) {
    return null;
  }

  const progressPercent = `${Math.round(progress * 100)}%`;
  const repeatIconName = repeatMode === 'one' ? 'repeat-one' : 'repeat';
  const repeatActive = repeatMode !== 'off';
  const providerBadge =
    currentTrack.audioProvider === 'itunes'
      ? 'iTunes · 30s Preview'
      : currentTrack.audioProvider === 'audius'
        ? 'Audius · Full Track'
        : 'BeatCloud Catalog';

  const handleScrubberPress = (event) => {
    const locationX = event.nativeEvent?.locationX ?? 0;
    if (scrubberWidth > 0) {
      seekTo(locationX / scrubberWidth);
    }
  };

  return (
    <LinearGradient
      colors={[colors.primaryContainer, colors.background, colors.background]}
      locations={[0, 0.45, 1]}
      style={styles.gradientRoot}
    >
      <SafeAreaView
        edges={ALL_EDGES}
        style={[
          styles.safeArea,
          {
            paddingHorizontal: spacing.xl,
            paddingVertical: spacing.lg,
          },
        ]}
      >
        {/* Top Player Bar */}
        <View style={[styles.topBar, { paddingTop: spacing.xs }]}>
          <Pressable
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Minimize player"
            style={({ pressed }) => [
              styles.topIconBtn,
              {
                borderRadius: radius.full,
                backgroundColor: 'rgba(23, 23, 23, 0.8)',
                borderColor: colors.border,
              },
              pressed && styles.pressed,
            ]}
          >
            <MaterialIcons
              name="keyboard-arrow-down"
              size={24}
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
              Playing From
            </Text>
            <Text
              style={[typography.bodySm, { color: colors.primaryText }]}
              numberOfLines={1}
            >
              {sourceTitle ?? 'Now Playing'}
            </Text>
          </View>

          <Pressable
            onPress={() => setShowActionsModal(true)}
            accessibilityRole="button"
            accessibilityLabel="Track options"
            style={({ pressed }) => [
              styles.topIconBtn,
              {
                borderRadius: radius.full,
                backgroundColor: 'rgba(23, 23, 23, 0.8)',
                borderColor: colors.border,
              },
              pressed && styles.pressed,
            ]}
          >
            <MaterialIcons
              name="more-horiz"
              size={20}
              color={colors.primaryText}
            />
          </Pressable>
        </View>

        {/* Center Artwork, Metadata & Controls */}
        <View style={[styles.mainContent, { gap: spacing.xl }]}>
          <View
            style={[
              styles.artworkWrapper,
              {
                borderRadius: radius.lg,
                borderColor: colors.border,
                backgroundColor: colors.elevatedSurface,
              },
            ]}
          >
            {currentTrack.artworkUrl ? (
              <Image
                source={
                  typeof currentTrack.artworkUrl === 'string'
                    ? { uri: currentTrack.artworkUrl }
                    : currentTrack.artworkUrl
                }
                style={styles.artworkImage}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.artworkImage, styles.artworkPlaceholder]}>
                <MaterialIcons
                  name="music-note"
                  size={72}
                  color={colors.secondaryText}
                />
              </View>
            )}
          </View>

          {/* Song Title, Artist & Favorite */}
          <View style={[styles.metaRow, { gap: spacing.md }]}>
            <View style={[styles.metaText, { gap: spacing.xs }]}>
              <Text style={typography.headlineLgMobile} numberOfLines={1}>
                {currentTrack.title}
              </Text>
              {currentTrack.audioProvider === 'itunes' ? (
                <Text
                  style={[
                    typography.labelSm,
                    { color: colors.secondaryOrange },
                  ]}
                  accessibilityLabel="iTunes preview only"
                >
                  iTunes Preview
                </Text>
              ) : null}
              <Pressable
                onPress={() =>
                  navigation.navigate('ArtistProfile', {
                    artistName: currentTrack.artist,
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={`View artist ${currentTrack.artist}`}
              >
                <Text
                  style={[typography.titleMd, { color: colors.secondaryText }]}
                  numberOfLines={1}
                >
                  {currentTrack.artist}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => toggleFavorite(currentTrack)}
              accessibilityRole="button"
              accessibilityLabel={
                isCurrentFavorite ? 'Remove favorite' : 'Add to favorites'
              }
              style={({ pressed }) => [
                styles.favButton,
                { borderRadius: radius.full },
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons
                name={isCurrentFavorite ? 'favorite' : 'favorite-border'}
                size={26}
                color={
                  isCurrentFavorite ? colors.primaryOrange : colors.secondaryText
                }
              />
            </Pressable>
          </View>

          {favoriteError ? (
            <Text
              style={[
                typography.bodySm,
                styles.playbackStatus,
                { color: colors.secondaryOrange },
              ]}
              accessibilityLiveRegion="assertive"
            >
              {favoriteError}
            </Text>
          ) : null}

          {isLoading ? (
            <Text
              style={[
                typography.bodySm,
                styles.playbackStatus,
                { color: colors.secondaryText },
              ]}
              accessibilityLiveRegion="polite"
            >
              Loading audio...
            </Text>
          ) : playbackError ? (
            <View style={styles.playbackErrorRow}>
              <Text
                style={[
                  typography.bodySm,
                  styles.playbackErrorText,
                  { color: colors.secondaryOrange },
                ]}
                accessibilityLiveRegion="assertive"
              >
                {playbackError}
              </Text>
              <Pressable
                onPress={retryPlayback}
                accessibilityRole="button"
                accessibilityLabel="Retry playback"
                style={({ pressed }) => [
                  styles.retryButton,
                  { borderColor: colors.primaryOrange, borderRadius: radius.full },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[typography.labelSm, { color: colors.primaryOrange }]}>
                  Retry
                </Text>
              </Pressable>
            </View>
          ) : null}

          {/* Progress Scrubber */}
          <View style={{ gap: spacing.xs }}>
            <Pressable
              onLayout={(e) => setScrubberWidth(e.nativeEvent.layout.width)}
              onPress={handleScrubberPress}
              accessibilityRole="adjustable"
              accessibilityLabel="Playback progress"
              style={styles.scrubberHitArea}
            >
              <View
                style={[
                  styles.scrubberTrack,
                  {
                    backgroundColor: colors.surfaceHigh,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <View
                  style={[
                    styles.scrubberFill,
                    {
                      width: progressPercent,
                      backgroundColor: colors.primaryOrange,
                      borderRadius: radius.full,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.scrubberThumb,
                    {
                      backgroundColor: colors.primaryText,
                      borderColor: colors.primaryOrange,
                      borderRadius: radius.full,
                    },
                  ]}
                />
              </View>
            </Pressable>

            <View style={styles.timeRow}>
              <Text style={typography.monoSm}>
                {formatSeconds(elapsedSeconds)}
              </Text>
              <Text style={typography.monoSm}>{durationLabel}</Text>
            </View>
          </View>

          {/* Playback Controls */}
          <View style={styles.controlsRow}>
            <Pressable
              onPress={toggleShuffle}
              accessibilityRole="button"
              accessibilityLabel={isShuffle ? 'Shuffle on' : 'Shuffle off'}
              style={({ pressed }) => [
                styles.smallControlBtn,
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons
                name="shuffle"
                size={22}
                color={isShuffle ? colors.primaryOrange : colors.secondaryText}
              />
            </Pressable>

            <Pressable
              onPress={playPrevious}
              accessibilityRole="button"
              accessibilityLabel="Previous track"
              style={({ pressed }) => [
                styles.skipControlBtn,
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons
                name="skip-previous"
                size={34}
                color={colors.primaryText}
              />
            </Pressable>

            <Pressable
              onPress={togglePlayPause}
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
              style={({ pressed }) => [
                styles.playPauseBtn,
                {
                  backgroundColor: colors.primaryOrange,
                  borderRadius: radius.full,
                },
                pressed && { backgroundColor: colors.secondaryOrange },
              ]}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <MaterialIcons
                  name={playbackError ? 'refresh' : isPlaying ? 'pause' : 'play-arrow'}
                  size={34}
                  color={colors.onPrimary}
                />
              )}
            </Pressable>

            <Pressable
              onPress={playNext}
              accessibilityRole="button"
              accessibilityLabel="Next track"
              style={({ pressed }) => [
                styles.skipControlBtn,
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons
                name="skip-next"
                size={34}
                color={colors.primaryText}
              />
            </Pressable>

            <Pressable
              onPress={cycleRepeat}
              accessibilityRole="button"
              accessibilityLabel={`Repeat mode ${repeatMode}`}
              style={({ pressed }) => [
                styles.smallControlBtn,
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons
                name={repeatIconName}
                size={22}
                color={repeatActive ? colors.primaryOrange : colors.secondaryText}
              />
            </Pressable>
          </View>
        </View>

        {/* Bottom Shortcuts: Provider Source & Queue */}
        <View style={[styles.footer, { paddingTop: spacing.sm }]}>
          <Pressable
            onPress={() =>
              navigation.navigate('ArtistProfile', {
                artistName: currentTrack.artist,
                artistId: currentTrack.artistId ?? undefined,
              })
            }
            accessibilityRole="button"
            accessibilityLabel={`View artist ${currentTrack.artist}`}
            style={({ pressed }) => [
              styles.footerPill,
              {
                backgroundColor: colors.elevatedSurface,
                borderColor: colors.border,
                borderRadius: radius.full,
                gap: spacing.xs,
              },
              pressed && styles.pressed,
            ]}
          >
            <MaterialIcons
              name="person"
              size={16}
              color={colors.primaryOrange}
            />
            <Text style={[typography.labelSm, { color: colors.primaryText }]}>
              Artist
            </Text>
          </Pressable>

          <Text style={[typography.monoSm, { color: colors.secondaryText }]}>
            {providerBadge}
          </Text>

          <Pressable
            onPress={() => navigation.navigate('Queue')}
            accessibilityRole="button"
            accessibilityLabel="Open queue"
            style={({ pressed }) => [
              styles.footerPill,
              {
                backgroundColor: colors.elevatedSurface,
                borderColor: colors.border,
                borderRadius: radius.full,
                gap: spacing.xs,
              },
              pressed && styles.pressed,
            ]}
          >
            <MaterialIcons
              name="queue-music"
              size={16}
              color={colors.primaryOrange}
            />
            <Text style={[typography.labelSm, { color: colors.primaryText }]}>
              Queue
            </Text>
          </Pressable>
        </View>

        {/* Track Options Modal */}
        <Modal
          visible={showActionsModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowActionsModal(false)}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowActionsModal(false)}
          >
            <View
              style={[
                styles.actionsSheet,
                {
                  backgroundColor: colors.elevatedSurface,
                  borderColor: colors.border,
                  borderRadius: radius.lg,
                  padding: spacing.lg,
                  gap: spacing.sm,
                },
              ]}
            >
              <Text style={typography.titleMd} numberOfLines={1}>
                {currentTrack.title}
              </Text>
              <Text style={typography.bodySm} numberOfLines={1}>
                {currentTrack.artist} · {providerBadge}
              </Text>

              <Pressable
                onPress={() => {
                  setShowActionsModal(false);
                  void toggleFavorite(currentTrack);
                }}
                style={({ pressed }) => [
                  styles.sheetRow,
                  { paddingVertical: spacing.sm, gap: spacing.md },
                  pressed && styles.pressed,
                ]}
              >
                <MaterialIcons
                  name={isCurrentFavorite ? 'favorite' : 'favorite-border'}
                  size={20}
                  color={colors.primaryOrange}
                />
                <Text style={typography.body}>
                  {isCurrentFavorite ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setShowActionsModal(false);
                  navigation.navigate('ArtistProfile', {
                    artistName: currentTrack.artist,
                    artistId: currentTrack.artistId ?? undefined,
                  });
                }}
                style={({ pressed }) => [
                  styles.sheetRow,
                  { paddingVertical: spacing.sm, gap: spacing.md },
                  pressed && styles.pressed,
                ]}
              >
                <MaterialIcons
                  name="person"
                  size={20}
                  color={colors.primaryText}
                />
                <Text style={typography.body}>View Artist</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setShowActionsModal(false);
                  navigation.navigate('Queue');
                }}
                style={({ pressed }) => [
                  styles.sheetRow,
                  { paddingVertical: spacing.sm, gap: spacing.md },
                  pressed && styles.pressed,
                ]}
              >
                <MaterialIcons
                  name="queue-music"
                  size={20}
                  color={colors.primaryText}
                />
                <Text style={typography.body}>Open Queue</Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientRoot: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topIconBtn: {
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
  eyebrow: {
    textTransform: 'uppercase',
  },
  mainContent: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 12,
  },
  artworkWrapper: {
    width: '100%',
    aspectRatio: 1,
    maxHeight: 340,
    alignSelf: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  artworkImage: {
    width: '100%',
    height: '100%',
  },
  artworkPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaText: {
    flex: 1,
    minWidth: 0,
  },
  playbackStatus: {
    textAlign: 'center',
  },
  playbackErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  playbackErrorText: {
    flex: 1,
    textAlign: 'center',
  },
  retryButton: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  favButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrubberHitArea: {
    paddingVertical: 8,
    justifyContent: 'center',
  },
  scrubberTrack: {
    width: '100%',
    height: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  scrubberFill: {
    height: '100%',
  },
  scrubberThumb: {
    width: 14,
    height: 14,
    borderWidth: 2,
    marginLeft: -7,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  smallControlBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipControlBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPauseBtn: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  actionsSheet: {
    borderWidth: 1,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
