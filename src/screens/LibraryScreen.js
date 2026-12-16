import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  CategoryChip,
  LibraryItemRow,
  LikedSongsCard,
  ScreenContainer,
  SectionHeader,
} from '../components';
import {
  INITIAL_LIBRARY_ITEMS,
  LIBRARY_FILTERS,
  LIBRARY_RECENTLY_PLAYED,
  LIBRARY_USER,
  LIKED_SONGS_SUMMARY,
} from '../data/libraryData';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];

/**
 * BeatCloud Library Screen implementing the Stitch 6._library layout.
 */
export function LibraryScreen({ navigation, route }) {
  const { colors, radius, spacing, typography } = useTheme();
  const [selectedFilter, setSelectedFilter] = useState(
    route.params?.filter && LIBRARY_FILTERS.includes(route.params.filter)
      ? route.params.filter
      : 'All'
  );
  const [sortOrder, setSortOrder] = useState('Recent');
  const [libraryItems, setLibraryItems] = useState(INITIAL_LIBRARY_ITEMS);
  const [isCreating, setIsCreating] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  useEffect(() => {
    const nextFilter = route.params?.filter;
    if (nextFilter && LIBRARY_FILTERS.includes(nextFilter)) {
      setSelectedFilter(nextFilter);
    }
  }, [route.params?.filter]);

  const filteredItems = useMemo(() => {
    const base = libraryItems.filter((item) => {
      if (selectedFilter === 'Playlists') return item.type === 'playlist';
      if (selectedFilter === 'Albums') return item.type === 'album';
      return true;
    });

    if (sortOrder === 'A–Z') {
      return [...base].sort((a, b) => a.title.localeCompare(b.title));
    }

    return [...base].sort((a, b) => a.order - b.order);
  }, [libraryItems, selectedFilter, sortOrder]);

  const handleToggleSort = () => {
    setSortOrder((prev) => (prev === 'Recent' ? 'A–Z' : 'Recent'));
  };

  const handleCreatePlaylist = () => {
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;

    const createdItem = {
      id: `custom-${Date.now()}`,
      title: trimmed,
      subtitle: `Playlist · ${LIBRARY_USER.name} · 0 songs`,
      type: 'playlist',
      order: -libraryItems.length - 1,
      artworkUrl: INITIAL_LIBRARY_ITEMS[0].artworkUrl,
      description: 'Custom BeatCloud playlist.',
    };

    setLibraryItems((prev) => [createdItem, ...prev]);
    setNewPlaylistName('');
    setIsCreating(false);
  };

  const openPlaylistDetails = (item) => {
    navigation.navigate('PlaylistDetails', {
      playlistId: item.id,
      playlist: item,
    });
  };

  return (
    <ScreenContainer edges={TOP_EDGES} padded={false}>
      {/* Top Bar */}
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
        <View style={[styles.headerLeft, { gap: spacing.md }]}>
          <Image
            source={
              typeof LIBRARY_USER.avatarUrl === 'string'
                ? { uri: LIBRARY_USER.avatarUrl }
                : LIBRARY_USER.avatarUrl
            }
            style={[
              styles.avatar,
              {
                borderRadius: radius.full,
                borderColor: colors.border,
                backgroundColor: colors.elevatedSurface,
              },
            ]}
            resizeMode="cover"
          />
          <Text style={typography.headlineLgMobile} numberOfLines={1}>
            Your Library
          </Text>
        </View>

        <Pressable
          onPress={() => setIsCreating((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel="Create playlist"
          style={({ pressed }) => [
            styles.createButton,
            {
              backgroundColor: colors.primaryOrange,
              borderRadius: radius.full,
              gap: spacing.xs,
            },
            pressed && { backgroundColor: colors.secondaryOrange },
          ]}
        >
          <MaterialIcons name="add" size={16} color={colors.onPrimary} />
          <Text style={[typography.labelSm, { color: colors.onPrimary }]}>
            Create
          </Text>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: spacing.lg,
            gap: spacing.xl,
            paddingBottom: spacing.xl,
          },
        ]}
      >
        {/* Optional Inline Create Playlist Input */}
        {isCreating ? (
          <View
            style={[
              styles.createBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.md,
                gap: spacing.sm,
              },
            ]}
          >
            <TextInput
              value={newPlaylistName}
              onChangeText={setNewPlaylistName}
              placeholder="New playlist name"
              placeholderTextColor={colors.secondaryText}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleCreatePlaylist}
              style={[
                styles.createInput,
                {
                  color: colors.primaryText,
                  backgroundColor: colors.elevatedSurface,
                  borderColor: colors.border,
                  borderRadius: radius.sm,
                  paddingHorizontal: spacing.md,
                },
              ]}
            />
            <View style={[styles.createActions, { gap: spacing.sm }]}>
              <Pressable
                onPress={() => {
                  setIsCreating(false);
                  setNewPlaylistName('');
                }}
                style={({ pressed }) => [
                  styles.inlineBtn,
                  {
                    borderColor: colors.border,
                    borderRadius: radius.full,
                    backgroundColor: colors.elevatedSurface,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[typography.labelSm, { color: colors.secondaryText }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleCreatePlaylist}
                style={({ pressed }) => [
                  styles.inlineBtn,
                  {
                    borderColor: colors.primaryOrange,
                    borderRadius: radius.full,
                    backgroundColor: colors.primaryOrange,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[typography.labelSm, { color: colors.onPrimary }]}>
                  Add
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Filter & Sort Row */}
        <View style={[styles.filterSortRow, { gap: spacing.sm }]}>
          <View style={[styles.filterChips, { gap: spacing.sm }]}>
            {LIBRARY_FILTERS.map((filter) => (
              <CategoryChip
                key={filter}
                label={filter}
                active={selectedFilter === filter}
                onPress={() => {
                  setSelectedFilter(filter);
                  navigation.setParams({ filter });
                }}
              />
            ))}
          </View>

          <Pressable
            onPress={handleToggleSort}
            accessibilityRole="button"
            accessibilityLabel={`Sort by ${sortOrder}`}
            style={({ pressed }) => [
              styles.sortChip,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.full,
                gap: spacing.xs,
              },
              pressed && styles.pressed,
            ]}
          >
            <MaterialIcons
              name="swap-vert"
              size={16}
              color={colors.primaryOrange}
            />
            <Text style={[typography.labelSm, { color: colors.secondaryText }]}>
              {sortOrder}
            </Text>
          </Pressable>
        </View>

        {/* Liked Songs Highlight */}
        <LikedSongsCard
          title={LIKED_SONGS_SUMMARY.title}
          subtitle={LIKED_SONGS_SUMMARY.subtitle}
          onPress={() => openPlaylistDetails(LIKED_SONGS_SUMMARY)}
        />

        {/* User-Created Playlists & Saved Albums */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <SectionHeader title="Playlists & Saved Albums" />
          <View style={{ gap: spacing.sm }}>
            {filteredItems.map((item) => (
              <LibraryItemRow
                key={item.id}
                title={item.title}
                subtitle={item.subtitle}
                artworkUrl={item.artworkUrl}
                showMore
                onPress={() => openPlaylistDetails(item)}
                onMorePress={() => openPlaylistDetails(item)}
              />
            ))}
          </View>
        </View>

        {/* Recently Played */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <SectionHeader title="Recently Played" />
          <View style={{ gap: spacing.sm }}>
            {LIBRARY_RECENTLY_PLAYED.map((item) => (
              <LibraryItemRow
                key={item.id}
                title={item.title}
                subtitle={item.subtitle}
                artworkUrl={item.artworkUrl}
                isArtist={item.type === 'artist'}
                compact
                onPress={() => {
                  if (item.type === 'artist') {
                    navigation.navigate('ArtistProfile', {
                      artistName: item.title,
                    });
                  } else {
                    openPlaylistDetails(item);
                  }
                }}
              />
            ))}
          </View>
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  avatar: {
    width: 36,
    height: 36,
    borderWidth: 1,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  scrollContent: {
    flexGrow: 1,
  },
  createBox: {
    borderWidth: 1,
  },
  createInput: {
    height: 42,
    borderWidth: 1,
    fontSize: 14,
  },
  createActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  inlineBtn: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  filterSortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterChips: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    flexWrap: 'wrap',
  },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  section: {
    width: '100%',
  },
  pressed: {
    opacity: 0.85,
  },
});
