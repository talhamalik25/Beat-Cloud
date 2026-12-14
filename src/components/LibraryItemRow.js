import { MaterialIcons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Library list item for playlists, saved albums, and recently played entries.
 */
export function LibraryItemRow({
  title,
  subtitle,
  artworkUrl,
  isArtist = false,
  compact = false,
  showMore = false,
  onPress,
  onMorePress,
}) {
  const { colors, radius, spacing, typography } = useTheme();
  const artworkSize = compact ? 48 : 56;
  const artworkRadius = isArtist ? radius.full : radius.md;

  return (
    <View style={[styles.row, { gap: spacing.md }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${subtitle}`}
        style={({ pressed }) => [
          styles.mainPressable,
          {
            padding: spacing.sm,
            gap: spacing.md,
            borderRadius: radius.md,
          },
          pressed && { backgroundColor: colors.surface },
        ]}
      >
        <Image
          source={typeof artworkUrl === 'string' ? { uri: artworkUrl } : artworkUrl}
          style={{
            width: artworkSize,
            height: artworkSize,
            borderRadius: artworkRadius,
            backgroundColor: colors.elevatedSurface,
          }}
          resizeMode="cover"
        />
        <View style={styles.meta}>
          <Text style={typography.titleMd} numberOfLines={1}>
            {title}
          </Text>
          <Text style={typography.bodySm} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </Pressable>

      {showMore ? (
        <Pressable
          onPress={onMorePress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`More options for ${title}`}
          style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}
        >
          <MaterialIcons name="more-vert" size={20} color={colors.secondaryText} />
        </Pressable>
      ) : null}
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
  meta: {
    flex: 1,
    minWidth: 0,
  },
  moreButton: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
