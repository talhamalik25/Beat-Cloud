import { MaterialIcons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Search result row supporting songs, artists, and albums with artwork,
 * metadata, and a Play pill or chevron navigation indicator.
 */
export function SearchResultRow({
  item,
  isSelected = false,
  isSaved = false,
  onPress,
  onSave,
}) {
  const { colors, radius, spacing, typography } = useTheme();
  const isSong = item.type === 'song';
  const isArtist = item.type === 'artist';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${item.subtitle}`}
      style={({ pressed }) => [
        styles.container,
        {
          borderRadius: radius.md,
          padding: 10,
          gap: spacing.md,
          backgroundColor: isSong || isSelected ? colors.elevatedSurface : colors.surface,
          borderColor: isSelected ? colors.primaryOrange : colors.border,
        },
        pressed && styles.pressed,
      ]}
    >
      <Image
        source={
          typeof item.artworkUrl === 'string'
            ? { uri: item.artworkUrl }
            : item.artworkUrl
        }
        style={[
          styles.artwork,
          {
            borderRadius: isArtist ? radius.full : radius.thumb,
            backgroundColor: colors.surfaceHigh,
          },
        ]}
        resizeMode="cover"
      />
      <View style={styles.meta}>
        <Text
          style={[
            typography.titleMd,
            isSelected && { color: colors.primaryOrange },
          ]}
          numberOfLines={1}
        >
          {item.title}
        </Text>
        <Text style={typography.bodySm} numberOfLines={1}>
          {item.subtitle}
        </Text>
      </View>

      {isSong ? (
        <View
          style={[
            styles.playPill,
            {
              backgroundColor: colors.primaryOrange,
              borderRadius: radius.full,
            },
          ]}
        >
          <Text style={[typography.labelSm, { color: colors.onPrimary }]}>
            {isSelected ? 'Selected' : 'Play'}
          </Text>
        </View>
      ) : item.type === 'album' && onSave ? (
        <Pressable
          onPress={(event) => {
            event.stopPropagation?.();
            onSave();
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? `Remove ${item.title} from library` : `Save ${item.title} to library`}
          style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}
        >
          <MaterialIcons
            name={isSaved ? 'bookmark' : 'bookmark-border'}
            size={20}
            color={isSaved ? colors.primaryOrange : colors.secondaryText}
          />
        </Pressable>
      ) : (
        <MaterialIcons
          name="chevron-right"
          size={20}
          color={colors.secondaryText}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  artwork: {
    width: 48,
    height: 48,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  playPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    padding: 4,
  },
  pressed: {
    opacity: 0.85,
  },
});
