import { useMemo } from 'react';
import { Platform, StatusBar as NativeStatusBar, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Reusable full-screen container that applies the primary background color
 * and platform-appropriate top spacing.
 */
export function ScreenContainer({ children, style }) {
  const { colors, spacing } = useTheme();

  const containerStyle = useMemo(
    () => [
      styles.base,
      {
        backgroundColor: colors.primaryBackground,
        paddingTop: Platform.OS === 'android' ? (NativeStatusBar.currentHeight || 0) : spacing.lg,
        paddingHorizontal: spacing.lg,
      },
      style,
    ],
    [colors.primaryBackground, spacing.lg, style]
  );

  return <View style={containerStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
  },
});
