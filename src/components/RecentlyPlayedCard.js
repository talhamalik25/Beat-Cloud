import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Compact horizontal tile used in the 2x2 Recently Played grid.
 */
export function RecentlyPlayedCard({ title, subtitle, artworkUrl, onPress }) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: pressed ? colors.elevatedSurface : colors.surface,
          borderColor: colors.border,
          borderRadius: radius.md,
          padding: spacing.sm,
          gap: spacing.sm,
        },
      ]}
    >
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
      <View style={styles.textContainer}>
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
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minWidth: 0,
  },
  artwork: {
    width: 48,
    height: 48,
  },
  textContainer: {
    flex: 1,
    minWidth: 0,
  },
});
