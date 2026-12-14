import { MaterialIcons } from '@expo/vector-icons';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePlayer } from '../context/PlayerContext';
import { useTheme } from '../theme';

const ALL_EDGES = ['top', 'right', 'bottom', 'left'];

/**
 * BeatCloud Queue Screen implementing the Stitch 9._queue layout.
 */
export function QueueScreen({ navigation }) {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    currentTrack,
    sourceTitle,
    queue,
    isPlaying,
    togglePlayPause,
    playNext,
    playPrevious,
    removeFromQueue,
    moveQueueItemUp,
    clearQueue,
    selectQueueTrack,
  } = usePlayer();

  const trackCountLabel = `${queue.length} ${queue.length === 1 ? 'track' : 'tracks'}`;

  return (
    <SafeAreaView
      edges={ALL_EDGES}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.xl,
            paddingBottom: spacing.md,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Close queue"
          style={({ pressed }) => [
            styles.closeBtn,
            {
              borderRadius: radius.full,
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
            pressed && styles.pressed,
          ]}
        >
          <MaterialIcons
            name="keyboard-arrow-down"
            size={24}
            color={colors.primaryText}
          />
        </Pressable>

        <Text style={typography.headlineMd}>Queue</Text>

        <Pressable
          onPress={clearQueue}
          accessibilityRole="button"
          accessibilityLabel="Clear queue"
          style={({ pressed }) => [
            styles.clearBtn,
            { borderRadius: radius.full },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[typography.labelSm, { color: colors.primaryOrange }]}>
            Clear
          </Text>
        </Pressable>
      </View>

      {/* Main Scrollable Queue */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: spacing.lg,
            paddingVertical: 20,
            gap: spacing.xl,
          },
        ]}
      >
        {/* Currently Playing */}
        {currentTrack ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.labelSm, styles.sectionLabel, { color: colors.secondaryText }]}>
              Now Playing
            </Text>
            <Pressable
              onPress={() => navigation.navigate('FullPlayer')}
              accessibilityRole="button"
              accessibilityLabel={`Now playing ${currentTrack.title} by ${currentTrack.artist}`}
              style={({ pressed }) => [
                styles.nowPlayingCard,
                {
                  backgroundColor: colors.elevatedSurface,
                  borderColor: colors.primaryOrange,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  gap: spacing.md,
                },
                pressed && styles.pressed,
              ]}
            >
              <Image
                source={
                  typeof currentTrack.artworkUrl === 'string'
                    ? { uri: currentTrack.artworkUrl }
                    : currentTrack.artworkUrl
                }
                style={[
                  styles.nowPlayingArtwork,
                  {
                    borderRadius: radius.thumb,
                    backgroundColor: colors.surface,
                  },
                ]}
                resizeMode="cover"
              />
              <View style={styles.meta}>
                <Text
                  style={[typography.titleMd, { color: colors.primaryOrange }]}
                  numberOfLines={1}
                >
                  {currentTrack.title}
                </Text>
                <Text style={typography.bodySm} numberOfLines={1}>
                  {currentTrack.artist}
                </Text>
              </View>
              <MaterialIcons
                name="equalizer"
                size={20}
                color={colors.primaryOrange}
              />
            </Pressable>
          </View>
        ) : null}

        {/* Upcoming Tracks */}
        <View style={{ gap: spacing.sm }}>
          <View style={styles.upcomingHeader}>
            <Text
              style={[
                typography.labelSm,
                styles.sectionLabel,
                { color: colors.secondaryText },
              ]}
              numberOfLines={1}
            >
              {`Next Up · ${sourceTitle}`}
            </Text>
            <Text style={typography.monoSm}>{trackCountLabel}</Text>
          </View>

          {queue.length > 0 ? (
            <View style={{ gap: spacing.xs }}>
              {queue.map((track, index) => (
                <View
                  key={`${track.id}-${index}`}
                  style={[
                    styles.queueRow,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.md,
                      padding: spacing.sm,
                      gap: spacing.md,
                    },
                  ]}
                >
                  <Pressable
                    onPress={() => moveQueueItemUp(index)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${track.title} up in queue`}
                    style={({ pressed }) => pressed && styles.pressed}
                  >
                    <MaterialIcons
                      name="drag-handle"
                      size={20}
                      color={colors.secondaryText}
                    />
                  </Pressable>

                  <Pressable
                    onPress={() => selectQueueTrack(track)}
                    accessibilityRole="button"
                    accessibilityLabel={`Play ${track.title} by ${track.artist}`}
                    style={({ pressed }) => [
                      styles.queueMain,
                      { gap: spacing.md },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Image
                      source={
                        typeof track.artworkUrl === 'string'
                          ? { uri: track.artworkUrl }
                          : track.artworkUrl
                      }
                      style={[
                        styles.queueArtwork,
                        {
                          borderRadius: radius.thumb,
                          backgroundColor: colors.elevatedSurface,
                        },
                      ]}
                      resizeMode="cover"
                    />
                    <View style={styles.meta}>
                      <Text style={typography.titleMd} numberOfLines={1}>
                        {track.title}
                      </Text>
                      <Text style={typography.bodySm} numberOfLines={1}>
                        {track.artist}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => removeFromQueue(track.id)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${track.title} from queue`}
                    style={({ pressed }) => [
                      styles.removeBtn,
                      { borderRadius: radius.full },
                      pressed && styles.pressed,
                    ]}
                  >
                    <MaterialIcons
                      name="close"
                      size={18}
                      color={colors.secondaryText}
                    />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[typography.body, styles.emptyQueue, { color: colors.secondaryText }]}>
              Your queue is empty.
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Bottom Playback Transport */}
      <View
        style={[
          styles.transportBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingHorizontal: spacing.xl,
            paddingVertical: spacing.lg,
            gap: spacing.xl,
          },
        ]}
      >
        <Pressable
          onPress={playPrevious}
          accessibilityRole="button"
          accessibilityLabel="Previous"
          style={({ pressed }) => pressed && styles.pressed}
        >
          <MaterialIcons
            name="skip-previous"
            size={28}
            color={colors.primaryText}
          />
        </Pressable>

        <Pressable
          onPress={togglePlayPause}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
          style={({ pressed }) => [
            styles.transportPlayBtn,
            {
              backgroundColor: colors.primaryOrange,
              borderRadius: radius.full,
            },
            pressed && { backgroundColor: colors.secondaryOrange },
          ]}
        >
          <MaterialIcons
            name={isPlaying ? 'pause' : 'play-arrow'}
            size={28}
            color={colors.onPrimary}
          />
        </Pressable>

        <Pressable
          onPress={playNext}
          accessibilityRole="button"
          accessibilityLabel="Next"
          style={({ pressed }) => pressed && styles.pressed}
        >
          <MaterialIcons
            name="skip-next"
            size={28}
            color={colors.primaryText}
          />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  scrollContent: {
    flexGrow: 1,
  },
  sectionLabel: {
    textTransform: 'uppercase',
  },
  nowPlayingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  nowPlayingArtwork: {
    width: 48,
    height: 48,
  },
  upcomingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  queueMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  queueArtwork: {
    width: 44,
    height: 44,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  removeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyQueue: {
    textAlign: 'center',
    paddingVertical: 32,
  },
  transportBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
  },
  transportPlayBtn: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
