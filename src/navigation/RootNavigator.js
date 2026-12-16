import {
  DarkTheme,
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NavigationDrawer } from '../components/NavigationDrawer';
import {
  AuthScreen,
  OnboardingScreen,
  PasswordRecoveryScreen,
  SplashScreen,
} from '../screens';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme';
import { NavigationDrawerProvider, useNavigationDrawer } from './DrawerContext';
import { MainTabNavigator } from './MainTabNavigator';

const ONBOARDING_STORAGE_KEY = 'beatcloud_onboarding_done';
const AuthFlowContext = createContext({ logout: () => {} });

const navigationRef = createNavigationContainerRef();

export function useAuthFlow() {
  return useContext(AuthFlowContext);
}

function getActiveRoute(state) {
  if (!state) {
    return { name: 'Home', params: undefined };
  }
  const route = state.routes[state.index];
  if (route.state) {
    return getActiveRoute(route.state);
  }
  return { name: route.name, params: route.params };
}

function AuthenticatedApp({ navigationTheme }) {
  const { setActiveRoute } = useNavigationDrawer();

  const syncActiveRoute = useCallback(
    (state) => {
      setActiveRoute(getActiveRoute(state));
    },
    [setActiveRoute]
  );

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navigationTheme}
      onReady={() => {
        syncActiveRoute(navigationRef.getRootState());
      }}
      onStateChange={syncActiveRoute}
    >
      <View style={styles.shell}>
        <MainTabNavigator />
        <NavigationDrawer navigationRef={navigationRef} />
      </View>
    </NavigationContainer>
  );
}

function getOnboardingCompleted() {
  try {
    return globalThis?.localStorage?.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function setOnboardingCompleted() {
  try {
    globalThis?.localStorage?.setItem(ONBOARDING_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}

/**
 * Root navigation container configured with the dark BeatCloud theme
 * and Splash -> Onboarding -> Supabase Auth -> MainTabNavigator flow.
 */
export function RootNavigator() {
  const { colors } = useTheme();
  const {
    isPasswordRecovery,
    session,
    isLoading: isAuthLoading,
    signOut,
  } = useAuth();
  const [flowStep, setFlowStep] = useState('splash'); // 'splash' | 'onboarding' | 'main'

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

  const handleSplashFinish = useCallback(() => {
    setFlowStep(getOnboardingCompleted() ? 'main' : 'onboarding');
  }, []);

  const handleOnboardingComplete = useCallback(() => {
    setOnboardingCompleted();
    setFlowStep('main');
  }, []);

  const logout = useCallback(async () => {
    await signOut();
    setFlowStep('main');
  }, [signOut]);

  const authFlowValue = useMemo(() => ({ logout }), [logout]);

  if (isPasswordRecovery) {
    return <PasswordRecoveryScreen />;
  }

  if (flowStep === 'splash') {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

  if (flowStep === 'onboarding') {
    return <OnboardingScreen onComplete={handleOnboardingComplete} />;
  }

  if (isAuthLoading) {
    return <SplashScreen onFinish={() => {}} />;
  }

  return (
    <AuthFlowContext.Provider value={authFlowValue}>
      {session ? (
        <NavigationDrawerProvider>
          <AuthenticatedApp navigationTheme={navigationTheme} />
        </NavigationDrawerProvider>
      ) : (
        <AuthScreen />
      )}
    </AuthFlowContext.Provider>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
  },
});
