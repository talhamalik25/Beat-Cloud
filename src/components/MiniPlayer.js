import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Persistent mini-player bar sitting above the bottom navigation tabs.
 * Purely UI-only in Phase 3 (no audio playback).
 */
export function MiniPlayer({ track }) {
  const { colors, radius, spacing, typography } = useTheme();
  const [liked, setLiked] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);

  if (!track) {
    return null;
  }

  const progressWidth = `${Math.round((track.progress ?? 0.6) * 100)}%`;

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
        <Image
          source={
            typeof track.artworkUrl === 'string'
              ? { uri: track.artworkUrl }
              : track.artworkUrl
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
            {track.title}
          </Text>
          <Text style={typography.bodySm} numberOfLines={1}>
            {track.artist}
          </Text>
        </View>
        <Pressable
          onPress={() => setLiked((prev) => !prev)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={liked ? 'Remove from liked songs' : 'Add to liked songs'}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <MaterialIcons
            name={liked ? 'favorite' : 'favorite-border'}
            size={20}
            color={liked ? colors.primaryOrange : colors.secondaryText}
          />
        </Pressable>
        <Pressable
          onPress={() => setIsPlaying((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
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
