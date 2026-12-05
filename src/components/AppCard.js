import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Reusable surface container with consistent background, radius, padding, and optional border.
 */
export function AppCard({ children, bordered = false, elevated = false, style }) {
  const { colors, radius, spacing } = useTheme();

  const cardStyle = useMemo(
    () => [
      styles.base,
      {
        backgroundColor: elevated ? colors.elevatedSurface : colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
      },
      bordered && {
        borderWidth: 1,
        borderColor: colors.border,
      },
      style,
    ],
    [bordered, colors.border, colors.elevatedSurface, colors.surface, elevated, radius.lg, spacing.lg, style]
  );

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    width: '100%',
  },
});
