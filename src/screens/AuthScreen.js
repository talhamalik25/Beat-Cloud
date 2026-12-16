import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRAND_WORDMARK } from '../data/authData';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme';

const ALL_EDGES = ['top', 'right', 'bottom', 'left'];

/**
 * BeatCloud Login & Signup Screen implementing the Stitch 3._login_signup layout
 * with Supabase email/password authentication.
 */
export function AuthScreen() {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    authError,
    clearAuthError,
    requestPasswordReset,
    resendVerification,
    signIn,
    signUp,
  } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState(null);
  const [verificationEmail, setVerificationEmail] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSignup = mode === 'signup';
  const isForgot = mode === 'forgot';

  const handleSwitchMode = (nextMode) => {
    setMode(nextMode);
    setNotice(null);
    clearAuthError();
  };

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    const trimmedEmail = email.trim();
    if (isSignup && !displayName.trim()) {
      setNotice('Please enter a display name to continue.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setNotice('Please enter a valid email address.');
      return;
    }
    if (isForgot) {
      setIsSubmitting(true);
      setNotice(null);
      try {
        await requestPasswordReset(trimmedEmail);
        setNotice('If an account exists for that email, a reset link has been sent.');
      } catch (error) {
        setNotice(error?.message ?? 'Could not send a password reset email.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (isSignup && !/^[a-z0-9_]{3,30}$/.test(username.trim().toLowerCase())) {
      setNotice('Username must be 3–30 letters, numbers, or underscores.');
      return;
    }
    if (!password || password.length < 8) {
      setNotice('Password must be at least 8 characters.');
      return;
    }

    setIsSubmitting(true);
    setNotice(null);
    try {
      if (isSignup) {
        const { session: nextSession } = await signUp(
          trimmedEmail,
          password,
          displayName.trim(),
          username.trim().toLowerCase()
        );
        if (!nextSession) {
          setVerificationEmail(trimmedEmail);
          setNotice('Account created. Check your email to confirm your account.');
        }
      } else {
        await signIn(trimmedEmail, password);
      }
    } catch (error) {
      setNotice(error?.message ?? 'Authentication failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    setMode('forgot');
    setNotice(null);
    clearAuthError();
  };

  const handleResendVerification = async () => {
    const targetEmail = verificationEmail ?? email.trim();
    if (!targetEmail) {
      setNotice('Enter your email address first.');
      return;
    }

    setIsSubmitting(true);
    setNotice(null);
    try {
      await resendVerification(targetEmail);
      setNotice('A new verification email has been sent.');
    } catch (error) {
      setNotice(error?.message ?? 'Could not resend the verification email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSocialPress = () => {
    setNotice('Social sign-in is not configured yet.');
  };

  return (
    <SafeAreaView
      edges={ALL_EDGES}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexOne}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.xl,
              gap: spacing.lg,
            },
          ]}
        >
          {/* Brand Header */}
          <View style={[styles.header, { paddingTop: spacing.lg, gap: spacing.lg }]}>
            <View style={[styles.brandRow, { gap: spacing.sm }]}>
              <Image
                source={BRAND_WORDMARK}
                style={styles.logoImage}
                resizeMode="contain"
                accessibilityLabel="BeatCloud"
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <Text style={typography.headlineLgMobile}>
                {isForgot
                  ? 'Reset password'
                  : isSignup
                    ? 'Create account'
                    : 'Welcome back'}
              </Text>
              <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
                {isForgot
                  ? 'Enter your email and we’ll send a secure password reset link.'
                  : isSignup
                    ? 'Join BeatCloud to save playlists, liked songs, and charts.'
                    : 'Sign in to sync your playlists, liked songs, and listening history.'}
              </Text>
            </View>

            {!isForgot ? (
              <View
                style={[
                  styles.switcher,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <Pressable
                  onPress={() => handleSwitchMode('login')}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: !isSignup }}
                  style={[
                    styles.switchTab,
                    {
                      borderRadius: radius.full,
                      backgroundColor: !isSignup
                        ? colors.primaryOrange
                        : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.button,
                      {
                        color: !isSignup
                          ? colors.onPrimary
                          : colors.secondaryText,
                      },
                    ]}
                  >
                    Log In
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleSwitchMode('signup')}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSignup }}
                  style={[
                    styles.switchTab,
                    {
                      borderRadius: radius.full,
                      backgroundColor: isSignup
                        ? colors.primaryOrange
                        : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.button,
                      {
                        color: isSignup
                          ? colors.onPrimary
                          : colors.secondaryText,
                      },
                    ]}
                  >
                    Sign Up
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          {/* Auth Form */}
          <View style={[styles.formSection, { gap: spacing.lg }]}>
            {isSignup ? (
              <>
                <View style={{ gap: spacing.xs }}>
                  <Text style={typography.button}>Display name</Text>
                  <TextInput
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="Your name"
                    placeholderTextColor={colors.secondaryText}
                    maxLength={80}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderRadius: radius.md,
                        color: colors.primaryText,
                        paddingHorizontal: spacing.lg,
                      },
                    ]}
                  />
                </View>
                <View style={{ gap: spacing.xs }}>
                  <Text style={typography.button}>Username</Text>
                  <TextInput
                    value={username}
                    onChangeText={setUsername}
                    placeholder="alex_rivera"
                    placeholderTextColor={colors.secondaryText}
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={30}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderRadius: radius.md,
                        color: colors.primaryText,
                        paddingHorizontal: spacing.lg,
                      },
                    ]}
                  />
                </View>
              </>
            ) : null}

            <View style={{ gap: spacing.xs }}>
              <Text style={typography.button}>Email address</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={colors.secondaryText}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                    color: colors.primaryText,
                    paddingHorizontal: spacing.lg,
                  },
                ]}
              />
            </View>

            {!isForgot ? (
              <View style={{ gap: spacing.xs }}>
                <View style={styles.passwordLabelRow}>
                  <Text style={typography.button}>Password</Text>
                  {!isSignup ? (
                    <Pressable
                      onPress={handleForgotPassword}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel="Forgot password"
                    >
                      <Text
                        style={[
                          typography.labelSm,
                          { color: colors.primaryOrange },
                        ]}
                      >
                        Forgot password?
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                <View
                  style={[
                    styles.passwordInputWrapper,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter your password"
                    placeholderTextColor={colors.secondaryText}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    style={[
                      styles.passwordInput,
                      {
                        color: colors.primaryText,
                        paddingLeft: spacing.lg,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Toggle password visibility"
                    style={styles.eyeButton}
                  >
                    <MaterialIcons
                      name={showPassword ? 'visibility-off' : 'visibility'}
                      size={20}
                      color={colors.secondaryText}
                    />
                  </Pressable>
                </View>
              </View>
            ) : null}

            {notice ? (
              <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
                {notice}
              </Text>
            ) : null}
            {authError ? (
              <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
                {authError}
              </Text>
            ) : null}
            {verificationEmail ? (
              <Pressable
                onPress={handleResendVerification}
                disabled={isSubmitting}
                accessibilityRole="button"
              >
                <Text style={[typography.labelSm, { color: colors.primaryOrange }]}>
                  Resend verification email
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={handleSubmit}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting }}
              accessibilityLabel={
                isForgot
                  ? 'Send password reset link'
                  : isSignup
                    ? 'Create BeatCloud Account'
                    : 'Sign In to BeatCloud'
              }
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: colors.primaryOrange,
                  borderRadius: radius.full,
                },
                (pressed || isSubmitting) && {
                  backgroundColor: colors.secondaryOrange,
                  opacity: isSubmitting ? 0.7 : 1,
                },
              ]}
            >
              <Text style={[typography.button, { color: colors.onPrimary }]}>
                {isSubmitting
                  ? 'Please wait…'
                  : isForgot
                    ? 'Send Reset Link'
                    : isSignup
                      ? 'Create BeatCloud Account'
                      : 'Sign In to BeatCloud'}
              </Text>
            </Pressable>

            {isForgot ? (
              <Pressable
                onPress={() => handleSwitchMode('login')}
                accessibilityRole="button"
              >
                <Text style={[typography.labelSm, { color: colors.primaryOrange }]}>
                  Back to sign in
                </Text>
              </Pressable>
            ) : null}

            {!isForgot ? (
              <>
                <View style={[styles.dividerRow, { gap: spacing.md }]}>
                  <View
                    style={[styles.dividerLine, { backgroundColor: colors.border }]}
                  />
                  <Text style={typography.bodySm}>or continue with</Text>
                  <View
                    style={[styles.dividerLine, { backgroundColor: colors.border }]}
                  />
                </View>

                <View style={[styles.socialGrid, { gap: spacing.md }]}>
                  <Pressable
                    onPress={handleSocialPress}
                    accessibilityRole="button"
                    accessibilityLabel="Continue with Apple"
                    style={({ pressed }) => [
                      styles.socialBtn,
                      {
                        backgroundColor: colors.elevatedSurface,
                        borderColor: colors.border,
                        borderRadius: radius.full,
                        gap: spacing.sm,
                      },
                      pressed && { backgroundColor: colors.surfaceHigh },
                    ]}
                  >
                    <MaterialIcons
                      name="phone-iphone"
                      size={20}
                      color={colors.primaryText}
                    />
                    <Text style={typography.button}>Apple</Text>
                  </Pressable>

                  <Pressable
                    onPress={handleSocialPress}
                    accessibilityRole="button"
                    accessibilityLabel="Continue with Google"
                    style={({ pressed }) => [
                      styles.socialBtn,
                      {
                        backgroundColor: colors.elevatedSurface,
                        borderColor: colors.border,
                        borderRadius: radius.full,
                        gap: spacing.sm,
                      },
                      pressed && { backgroundColor: colors.surfaceHigh },
                    ]}
                  >
                    <MaterialIcons
                      name="language"
                      size={20}
                      color={colors.primaryText}
                    />
                    <Text style={typography.button}>Google</Text>
                  </Pressable>
                </View>
              </>
            ) : null}
          </View>

          <Text style={[typography.bodySm, styles.footerText]}>
            By continuing, you agree to BeatCloud Terms & Privacy Policy.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  header: {
    width: '100%',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoImage: {
    width: 125,
    height: 32,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  switcher: {
    flexDirection: 'row',
    padding: 4,
    borderWidth: 1,
  },
  switchTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formSection: {
    width: '100%',
  },
  input: {
    height: 48,
    borderWidth: 1,
    fontSize: 14,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  passwordInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderWidth: 1,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
  },
  eyeButton: {
    paddingHorizontal: 12,
    height: '100%',
    justifyContent: 'center',
  },
  submitBtn: {
    marginTop: 4,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  socialGrid: {
    flexDirection: 'row',
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderWidth: 1,
  },
  footerText: {
    textAlign: 'center',
    paddingBottom: 8,
  },
});
