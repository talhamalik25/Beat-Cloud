import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';

/**
 * Reusable action button supporting primary/secondary variants, disabled, and loading states.
 */
export function AppButton({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
  accessibilityLabel,
}) {
  const { colors, radius, spacing, typography } = useTheme();
  const isDisabled = disabled || loading;

  const variantStyles = useMemo(() => {
    const isSecondary = variant === 'secondary';
    return {
      container: {
        backgroundColor: isSecondary ? colors.elevatedSurface : colors.primaryOrange,
        borderColor: isSecondary ? colors.border : colors.primaryOrange,
        borderRadius: radius.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
      },
      pressed: {
        backgroundColor: isSecondary ? colors.surface : colors.secondaryOrange,
        borderColor: isSecondary ? colors.border : colors.secondaryOrange,
      },
    };
  }, [colors, radius.md, spacing.md, spacing.xl, variant]);

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        variantStyles.container,
        pressed && !isDisabled && variantStyles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.primaryText} />
      ) : (
        <Text style={[typography.button, styles.label, textStyle]} numberOfLines={1}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  label: {
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.45,
  },
});
