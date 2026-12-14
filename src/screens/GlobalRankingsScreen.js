import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components';
import { usePlayer } from '../context/PlayerContext';
import { SAMPLE_RANKINGS } from '../data/phase7Data';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];

/**
 * BeatCloud Global Music Rankings Screen implementing the Stitch 11._global_music_rankings layout
 * using clearly labelled local sample chart data.
 */
export function GlobalRankingsScreen({ navigation }) {
  const { colors, radius, spacing, typography } = useTheme();
  const { selectTrack } = usePlayer();
  const [chartMode, setChartMode] = useState('weekly');

  const isWeekly = chartMode === 'weekly';

  const handleSelectRankedTrack = (entry, index) => {
    selectTrack(entry, SAMPLE_RANKINGS.slice(index + 1), 'BeatCloud Charts');
    navigation.navigate('FullPlayer');
  };

  const renderTrendIcon = (trend) => {
    if (trend === 'up') {
      return (
        <MaterialIcons name="arrow-upward" size={14} color={colors.success} />
      );
    }
    if (trend === 'down') {
      return (
        <MaterialIcons name="arrow-downward" size={14} color={colors.error} />
      );
    }
    return (
      <MaterialIcons name="remove" size={14} color={colors.secondaryText} />
    );
  };

  return (
    <ScreenContainer edges={TOP_EDGES} padded={false}>
      {/* Top Header */}
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.xl,
            paddingBottom: spacing.md,
            gap: spacing.md,
          },
        ]}
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={({ pressed }) => [
              styles.backBtn,
              {
                borderRadius: radius.full,
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              pressed && styles.pressed,
            ]}
          >
            <MaterialIcons
              name="arrow-back"
              size={20}
              color={colors.primaryText}
            />
          </Pressable>

          <Text
            style={[
              typography.labelSm,
              styles.eyebrow,
              { color: colors.primaryOrange },
            ]}
          >
            BeatCloud Charts
          </Text>

          <View style={styles.spacer} />
        </View>

        <View style={{ gap: spacing.xs }}>
          <Text style={typography.headlineLgMobile}>Global Top Songs</Text>
          <Text style={typography.bodySm}>
            Sample chart rankings from local BeatCloud catalog data.
          </Text>
        </View>

        {/* Weekly / All-Time Switcher */}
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
            onPress={() => setChartMode('weekly')}
            accessibilityRole="tab"
            accessibilityState={{ selected: isWeekly }}
            style={[
              styles.switchTab,
              {
                borderRadius: radius.full,
                backgroundColor: isWeekly
                  ? colors.primaryOrange
                  : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                typography.labelSm,
                {
                  color: isWeekly ? colors.onPrimary : colors.secondaryText,
                },
              ]}
            >
              Weekly
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setChartMode('alltime')}
            accessibilityRole="tab"
            accessibilityState={{ selected: !isWeekly }}
            style={[
              styles.switchTab,
              {
                borderRadius: radius.full,
                backgroundColor: !isWeekly
                  ? colors.primaryOrange
                  : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                typography.labelSm,
                {
                  color: !isWeekly ? colors.onPrimary : colors.secondaryText,
                },
              ]}
            >
              All-Time
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Chart Rows */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingHorizontal: spacing.lg,
            gap: spacing.sm,
            paddingBottom: spacing.xl,
          },
        ]}
      >
        {SAMPLE_RANKINGS.map((entry, index) => {
          const isTopOne = index === 0;
          const plays = isWeekly ? entry.weeklyPlays : entry.allTimePlays;

          return (
            <Pressable
              key={entry.id}
              onPress={() => handleSelectRankedTrack(entry, index)}
              accessibilityRole="button"
              accessibilityLabel={`Rank ${entry.rank}, ${entry.title} by ${entry.artist}, ${plays} plays`}
              style={({ pressed }) => [
                styles.chartRow,
                {
                  borderRadius: radius.md,
                  padding: spacing.md,
                  gap: spacing.md,
                  backgroundColor: isTopOne
                    ? colors.elevatedSurface
                    : colors.surface,
                  borderColor: isTopOne ? colors.primaryOrange : colors.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.rankCol}>
                <Text
                  style={[
                    typography.titleMd,
                    {
                      color: isTopOne
                        ? colors.primaryOrange
                        : colors.primaryText,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                >
                  {entry.rank}
                </Text>
                {renderTrendIcon(entry.trend)}
              </View>

              <Image
                source={
                  typeof entry.artworkUrl === 'string'
                    ? { uri: entry.artworkUrl }
                    : entry.artworkUrl
                }
                style={[
                  styles.artwork,
                  {
                    borderRadius: radius.thumb,
                    backgroundColor: colors.elevatedSurface,
                  },
                ]}
                resizeMode="cover"
              />

              <View style={styles.meta}>
                <Text style={typography.titleMd} numberOfLines={1}>
                  {entry.title}
                </Text>
                <Text style={typography.bodySm} numberOfLines={1}>
                  {entry.artist}
                </Text>
              </View>

              <Text style={typography.monoSm}>{plays}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    textTransform: 'uppercase',
  },
  spacer: {
    width: 40,
  },
  switcher: {
    flexDirection: 'row',
    padding: 4,
    borderWidth: 1,
  },
  switchTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    flexGrow: 1,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  rankCol: {
    width: 28,
    alignItems: 'center',
  },
  artwork: {
    width: 48,
    height: 48,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  pressed: {
    opacity: 0.85,
  },
});
