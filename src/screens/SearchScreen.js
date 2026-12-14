import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  BrowseCategoryCard,
  RecentSearchItem,
  ScreenContainer,
  SearchBar,
  SearchResultRow,
  SectionHeader,
} from '../components';
import {
  BROWSE_CATEGORIES,
  INITIAL_RECENT_SEARCHES,
  SEARCH_CATALOG,
} from '../data/searchData';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];

/**
 * BeatCloud Search & Explore Screen implementing the Stitch 5._search_explore layout.
 */
export function SearchScreen({ navigation }) {
  const { colors, radius, spacing, typography } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [recentSearches, setRecentSearches] = useState(INITIAL_RECENT_SEARCHES);
  const [selectedSongId, setSelectedSongId] = useState(null);

  const normalizedQuery = query.trim().toLowerCase();
  const isFiltering = normalizedQuery.length > 0 || selectedCategory !== null;

  const filteredResults = useMemo(() => {
    if (!isFiltering) {
      return SEARCH_CATALOG.filter((item) => item.featured);
    }

    return SEARCH_CATALOG.filter((item) => {
      const matchesCategory =
        selectedCategory === null ||
        item.genre.toLowerCase() === selectedCategory.toLowerCase();

      if (!matchesCategory) {
        return false;
      }

      if (normalizedQuery.length === 0) {
        return true;
      }

      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.subtitle.toLowerCase().includes(normalizedQuery) ||
        item.genre.toLowerCase().includes(normalizedQuery) ||
        item.type.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [isFiltering, normalizedQuery, selectedCategory]);

  const categoryRows = useMemo(() => {
    const rows = [];
    for (let i = 0; i < BROWSE_CATEGORIES.length; i += 2) {
      rows.push(BROWSE_CATEGORIES.slice(i, i + 2));
    }
    return rows;
  }, []);

  const addToRecentSearches = (item) => {
    const recentEntry = {
      id: item.id,
      type: item.type,
      title: item.title,
      subtitle: item.type === 'artist' ? 'Artist' : item.subtitle,
      artworkUrl: item.artworkUrl,
    };

    setRecentSearches((prev) => [
      recentEntry,
      ...prev.filter((existing) => existing.title !== item.title),
    ]);
  };

  const handleClearSearch = () => {
    setQuery('');
  };

  const handleClearFilters = () => {
    setQuery('');
    setSelectedCategory(null);
  };

  const handleClearRecent = () => {
    setRecentSearches([]);
  };

  const handleRemoveRecent = (id) => {
    setRecentSearches((prev) => prev.filter((item) => item.id !== id));
  };

  const handleRecentPress = (item) => {
    setSelectedCategory(null);
    setQuery(item.title);
  };

  const handleCategoryPress = (categoryName) => {
    setSelectedCategory((prev) => (prev === categoryName ? null : categoryName));
  };

  const handleResultPress = (item) => {
    addToRecentSearches(item);

    if (item.type === 'song') {
      setSelectedSongId((prev) => (prev === item.id ? null : item.id));
      return;
    }

    if (item.type === 'album') {
      navigation.navigate('Library', { selectedAlbum: item.title });
      return;
    }

    if (item.type === 'artist') {
      navigation.navigate('ArtistProfile', { artistName: item.title });
    }
  };

  const resultsTitle = selectedCategory
    ? `${selectedCategory} Results`
    : isFiltering
      ? 'Top Results'
      : 'Top Results';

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
          onChangeText={setQuery}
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
                  onRemove={() => handleRemoveRecent(item.id)}
                />
              ))}
            </View>
          </View>
        ) : null}

        {/* Top Results / Filtered Results */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <SectionHeader
            title={resultsTitle}
            actionLabel={isFiltering ? 'Reset' : undefined}
            onActionPress={isFiltering ? handleClearFilters : undefined}
          />
          {filteredResults.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              {filteredResults.map((item) => (
                <SearchResultRow
                  key={item.id}
                  item={item}
                  isSelected={item.type === 'song' && selectedSongId === item.id}
                  onPress={() => handleResultPress(item)}
                />
              ))}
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
                Try another song, artist, album, or clear your active filter.
              </Text>
              <Pressable
                onPress={handleClearFilters}
                accessibilityRole="button"
                accessibilityLabel="Clear search and filters"
                style={({ pressed }) => [
                  styles.resetButton,
                  {
                    backgroundColor: colors.primaryOrange,
                    borderRadius: radius.full,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[typography.labelSm, { color: colors.onPrimary }]}>
                  Reset Search
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Browse All Categories */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <SectionHeader title="Browse All" />
          <View style={{ gap: spacing.md }}>
            {categoryRows.map((row, rowIndex) => (
              <View
                key={`cat-row-${rowIndex}`}
                style={[styles.gridRow, { gap: spacing.md }]}
              >
                {row.map((category) => (
                  <BrowseCategoryCard
                    key={category.id}
                    name={category.name}
                    artworkUrl={category.artworkUrl}
                    active={selectedCategory === category.name}
                    onPress={() => handleCategoryPress(category.name)}
                  />
                ))}
              </View>
            ))}
          </View>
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
  resetButton: {
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pressed: {
    opacity: 0.85,
  },
});
