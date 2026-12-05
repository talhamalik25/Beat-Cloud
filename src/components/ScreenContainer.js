import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

const DEFAULT_EDGES = ['top', 'right', 'bottom', 'left'];

/**
 * Reusable screen wrapper providing consistent dark background,
 * safe area insets across iOS/Android, and standard horizontal padding.
 */
export function ScreenContainer({
  children,
  edges = DEFAULT_EDGES,
  padded = true,
  style,
}) {
  const { colors, spacing } = useTheme();

  const containerStyle = useMemo(
    () => [
      styles.base,
      {
        backgroundColor: colors.background,
        paddingHorizontal: padded ? spacing.lg : 0,
      },
      style,
    ],
    [colors.background, padded, spacing.lg, style]
  );

  return (
    <SafeAreaView edges={edges} style={containerStyle}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
  },
});
