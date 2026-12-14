import { StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];

/**
 * Placeholder Library tab screen for Phase 3 navigation wiring.
 */
export function LibraryScreen() {
  const { spacing, typography } = useTheme();

  return (
    <ScreenContainer edges={TOP_EDGES}>
      <View style={[styles.container, { gap: spacing.sm }]}>
        <Text style={typography.headlineLgMobile}>Library</Text>
        <Text style={typography.secondary}>
          Library screen will be implemented in the next phase.
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
