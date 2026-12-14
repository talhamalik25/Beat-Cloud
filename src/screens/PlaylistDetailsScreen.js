import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppIconButton, ScreenContainer } from '../components';
import { usePlayer } from '../context/PlayerContext';
import {
  DEFAULT_PLAYLIST_TRACKS,
  PLAYLIST_DETAILS_MAP,
} from '../data/libraryData';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];

/**
 * BeatCloud Playlist Details Screen implementing the Stitch 7._playlist_details layout.
 */
export function PlaylistDetailsScreen({ navigation, route }) {
  const { colors, radius, spacing, typography } = useTheme();
  const { selectTrack } = usePlayer();
  const playlistId = route?.params?.playlistId ?? 'after-hours-synth';
  const customPlaylist = route?.params?.playlist;

  const playlistData = useMemo(() => {
    if (PLAYLIST_DETAILS_MAP[playlistId]) {
      return PLAYLIST_DETAILS_MAP[playlistId];
    }

    if (customPlaylist) {
      return {
        id: customPlaylist.id,
        title: customPlaylist.title,
        description:
          customPlaylist.description ||
          'Curated BeatCloud collection ready for listening.',
        stats: '5 songs · 18m',
        artworkUrl: customPlaylist.artworkUrl,
        tracks: DEFAULT_PLAYLIST_TRACKS,
      };
    }

    return PLAYLIST_DETAILS_MAP['after-hours-synth'];
  }, [customPlaylist, playlistId]);

  const [tracks, setTracks] = useState(playlistData.tracks);
  const [selectedTrackId, setSelectedTrackId] = useState(
    playlistData.tracks[0]?.id ?? null
  );
  const [isShuffled, setIsShuffled] = useState(false);
  const [isSaved, setIsSaved] = useState(true);
  const [favoriteTrackIds, setFavoriteTrackIds] = useState({});

  useEffect(() => {
    setTracks(playlistData.tracks);
    setSelectedTrackId(playlistData.tracks[0]?.id ?? null);
    setIsShuffled(false);
  }, [playlistData]);

  const handleShuffle = () => {
    setIsShuffled((prev) => !prev);
    setTracks((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  };

  const handlePlay = () => {
    if (tracks.length > 0) {
      const firstTrack = tracks[0];
      setSelectedTrackId(firstTrack.id);
      selectTrack(firstTrack, tracks.slice(1), playlistData.title);
      navigation.navigate('FullPlayer');
    }
  };

  const handleSelectTrack = (track, index) => {
    setSelectedTrackId(track.id);
    selectTrack(track, tracks.slice(index + 1), playlistData.title);
  };

  const handleToggleFavoriteTrack = (trackId) => {
    setFavoriteTrackIds((prev) => ({
      ...prev,
      [trackId]: !prev[trackId],
    }));
  };

  return (
    <ScreenContainer edges={TOP_EDGES} padded={false}>
      {/* Contextual Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.xl,
            paddingBottom: spacing.sm,
          },
        ]}
      >
        <AppIconButton
          size={40}
          accessibilityLabel="Back to Library"
          onPress={() => navigation.goBack()}
          icon={() => (
            <MaterialIcons
              name="arrow-back"
              size={20}
              color={colors.primaryText}
            />
          )}
        />

        <AppIconButton
          size={40}
          active={isSaved}
          accessibilityLabel={
            isSaved ? 'Playlist saved' : 'Save playlist'
          }
          onPress={() => setIsSaved((prev) => !prev)}
          icon={({ color }) => (
            <MaterialIcons
              name="more-horiz"
              size={20}
              color={isSaved ? colors.primaryText : color}
            />
          )}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: spacing.lg,
            gap: spacing.xl,
            paddingBottom: spacing.xl,
          },
        ]}
      >
        {/* Playlist Cover & Metadata */}
        <View style={[styles.hero, { gap: spacing.md, paddingTop: spacing.sm }]}>
          <View
            style={[
              styles.coverWrapper,
              {
                borderRadius: radius.lg,
                borderColor: colors.border,
                backgroundColor: colors.elevatedSurface,
              },
            ]}
          >
            <Image
              source={
                typeof playlistData.artworkUrl === 'string'
                  ? { uri: playlistData.artworkUrl }
                  : playlistData.artworkUrl
              }
              style={styles.coverImage}
              resizeMode="cover"
            />
          </View>

          <View style={[styles.heroMeta, { gap: spacing.xs }]}>
            <Text style={[typography.headlineLgMobile, styles.centered]}>
              {playlistData.title}
            </Text>
            <Text
              style={[
                styles.description,
                { color: colors.secondaryText },
              ]}
            >
              {playlistData.description}
            </Text>
            <Text style={[typography.monoSm, styles.stats]}>
              {playlistData.stats}
            </Text>
          </View>

          {/* Play & Shuffle Actions */}
          <View style={[styles.actionsRow, { gap: spacing.md, paddingTop: spacing.xs }]}>
            <Pressable
              onPress={handleShuffle}
              accessibilityRole="button"
              accessibilityLabel="Shuffle playlist"
              style={({ pressed }) => [
                styles.actionButton,
                {
                  backgroundColor: colors.elevatedSurface,
                  borderColor: isShuffled ? colors.primaryOrange : colors.border,
                  borderRadius: radius.full,
                  gap: spacing.sm,
                },
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons
                name="shuffle"
                size={20}
                color={colors.primaryOrange}
              />
              <Text style={[typography.button, { color: colors.primaryText }]}>
                Shuffle
              </Text>
            </Pressable>

            <Pressable
              onPress={handlePlay}
              accessibilityRole="button"
              accessibilityLabel="Play playlist"
              style={({ pressed }) => [
                styles.actionButton,
                {
                  backgroundColor: colors.primaryOrange,
                  borderColor: colors.primaryOrange,
                  borderRadius: radius.full,
                  gap: spacing.sm,
                },
                pressed && { backgroundColor: colors.secondaryOrange },
              ]}
            >
              <MaterialIcons
                name="play-arrow"
                size={22}
                color={colors.onPrimary}
              />
              <Text style={[typography.button, { color: colors.onPrimary }]}>
                Play
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Song List */}
        <View style={{ gap: spacing.sm }}>
          {tracks.map((track, index) => {
            const isActive = selectedTrackId === track.id;
            const isFavorited = Boolean(favoriteTrackIds[track.id]);

            return (
              <View
                key={track.id}
                style={[
                  styles.trackRow,
                  {
                    borderRadius: radius.md,
                    padding: 10,
                    gap: spacing.md,
                    backgroundColor: isActive ? colors.surface : 'transparent',
                    borderColor: isActive ? colors.border : 'transparent',
                    borderWidth: isActive ? 1 : 0,
                  },
                ]}
              >
                <Pressable
                  onPress={() => handleSelectTrack(track, index)}
                  accessibilityRole="button"
                  accessibilityLabel={`${track.title} by ${track.artist}, ${track.duration}`}
                  style={({ pressed }) => [
                    styles.trackMain,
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
                      styles.trackArtwork,
                      {
                        borderRadius: radius.thumb,
                        backgroundColor: colors.elevatedSurface,
                      },
                    ]}
                    resizeMode="cover"
                  />
                  <View style={styles.trackMeta}>
                    <Text
                      style={[
                        typography.titleMd,
                        {
                          color: isActive
                            ? colors.primaryOrange
                            : colors.primaryText,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {track.title}
                    </Text>
                    <Text style={typography.bodySm} numberOfLines={1}>
                      {track.artist}
                    </Text>
                  </View>
                  <Text style={typography.monoSm}>{track.duration}</Text>
                </Pressable>

                <Pressable
                  onPress={() => handleToggleFavoriteTrack(track.id)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isFavorited
                      ? `Remove ${track.title} from favorites`
                      : `Favorite ${track.title}`
                  }
                  style={({ pressed }) => pressed && styles.pressed}
                >
                  <MaterialIcons
                    name={isFavorited ? 'favorite' : 'more-vert'}
                    size={20}
                    color={
                      isFavorited ? colors.primaryOrange : colors.secondaryText
                    }
                  />
                </Pressable>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scrollContent: {
    flexGrow: 1,
  },
  hero: {
    alignItems: 'center',
  },
  coverWrapper: {
    width: 208,
    height: 208,
    borderWidth: 1,
    overflow: 'hidden',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  heroMeta: {
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 320,
  },
  stats: {
    textAlign: 'center',
    paddingTop: 4,
  },
  actionsRow: {
    width: '100%',
    flexDirection: 'row',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderWidth: 1,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trackMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  trackArtwork: {
    width: 48,
    height: 48,
  },
  trackMeta: {
    flex: 1,
    minWidth: 0,
  },
  pressed: {
    opacity: 0.8,
  },
});
