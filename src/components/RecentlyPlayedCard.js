import { MaterialIcons } from '@expo/vector-icons';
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
  artworkPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    minWidth: 0,
  },
});
