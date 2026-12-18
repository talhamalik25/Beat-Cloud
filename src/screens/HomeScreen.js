import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AlbumCard,
  AppIconButton,
  ArtistAvatarCard,
  CategoryChip,
  FeaturedMixBanner,
  RecentlyPlayedCard,
  ScreenContainer,
  SectionHeader,
  SongRow,
} from '../components';
import {
  FEATURED_MIX,
  MUSIC_CATEGORIES,
  USER_PROFILE,
} from '../data/homeData';
import { getRecommendedTracks } from '../lib/audius';
import {
  getPopularAlbums,
  getPopularArtists,
} from '../lib/catalog';
import {
  getPersonalizedRecommendations,
  getRecentlyPlayedSongs,
} from '../lib/listening';
import { usePlayer } from '../context/PlayerContext';
import { useNavigationDrawer } from '../navigation/DrawerContext';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];

/**
 * BeatCloud Home Screen implementing the Stitch 4._home layout.
 */
export function HomeScreen({ navigation }) {
  const { colors, radius, spacing, typography } = useTheme();
  const { selectTrack } = usePlayer();
  const { openDrawer } = useNavigationDrawer();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeSongId, setActiveSongId] = useState(null);
  const [recommendedSongs, setRecommendedSongs] = useState([]);
  const [recentlyPlayedSongs, setRecentlyPlayedSongs] = useState([]);
  const [trendingAlbums, setTrendingAlbums] = useState([]);
  const [popularArtists, setPopularArtists] = useState([]);
  const [homeError, setHomeError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      getPersonalizedRecommendations({ limit: 10 }),
      getRecommendedTracks({ limit: 5 }),
      getRecentlyPlayedSongs({ limit: 8 }),
      getPopularAlbums({ page: 1, pageSize: 10 }),
      getPopularArtists({ page: 1, pageSize: 10 }),
    ]).then(([catalogResult, providerResult, recentResult, albumsResult, artistsResult]) => {
      if (cancelled) return;
      const catalogTracks =
        catalogResult.status === 'fulfilled' ? catalogResult.value : [];
      const providerTracks =
        providerResult.status === 'fulfilled' ? providerResult.value : [];
      const recommendations =
        catalogTracks.length > 0 ? catalogTracks : providerTracks;
      setRecommendedSongs(recommendations);
      setActiveSongId(recommendations[0]?.id ?? null);
      setRecentlyPlayedSongs(
        recentResult.status === 'fulfilled' ? recentResult.value : []
      );
      setTrendingAlbums(
        albumsResult.status === 'fulfilled' ? albumsResult.value.items : []
      );
      setPopularArtists(
        artistsResult.status === 'fulfilled' ? artistsResult.value.items : []
      );
      const rejected = [
        catalogResult,
        providerResult,
        recentResult,
        albumsResult,
        artistsResult,
      ]
        .find((result) => result.status === 'rejected');
      if (rejected) {
        setHomeError(
          rejected.reason instanceof Error
            ? rejected.reason.message
            : 'Some home music data could not be loaded.'
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const recentRows = [
    recentlyPlayedSongs.slice(0, 2),
    recentlyPlayedSongs.slice(2, 4),
  ].filter((row) => row.length > 0);

  return (
    <ScreenContainer edges={TOP_EDGES} padded={false}>
      {/* Top App Header */}
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.lg,
            paddingBottom: spacing.md,
            gap: spacing.md,
          },
        ]}
      >
        <View style={styles.greetingContainer}>
          <Text style={typography.bodySm}>{USER_PROFILE.greeting}</Text>
          <Text style={typography.headlineLgMobile} numberOfLines={1}>
            {USER_PROFILE.name}
          </Text>
        </View>

        <View style={[styles.headerActions, { gap: spacing.sm }]}>
          <AppIconButton
            size={40}
            accessibilityLabel="BeatCloud Charts"
            onPress={() => navigation.navigate('GlobalRankings')}
            icon={({ color }) => (
              <MaterialIcons name="leaderboard" size={20} color={color} />
            )}
            style={styles.headerIconBtn}
          />
          <AppIconButton
            size={40}
            accessibilityLabel="Search music"
            onPress={() => navigation.navigate('Search')}
            icon={({ color }) => (
              <MaterialIcons name="search" size={20} color={color} />
            )}
            style={styles.headerIconBtn}
          />
          <Pressable
            onPress={openDrawer}
            accessibilityRole="button"
            accessibilityLabel="Open navigation menu"
            style={({ pressed }) => [
              styles.avatarButton,
              {
                borderRadius: radius.full,
                borderColor: colors.primaryOrange,
              },
              pressed && styles.pressed,
            ]}
          >
            {USER_PROFILE.avatarUrl ? (
              <Image
                source={
                  typeof USER_PROFILE.avatarUrl === 'string'
                    ? { uri: USER_PROFILE.avatarUrl }
                    : USER_PROFILE.avatarUrl
                }
                style={styles.avatarImage}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.avatarFallback, { backgroundColor: colors.elevatedSurface }]}>
                <MaterialIcons name="person" size={22} color={colors.secondaryText} />
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {/* Scrollable Main Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            gap: spacing.section,
            paddingBottom: spacing.xl,
          },
        ]}
      >
        {/* Music Category Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.horizontalList,
            { paddingHorizontal: spacing.lg, gap: spacing.sm },
          ]}
        >
          {MUSIC_CATEGORIES.map((category) => (
            <CategoryChip
              key={category}
              label={category}
              active={selectedCategory === category}
              onPress={() => setSelectedCategory(category)}
            />
          ))}
        </ScrollView>

        {/* Recently Played 2x2 Compact Grid */}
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
            {recentRows.length === 0 ? (
              <Text style={typography.bodySm}>
                Start playing a track to build your recent history.
              </Text>
            ) : recentRows.map((row, rowIndex) => (
              <View key={`rp-row-${rowIndex}`} style={[styles.gridRow, { gap: spacing.sm }]}>
                {row.map((item) => (
                  <RecentlyPlayedCard
                    key={item.id}
                    title={item.title}
                    subtitle={item.artist ?? item.subtitle ?? 'Recently played'}
                    artworkUrl={item.artworkUrl}
                  />
                ))}
              </View>
            ))}
          </View>
        </View>

        {/* Featured Playlist Banner */}
        <View style={{ paddingHorizontal: spacing.lg }}>
          <FeaturedMixBanner
            eyebrow={FEATURED_MIX.eyebrow}
            title={FEATURED_MIX.title}
            subtitle={FEATURED_MIX.subtitle}
            artworkUrl={FEATURED_MIX.artworkUrl}
          />
        </View>

        {/* Recommended Songs */}
        <View
          style={[
            styles.section,
            { paddingHorizontal: spacing.lg, gap: spacing.md },
          ]}
        >
          <SectionHeader
            title="Recommended Songs"
            actionLabel="Top Charts"
            onActionPress={() => navigation.navigate('GlobalRankings')}
          />
          <View style={{ gap: spacing.sm }}>
            {homeError ? (
              <Text style={[typography.bodySm, { color: colors.secondaryText }]}>
                {homeError}
              </Text>
            ) : null}
            {recommendedSongs.length === 0 ? (
              <Text style={typography.bodySm}>
                Recommendations will appear as you listen and save music.
              </Text>
            ) : recommendedSongs.map((song) => (
              <SongRow
                key={song.id}
                title={song.title}
                artist={song.artist}
                duration={song.duration}
                artworkUrl={song.artworkUrl}
                isPlaying={activeSongId === song.id}
                onPress={() => {
                  setActiveSongId(song.id);
                  const index = recommendedSongs.findIndex((item) => item.id === song.id);
                  selectTrack(
                    song,
                    recommendedSongs.slice(index + 1),
                    'Recommended Songs'
                  );
                  navigation.navigate('FullPlayer');
                }}
              />
            ))}
          </View>
        </View>

        {/* Trending Albums */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <View style={{ paddingHorizontal: spacing.lg }}>
            <SectionHeader title="Trending Albums" />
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
            {trendingAlbums.length === 0 ? (
              <Text style={[typography.bodySm, { marginLeft: spacing.lg }]}>
                Popular albums will appear when catalog play data is available.
              </Text>
            ) : trendingAlbums.map((album) => (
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
        </View>

        {/* Popular Artists */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <View style={{ paddingHorizontal: spacing.lg }}>
            <SectionHeader title="Popular Artists" />
          </View>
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
            {popularArtists.length === 0 ? (
              <Text style={[typography.bodySm, { marginLeft: spacing.lg }]}>
                Popular artists will appear when catalog play data is available.
              </Text>
            ) : popularArtists.map((artist) => (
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
  headerIconBtn: {
    borderWidth: 1,
  },
  avatarButton: {
    width: 40,
    height: 40,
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
  pressed: {
    opacity: 0.85,
  },
});
