import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ScreenContainer } from '../components';
import { EQUALIZER_PRESETS } from '../data/phase7Data';
import { useAuth } from '../context/AuthContext';
import { useAuthFlow } from '../navigation/RootNavigator';
import {
  getProfile,
  updateProfile,
  uploadProfileAvatar,
} from '../lib/profiles';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];
const DEFAULT_PREFERENCES = {
  losslessEnabled: true,
  equalizerPreset: EQUALIZER_PRESETS[0],
  newReleasesEnabled: true,
  chartDigestEnabled: false,
};

function TogglePill({ enabled, onToggle, accessibilityLabel, disabled = false }) {
  const { colors, radius } = useTheme();

  return (
    <Pressable
      onPress={onToggle}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityState={{ checked: enabled }}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.switchTrack,
        {
          borderRadius: radius.full,
          backgroundColor: enabled ? colors.primaryOrange : colors.surfaceHigh,
          justifyContent: enabled ? 'flex-end' : 'flex-start',
        },
        disabled && styles.disabled,
      ]}
    >
      <View
        style={[
          styles.switchThumb,
          {
            borderRadius: radius.full,
            backgroundColor: enabled ? colors.onPrimary : colors.secondaryText,
          },
        ]}
      />
    </Pressable>
  );
}

/**
 * BeatCloud Profile & Settings Screen implementing the Stitch 12._profile_settings layout.
 */
