import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Search input field with leading search icon, focus border highlight,
 * and trailing clear action when text is present.
 */
export function SearchBar({
  value,
  onChangeText,
  onClear,
  placeholder = 'Songs, artists, albums, or moods',
}) {
  const { colors, radius, spacing, typography } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.elevatedSurface,
          borderColor: isFocused ? colors.primaryOrange : colors.border,
          borderRadius: radius.md,
          paddingHorizontal: spacing.md,
          gap: spacing.sm,
        },
      ]}
    >
      <MaterialIcons
        name="search"
        size={20}
        color={isFocused ? colors.primaryOrange : colors.secondaryText}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.secondaryText}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="Search songs, artists, albums, or moods"
        style={[
          styles.input,
          {
            color: colors.primaryText,
            fontSize: typography.body.fontSize - 1,
          },
        ]}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={onClear}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={({ pressed }) => [styles.clearButton, pressed && styles.pressed]}
        >
          <MaterialIcons name="close" size={18} color={colors.secondaryText} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 48,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    minWidth: 0,
  },
  clearButton: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
