import { MaterialIcons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AlbumCard,
  AppIconButton,
  ArtistAvatarCard,
  CategoryChip,
  RecentlyPlayedCard,
  ScreenContainer,
  SectionHeader,
  SkeletonBox,
  SongRow,
} from '../components';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { getLatestTracks, getRecommendedTracks } from '../lib/audius';
import {
  getGenres,
  getPopularAlbums,
  getPopularArtists,
  getSongsByGenre,
} from '../lib/catalog';
import {
  getPersonalizedRecommendations,
  getRecentlyPlayedSongs,
} from '../lib/listening';
import { getProfile } from '../lib/profiles';
import { useNavigationDrawer } from '../navigation/DrawerContext';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/**
 * BeatCloud Home Screen with Spotify-inspired density, real user profile,
 * playable quick-access grid, genre filtering, and horizontal discovery shelves.
 */
export function HomeScreen({ navigation }) {
  const { colors, radius, spacing, typography } = useTheme();
  const { user } = useAuth();
  const { currentTrack, selectTrack } = usePlayer();
  const { openDrawer } = useNavigationDrawer();

  const [profile, setProfile] = useState(null);
  const [genres, setGenres] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [recommendedSongs, setRecommendedSongs] = useState([]);
  const [genreSongs, setGenreSongs] = useState([]);
  const [isLoadingGenre, setIsLoadingGenre] = useState(false);
  const [recentlyPlayedSongs, setRecentlyPlayedSongs] = useState([]);
  const [newDiscoveries, setNewDiscoveries] = useState([]);
  const [trendingAlbums, setTrendingAlbums] = useState([]);
  const [popularArtists, setPopularArtists] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [homeError, setHomeError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setHomeError(null);

    Promise.allSettled([
      getPersonalizedRecommendations({ limit: 10 }),
      getRecommendedTracks({ limit: 8 }),
      getRecentlyPlayedSongs({ limit: 8 }),
      getPopularAlbums({ page: 1, pageSize: 10 }),
      getPopularArtists({ page: 1, pageSize: 10 }),
      getLatestTracks({ limit: 10 }),
      getGenres(),
      user?.id ? getProfile(user.id) : Promise.resolve(null),
    ])
      .then(
        ([
          catalogResult,
          providerResult,
          recentResult,
          albumsResult,
          artistsResult,
          latestResult,
          genresResult,
          profileResult,
        ]) => {
          if (cancelled) return;

          const catalogTracks =
            catalogResult.status === 'fulfilled' ? catalogResult.value : [];
          const providerTracks =
            providerResult.status === 'fulfilled' ? providerResult.value : [];
          setRecommendedSongs(
            catalogTracks.length > 0 ? catalogTracks : providerTracks
          );
          setRecentlyPlayedSongs(
            recentResult.status === 'fulfilled' ? recentResult.value : []
          );
          setTrendingAlbums(
            albumsResult.status === 'fulfilled' ? albumsResult.value.items : []
          );
          setPopularArtists(
            artistsResult.status === 'fulfilled' ? artistsResult.value.items : []
          );
          setNewDiscoveries(
            latestResult.status === 'fulfilled' ? latestResult.value : []
          );
          setGenres(
            genresResult.status === 'fulfilled' ? genresResult.value : []
          );
          if (profileResult.status === 'fulfilled' && profileResult.value) {
            setProfile(profileResult.value);
          }

          const coreResults = [
            catalogResult,
            providerResult,
            recentResult,
            albumsResult,
            artistsResult,
          ];
          const allFailed = coreResults.every((r) => r.status === 'rejected');
          if (allFailed) {
            const firstReason = coreResults[0]?.reason;
            setHomeError(
              firstReason instanceof Error
                ? firstReason.message
                : 'Unable to load music right now.'
            );
          }
        }
      )
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [retryCount, user?.id]);

  useEffect(() => {
    if (selectedCategory === 'All') {
      setGenreSongs([]);
      setIsLoadingGenre(false);
      return undefined;
    }

    const matchedGenre = genres.find((g) => g.name === selectedCategory);
    if (!matchedGenre) {
      setGenreSongs([]);
      return undefined;
    }

    let cancelled = false;
    setIsLoadingGenre(true);
    getSongsByGenre(matchedGenre.id, { page: 1, pageSize: 10 })
      .then((res) => {
        if (!cancelled) setGenreSongs(res.items ?? []);
      })
      .catch(() => {
        if (!cancelled) setGenreSongs([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingGenre(false);
      });

    return () => {
      cancelled = true;
    };
  }, [genres, selectedCategory]);

  const categoryLabels = useMemo(
    () => ['All', ...genres.slice(0, 6).map((g) => g.name)],
    [genres]
  );

  const displayedRecommendations =
    selectedCategory === 'All' ? recommendedSongs : genreSongs;

  const recentRows = useMemo(
    () =>
      [
        recentlyPlayedSongs.slice(0, 2),
        recentlyPlayedSongs.slice(2, 4),
      ].filter((row) => row.length > 0),
    [recentlyPlayedSongs]
  );

  const displayName =
    profile?.display_name ||
    user?.user_metadata?.display_name ||
    user?.email?.split('@')[0] ||
    'BeatCloud';

  const avatarUrl = profile?.avatarDisplayUrl ?? null;

  const handlePlayTrack = useCallback(
    (track, list, listTitle) => {
      if (!track) return;
      const index = list.findIndex((item) => item.id === track.id);
      const upcoming = index >= 0 ? list.slice(index + 1) : [];
      selectTrack(track, upcoming, listTitle);
      navigation.navigate('FullPlayer');
    },
    [navigation, selectTrack]
  );

  return (
    <ScreenContainer edges={TOP_EDGES} padded={false}>
      {/* Top App Header */}
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.lg,
            paddingBottom: spacing.sm,
            gap: spacing.md,
          },
        ]}
      >
        <Pressable
          onPress={openDrawer}
          accessibilityRole="button"
          accessibilityLabel="Open navigation menu"
          style={({ pressed }) => [
            styles.avatarButton,
            {
              borderRadius: radius.full,
              borderColor: colors.border,
              backgroundColor: colors.elevatedSurface,
            },
            pressed && styles.pressed,
          ]}
        >
          {avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              style={styles.avatarImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.avatarFallback}>
              <MaterialIcons name="person" size={20} color={colors.secondaryText} />
            </View>
          )}
        </Pressable>

        <View style={styles.greetingContainer}>
          <Text style={typography.bodySm}>{getTimeGreeting()}</Text>
          <Text style={typography.headlineMd} numberOfLines={1}>
            {displayName}
          </Text>
        </View>

        <View style={[styles.headerActions, { gap: spacing.xs }]}>
          <AppIconButton
            size={38}
            accessibilityLabel="BeatCloud Charts"
            onPress={() => navigation.navigate('GlobalRankings')}
            icon={({ color }) => (
              <MaterialIcons name="leaderboard" size={20} color={color} />
            )}
          />
          <AppIconButton
            size={38}
            accessibilityLabel="Search music"
            onPress={() => navigation.navigate('Search')}
            icon={({ color }) => (
              <MaterialIcons name="search" size={20} color={color} />
            )}
          />
        </View>
      </View>

      {/* Scrollable Main Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            gap: spacing.section,
            paddingTop: spacing.sm,
            paddingBottom: spacing.xl,
          },
        ]}
      >
        {/* Genre Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.horizontalList,
            { paddingHorizontal: spacing.lg, gap: spacing.sm },
          ]}
        >
          {categoryLabels.map((category) => (
            <CategoryChip
              key={category}
              label={category}
              active={selectedCategory === category}
              onPress={() => setSelectedCategory(category)}
            />
          ))}
        </ScrollView>

        {homeError ? (
          <View
            style={[
              styles.errorBanner,
              {
                marginHorizontal: spacing.lg,
                padding: spacing.md,
                borderRadius: radius.md,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                gap: spacing.sm,
              },
            ]}
          >
            <Text style={[typography.bodySm, { color: colors.secondaryText, flex: 1 }]}>
              {homeError}
            </Text>
            <Pressable
              onPress={() => setRetryCount((c) => c + 1)}
              accessibilityRole="button"
              accessibilityLabel="Retry loading home"
              style={({ pressed }) => [
                styles.retryPill,
                {
                  borderRadius: radius.full,
                  backgroundColor: colors.primaryOrange,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[typography.labelSm, { color: colors.onPrimary }]}>
                Retry
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Recently Played 2x2 Quick-Access Grid */}
        {isLoading ? (
          <View style={[styles.section, { paddingHorizontal: spacing.lg, gap: spacing.md }]}>
            <SkeletonBox width={140} height={20} />
            <View style={{ gap: spacing.sm }}>
              <View style={[styles.gridRow, { gap: spacing.sm }]}>
                <SkeletonBox height={64} borderRadius={radius.md} style={{ flex: 1 }} />
                <SkeletonBox height={64} borderRadius={radius.md} style={{ flex: 1 }} />
              </View>
              <View style={[styles.gridRow, { gap: spacing.sm }]}>
                <SkeletonBox height={64} borderRadius={radius.md} style={{ flex: 1 }} />
                <SkeletonBox height={64} borderRadius={radius.md} style={{ flex: 1 }} />
              </View>
            </View>
          </View>
        ) : recentRows.length > 0 ? (
          <View
            style={[
              styles.section,
              { paddingHorizontal: spacing.lg, gap: spacing.md },
            ]}
          >
            <SectionHeader
              title="Recently Played"
              actionLabel="See all"
              onActionPress={() => navigation.navigate('Library')}
            />
            <View style={{ gap: spacing.sm }}>
              {recentRows.map((row, rowIndex) => (
                <View key={`rp-row-${rowIndex}`} style={[styles.gridRow, { gap: spacing.sm }]}>
                  {row.map((item) => (
                    <RecentlyPlayedCard
                      key={item.id}
                      title={item.title}
                      subtitle={item.artist ?? item.subtitle ?? 'Recently played'}
                      artworkUrl={item.artworkUrl}
                      onPress={() =>
                        handlePlayTrack(item, recentlyPlayedSongs, 'Recently Played')
                      }
                    />
                  ))}
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Made For You / Genre Filtered Songs */}
        <View
          style={[
            styles.section,
            { paddingHorizontal: spacing.lg, gap: spacing.md },
          ]}
        >
          <SectionHeader
            title={selectedCategory === 'All' ? 'Made For You' : `${selectedCategory} Mix`}
            actionLabel="Top Charts"
            onActionPress={() => navigation.navigate('GlobalRankings')}
          />
          {isLoading || isLoadingGenre ? (
            <View style={{ gap: spacing.sm }}>
              {[0, 1, 2, 3].map((idx) => (
                <SkeletonBox key={idx} height={64} borderRadius={radius.md} />
              ))}
            </View>
          ) : displayedRecommendations.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.lg,
                  gap: spacing.xs,
                },
              ]}
            >
              <Text style={typography.titleMd}>
                {selectedCategory === 'All'
                  ? 'No recommendations yet'
                  : `No ${selectedCategory} tracks found`}
              </Text>
              <Text style={typography.bodySm}>
                {selectedCategory === 'All'
                  ? 'Start listening or search for artists to personalize your home feed.'
                  : 'Try another genre or explore Search.'}
              </Text>
            </View>
          ) : (
            <View style={{ gap: spacing.xs }}>
              {displayedRecommendations.slice(0, 6).map((song) => (
                <SongRow
                  key={song.id}
                  title={song.title}
                  artist={song.artist}
                  duration={song.duration}
                  artworkUrl={song.artworkUrl}
                  isPlaying={currentTrack?.id === song.id}
                  onPress={() =>
                    handlePlayTrack(
                      song,
                      displayedRecommendations,
                      selectedCategory === 'All' ? 'Made For You' : `${selectedCategory} Mix`
                    )
                  }
                  onMorePress={() =>
                    navigation.navigate('ArtistProfile', {
                      artistName: song.artist,
                      artistId: song.artistId ?? undefined,
                    })
                  }
                />
              ))}
            </View>
          )}
        </View>

        {/* New Discoveries (Audius Latest) */}
        {isLoading ? (
          <View style={[styles.section, { gap: spacing.md }]}>
            <View style={{ paddingHorizontal: spacing.lg }}>
              <SkeletonBox width={150} height={20} />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
            >
              {[0, 1, 2].map((idx) => (
                <SkeletonBox key={idx} width={148} height={192} borderRadius={radius.md} />
              ))}
            </ScrollView>
          </View>
        ) : newDiscoveries.length > 0 ? (
          <View style={[styles.section, { gap: spacing.md }]}>
            <View style={{ paddingHorizontal: spacing.lg }}>
              <SectionHeader
                title="New Discoveries"
                actionLabel="Search"
                onActionPress={() => navigation.navigate('Search')}
              />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.horizontalList,
                {
                  paddingHorizontal: spacing.lg,
                  paddingBottom: spacing.xs,
                  gap: spacing.md,
                },
              ]}
            >
              {newDiscoveries.map((track) => (
                <AlbumCard
                  key={track.id}
                  title={track.title}
                  subtitle={track.artist ?? 'New release'}
                  artworkUrl={track.artworkUrl}
                  onPress={() =>
                    handlePlayTrack(track, newDiscoveries, 'New Discoveries')
                  }
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Trending Albums */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <View style={{ paddingHorizontal: spacing.lg }}>
            <SectionHeader title="Recommended Albums" />
          </View>
          {isLoading ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
            >
              {[0, 1, 2].map((idx) => (
                <SkeletonBox key={idx} width={148} height={192} borderRadius={radius.md} />
              ))}
            </ScrollView>
          ) : trendingAlbums.length === 0 ? (
            <Text style={[typography.bodySm, { paddingHorizontal: spacing.lg }]}>
              Recommended albums will appear as catalog play data grows.
            </Text>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.horizontalList,
                {
                  paddingHorizontal: spacing.lg,
                  paddingBottom: spacing.xs,
                  gap: spacing.md,
                },
              ]}
            >
              {trendingAlbums.map((album) => (
                <AlbumCard
                  key={album.id}
                  title={album.title}
                  subtitle={album.artist ? `Album · ${album.artist}` : 'Album'}
                  artworkUrl={album.artworkUrl}
                  onPress={() =>
                    navigation.navigate('Search', { query: album.title })
                  }
                />
              ))}
            </ScrollView>
          )}
        </View>

        {/* Popular Artists */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <View style={{ paddingHorizontal: spacing.lg }}>
            <SectionHeader title="Popular Artists" />
          </View>
          {isLoading ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}
            >
              {[0, 1, 2, 3].map((idx) => (
                <SkeletonBox key={idx} width={104} height={128} borderRadius={radius.full} />
              ))}
            </ScrollView>
          ) : popularArtists.length === 0 ? (
            <Text style={[typography.bodySm, { paddingHorizontal: spacing.lg }]}>
              Popular artists will appear when catalog play data is available.
            </Text>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.horizontalList,
                {
                  paddingHorizontal: spacing.lg,
                  paddingBottom: spacing.xs,
                  gap: spacing.lg,
                },
              ]}
            >
              {popularArtists.map((artist) => (
                <ArtistAvatarCard
                  key={artist.id}
                  name={artist.name}
                  avatarUrl={artist.avatarUrl}
                  onPress={() =>
                    navigation.navigate('ArtistProfile', {
                      artistName: artist.name,
                      artistId: artist.id,
                    })
                  }
                />
              ))}
            </ScrollView>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greetingContainer: {
    flex: 1,
    minWidth: 0,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarButton: {
    width: 38,
    height: 38,
    borderWidth: 1,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  horizontalList: {
    alignItems: 'flex-start',
  },
  section: {
    width: '100%',
  },
  gridRow: {
    flexDirection: 'row',
    width: '100%',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  retryPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  emptyCard: {
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.85,
  },
});
