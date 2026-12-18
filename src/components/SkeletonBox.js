import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { useTheme } from '../theme';

/**
 * Lightweight pulsing skeleton placeholder for loading states.
 */
export function SkeletonBox({
  width = '100%',
  height = 16,
  borderRadius,
  style,
}) {
  const { colors, radius } = useTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.85,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: borderRadius ?? radius.sm,
          backgroundColor: colors.elevatedSurface,
          opacity,
        },
        style,
      ]}
    />
  );
}
