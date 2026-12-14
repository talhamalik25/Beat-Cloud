import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Reusable section header with a headline title and optional right action link.
 */
export function SectionHeader({ title, actionLabel, onActionPress }) {
  const { colors, typography } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={typography.headlineMd} numberOfLines={1}>
        {title}
      </Text>
      {actionLabel ? (
        <Pressable
          onPress={onActionPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Text style={[typography.labelSm, { color: colors.primaryOrange }]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pressed: {
    opacity: 0.75,
  },
});
