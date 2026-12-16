import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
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
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme';

const ALL_EDGES = ['top', 'right', 'bottom', 'left'];

export function PasswordRecoveryScreen() {
  const { colors, radius, spacing, typography } = useTheme();
  const { authError, clearPasswordRecovery, updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [notice, setNotice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const handleUpdatePassword = async () => {
    if (password.length < 8) {
      setNotice('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setNotice('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    setNotice(null);
    try {
      await updatePassword(password);
      setIsComplete(true);
      setNotice('Your password has been updated.');
    } catch (error) {
      setNotice(error?.message ?? 'Could not update your password.');
    } finally {
      setIsSubmitting(false);
    }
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
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            {
              padding: spacing.lg,
              gap: spacing.lg,
            },
          ]}
        >
          <MaterialIcons
            name="lock-reset"
            size={40}
            color={colors.primaryOrange}
          />
          <View style={{ gap: spacing.xs }}>
            <Text style={typography.headlineLgMobile}>Choose a new password</Text>
            <Text style={typography.bodySm}>
              Use at least 8 characters to secure your BeatCloud account.
            </Text>
          </View>

          {!isComplete ? (
            <View style={{ gap: spacing.md }}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="New password"
                placeholderTextColor={colors.secondaryText}
                secureTextEntry
                autoCapitalize="none"
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                    color: colors.primaryText,
                    paddingHorizontal: spacing.md,
                  },
                ]}
              />
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Confirm new password"
                placeholderTextColor={colors.secondaryText}
                secureTextEntry
                autoCapitalize="none"
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                    color: colors.primaryText,
                    paddingHorizontal: spacing.md,
                  },
                ]}
              />
            </View>
          ) : null}

          {notice || authError ? (
            <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
              {notice ?? authError}
            </Text>
          ) : null}

          <Pressable
            onPress={isComplete ? clearPasswordRecovery : handleUpdatePassword}
            disabled={isSubmitting}
            accessibilityRole="button"
            accessibilityLabel={isComplete ? 'Continue to BeatCloud' : 'Update password'}
            style={({ pressed }) => [
              styles.submitButton,
              {
                backgroundColor: colors.primaryOrange,
                borderRadius: radius.full,
              },
              (pressed || isSubmitting) && { opacity: 0.8 },
            ]}
          >
            <Text style={[typography.button, { color: colors.onPrimary }]}>
              {isSubmitting
                ? 'Please wait…'
                : isComplete
                  ? 'Continue to BeatCloud'
                  : 'Update Password'}
            </Text>
          </Pressable>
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
  content: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  input: {
    height: 48,
    borderWidth: 1,
  },
  submitButton: {
    paddingVertical: 16,
    alignItems: 'center',
  },
});
