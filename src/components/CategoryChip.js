import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';

/**
 * Reusable filter chip matching the Stitch BeatCloud chip-filter spec.
 */
export function CategoryChip({ label, active = false, onPress }) {
  const { colors, radius, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.base,
        {
          borderRadius: radius.full,
          backgroundColor: active ? colors.primaryOrange : colors.elevatedSurface,
          borderColor: active ? colors.primaryOrange : colors.border,
          borderWidth: active ? 0 : 1,
        },
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          typography.labelSm,
          { color: active ? colors.onPrimary : colors.primaryText },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
});
