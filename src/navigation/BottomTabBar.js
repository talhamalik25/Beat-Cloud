import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MiniPlayer } from '../components';
import { MINI_PLAYER_TRACK } from '../data/homeData';
import { useTheme } from '../theme';

const TAB_ICONS = {
  Home: { active: 'home', inactive: 'home-outline' },
  Search: { active: 'search', inactive: 'search-outline' },
  Library: { active: 'library', inactive: 'library-outline' },
  Profile: { active: 'person', inactive: 'person-outline' },
};

const TAB_ROUTES = new Set(['Home', 'Search', 'Library', 'Profile']);
const FULLSCREEN_ROUTES = new Set(['FullPlayer', 'Queue']);

/**
 * Custom bottom chrome rendering the persistent MiniPlayer above the 4-tab bar,
 * respecting device bottom safe-area insets. Hidden on full-screen player/queue views.
 */
export function BottomTabBar({ state, descriptors, navigation }) {
  const { colors, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const activeRouteName = state.routes[state.index]?.name;

  if (FULLSCREEN_ROUTES.has(activeRouteName)) {
    return null;
  }

  const visibleRoutes = state.routes.filter((route) =>
    TAB_ROUTES.has(route.name)
  );

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <MiniPlayer
        track={MINI_PLAYER_TRACK}
        onPress={() => navigation.navigate('FullPlayer')}
      />

      <View style={styles.tabRow}>
        {visibleRoutes.map((route) => {
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel ?? options.title ?? route.name;
          const isFocused =
            activeRouteName === route.name ||
            (activeRouteName === 'PlaylistDetails' && route.name === 'Library') ||
            ((activeRouteName === 'ArtistProfile' ||
              activeRouteName === 'GlobalRankings') &&
              route.name === 'Home');

          const iconConfig = TAB_ICONS[route.name] ?? {
            active: 'ellipse',
            inactive: 'ellipse-outline',
          };
          const iconName = isFocused ? iconConfig.active : iconConfig.inactive;
          const tintColor = isFocused ? colors.primaryOrange : colors.secondaryText;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.tabItem,
                { gap: spacing.xs },
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name={iconName} size={22} color={tintColor} />
              <Text style={[typography.labelSm, { color: tintColor }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
  },
  tabRow: {
    flexDirection: 'row',
    height: 64,
    alignItems: 'center',
  },
  tabItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
