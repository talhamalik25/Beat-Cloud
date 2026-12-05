import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme';

/**
 * Reusable circular icon button supporting custom sizes, vector icons,
 * render functions, and active/inactive visual states.
 */
export function AppIconButton({
  icon,
  iconName,
  size = 44,
  iconSize,
  active = false,
  disabled = false,
  onPress,
  style,
  accessibilityLabel,
}) {
  const { colors, radius } = useTheme();
  const resolvedIconSize = iconSize ?? Math.round(size * 0.48);
  const iconColor = active ? colors.primaryOrange : colors.secondaryText;

  const dynamicStyle = useMemo(
    () => ({
      width: size,
      height: size,
      borderRadius: radius.full,
      backgroundColor: active ? colors.elevatedSurface : colors.surface,
      borderColor: active ? colors.primaryOrange : colors.border,
    }),
    [active, colors, radius.full, size]
  );

  const renderContent = () => {
    if (typeof icon === 'function') {
      return icon({ color: iconColor, size: resolvedIconSize });
    }
    if (icon) {
      return icon;
    }
    if (iconName) {
      return <Ionicons name={iconName} size={resolvedIconSize} color={iconColor} />;
    }
    return null;
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || iconName}
      accessibilityState={{ disabled, selected: active }}
      style={({ pressed }) => [
        styles.base,
        dynamicStyle,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {renderContent()}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.45,
  },
});
