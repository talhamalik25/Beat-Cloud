import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Elevated album card for horizontal carousels (Trending Albums).
 */
export function AlbumCard({ title, subtitle, artworkUrl, onPress }) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.elevatedSurface,
          borderColor: colors.border,
          borderRadius: radius.md,
          gap: spacing.sm,
        },
        pressed && styles.pressed,
      ]}
    >
      <Image
        source={typeof artworkUrl === 'string' ? { uri: artworkUrl } : artworkUrl}
        style={[
          styles.artwork,
          {
            borderRadius: radius.thumb,
            backgroundColor: colors.surface,
          },
        ]}
        resizeMode="cover"
      />
      <View style={[styles.meta, { gap: spacing.xs }]}>
        <Text style={typography.titleMd} numberOfLines={1}>
          {title}
        </Text>
        <Text style={typography.bodySm} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 144,
    padding: 10,
    borderWidth: 1,
  },
  artwork: {
    width: '100%',
    aspectRatio: 1,
  },
  meta: {
    minWidth: 0,
  },
  pressed: {
    opacity: 0.85,
  },
});
