import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { useMemo } from 'react';
import { useTheme } from '../theme';
import { MainTabNavigator } from './MainTabNavigator';

/**
 * Root navigation container configured with the dark BeatCloud theme.
 */
export function RootNavigator() {
  const { colors } = useTheme();

  const navigationTheme = useMemo(
    () => ({
      ...DarkTheme,
      colors: {
        ...DarkTheme.colors,
        primary: colors.primaryOrange,
        background: colors.background,
        card: colors.surface,
        text: colors.primaryText,
        border: colors.border,
        notification: colors.primaryOrange,
      },
    }),
    [colors]
  );

  return (
    <NavigationContainer theme={navigationTheme}>
      <MainTabNavigator />
    </NavigationContainer>
  );
}
