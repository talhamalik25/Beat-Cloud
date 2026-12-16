import { MaterialIcons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Recent search row with circular artist avatar or rounded album/song artwork,
 * title, subtitle, and individual remove action.
 */
export function RecentSearchItem({ item, onPress, onRemove }) {
  const { colors, radius, spacing, typography } = useTheme();
  const isArtist = item.type === 'artist';

  return (
    <View style={[styles.row, { gap: spacing.md }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${item.subtitle}`}
        style={({ pressed }) => [
          styles.mainPressable,
          {
            borderRadius: radius.md,
            paddingVertical: spacing.sm,
            gap: spacing.md,
          },
          pressed && styles.pressed,
        ]}
      >
        {item.artworkUrl ? (
          <Image
            source={
              typeof item.artworkUrl === 'string'
                ? { uri: item.artworkUrl }
                : item.artworkUrl
            }
            style={[
              styles.artwork,
              {
                borderRadius: isArtist ? radius.full : radius.thumb,
                backgroundColor: colors.elevatedSurface,
              },
            ]}
            resizeMode="cover"
          />
        ) : (
          <View
            style={[
              styles.artwork,
              styles.searchIcon,
              {
                borderRadius: radius.full,
                backgroundColor: colors.elevatedSurface,
              },
            ]}
          >
            <MaterialIcons name="history" size={20} color={colors.secondaryText} />
          </View>
        )}
        <View style={styles.meta}>
          <Text style={typography.titleMd} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={typography.bodySm} numberOfLines={1}>
            {item.subtitle}
          </Text>
        </View>
      </Pressable>

      <Pressable
        onPress={onRemove}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item.title} from recent searches`}
        style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
      >
        <MaterialIcons name="close" size={18} color={colors.secondaryText} />
      </Pressable>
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
    width: 44,
    height: 44,
  },
  searchIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  removeButton: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
