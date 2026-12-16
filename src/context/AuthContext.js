import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

function getAuthParams(callbackUrl) {
  const parsedUrl = new URL(callbackUrl);
  const params = new URLSearchParams(parsedUrl.search);
  const hashParams = new URLSearchParams(parsedUrl.hash.replace(/^#/, ''));

  for (const [key, value] of hashParams.entries()) {
    if (!params.has(key)) {
      params.set(key, value);
    }
  }

  return params;
}

function getAuthRedirectUrl() {
  if (Platform.OS === 'web' && globalThis.location?.origin) {
    return `${globalThis.location.origin}/auth/callback`;
  }
  return 'beatcloud://auth/callback';
}

/**
 * Provides the current Supabase session and auth helpers to the app.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    let mounted = true;
    const processedUrls = new Set();

    const consumeAuthUrl = async (callbackUrl) => {
      if (!callbackUrl || processedUrls.has(callbackUrl)) return;
      processedUrls.add(callbackUrl);

      try {
        const params = getAuthParams(callbackUrl);
        const callbackError =
          params.get('error_description') ?? params.get('error');
        if (callbackError) {
          throw new Error(callbackError);
        }

        const type = params.get('type');
        const code = params.get('code');
        const tokenHash = params.get('token_hash');
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          setIsPasswordRecovery(type === 'recovery');
          setAuthError(null);
          return;
        }

        if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type,
          });
          if (error) throw error;
          setIsPasswordRecovery(type === 'recovery');
          setAuthError(null);
          return;
        }

        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) throw error;
          setIsPasswordRecovery(type === 'recovery');
          setAuthError(null);
        }
      } catch (error) {
        if (mounted) {
          setAuthError(error?.message ?? 'Could not complete the authentication link.');
        }
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (_event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      } else if (_event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
      }
      setIsLoading(false);
    });

    const urlSubscription = Linking.addEventListener('url', ({ url }) => {
      void consumeAuthUrl(url);
    });

    const appStateSubscription =
      Platform.OS === 'web'
        ? null
        : AppState.addEventListener('change', (state) => {
            if (state === 'active') {
              supabase.auth.startAutoRefresh();
            } else {
              supabase.auth.stopAutoRefresh();
            }
          });

    if (Platform.OS !== 'web') {
      supabase.auth.startAutoRefresh();
    }

    const initializeSession = async () => {
      try {
        const initialUrl =
          Platform.OS === 'web'
            ? globalThis.location?.href
            : await Linking.getInitialURL();
        await consumeAuthUrl(initialUrl);

        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (mounted) {
          setSession(data.session);
          setUser(data.session?.user ?? null);
        }
      } catch (error) {
        if (mounted) {
          setAuthError(error?.message ?? 'Could not restore the saved session.');
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    void initializeSession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
      urlSubscription.remove();
      appStateSubscription?.remove();
      if (Platform.OS !== 'web') {
        supabase.auth.stopAutoRefresh();
      }
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      throw error;
    }
    return data;
  }, []);

  const signUp = useCallback(async (email, password, displayName, username) => {
    setAuthError(null);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl(),
        data: {
          display_name: displayName,
          username,
        },
      },
    });
    if (error) {
      throw error;
    }
    return data;
  }, []);

  const resendVerification = useCallback(async (email) => {
    setAuthError(null);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: getAuthRedirectUrl() },
    });
    if (error) throw error;
  }, []);

  const requestPasswordReset = useCallback(async (email) => {
    setAuthError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: getAuthRedirectUrl(),
    });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (password) => {
    setAuthError(null);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw error;
    }
  }, []);

  const deleteAccount = useCallback(async () => {
    const { error } = await supabase.functions.invoke('delete-account', {
      body: {},
    });
    if (error) throw error;

    const { error: signOutError } = await supabase.auth.signOut({
      scope: 'local',
    });
    if (signOutError) throw signOutError;
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      user,
      isLoading,
      isPasswordRecovery,
      authError,
      signIn,
      signUp,
      resendVerification,
      requestPasswordReset,
      updatePassword,
      signOut,
      deleteAccount,
      clearPasswordRecovery,
      clearAuthError,
    }),
    [
      authError,
      clearAuthError,
      clearPasswordRecovery,
      deleteAccount,
      isLoading,
      isPasswordRecovery,
      requestPasswordReset,
      resendVerification,
      session,
      signIn,
      signOut,
      signUp,
      updatePassword,
      user,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
