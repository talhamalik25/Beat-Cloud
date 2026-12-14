import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Highlighted Liked Songs card matching the Stitch 6._library design.
 */
export function LikedSongsCard({ title, subtitle, onPress }) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      style={({ pressed }) => [
        styles.card,
        {
          padding: spacing.md,
          gap: spacing.md,
          borderRadius: radius.lg,
          backgroundColor: colors.elevatedSurface,
          borderColor: pressed ? colors.primaryOrange : colors.border,
        },
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.iconBox,
          {
            borderRadius: radius.md,
            backgroundColor: colors.primaryContainer,
            borderColor: colors.border,
          },
        ]}
      >
        <MaterialIcons name="favorite" size={24} color={colors.primaryOrange} />
      </View>

      <View style={styles.meta}>
        <Text style={[typography.sectionHeading, styles.title]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={typography.bodySm} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      <MaterialIcons name="chevron-right" size={22} color={colors.primaryOrange} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.9,
  },
});
