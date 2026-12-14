import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components';
import { EQUALIZER_PRESETS, USER_SETTINGS_PROFILE } from '../data/phase7Data';
import { useAuthFlow } from '../navigation/RootNavigator';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];

function TogglePill({ enabled, onToggle, accessibilityLabel }) {
  const { colors, radius } = useTheme();

  return (
    <Pressable
      onPress={onToggle}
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
  const { logout } = useAuthFlow();
  const [losslessEnabled, setLosslessEnabled] = useState(true);
  const [eqIndex, setEqIndex] = useState(0);
  const [newReleasesEnabled, setNewReleasesEnabled] = useState(true);
  const [chartDigestEnabled, setChartDigestEnabled] = useState(false);

  const handleCycleEq = () => {
    setEqIndex((prev) => (prev + 1) % EQUALIZER_PRESETS.length);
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
        <Image
          source={
            typeof USER_SETTINGS_PROFILE.avatarUrl === 'string'
              ? { uri: USER_SETTINGS_PROFILE.avatarUrl }
              : USER_SETTINGS_PROFILE.avatarUrl
          }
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
        <View style={styles.headerMeta}>
          <Text style={typography.headlineLgMobile} numberOfLines={1}>
            {USER_SETTINGS_PROFILE.name}
          </Text>
          <Text style={typography.bodySm} numberOfLines={1}>
            {USER_SETTINGS_PROFILE.handle}
          </Text>
          <Text
            style={[typography.bodySm, { color: colors.primaryOrange }]}
            numberOfLines={1}
          >
            {USER_SETTINGS_PROFILE.email}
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
        {/* Listening Statistics */}
        <View style={[styles.statsGrid, { gap: spacing.sm }]}>
          {USER_SETTINGS_PROFILE.stats.map((stat) => (
            <View
              key={stat.id}
              style={[
                styles.statCard,
                {
                  backgroundColor: colors.elevatedSurface,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  gap: spacing.xs,
                },
              ]}
            >
              <Text
                style={[
                  typography.sectionHeading,
                  {
                    color: stat.accent
                      ? colors.primaryOrange
                      : colors.primaryText,
                    fontVariant: ['tabular-nums'],
                  },
                ]}
              >
                {stat.value}
              </Text>
              <Text style={typography.bodySm}>{stat.label}</Text>
            </View>
          ))}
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
                enabled={losslessEnabled}
                onToggle={() => setLosslessEnabled((prev) => !prev)}
                accessibilityLabel="Toggle lossless streaming"
              />
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={handleCycleEq}
              accessibilityRole="button"
              accessibilityLabel={`Equalizer preset ${EQUALIZER_PRESETS[eqIndex]}`}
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
                {EQUALIZER_PRESETS[eqIndex]}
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
                enabled={newReleasesEnabled}
                onToggle={() => setNewReleasesEnabled((prev) => !prev)}
                accessibilityLabel="Toggle new artist releases"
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
                enabled={chartDigestEnabled}
                onToggle={() => setChartDigestEnabled((prev) => !prev)}
                accessibilityLabel="Toggle weekly chart digest"
              />
            </View>
          </View>
        </View>

        {/* Logout */}
        <View style={{ paddingTop: spacing.sm }}>
          <Pressable
            onPress={logout}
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
            <Text style={[typography.button, { color: colors.error }]}>
              Log Out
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
    borderWidth: 2,
  },
  headerMeta: {
    flex: 1,
    minWidth: 0,
  },
  scrollContent: {
    flexGrow: 1,
  },
  statsGrid: {
    flexDirection: 'row',
  },
  statCard: {
    flex: 1,
    borderWidth: 1,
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
  pressed: {
    opacity: 0.8,
  },
});
