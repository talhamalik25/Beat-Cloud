import { StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];

/**
 * Placeholder Profile tab screen for Phase 3 navigation wiring.
 */
export function ProfileScreen() {
  const { spacing, typography } = useTheme();

  return (
    <ScreenContainer edges={TOP_EDGES}>
      <View style={[styles.container, { gap: spacing.sm }]}>
        <Text style={typography.headlineLgMobile}>Profile</Text>
        <Text style={typography.secondary}>
          Profile & Settings screen will be implemented in the next phase.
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