export function ProfileScreen() {
  const { colors, radius, spacing, typography } = useTheme();
  const { deleteAccount, user } = useAuth();
  const { logout } = useAuthFlow();
  const [profile, setProfile] = useState(null);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [isLoading, setIsLoading] = useState(true);
  const [profileLoadError, setProfileLoadError] = useState(null);
  const [profileRetryCount, setProfileRetryCount] = useState(0);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPreferences, setIsSavingPreferences] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setProfileLoadError(null);
    setNotice(null);

    getProfile(user.id)
      .then((nextProfile) => {
        if (cancelled) return;
        setProfile(nextProfile);
        setDisplayName(nextProfile.display_name ?? '');
        setUsername(nextProfile.username ?? '');
        setPreferences({
          ...DEFAULT_PREFERENCES,
          ...(nextProfile.preferences ?? {}),
        });
      })
      .catch((error) => {
        if (!cancelled) {
          setProfileLoadError(error?.message ?? 'Could not load your profile.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [profileRetryCount, user.id]);

  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    setNotice(null);
    try {
      await updateProfile(user.id, { displayName, username });
      setProfile(await getProfile(user.id));
      setNotice('Profile saved.');
    } catch (error) {
      setNotice(
        error?.code === '23505'
          ? 'That username is already taken.'
          : error?.message ?? 'Could not save your profile.'
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePickAvatar = async () => {
    setNotice(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setNotice('Allow photo library access to choose a profile image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled) return;

      setIsUploadingAvatar(true);
      const avatarDisplayUrl = await uploadProfileAvatar(
        user.id,
        result.assets[0]
      );
      setProfile((current) => ({
        ...current,
        avatar_url: `${user.id}/avatar`,
        avatarDisplayUrl,
      }));
      setNotice('Profile image updated.');
    } catch (error) {
      setNotice(error?.message ?? 'Could not update your profile image.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const savePreference = async (updates) => {
    const nextPreferences = { ...preferences, ...updates };
    setPreferences(nextPreferences);
    setIsSavingPreferences(true);
    setNotice(null);
    try {
      await updateProfile(user.id, { preferences: nextPreferences });
    } catch (error) {
      setPreferences(preferences);
      setNotice(error?.message ?? 'Could not save this setting.');
    } finally {
      setIsSavingPreferences(false);
    }
  };

  const handleCycleEq = () => {
    const currentIndex = EQUALIZER_PRESETS.indexOf(
      preferences.equalizerPreset
    );
    const nextPreset =
      EQUALIZER_PRESETS[(currentIndex + 1) % EQUALIZER_PRESETS.length];
    void savePreference({ equalizerPreset: nextPreset });
  };

  const handleLogout = async () => {
    setNotice(null);
    try {
      await logout();
    } catch (error) {
      setNotice(error?.message ?? 'Could not log out. Please try again.');
    }
  };

  const confirmDeleteAccount = () => {
    const runDeletion = async () => {
      setIsDeletingAccount(true);
      setNotice(null);
      try {
        await deleteAccount();
      } catch (error) {
        setNotice(error?.message ?? 'Could not delete the account.');
      } finally {
        setIsDeletingAccount(false);
      }
    };

    if (Platform.OS === 'web') {
      if (globalThis.confirm('Permanently delete your BeatCloud account?')) {
        void runDeletion();
      }
      return;
    }

    Alert.alert(
      'Delete account?',
      'This permanently deletes your account and its profile data.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: () => void runDeletion(),
        },
      ]
    );
  };

  return (
    <ScreenContainer edges={TOP_EDGES} padded={false}>
      {/* Top Profile Header */}
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.xl,
            paddingBottom: spacing.lg,
            gap: spacing.md,
          },
        ]}
      >
        <Pressable
          onPress={handlePickAvatar}
          disabled={isUploadingAvatar}
          accessibilityRole="button"
          accessibilityLabel="Choose profile image"
          style={({ pressed }) => [
            styles.avatarButton,
            {
              borderRadius: radius.full,
              borderColor: colors.primaryOrange,
              backgroundColor: colors.elevatedSurface,
            },
            pressed && styles.pressed,
          ]}
        >
          {profile?.avatarDisplayUrl ? (
            <Image
              source={{ uri: profile.avatarDisplayUrl }}
              style={styles.avatar}
              resizeMode="cover"
            />
          ) : isUploadingAvatar ? (
            <ActivityIndicator color={colors.primaryOrange} />
          ) : (
            <MaterialIcons
              name="person"
              size={32}
              color={colors.secondaryText}
            />
          )}
        </Pressable>
        <View style={styles.headerMeta}>
          <Text style={typography.headlineLgMobile} numberOfLines={1}>
            {profile?.display_name || 'Your profile'}
          </Text>
          <Text style={typography.bodySm} numberOfLines={1}>
            {profile?.username ? `@${profile.username}` : 'Add a username'}
          </Text>
          <Text
            style={[typography.bodySm, { color: colors.primaryOrange }]}
            numberOfLines={1}
          >
            {user.email}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: spacing.lg,
            gap: spacing.section,
            paddingBottom: spacing.xl,
          },
        ]}
      >
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.labelSm, styles.sectionTitle, { color: colors.secondaryText }]}>
            Profile details
          </Text>
          <View
            style={[
              styles.groupCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.md,
                gap: spacing.md,
              },
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.primaryOrange} />
            ) : profileLoadError ? (
              <>
                <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
                  {profileLoadError}
                </Text>
                <Pressable
                  onPress={() => setProfileRetryCount((count) => count + 1)}
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading profile"
                >
                  <Text style={[typography.labelSm, { color: colors.primaryOrange }]}>
                    Retry
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Display name"
                  placeholderTextColor={colors.secondaryText}
                  maxLength={80}
                  style={[
                    styles.profileInput,
                    {
                      backgroundColor: colors.elevatedSurface,
                      borderColor: colors.border,
                      borderRadius: radius.sm,
                      color: colors.primaryText,
                      paddingHorizontal: spacing.md,
                    },
                  ]}
                />
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  placeholder="Username (optional)"
                  placeholderTextColor={colors.secondaryText}
                  autoCapitalize="none"
                  maxLength={30}
                  style={[
                    styles.profileInput,
                    {
                      backgroundColor: colors.elevatedSurface,
                      borderColor: colors.border,
                      borderRadius: radius.sm,
                      color: colors.primaryText,
                      paddingHorizontal: spacing.md,
                    },
                  ]}
                />
                <Pressable
                  onPress={handleSaveProfile}
                  disabled={isSavingProfile}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.saveButton,
                    {
                      backgroundColor: colors.primaryOrange,
                      borderRadius: radius.full,
                    },
                    (pressed || isSavingProfile) && styles.pressed,
                  ]}
                >
                  <Text style={[typography.button, { color: colors.onPrimary }]}>
                    {isSavingProfile ? 'Saving…' : 'Save profile'}
                  </Text>
                </Pressable>
              </>
            )}
            {notice ? (
              <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
                {notice}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Theme Preferences */}
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.labelSm, styles.sectionTitle, { color: colors.secondaryText }]}>
            Theme Preferences
          </Text>
          <View
            style={[
              styles.groupCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            <View style={[styles.settingRow, { padding: 14 }]}>
              <View style={[styles.rowLeft, { gap: spacing.md }]}>
                <MaterialIcons
                  name="dark-mode"
                  size={20}
                  color={colors.primaryOrange}
                />
                <Text style={typography.body}>Appearance</Text>
              </View>
              <Text style={[typography.labelSm, { color: colors.primaryOrange }]}>
                Obsidian Dark
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={[styles.settingRow, { padding: 14 }]}>
              <View style={[styles.rowLeft, { gap: spacing.md }]}>
                <MaterialIcons
                  name="palette"
                  size={20}
                  color={colors.primaryOrange}
                />
                <Text style={typography.body}>Accent Highlight</Text>
              </View>
              <Text style={[typography.labelSm, { color: colors.secondaryText }]}>
                BeatCloud Orange
              </Text>
            </View>
          </View>
        </View>

        {/* Audio Settings */}
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.labelSm, styles.sectionTitle, { color: colors.secondaryText }]}>
            Audio Settings
          </Text>
          <View
            style={[
              styles.groupCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            <View style={[styles.settingRow, { padding: 14 }]}>
              <View style={[styles.rowLeft, { gap: spacing.md, flex: 1 }]}>
                <MaterialIcons
                  name="high-quality"
                  size={20}
                  color={colors.secondaryText}
                />
                <View style={styles.meta}>
                  <Text style={typography.body}>Lossless Streaming</Text>
                  <Text style={typography.bodySm}>
                    24-bit / 96kHz over Wi-Fi
                  </Text>
                </View>
              </View>
              <TogglePill
                enabled={preferences.losslessEnabled}
                onToggle={() =>
                  void savePreference({
                    losslessEnabled: !preferences.losslessEnabled,
                  })
                }
                accessibilityLabel="Toggle lossless streaming"
                disabled={isSavingPreferences}
              />
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={handleCycleEq}
              disabled={isSavingPreferences}
              accessibilityRole="button"
              accessibilityLabel={`Equalizer preset ${preferences.equalizerPreset}`}
              style={({ pressed }) => [
                styles.settingRow,
                { padding: 14 },
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.rowLeft, { gap: spacing.md }]}>
                <MaterialIcons
                  name="graphic-eq"
                  size={20}
                  color={colors.secondaryText}
                />
                <Text style={typography.body}>Equalizer</Text>
              </View>
              <Text style={[typography.labelSm, { color: colors.secondaryText }]}>
                {preferences.equalizerPreset}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Notifications */}
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.labelSm, styles.sectionTitle, { color: colors.secondaryText }]}>
            Notifications
          </Text>
          <View
            style={[
              styles.groupCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            <View style={[styles.settingRow, { padding: 14 }]}>
              <View style={[styles.rowLeft, { gap: spacing.md }]}>
                <MaterialIcons
                  name="notifications"
                  size={20}
                  color={colors.secondaryText}
                />
                <Text style={typography.body}>New Artist Releases</Text>
              </View>
              <TogglePill
                enabled={preferences.newReleasesEnabled}
                onToggle={() =>
                  void savePreference({
                    newReleasesEnabled: !preferences.newReleasesEnabled,
                  })
                }
                accessibilityLabel="Toggle new artist releases"
                disabled={isSavingPreferences}
              />
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={[styles.settingRow, { padding: 14 }]}>
              <View style={[styles.rowLeft, { gap: spacing.md }]}>
                <MaterialIcons
                  name="leaderboard"
                  size={20}
                  color={colors.secondaryText}
                />
                <Text style={typography.body}>Weekly Chart Digest</Text>
              </View>
              <TogglePill
                enabled={preferences.chartDigestEnabled}
                onToggle={() =>
                  void savePreference({
                    chartDigestEnabled: !preferences.chartDigestEnabled,
                  })
                }
                accessibilityLabel="Toggle weekly chart digest"
                disabled={isSavingPreferences}
              />
            </View>
          </View>
        </View>

        {/* Logout */}
        <View style={{ paddingTop: spacing.sm }}>
          <Pressable
            onPress={handleLogout}
            accessibilityRole="button"
            accessibilityLabel="Log Out"
            style={({ pressed }) => [
              styles.logoutBtn,
              {
                backgroundColor: colors.elevatedSurface,
                borderColor: colors.border,
                borderRadius: radius.full,
                gap: spacing.sm,
              },
              pressed && { backgroundColor: colors.surfaceHigh },
            ]}
          >
            <MaterialIcons name="logout" size={20} color={colors.error} />
            <Text style={[typography.button, { color: colors.error }]}>Log Out</Text>
          </Pressable>
          <Pressable
            onPress={confirmDeleteAccount}
            disabled={isDeletingAccount}
            accessibilityRole="button"
            accessibilityLabel="Delete account"
            style={({ pressed }) => [
              styles.deleteAccountBtn,
              { borderRadius: radius.full },
              (pressed || isDeletingAccount) && styles.pressed,
            ]}
          >
            <Text style={[typography.button, { color: colors.error }]}>
              {isDeletingAccount ? 'Deleting account…' : 'Delete account'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
  },
  avatarButton: {
    width: 64,
    height: 64,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  headerMeta: {
    flex: 1,
    minWidth: 0,
  },
  scrollContent: {
    flexGrow: 1,
  },
  profileInput: {
    height: 46,
    borderWidth: 1,
  },
  saveButton: {
    paddingVertical: 13,
    alignItems: 'center',
  },
  sectionTitle: {
    textTransform: 'uppercase',
  },
  groupCard: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  divider: {
    height: 1,
  },
  switchTrack: {
    width: 44,
    height: 24,
    padding: 2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  switchThumb: {
    width: 20,
    height: 20,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderWidth: 1,
  },
  deleteAccountBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginTop: 8,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.6,
  },
});
