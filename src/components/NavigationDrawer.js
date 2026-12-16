import { MaterialIcons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { USER_SETTINGS_PROFILE } from '../data/phase7Data';
import { useNavigationDrawer } from '../navigation/DrawerContext';
import { useTheme } from '../theme';
import { AppIconButton } from './AppIconButton';

const APP_VERSION = '1.0.0';
const ENTER_MS = 240;
const EXIT_MS = 160;
const ENTER_EASING = Easing.bezier(0.2, 0, 0, 1);
const EXIT_EASING = Easing.bezier(0.3, 0, 1, 1);

const NAV_ITEMS = [
  { key: 'home', label: 'Home', icon: 'home', route: 'Home' },
  {
    key: 'search',
    label: 'Search & Explore',
    icon: 'search',
    route: 'Search',
  },
  {
    key: 'library',
    label: 'Your Library',
    icon: 'library-music',
    route: 'Library',
    params: { filter: 'All' },
  },
  {
    key: 'playlists',
    label: 'Playlists',
    icon: 'queue-music',
    route: 'Library',
    params: { filter: 'Playlists' },
  },
  {
    key: 'rankings',
    label: 'Global Rankings',
    icon: 'leaderboard',
    route: 'GlobalRankings',
  },
  { key: 'profile', label: 'Profile', icon: 'person', route: 'Profile' },
  { key: 'settings', label: 'Settings', icon: 'settings', route: 'Profile', params: { section: 'settings' } },
];

function isItemActive(item, activeRouteName, activeRouteParams) {
  if (item.key === 'playlists') {
    return (
      activeRouteName === 'Library' &&
      activeRouteParams?.filter === 'Playlists'
    );
  }

  if (item.key === 'library') {
    return (
      activeRouteName === 'Library' &&
      activeRouteParams?.filter !== 'Playlists'
    );
  }

  if (item.key === 'settings') {
    return false;
  }

  return item.route === activeRouteName;
}

function resolveAvatarSource(avatarUrl) {
  if (!avatarUrl) {
    return null;
  }
  return typeof avatarUrl === 'string' ? { uri: avatarUrl } : avatarUrl;
}

/**
 * Animated left navigation drawer overlay. Renders above tabs and the mini
 * player without replacing the existing tab navigator.
 */
export function NavigationDrawer({ navigationRef }) {
  const { colors, radius, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const {
    isOpen,
    closeDrawer,
    handleWebPopState,
    activeRouteName,
    activeRouteParams,
  } = useNavigationDrawer();

  const progress = useRef(new Animated.Value(0)).current;
  const [isBlocking, setIsBlocking] = useState(false);
  const drawerWidth = useMemo(
    () => Math.min(320, Math.max(268, Math.round(windowWidth * 0.82))),
    [windowWidth]
  );

  const animateTo = useCallback(
    (open) => {
      Animated.timing(progress, {
        toValue: open ? 1 : 0,
        duration: open ? ENTER_MS : EXIT_MS,
        easing: open ? ENTER_EASING : EXIT_EASING,
        useNativeDriver: true,
      }).start();
    },
    [progress]
  );

  useEffect(() => {
    if (isOpen) {
      setIsBlocking(true);
      animateTo(true);
      return undefined;
    }

    animateTo(false);
    const timeoutId = setTimeout(() => setIsBlocking(false), EXIT_MS);
    return () => clearTimeout(timeoutId);
  }, [animateTo, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        closeDrawer();
        return true;
      }
    );

    return () => subscription.remove();
  }, [closeDrawer, isOpen]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !isOpen) {
      return undefined;
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeDrawer();
      }
    };
    const onPopState = () => {
      handleWebPopState?.();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', onPopState);
    };
  }, [closeDrawer, handleWebPopState, isOpen]);

  const navigateTo = useCallback(
    (route, params) => {
      closeDrawer();
      if (!navigationRef?.isReady?.()) {
        return;
      }
      if (params) {
        navigationRef.navigate(route, params);
        return;
      }
      navigationRef.navigate(route);
    },
    [closeDrawer, navigationRef]
  );

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-drawerWidth, 0],
  });
  const overlayOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.64],
  });

  const avatarSource = resolveAvatarSource(USER_SETTINGS_PROFILE.avatarUrl);

  return (
    <View
      pointerEvents={isBlocking ? 'auto' : 'none'}
      style={styles.layer}
      accessibilityViewIsModal={isOpen}
    >
      <Animated.View
        style={[styles.overlay, { opacity: overlayOpacity }]}
      >
        <Pressable
          onPress={closeDrawer}
          accessibilityRole="button"
          accessibilityLabel="Close navigation menu"
          style={styles.overlayHit}
        />
      </Animated.View>

      <Animated.View
        accessibilityRole="menu"
        accessibilityLabel="Navigation menu"
        style={[
          styles.panel,
          {
            width: drawerWidth,
            backgroundColor: colors.background,
            borderRightColor: colors.border,
            paddingTop: insets.top + spacing.md,
            paddingBottom: insets.bottom + spacing.md,
            transform: [{ translateX }],
          },
        ]}
      >
        <View
          style={[
            styles.headerRow,
            { paddingHorizontal: spacing.lg, marginBottom: spacing.md },
          ]}
        >
          <Text style={[typography.labelSm, { color: colors.secondaryText }]}>
            MENU
          </Text>
          <AppIconButton
            size={36}
            accessibilityLabel="Close navigation menu"
            onPress={closeDrawer}
            icon={({ color }) => (
              <MaterialIcons name="close" size={18} color={color} />
            )}
          />
        </View>

        <Pressable
          onPress={() => navigateTo('Profile')}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          style={({ pressed }) => [
            styles.profileHeader,
            {
              marginHorizontal: spacing.lg,
              marginBottom: spacing.lg,
              padding: spacing.md,
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
              gap: spacing.md,
            },
            pressed && styles.pressed,
          ]}
        >
          {avatarSource ? (
            <Image
              source={avatarSource}
              style={[
                styles.avatar,
                {
                  borderRadius: radius.full,
                  borderColor: colors.primaryOrange,
                  backgroundColor: colors.elevatedSurface,
                },
              ]}
              resizeMode="cover"
            />
          ) : (
            <View
              style={[
                styles.avatar,
                styles.avatarFallback,
                {
                  borderRadius: radius.full,
                  borderColor: colors.primaryOrange,
                  backgroundColor: colors.elevatedSurface,
                },
              ]}
            >
              <MaterialIcons
                name="person"
                size={28}
                color={colors.secondaryText}
              />
            </View>
          )}
          <View style={styles.profileMeta}>
            <Text style={typography.titleMd} numberOfLines={1}>
              {USER_SETTINGS_PROFILE.name}
            </Text>
            <Text style={typography.bodySm} numberOfLines={1}>
              {USER_SETTINGS_PROFILE.email}
            </Text>
            <Text
              style={[typography.labelSm, { color: colors.primaryOrange }]}
              numberOfLines={1}
            >
              Demo account
            </Text>
          </View>
        </Pressable>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.navList,
            { paddingHorizontal: spacing.sm, gap: spacing.xs },
          ]}
        >
          {NAV_ITEMS.map((item) => {
            const active = isItemActive(
              item,
              activeRouteName,
              activeRouteParams
            );
            const tint = active
              ? colors.primaryOrange
              : colors.primaryText;

            return (
              <Pressable
                key={item.key}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: active }}
                accessibilityLabel={item.label}
                onPress={() => navigateTo(item.route, item.params)}
                style={({ pressed }) => [
                  styles.navItem,
                  {
                    borderRadius: radius.md,
                    paddingVertical: spacing.md,
                    paddingHorizontal: spacing.md,
                    gap: spacing.md,
                    backgroundColor: active
                      ? colors.elevatedSurface
                      : 'transparent',
                  },
                  pressed && styles.pressed,
                ]}
              >
                <MaterialIcons name={item.icon} size={22} color={tint} />
                <Text
                  style={[
                    typography.body,
                    { color: tint, flex: 1 },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              marginHorizontal: spacing.lg,
              marginTop: spacing.md,
              padding: spacing.md,
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
              gap: spacing.xs,
            },
          ]}
        >
          <Text style={typography.titleMd}>About BeatCloud</Text>
          <Text style={typography.bodySm}>
            Your Music. Your Mood. Your Cloud.
          </Text>
          <Text style={typography.bodySm}>Help &amp; Support</Text>
          <Text
            style={[
              typography.labelSm,
              { color: colors.secondaryText, marginTop: spacing.xs },
            ]}
          >
            Version {APP_VERSION}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 40,
    elevation: 40,
    overflow: 'hidden',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
  },
  overlayHit: {
    flex: 1,
  },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRightWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  avatar: {
    width: 56,
    height: 56,
    borderWidth: 1,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileMeta: {
    flex: 1,
    minWidth: 0,
  },
  navList: {
    flexGrow: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footer: {
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.85,
  },
});
