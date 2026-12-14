import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AuthScreen, OnboardingScreen, SplashScreen } from '../screens';
import { useTheme } from '../theme';
import { MainTabNavigator } from './MainTabNavigator';

const ONBOARDING_STORAGE_KEY = 'beatcloud_onboarding_done';
const AuthFlowContext = createContext({ logout: () => {} });

export function useAuthFlow() {
  return useContext(AuthFlowContext);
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
 * and Splash -> Onboarding -> Auth -> MainTabNavigator flow.
 */
export function RootNavigator() {
  const { colors } = useTheme();
  const [flowStep, setFlowStep] = useState('splash'); // 'splash' | 'onboarding' | 'auth' | 'app'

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
    setFlowStep(getOnboardingCompleted() ? 'auth' : 'onboarding');
  }, []);

  const handleOnboardingComplete = useCallback(() => {
    setOnboardingCompleted();
    setFlowStep('auth');
  }, []);

  const handleAuthenticated = useCallback(() => {
    setFlowStep('app');
  }, []);

  const logout = useCallback(() => {
    setFlowStep('auth');
  }, []);

  const authFlowValue = useMemo(() => ({ logout }), [logout]);

  if (flowStep === 'splash') {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

  if (flowStep === 'onboarding') {
    return <OnboardingScreen onComplete={handleOnboardingComplete} />;
  }

  if (flowStep === 'auth') {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <AuthFlowContext.Provider value={authFlowValue}>
      <NavigationContainer theme={navigationTheme}>
        <MainTabNavigator />
      </NavigationContainer>
    </AuthFlowContext.Provider>
  );
}
