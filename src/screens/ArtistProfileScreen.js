import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenContainer, SectionHeader, SkeletonBox } from '../components';
import { usePlayer } from '../context/PlayerContext';
import {
  getArtistById,
  getArtistDiscography,
} from '../lib/catalog';
import {
  getArtistTracks,
  getArtistTracksByHandle,
} from '../lib/audius';
import { followArtist, getFollowedArtistIds, unfollowArtist } from '../lib/favorites';
import { useTheme } from '../theme';

const HORIZONTAL_EDGES = ['left', 'right'];

/**
 * BeatCloud Artist Profile Screen implementing the Stitch 10._artist_profile layout.
 */
export function ArtistProfileScreen({ navigation, route }) {
  const { colors, radius, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentTrack, selectTrack } = usePlayer();

  const artistName = route?.params?.artistName ?? 'Artist';
  const audiusArtist = route?.params?.audiusArtist ?? null;
  const catalogArtistId = route?.params?.artistId ?? null;

  const [audiusSongs, setAudiusSongs] = useState([]);
  const [catalogArtist, setCatalogArtist] = useState(null);
  const [catalogArtistLoading, setCatalogArtistLoading] = useState(false);
  const [catalogArtistError, setCatalogArtistError] = useState(null);
  const [followingMap, setFollowingMap] = useState({});
  const [followError, setFollowError] = useState(null);
  const [isShuffled, setIsShuffled] = useState(false);

  useEffect(() => {
    if (!audiusArtist) {
      setAudiusSongs([]);
      return undefined;
    }

    let cancelled = false;
    const request = audiusArtist.handle
      ? getArtistTracksByHandle(audiusArtist.handle, { limit: 20 })
      : getArtistTracks(audiusArtist.audiusId, { limit: 20 });

    request
      .then((tracks) => {
        if (!cancelled) {
          setAudiusSongs(tracks);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [audiusArtist]);

  useEffect(() => {
    let active = true;
    getFollowedArtistIds()
      .then((ids) => {
        if (active) setFollowingMap(ids);
      })
      .catch((error) => {
        if (active) {
          setFollowError(
            error instanceof Error ? error.message : 'Unable to load followed artists.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!catalogArtistId || audiusArtist) {
      setCatalogArtist(null);
      setCatalogArtistError(null);
      setCatalogArtistLoading(false);
      return undefined;
    }
    let cancelled = false;
    setCatalogArtistLoading(true);
    setCatalogArtistError(null);
    Promise.all([
      getArtistById(catalogArtistId),
      getArtistDiscography(catalogArtistId, { page: 1, pageSize: 50 }),
    ]).then(([artistDetails, discography]) => {
      if (!cancelled) {
        setCatalogArtist({
          ...artistDetails,
          popularSongs: discography.items,
        });
      }
    }).catch((error) => {
      if (!cancelled) {
        setCatalogArtistError(
          error instanceof Error ? error.message : 'Unable to load this artist.'
        );
      }
    }).finally(() => {
      if (!cancelled) setCatalogArtistLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [audiusArtist, catalogArtistId]);

  const artist = useMemo(() => {
    if (audiusArtist) {
      return {
        id: audiusArtist.id ?? `audius-user-${audiusArtist.audiusId}`,
        name: audiusArtist.title,
        avatarUrl: audiusArtist.artworkUrl,
        listeners:
          audiusArtist.followerCount == null
            ? null
            : `${audiusArtist.followerCount.toLocaleString()} followers`,
        popularSongs: audiusSongs.map((song) => ({
          ...song,
          plays:
            song.playCount == null
              ? 'Play count unavailable'
              : `${song.playCount.toLocaleString()} plays`,
        })),
        albums: [],
        relatedArtists: [],
      };
    }

    if (catalogArtist) {
      return {
        id: catalogArtist.id,
        name: catalogArtist.title ?? catalogArtist.name ?? artistName,
        avatarUrl: catalogArtist.artworkUrl,
        listeners: catalogArtist.songCount == null
          ? null
          : `${catalogArtist.songCount.toLocaleString()} songs`,
        popularSongs: catalogArtist.popularSongs ?? [],
        albums: [],
        relatedArtists: [],
      };
    }
    return {
      id: catalogArtistId ?? null,
      name: artistName,
      avatarUrl: null,
      listeners: null,
      popularSongs: [],
      albums: [],
      relatedArtists: [],
    };
  }, [audiusArtist, audiusSongs, artistName, catalogArtist, catalogArtistId]);

  const [activeSongId, setActiveSongId] = useState(
    artist.popularSongs[0]?.id ?? null
  );

  const followTarget = audiusArtist ?? catalogArtistId;
  const followId =
    audiusArtist?.id ??
    (audiusArtist ? `audius-user-${audiusArtist.audiusId}` : catalogArtistId);
  const isFollowing = Boolean(followingMap[followId]);

  const handleToggleFollow = async () => {
    if (!followTarget) {
      setFollowError('Following is available for catalog or Audius artists.');
      return;
    }
    try {
      if (isFollowing) {
        await unfollowArtist(followTarget);
      } else {
        await followArtist(followTarget);
      }
      setFollowingMap((previous) => ({
        ...previous,
        [followId]: !isFollowing,
      }));
      setFollowError(null);
    } catch (error) {
      setFollowError(
        error instanceof Error ? error.message : 'Unable to update followed artists.'
      );
    }
  };

  const handlePlayTopTrack = () => {
    if (artist.popularSongs.length === 0) return;
    const queueList = [...artist.popularSongs];
    if (isShuffled) {
      for (let i = queueList.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [queueList[i], queueList[j]] = [queueList[j], queueList[i]];
      }
    }
    const firstSong = queueList[0];
    setActiveSongId(firstSong.id);
    selectTrack(firstSong, queueList.slice(1), artist.name);
    navigation.navigate('FullPlayer');
  };

  const handleSongPress = (song, index) => {
    setActiveSongId(song.id);
    selectTrack(song, artist.popularSongs.slice(index + 1), artist.name);
    navigation.navigate('FullPlayer');
  };

  return (
    <ScreenContainer edges={HORIZONTAL_EDGES} padded={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: spacing.xl },
        ]}
      >
        {/* Artist Hero Banner */}
        <View style={[styles.heroContainer, { backgroundColor: colors.elevatedSurface }]}>
          {artist.avatarUrl ? (
            <Image
              source={
                typeof artist.avatarUrl === 'string'
                  ? { uri: artist.avatarUrl }
                  : artist.avatarUrl
              }
              style={StyleSheet.absoluteFillObject}
              resizeMode="cover"
            />
          ) : (
            <View style={[StyleSheet.absoluteFillObject, styles.heroFallback]}>
              <MaterialIcons name="person" size={84} color={colors.secondaryText} />
            </View>
          )}
          <LinearGradient
            colors={['transparent', 'rgba(10, 10, 10, 0.6)', colors.background]}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFillObject}
          />

          <View
            style={[
              styles.heroTopBar,
              {
                top: Math.max(insets.top, spacing.md) + spacing.xs,
                left: spacing.lg,
                right: spacing.lg,
              },
            ]}
          >
            <Pressable
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Back"
              style={({ pressed }) => [
                styles.heroIconBtn,
                {
                  borderRadius: radius.full,
                  backgroundColor: 'rgba(23, 23, 23, 0.8)',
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

            <Pressable
              onPress={handleToggleFollow}
              accessibilityRole="button"
              accessibilityLabel="Artist options"
              style={({ pressed }) => [
                styles.heroIconBtn,
                {
                  borderRadius: radius.full,
                  backgroundColor: 'rgba(23, 23, 23, 0.8)',
                  borderColor: colors.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons
                name="more-horiz"
                size={20}
                color={colors.primaryText}
              />
            </Pressable>
          </View>

          <View
            style={[
              styles.heroBottomMeta,
              {
                bottom: spacing.lg,
                left: spacing.lg,
                right: spacing.lg,
                gap: spacing.xs,
              },
            ]}
          >
            {!audiusArtist ? (
              <View style={[styles.verifiedRow, { gap: spacing.xs }]}>
                <MaterialIcons
                  name="verified"
                  size={16}
                  color={colors.primaryOrange}
                />
                <Text
                  style={[
                    typography.labelSm,
                    styles.uppercase,
                    { color: colors.primaryOrange },
                  ]}
                >
                  Verified Artist
                </Text>
              </View>
            ) : null}
            <Text style={[styles.artistDisplayName, { color: colors.primaryText }]}>
              {artist.name}
            </Text>
            {artist.listeners ? (
              <Text style={typography.monoSm}>{artist.listeners}</Text>
            ) : null}
          </View>
        </View>

        {/* Main Content */}
        <View
          style={[
            styles.mainBody,
            {
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              gap: spacing.section,
            },
          ]}
        >
          {/* Follow & Play Actions */}
          <View style={styles.actionsRow}>
            <Pressable
              onPress={handleToggleFollow}
              disabled={!followTarget}
              accessibilityRole="button"
              accessibilityLabel={isFollowing ? 'Unfollow artist' : 'Follow artist'}
              style={({ pressed }) => [
                styles.followBtn,
                {
                  borderRadius: radius.full,
                  backgroundColor: isFollowing
                    ? colors.primaryOrange
                    : colors.elevatedSurface,
                  borderColor: isFollowing ? colors.primaryOrange : colors.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  typography.button,
                  {
                    color: isFollowing ? colors.onPrimary : colors.primaryText,
                  },
                ]}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </Text>
            </Pressable>

            <View style={[styles.playCluster, { gap: spacing.sm }]}>
              <Pressable
                onPress={() => setIsShuffled((prev) => !prev)}
                accessibilityRole="button"
                accessibilityLabel="Shuffle artist"
                style={({ pressed }) => [
                  styles.shuffleBtn,
                  {
                    borderRadius: radius.full,
                    backgroundColor: colors.elevatedSurface,
                    borderColor: isShuffled ? colors.primaryOrange : colors.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <MaterialIcons
                  name="shuffle"
                  size={20}
                  color={isShuffled ? colors.primaryOrange : colors.primaryText}
                />
              </Pressable>

              <Pressable
                onPress={handlePlayTopTrack}
                accessibilityRole="button"
                accessibilityLabel={`Play ${artist.name}`}
                style={({ pressed }) => [
                  styles.playBtn,
                  {
                    borderRadius: radius.full,
                    backgroundColor: colors.primaryOrange,
                  },
                  pressed && { backgroundColor: colors.secondaryOrange },
                ]}
              >
                <MaterialIcons
                  name="play-arrow"
                  size={26}
                  color={colors.onPrimary}
                />
              </Pressable>
            </View>
          </View>
          {followError ? (
            <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
              {followError}
            </Text>
          ) : null}

          {/* Popular Songs */}
          <View style={{ gap: spacing.md }}>
            <SectionHeader title="Popular Songs" />
            <View style={{ gap: spacing.sm }}>
              {artist.popularSongs.length === 0 ? (
                <Text style={typography.bodySm}>
                  No public tracks found on Audius yet.
                </Text>
              ) : null}
              {artist.popularSongs.map((song, index) => {
                const isActive = activeSongId === song.id;
                return (
                  <Pressable
                    key={song.id}
                    onPress={() => handleSongPress(song, index)}
                    accessibilityRole="button"
                    accessibilityLabel={`${song.title}, ${song.plays}, ${song.duration}`}
                    style={({ pressed }) => [
                      styles.songRow,
                      {
                        borderRadius: radius.md,
                        padding: spacing.sm,
                        gap: spacing.md,
                        backgroundColor: isActive ? colors.surface : 'transparent',
                        borderColor: isActive ? colors.border : 'transparent',
                        borderWidth: isActive ? 1 : 0,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        typography.monoSm,
                        styles.rankNum,
                        {
                          color: isActive
                            ? colors.primaryOrange
                            : colors.secondaryText,
                        },
                      ]}
                    >
                      {index + 1}
                    </Text>
                    <Image
                      source={
                        typeof song.artworkUrl === 'string'
                          ? { uri: song.artworkUrl }
                          : song.artworkUrl
                      }
                      style={[
                        styles.songArtwork,
                        {
                          borderRadius: radius.thumb,
                          backgroundColor: colors.elevatedSurface,
                        },
                      ]}
                      resizeMode="cover"
                    />
                    <View style={styles.meta}>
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
                        {song.title}
                      </Text>
                      <Text style={typography.monoSm} numberOfLines={1}>
                        {song.plays}
                      </Text>
                    </View>
                    <Text style={typography.monoSm}>{song.duration}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Albums */}
          <View style={{ gap: spacing.md }}>
            <SectionHeader title="Albums" />
            <View style={[styles.albumsGrid, { gap: spacing.md }]}>
              {artist.albums.map((album) => (
                <Pressable
                  key={`${artist.id}-${album.title}`}
                  onPress={() =>
                    navigation.navigate('PlaylistDetails', {
                      playlistId: album.id,
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`${album.title}, ${album.subtitle}`}
                  style={({ pressed }) => [
                    styles.albumCard,
                    {
                      backgroundColor: colors.elevatedSurface,
                      borderColor: colors.border,
                      borderRadius: radius.md,
                      padding: 10,
                      gap: spacing.sm,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Image
                    source={
                      typeof album.artworkUrl === 'string'
                        ? { uri: album.artworkUrl }
                        : album.artworkUrl
                    }
                    style={[
                      styles.albumArtwork,
                      {
                        borderRadius: radius.thumb,
                        backgroundColor: colors.surface,
                      },
                    ]}
                    resizeMode="cover"
                  />
                  <View>
                    <Text style={typography.titleMd} numberOfLines={1}>
                      {album.title}
                    </Text>
                    <Text style={typography.bodySm} numberOfLines={1}>
                      {album.subtitle}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Related Artists */}
          <View style={{ gap: spacing.md }}>
            <SectionHeader title="Related Artists" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.lg }}
            >
              {artist.relatedArtists.map((rel) => (
                <Pressable
                  key={rel.id}
                  onPress={() =>
                    navigation.navigate('ArtistProfile', {
                      artistName: rel.name,
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`View ${rel.name}`}
                  style={({ pressed }) => [
                    styles.relatedCard,
                    { gap: spacing.sm },
                    pressed && styles.pressed,
                  ]}
                >
                  <Image
                    source={
                      typeof rel.avatarUrl === 'string'
                        ? { uri: rel.avatarUrl }
                        : rel.avatarUrl
                    }
                    style={[
                      styles.relatedAvatar,
                      {
                        borderRadius: radius.full,
                        borderColor: colors.border,
                        backgroundColor: colors.elevatedSurface,
                      },
                    ]}
                    resizeMode="cover"
                  />
                  <Text
                    style={[
                      typography.bodySm,
                      styles.relatedName,
                      { color: colors.primaryText },
                    ]}
                    numberOfLines={1}
                  >
                    {rel.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  heroContainer: {
    width: '100%',
    height: 288,
    overflow: 'hidden',
  },
  heroFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTopBar: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroIconBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBottomMeta: {
    position: 'absolute',
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uppercase: {
    textTransform: 'uppercase',
  },
  artistDisplayName: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    letterSpacing: -0.25,
  },
  mainBody: {
    width: '100%',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  followBtn: {
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  playCluster: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shuffleBtn: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankNum: {
    width: 20,
    textAlign: 'center',
  },
  songArtwork: {
    width: 44,
    height: 44,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  albumsGrid: {
    flexDirection: 'row',
  },
  albumCard: {
    flex: 1,
    borderWidth: 1,
  },
  albumArtwork: {
    width: '100%',
    aspectRatio: 1,
  },
  relatedCard: {
    width: 96,
    alignItems: 'center',
  },
  relatedAvatar: {
    width: 80,
    height: 80,
    borderWidth: 1,
  },
  relatedName: {
    textAlign: 'center',
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.85,
  },
});
