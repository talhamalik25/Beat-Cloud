import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  BrowseCategoryCard,
  RecentSearchItem,
  ScreenContainer,
  SearchBar,
  SearchResultRow,
  SectionHeader,
  SkeletonBox,
} from '../components';
import { getSavedAlbums, saveAlbum, unsaveAlbum } from '../lib/favorites';
import { getSongsByGenre } from '../lib/catalog';
import { searchAudius, searchAudiusAlbums } from '../lib/audius';
import { searchITunes } from '../lib/itunes';
import { searchYouTubeVideos } from '../lib/youtube';
import {
  clearSearchHistory,
  getGenres,
  getRecentSearches,
  recordSearch,
  removeSearchHistory,
  searchMusic,
} from '../lib/search';
import { usePlayer } from '../context/PlayerContext';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];
const PAGE_SIZE = 10;

function normalizeSearchKey(value) {
  return typeof value === 'string'
    ? value
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
    : '';
}

function deduplicateSongResults(...groups) {
  const seen = new Set();
  return groups.flatMap((group) =>
    (Array.isArray(group) ? group : []).filter((item) => {
      if (!item || item.type !== 'song') return false;
      const key = `${normalizeSearchKey(item.title)}::${normalizeSearchKey(item.artist)}`;
      if (!key || key === '::' || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
  );
}

function getSubtitle(item) {
  if (item.type === 'artist') return 'Artist';
  if (item.type === 'album') {
    return item.artist ? `Album · ${item.artist}` : 'Album';
  }
  if (item.type === 'song') {
    return item.artist ? `Song · ${item.artist}` : 'Song';
  }
  return item.subtitle ?? 'Genre';
}

/**
 * BeatCloud Search & Explore Screen implementing the Stitch 5._search_explore layout.
 */
export function SearchScreen({ navigation, route }) {
  const { colors, radius, spacing, typography } = useTheme();
  const { selectTrack } = usePlayer();
  const [query, setQuery] = useState(route?.params?.query ?? '');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [recentSearches, setRecentSearches] = useState([]);
  const [genres, setGenres] = useState([]);
  const [savedAlbumIds, setSavedAlbumIds] = useState({});
  const [selectedSongId, setSelectedSongId] = useState(null);
  const [searchResults, setSearchResults] = useState({
    songs: [],
    videos: [],
    artists: [],
    albums: [],
    genres: [],
  });
  const [categoryResults, setCategoryResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [historyError, setHistoryError] = useState(null);
  const [albumError, setAlbumError] = useState(null);
  const [browseError, setBrowseError] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [retryToken, setRetryToken] = useState(0);
  const normalizedQuery = query.trim();
  const isFiltering = normalizedQuery.length > 0 || selectedCategory !== null;

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      getGenres(),
      getRecentSearches(),
      getSavedAlbums(),
    ]).then(([genresResult, recentResult, albumsResult]) => {
        if (!active) return;
        if (genresResult.status === 'fulfilled') {
          setGenres(genresResult.value);
          setBrowseError(null);
        } else {
          setBrowseError(
            genresResult.reason instanceof Error
              ? genresResult.reason.message
              : 'Unable to load genres.'
          );
        }
        if (recentResult.status === 'fulfilled') {
          setRecentSearches(recentResult.value);
          setHistoryError(null);
        } else {
          setHistoryError(
            recentResult.reason instanceof Error
              ? recentResult.reason.message
              : 'Unable to load recent searches.'
          );
        }
        if (albumsResult.status === 'fulfilled') {
          setSavedAlbumIds(
            Object.fromEntries(
              albumsResult.value.map((album) => [album.id, true])
            )
          );
          setAlbumError(null);
        } else {
          setAlbumError(
            albumsResult.reason instanceof Error
              ? albumsResult.reason.message
              : 'Unable to load saved albums.'
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const routeQuery = route?.params?.query;
    if (typeof routeQuery === 'string') {
      setQuery(routeQuery);
      setOffset(0);
      setSelectedCategory(null);
      navigation.setParams({ query: undefined });
    }
  }, [navigation, route?.params?.query]);

  const filteredResults = useMemo(() => {
    if (normalizedQuery) {
      return [
        ...searchResults.songs,
        ...searchResults.videos,
        ...searchResults.artists,
        ...searchResults.albums,
        ...searchResults.genres,
      ];
    }
    return categoryResults;
  }, [categoryResults, normalizedQuery, searchResults]);

  const categoryRows = useMemo(() => {
    const rows = [];
    for (let i = 0; i < genres.length; i += 2) {
      rows.push(genres.slice(i, i + 2));
    }
    return rows;
  }, [genres]);

  useEffect(() => {
    let active = true;
    const trimmed = normalizedQuery;
    if (!trimmed && selectedCategory === null) {
      setSearchResults({
        songs: [],
        videos: [],
        artists: [],
        albums: [],
        genres: [],
      });
      setCategoryResults([]);
      setIsSearching(false);
      setSearchFailed(false);
      setSearchError(null);
      setHasMore(false);
      return undefined;
    }

    setIsSearching(true);
    setSearchFailed(false);
    setSearchError(null);
    const handle = setTimeout(async () => {
      if (selectedCategory !== null && !trimmed) {
        const genre = genres.find((item) => item.name === selectedCategory);
        if (!genre) {
          if (active) {
            setCategoryResults([]);
            setIsSearching(false);
          }
          return;
        }
        try {
          const result = await getSongsByGenre(genre.id, {
            page: Math.floor(offset / PAGE_SIZE) + 1,
            pageSize: PAGE_SIZE,
          });
          if (!active) return;
          setCategoryResults((previous) =>
            offset === 0
              ? result.items.map((item) => ({
                  ...item,
                  subtitle: getSubtitle(item),
                }))
              : [
                  ...previous,
                  ...result.items.map((item) => ({
                    ...item,
                    subtitle: getSubtitle(item),
                  })),
                ]
          );
          setHasMore(result.hasMore);
        } catch (error) {
          if (!active) return;
          setSearchError(
            error instanceof Error ? error.message : 'Unable to load this genre.'
          );
          setSearchFailed(true);
        } finally {
          if (active) setIsSearching(false);
        }
        return;
      }

      const results = await Promise.allSettled([
        searchMusic(trimmed, { limit: PAGE_SIZE, offset }),
        searchAudius(trimmed, { limit: PAGE_SIZE, offset }),
        searchAudiusAlbums(trimmed, { limit: PAGE_SIZE, offset }),
        offset === 0
          ? searchITunes(trimmed, { limit: PAGE_SIZE, country: 'pk' })
          : Promise.resolve([]),
        offset === 0
          ? searchYouTubeVideos(trimmed, {
              maxResults: 20,
              regionCode: 'PK',
              relevanceLanguage: 'ur',
              videoCategoryId: '10',
            })
          : Promise.resolve({ items: [] }),
      ]);
      if (!active) return;

      const [
        catalogResult,
        audiusResult,
        audiusAlbumsResult,
        iTunesResult,
        youTubeResult,
      ] = results;
      const errors = results
        .filter((result) => result.status === 'rejected')
        .map((result) => result.reason);
      if (errors.length === results.length) {
        setSearchFailed(true);
        setSearchError(
          errors[0] instanceof Error
            ? errors[0].message
            : 'Could not search the music catalog.'
        );
        setIsSearching(false);
        return;
      }

      const catalog = catalogResult.status === 'fulfilled' ? catalogResult.value : null;
      const audius =
        audiusResult.status === 'fulfilled' ? audiusResult.value : null;
      const audiusAlbums =
        audiusAlbumsResult.status === 'fulfilled'
          ? audiusAlbumsResult.value
          : [];
      const iTunesTracks =
        iTunesResult.status === 'fulfilled' && Array.isArray(iTunesResult.value)
          ? iTunesResult.value
          : [];
      const youTubeVideos =
        youTubeResult.status === 'fulfilled' &&
        Array.isArray(youTubeResult.value?.items)
          ? youTubeResult.value.items
          : [];
      const nextResults = {
        songs: deduplicateSongResults(
          (catalog?.songs.items ?? []).map((item) => ({
            ...item,
            subtitle: getSubtitle(item),
          })),
          audius?.tracks ?? [],
          iTunesTracks
        ),
        videos: youTubeVideos,
        artists: [
          ...(catalog?.artists.items ?? []).map((item) => ({
            ...item,
            subtitle: getSubtitle(item),
          })),
          ...(audius?.artists ?? []),
        ],
        albums: [
          ...(catalog?.albums.items ?? []).map((item) => ({
            ...item,
            subtitle: getSubtitle(item),
          })),
          ...audiusAlbums.map((item) => ({
            ...item,
            subtitle: getSubtitle(item),
          })),
        ],
        genres: (catalog?.genres.items ?? []).map((item) => ({
          ...item,
          subtitle: getSubtitle(item),
        })),
      };
      setSearchResults((previous) =>
        offset === 0
          ? nextResults
          : {
              songs: [...previous.songs, ...nextResults.songs],
              videos: [...previous.videos, ...nextResults.videos],
              artists: [...previous.artists, ...nextResults.artists],
              albums: [...previous.albums, ...nextResults.albums],
              genres: [...previous.genres, ...nextResults.genres],
            }
      );
      setHasMore(
        Boolean(catalog?.songs.hasMore) ||
          Boolean(catalog?.artists.hasMore) ||
          Boolean(catalog?.albums.hasMore) ||
          Boolean(catalog?.genres.hasMore) ||
          (audius?.tracks.length ?? 0) === PAGE_SIZE ||
          (audius?.artists.length ?? 0) === PAGE_SIZE ||
          audiusAlbums.length === PAGE_SIZE
      );
      if (errors.length > 0) {
        setSearchError(
          'Some search sources are unavailable. Showing results from the sources that responded.'
        );
      }
      setIsSearching(false);
    }, 350);

    return () => {
      active = false;
      clearTimeout(handle);
    };
  }, [genres, normalizedQuery, offset, retryToken, selectedCategory]);

  const addToRecentSearches = async (term) => {
    try {
      const saved = await recordSearch(term);
      if (!saved) {
        throw new Error('Sign in to save recent searches.');
      }
      const recentEntry = {
        id: term,
        query: term,
        title: term,
        subtitle: 'Recent search',
        type: 'search',
        artworkUrl: null,
      };
      setRecentSearches((previous) => [
        recentEntry,
        ...previous.filter(
          (existing) => existing.query.toLowerCase() !== term.toLowerCase()
        ),
      ]);
      setHistoryError(null);
    } catch (error) {
      setHistoryError(
        error instanceof Error ? error.message : 'Unable to save this search.'
      );
    }
  };

  const handleClearSearch = () => {
    setQuery('');
    setOffset(0);
    setSelectedCategory(null);
  };

  const handleClearFilters = () => {
    setQuery('');
    setSelectedCategory(null);
    setOffset(0);
  };

  const handleClearRecent = async () => {
    try {
      await clearSearchHistory();
      setRecentSearches([]);
      setHistoryError(null);
    } catch (error) {
      setHistoryError(
        error instanceof Error ? error.message : 'Unable to clear search history.'
      );
    }
  };

  const handleRemoveRecent = async (queryToRemove) => {
    try {
      await removeSearchHistory(queryToRemove);
      setRecentSearches((previous) =>
        previous.filter((item) => item.query !== queryToRemove)
      );
      setHistoryError(null);
    } catch (error) {
      setHistoryError(
        error instanceof Error ? error.message : 'Unable to remove this search.'
      );
    }
  };

  const handleRecentPress = (item) => {
    setSelectedCategory(null);
    setOffset(0);
    setQuery(item.query ?? item.title);
  };

  const handleCategoryPress = (categoryName) => {
    setQuery('');
    setOffset(0);
    setSelectedCategory((prev) => (prev === categoryName ? null : categoryName));
  };

  const handleResultPress = (item) => {
    const searchTerm = normalizedQuery || selectedCategory;
    if (searchTerm) void addToRecentSearches(searchTerm);

    if (item.type === 'genre') {
      setSelectedCategory(item.name ?? item.title);
      setQuery('');
      setOffset(0);
      return;
    }

    if (item.type === 'video' && item.audioProvider === 'youtube') {
      navigation.navigate('YouTubePlayer', { video: item });
      return;
    }

    if (item.type === 'song') {
      if (item.audioProvider === 'itunes' && !item.previewUrl) {
        setSelectedSongId(null);
        setSearchError(
          'This iTunes result has no playable preview. Metadata is available, but playback is unavailable.'
        );
        return;
      }
      setSelectedSongId((prev) => (prev === item.id ? null : item.id));
      const songResults = filteredResults.filter(
        (result) => result.type === 'song'
      );
      const index = songResults.findIndex((result) => result.id === item.id);
      const upcomingSongs = songResults.slice(index + 1);
      selectTrack(item, upcomingSongs, 'Search');
      navigation.navigate('FullPlayer');
      return;
    }

    if (item.type === 'album') {
      if (item.audiusId) return;
      navigation.navigate('Library', { filter: 'Albums' });
      return;
    }

    if (item.type === 'artist') {
      navigation.navigate('ArtistProfile', {
        artistName: item.title,
        audiusArtist: item.audiusId ? item : undefined,
        artistId: item.audiusId ? undefined : item.id,
      });
    }
  };

  const resultsTitle = selectedCategory
    ? `${selectedCategory} Songs`
    : 'Search Results';
  const handleQueryChange = (nextQuery) => {
    setQuery(nextQuery);
    setOffset(0);
    setSelectedCategory(null);
    setSelectedSongId(null);
  };

  const handleToggleAlbumSave = async (album) => {
    try {
      if (savedAlbumIds[album.id]) {
        await unsaveAlbum(album.id);
        setSavedAlbumIds((previous) => ({
          ...previous,
          [album.id]: false,
        }));
      } else {
        await saveAlbum(album.id);
        setSavedAlbumIds((previous) => ({
          ...previous,
          [album.id]: true,
        }));
      }
      setAlbumError(null);
    } catch (error) {
      setAlbumError(
        error instanceof Error ? error.message : 'Unable to update saved albums.'
      );
    }
  };

  return (
    <ScreenContainer edges={TOP_EDGES} padded={false}>
      {/* Top Header & Search Input */}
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
        <Text style={typography.headlineLgMobile}>Search</Text>
        <SearchBar
          value={query}
          onChangeText={handleQueryChange}
          onClear={handleClearSearch}
        />
      </View>

      {/* Scrollable Main Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: spacing.lg,
            gap: spacing.section,
            paddingBottom: spacing.xl,
          },
        ]}
      >
        {/* Recent Searches */}
        {!isFiltering && recentSearches.length > 0 ? (
          <View style={[styles.section, { gap: spacing.md }]}>
            <SectionHeader
              title="Recent Searches"
              actionLabel="Clear"
              onActionPress={handleClearRecent}
            />
            <View style={{ gap: spacing.xs }}>
              {recentSearches.map((item) => (
                <RecentSearchItem
                  key={item.id}
                  item={item}
                  onPress={() => handleRecentPress(item)}
                  onRemove={() => handleRemoveRecent(item.query)}
                />
              ))}
            </View>
          </View>
        ) : null}
        {historyError ? (
          <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
            {historyError}
          </Text>
        ) : null}
        {albumError ? (
          <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
            {albumError}
          </Text>
        ) : null}

        {/* Top Results / Filtered Results */}
        {isFiltering ? (
          <View style={[styles.section, { gap: spacing.md }]}>
            <SectionHeader
              title={resultsTitle}
              actionLabel="Reset"
              onActionPress={handleClearFilters}
            />
            {isSearching && filteredResults.length === 0 ? (
              <View style={{ gap: spacing.sm }}>
                {[0, 1, 2, 3, 4].map((idx) => (
                  <SkeletonBox key={idx} height={64} borderRadius={radius.md} />
                ))}
              </View>
            ) : searchFailed ? (
              <View style={[styles.errorState, { gap: spacing.sm }]}>
                <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
                  {searchError}
                </Text>
                <Pressable
                  onPress={() => setRetryToken((token) => token + 1)}
                  accessibilityRole="button"
                  style={({ pressed }) => pressed && styles.pressed}
                >
                  <Text style={[typography.labelSm, { color: colors.primaryOrange }]}>
                    Retry
                  </Text>
                </Pressable>
              </View>
            ) : filteredResults.length > 0 ? (
              <View style={{ gap: spacing.lg }}>
                {searchError ? (
                  <Text style={[typography.bodySm, { color: colors.secondaryText }]}>
                    {searchError}
                  </Text>
                ) : null}
                {normalizedQuery ? (
                  [
                    { key: 'songs', title: 'Songs', items: searchResults.songs },
                    { key: 'videos', title: 'YouTube Videos', items: searchResults.videos },
                    { key: 'artists', title: 'Artists', items: searchResults.artists },
                    { key: 'albums', title: 'Albums', items: searchResults.albums },
                    { key: 'genres', title: 'Genres', items: searchResults.genres },
                  ]
                    .filter((group) => group.items.length > 0)
                    .map((group) => (
                      <View key={group.key} style={{ gap: spacing.sm }}>
                        <Text
                          style={[
                            typography.label,
                            { color: colors.secondaryText },
                          ]}
                        >
                          {group.title}
                        </Text>
                        {group.items.map((item) => (
                          <SearchResultRow
                            key={`${item.type}-${item.id}`}
                            item={item}
                            isSelected={item.type === 'song' && selectedSongId === item.id}
                            isSaved={Boolean(savedAlbumIds[item.id])}
                            onSave={
                              item.type === 'album' && !item.audiusId
                                ? () => void handleToggleAlbumSave(item)
                                : undefined
                            }
                            onPress={() => handleResultPress(item)}
                          />
                        ))}
                      </View>
                    ))
                ) : (
                  <View style={{ gap: spacing.sm }}>
                    {filteredResults.map((item) => (
                      <SearchResultRow
                        key={`${item.type}-${item.id}`}
                        item={item}
                        isSelected={item.type === 'song' && selectedSongId === item.id}
                        isSaved={Boolean(savedAlbumIds[item.id])}
                        onSave={
                          item.type === 'album' && !item.audiusId
                            ? () => void handleToggleAlbumSave(item)
                            : undefined
                        }
                        onPress={() => handleResultPress(item)}
                      />
                    ))}
                  </View>
                )}
                {hasMore ? (
                  <Pressable
                    onPress={() => setOffset((current) => current + PAGE_SIZE)}
                    disabled={isSearching}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.loadMoreButton,
                      { borderColor: colors.border, borderRadius: radius.full },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[typography.labelSm, { color: colors.primaryOrange }]}>
                      {isSearching ? 'Loading...' : 'Load more'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <View
                style={[
                  styles.emptyState,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                    padding: spacing.lg,
                    gap: spacing.sm,
                  },
                ]}
              >
                <Text style={typography.titleMd}>No matching results</Text>
                <Text style={typography.bodySm}>
                  Try another song, artist, album, genre, or clear your active filter.
                </Text>
              </View>
            )}
          </View>
        ) : null}

        {/* Browse All Categories */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <SectionHeader title="Browse All" />
          {browseError ? (
            <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
              {browseError}
            </Text>
          ) : categoryRows.length > 0 ? (
            <View style={{ gap: spacing.md }}>
              {categoryRows.map((row, rowIndex) => (
                <View
                  key={`genre-row-${rowIndex}`}
                  style={[styles.gridRow, { gap: spacing.md }]}
                >
                  {row.map((genre) => (
                    <BrowseCategoryCard
                      key={genre.id}
                      name={genre.name}
                      active={selectedCategory === genre.name}
                      onPress={() => handleCategoryPress(genre.name)}
                    />
                  ))}
                </View>
              ))}
            </View>
          ) : (
            <Text style={typography.bodySm}>
              Genres will appear when the catalog contains them.
            </Text>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
  },
  section: {
    width: '100%',
  },
  gridRow: {
    flexDirection: 'row',
    width: '100%',
  },
  emptyState: {
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  errorState: {
    alignItems: 'flex-start',
  },
  loadMoreButton: {
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderWidth: 1,
  },
  resetButton: {
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pressed: {
    opacity: 0.85,
  },
});
