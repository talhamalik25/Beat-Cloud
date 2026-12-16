import { MaterialIcons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { usePlayer } from '../context/PlayerContext';
import { useTheme } from '../theme';

/**
 * Persistent mini-player bar sitting above the bottom navigation tabs.
 * Connected to PlayerContext and opens FullPlayer when tapped.
 */
export function MiniPlayer({ track, onPress }) {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    currentTrack,
    isPlaying,
    isLoading,
    playbackError,
    progress,
    isCurrentFavorite,
    togglePlayPause,
    toggleFavorite,
  } = usePlayer();

  const activeTrack = currentTrack ?? track;

  if (!activeTrack) {
    return null;
  }

  const progressWidth = `${Math.round((progress ?? 0.6) * 100)}%`;

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.elevatedSurface,
            borderColor: colors.border,
            borderRadius: radius.md,
            padding: spacing.sm,
            gap: spacing.md,
          },
        ]}
      >
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Open player for ${activeTrack.title} by ${activeTrack.artist}`}
          style={({ pressed }) => [
            styles.trackTrigger,
            { gap: spacing.md },
            pressed && styles.pressed,
          ]}
        >
          <Image
            source={
              typeof activeTrack.artworkUrl === 'string'
                ? { uri: activeTrack.artworkUrl }
                : activeTrack.artworkUrl
            }
            style={[
              styles.artwork,
              {
                borderRadius: radius.thumb,
                backgroundColor: colors.surface,
              },
            ]}
            resizeMode="cover"
          />
          <View style={styles.meta}>
            <Text style={typography.titleMd} numberOfLines={1}>
              {activeTrack.title}
            </Text>
            <Text style={typography.bodySm} numberOfLines={1}>
              {activeTrack.artist}
            </Text>
          </View>
        </Pressable>
        <Pressable
          onPress={() => toggleFavorite(activeTrack)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={
            isCurrentFavorite ? 'Remove from liked songs' : 'Add to liked songs'
          }
          style={({ pressed }) => pressed && styles.pressed}
        >
          <MaterialIcons
            name={isCurrentFavorite ? 'favorite' : 'favorite-border'}
            size={20}
            color={isCurrentFavorite ? colors.primaryOrange : colors.secondaryText}
          />
        </Pressable>
        <Pressable
          onPress={togglePlayPause}
          accessibilityRole="button"
          accessibilityLabel={
            playbackError
              ? 'Retry playback'
              : isLoading
                ? 'Loading audio'
                : isPlaying
                  ? 'Pause'
                  : 'Play'
          }
          style={({ pressed }) => [
            styles.playButton,
            {
              borderRadius: radius.full,
              backgroundColor: colors.primaryOrange,
            },
            pressed && styles.pressed,
          ]}
        >
          <MaterialIcons
            name={isPlaying ? 'pause' : 'play-arrow'}
            size={18}
            color={colors.onPrimary}
          />
        </Pressable>

        <View
          style={[
            styles.progressTrack,
            { backgroundColor: colors.surfaceHigh },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                width: progressWidth,
                backgroundColor: colors.primaryOrange,
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 4,
  },
  card: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  trackTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  artwork: {
    width: 40,
    height: 40,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  playButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  progressFill: {
    height: '100%',
  },
  pressed: {
    opacity: 0.8,
  },
});
