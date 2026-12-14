import { Image, Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';

/**
 * Circular artist avatar card for horizontal artist lists.
 */
export function ArtistAvatarCard({ name, avatarUrl, onPress }) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={name}
      style={({ pressed }) => [
        styles.card,
        { gap: spacing.sm },
        pressed && styles.pressed,
      ]}
    >
      <Image
        source={typeof avatarUrl === 'string' ? { uri: avatarUrl } : avatarUrl}
        style={[
          styles.avatar,
          {
            borderRadius: radius.full,
            borderColor: colors.border,
            backgroundColor: colors.elevatedSurface,
          },
        ]}
        resizeMode="cover"
      />
      <Text
        style={[
          typography.bodySm,
          styles.name,
          { color: colors.primaryText, fontWeight: '600' },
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
    width: 96,
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderWidth: 1,
  },
  name: {
    textAlign: 'center',
    width: '100%',
  },
  pressed: {
    opacity: 0.85,
  },
});
