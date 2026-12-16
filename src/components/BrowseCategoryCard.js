import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';

/**
 * Genre browse card with cover artwork, horizontal dark gradient overlay,
 * and top-left genre label.
 */
export function BrowseCategoryCard({ name, artworkUrl, active = false, onPress }) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`Browse ${name}`}
      style={({ pressed }) => [
        styles.card,
        {
          borderRadius: radius.md,
          borderColor: active ? colors.primaryOrange : colors.border,
          backgroundColor: colors.elevatedSurface,
        },
        pressed && styles.pressed,
      ]}
    >
      {artworkUrl ? (
        <Image
          source={typeof artworkUrl === 'string' ? { uri: artworkUrl } : artworkUrl}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
        />
      ) : null}
      <LinearGradient
        colors={[colors.background, 'rgba(10, 10, 10, 0.75)', 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFillObject}
      />
      <Text
        style={[
          typography.sectionHeading,
          styles.label,
          {
            top: spacing.md,
            left: spacing.md,
            color: active ? colors.primaryOrange : colors.primaryText,
          },
        ]}
        numberOfLines={1}
      >
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    height: 96,
    borderWidth: 1,
    overflow: 'hidden',
  },
  label: {
    position: 'absolute',
  },
  pressed: {
    opacity: 0.88,
  },
});
