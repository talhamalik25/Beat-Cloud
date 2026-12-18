import { MaterialIcons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Song list item with artwork, title, artist, tabular duration, and active/more indicator.
 */
export function SongRow({
  title,
  artist,
  duration,
  artworkUrl,
  isPlaying = false,
  onPress,
  onMorePress,
}) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <View
      style={[
        styles.row,
        {
          borderRadius: radius.md,
          padding: spacing.sm,
          gap: spacing.md,
          backgroundColor: isPlaying ? colors.surface : 'transparent',
          borderColor: isPlaying ? colors.border : 'transparent',
          borderWidth: isPlaying ? 1 : 0,
        },
      ]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${title} by ${artist}, ${duration}`}
        style={({ pressed }) => [
          styles.mainPressable,
          { gap: spacing.md },
          pressed && styles.pressed,
        ]}
      >
        {artworkUrl ? (
          <Image
            source={typeof artworkUrl === 'string' ? { uri: artworkUrl } : artworkUrl}
            style={[
              styles.artwork,
              {
                borderRadius: radius.thumb,
                backgroundColor: colors.elevatedSurface,
              },
            ]}
            resizeMode="cover"
          />
        ) : (
          <View
            style={[
              styles.artwork,
              styles.artworkPlaceholder,
              {
                borderRadius: radius.thumb,
                backgroundColor: colors.elevatedSurface,
              },
            ]}
          >
            <MaterialIcons
              name="music-note"
              size={20}
              color={colors.secondaryText}
            />
          </View>
        )}
        <View style={styles.meta}>
          <Text
            style={[
              typography.titleMd,
              { color: isPlaying ? colors.primaryOrange : colors.primaryText },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
          <Text style={typography.bodySm} numberOfLines={1}>
            {artist}
          </Text>
        </View>
        <Text style={typography.monoSm}>{duration}</Text>
      </Pressable>

      {isPlaying ? (
        <MaterialIcons
          name="equalizer"
          size={20}
          color={colors.primaryOrange}
          accessibilityLabel="Now playing"
        />
      ) : (
        <Pressable
          onPress={onMorePress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`More options for ${title}`}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <MaterialIcons name="more-vert" size={20} color={colors.secondaryText} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mainPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  artwork: {
    width: 48,
    height: 48,
  },
  artworkPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  pressed: {
    opacity: 0.75,
  },
});
