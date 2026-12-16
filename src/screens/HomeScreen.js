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
  POPULAR_ARTISTS,
  RECENTLY_PLAYED,
  RECOMMENDED_SONGS,
  TRENDING_ALBUMS,
  USER_PROFILE,
} from '../data/homeData';
import { getRecommendedTracks } from '../lib/audius';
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
  const [activeSongId, setActiveSongId] = useState(RECOMMENDED_SONGS[0].id);
  const [recommendedSongs, setRecommendedSongs] = useState(RECOMMENDED_SONGS);

  useEffect(() => {
    let cancelled = false;
    getRecommendedTracks({ limit: 5 })
      .then((tracks) => {
        if (!cancelled && tracks.length > 0) {
          setRecommendedSongs(tracks);
          setActiveSongId(tracks[0].id);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const recentRows = [
    RECENTLY_PLAYED.slice(0, 2),
    RECENTLY_PLAYED.slice(2, 4),
  ];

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
            {recentRows.map((row, rowIndex) => (
              <View key={`rp-row-${rowIndex}`} style={[styles.gridRow, { gap: spacing.sm }]}>
                {row.map((item) => (
                  <RecentlyPlayedCard
                    key={item.id}
                    title={item.title}
                    subtitle={item.subtitle}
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
            {recommendedSongs.map((song) => (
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
            {TRENDING_ALBUMS.map((album) => (
              <AlbumCard
                key={album.id}
                title={album.title}
                subtitle={album.subtitle}
                artworkUrl={album.artworkUrl}
                onPress={() =>
                  navigation.navigate('PlaylistDetails', {
                    playlistId:
                      album.title === 'Concrete Gold'
                        ? 'concrete-gold'
                        : album.title === 'Signal Fire'
                          ? 'signal-fire'
                          : 'late-night-focus',
                  })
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
            {POPULAR_ARTISTS.map((artist) => (
              <ArtistAvatarCard
                key={artist.id}
                name={artist.name}
                avatarUrl={artist.avatarUrl}
                onPress={() =>
                  navigation.navigate('ArtistProfile', {
                    artistName: artist.name,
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
