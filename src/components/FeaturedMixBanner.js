import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Featured 16:9 playlist banner with bottom gradient overlay and primary play button.
 */
export function FeaturedMixBanner({ eyebrow, title, subtitle, artworkUrl, onPress }) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title} ${subtitle}`}
      style={({ pressed }) => [
        styles.container,
        {
          borderRadius: radius.lg,
          borderColor: colors.border,
          backgroundColor: colors.surface,
        },
        pressed && styles.pressed,
      ]}
    >
      <Image
        source={typeof artworkUrl === 'string' ? { uri: artworkUrl } : artworkUrl}
        style={StyleSheet.absoluteFillObject}
        resizeMode="cover"
      />
      <LinearGradient
        colors={['transparent', 'rgba(10, 10, 10, 0.7)', colors.background]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={[styles.overlay, { padding: spacing.lg, gap: spacing.md }]}>
        <View style={[styles.meta, { gap: spacing.xs }]}>
          <Text
            style={[
              typography.labelSm,
              styles.eyebrow,
              { color: colors.primaryOrange },
            ]}
          >
            {eyebrow}
          </Text>
          <Text style={typography.headlineMd} numberOfLines={1}>
            {title}
          </Text>
          <Text style={typography.bodySm} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        <View
          style={[
            styles.playButton,
            {
              borderRadius: radius.full,
              backgroundColor: colors.primaryOrange,
            },
          ]}
        >
          <MaterialIcons name="play-arrow" size={24} color={colors.onPrimary} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  overlay: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    textTransform: 'uppercase',
  },
  playButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.92,
  },
});
