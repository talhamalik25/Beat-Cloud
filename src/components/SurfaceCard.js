import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Reusable elevated surface container styled with the secondary background token.
 */
export function SurfaceCard({ children, style }) {
  const { colors, radius, spacing } = useTheme();

  const cardStyle = useMemo(
    () => [
      styles.base,
      {
        backgroundColor: colors.secondaryBackground,
        borderRadius: radius.lg,
        padding: spacing.lg,
      },
      style,
    ],
    [colors.secondaryBackground, radius.lg, spacing.lg, style]
  );

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    width: '100%',
  },
});
