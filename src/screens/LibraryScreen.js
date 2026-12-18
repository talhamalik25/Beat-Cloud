import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { getUserLibrary } from '../lib/library';
import { createPlaylist, uploadPlaylistCover } from '../lib/playlists';
import { LIBRARY_FILTERS } from '../data/libraryData';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];

/**
 * BeatCloud Library Screen implementing the Stitch 6._library layout.
 */
export function LibraryScreen({ navigation, route }) {
  const { colors, radius, spacing, typography } = useTheme();
  const { user } = useAuth();
  const { selectTrack } = usePlayer();
  const [selectedFilter, setSelectedFilter] = useState(
    route.params?.filter && LIBRARY_FILTERS.includes(route.params.filter)
      ? route.params.filter
      : 'All'
  );
  const [sortOrder, setSortOrder] = useState('Recent');
  const [libraryData, setLibraryData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isCreating, setIsCreating] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDescription, setNewPlaylistDescription] = useState('');
  const [newPlaylistIsPublic, setNewPlaylistIsPublic] = useState(false);
  const [newPlaylistCover, setNewPlaylistCover] = useState(null);
  const [createError, setCreateError] = useState(null);
  const [isSavingPlaylist, setIsSavingPlaylist] = useState(false);

  useEffect(() => {
    const nextFilter = route.params?.filter;
    if (nextFilter && LIBRARY_FILTERS.includes(nextFilter)) {
      setSelectedFilter(nextFilter);
    }
  }, [route.params?.filter]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);
    getUserLibrary()
      .then((data) => {
        if (active) setLibraryData(data);
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : 'Unable to load your library.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retryCount, user?.id]);

  const libraryItems = useMemo(
    () => [
      ...(libraryData?.playlists ?? []),
      ...(libraryData?.albums ?? []),
    ],
    [libraryData]
  );

  const filteredItems = useMemo(() => {
    const base = libraryItems.filter((item) => {
      if (selectedFilter === 'Playlists') return item.type === 'playlist';
      if (selectedFilter === 'Albums') return item.type === 'album';
      return true;
    });

    if (sortOrder === 'A–Z') {
      return [...base].sort((a, b) => a.title.localeCompare(b.title));
    }

    return [...base].sort(
      (a, b) =>
        new Date(b.savedAt ?? b.updatedAt ?? b.createdAt ?? 0).getTime() -
        new Date(a.savedAt ?? a.updatedAt ?? a.createdAt ?? 0).getTime()
    );
  }, [libraryItems, selectedFilter, sortOrder]);

  const handleToggleSort = () => {
    setSortOrder((prev) => (prev === 'Recent' ? 'A–Z' : 'Recent'));
  };

  const handlePickPlaylistCover = async () => {
    setCreateError(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setCreateError('Allow photo library access to choose a playlist cover.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled) {
        setNewPlaylistCover(result.assets[0]);
      }
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : 'Unable to choose a cover image.'
      );
    }
  };

  const handleCreatePlaylist = async () => {
    const trimmed = newPlaylistName.trim();
    if (!trimmed) {
      setCreateError('Enter a playlist name.');
      return;
    }

    setIsSavingPlaylist(true);
    setCreateError(null);
    try {
      const createdPlaylist = await createPlaylist({
        title: trimmed,
        description: newPlaylistDescription,
        isPublic: newPlaylistIsPublic,
      });
      if (newPlaylistCover) {
        try {
          await uploadPlaylistCover(createdPlaylist.id, newPlaylistCover);
        } catch (error) {
          setRetryCount((current) => current + 1);
          setNewPlaylistName('');
          setNewPlaylistDescription('');
          setNewPlaylistIsPublic(false);
          setNewPlaylistCover(null);
          setIsCreating(false);
          setCreateError(
            `Playlist created, but the cover could not be uploaded: ${
              error instanceof Error ? error.message : 'upload failed'
            }`
          );
          return;
        }
      }
      setRetryCount((current) => current + 1);
      setNewPlaylistName('');
      setNewPlaylistDescription('');
      setNewPlaylistIsPublic(false);
      setNewPlaylistCover(null);
      setIsCreating(false);
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : 'Unable to create the playlist.'
      );
    } finally {
      setIsSavingPlaylist(false);
    }
  };

  const openLibraryItem = (item) => {
    if (item.type === 'album') {
      navigation.navigate('Search', { query: item.title });
      return;
    }
    if (item.type === 'artist') {
      navigation.navigate('ArtistProfile', {
        artistName: item.title,
        artistId: item.audiusId ? undefined : item.id,
        audiusArtist: item.audiusId ? item : undefined,
      });
      return;
    }
    navigation.navigate('PlaylistDetails', {
      playlistId: item.id,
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
          <View
            style={[
              styles.avatar,
              {
                borderRadius: radius.full,
                borderColor: colors.border,
                backgroundColor: colors.elevatedSurface,
              },
            ]}
          >
            <MaterialIcons
              name="library-music"
              size={20}
              color={colors.primaryOrange}
            />
          </View>
          <View style={styles.libraryHeading}>
            <Text style={typography.headlineLgMobile} numberOfLines={1}>
              Your Library
            </Text>
            <Text style={[typography.bodySm, { color: colors.secondaryText }]} numberOfLines={1}>
              {user?.user_metadata?.display_name ?? user?.email ?? ''}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => {
            setIsCreating((prev) => !prev);
            setCreateError(null);
          }}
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
            <TextInput
              value={newPlaylistDescription}
              onChangeText={setNewPlaylistDescription}
              placeholder="Description (optional)"
              placeholderTextColor={colors.secondaryText}
              maxLength={500}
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
            {newPlaylistCover ? (
              <Image
                source={{ uri: newPlaylistCover.uri }}
                style={styles.coverPreview}
                resizeMode="cover"
              />
            ) : null}
            <View style={[styles.createActions, { gap: spacing.sm }]}>
              <Pressable
                onPress={handlePickPlaylistCover}
                accessibilityRole="button"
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
                <Text style={[typography.labelSm, { color: colors.primaryText }]}>
                  {newPlaylistCover ? 'Change cover' : 'Add cover'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setNewPlaylistIsPublic((current) => !current)}
                accessibilityRole="switch"
                accessibilityState={{ checked: newPlaylistIsPublic }}
                accessibilityLabel="Make playlist public"
                style={({ pressed }) => [
                  styles.inlineBtn,
                  {
                    borderColor: newPlaylistIsPublic
                      ? colors.primaryOrange
                      : colors.border,
                    borderRadius: radius.full,
                    backgroundColor: colors.elevatedSurface,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[typography.labelSm, { color: colors.primaryText }]}>
                  {newPlaylistIsPublic ? 'Public' : 'Private'}
                </Text>
              </Pressable>
            </View>
            {createError ? (
              <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
                {createError}
              </Text>
            ) : null}
            <View style={[styles.createActions, { gap: spacing.sm }]}>
              <Pressable
                onPress={() => {
                  setIsCreating(false);
                  setNewPlaylistName('');
                  setNewPlaylistDescription('');
                  setNewPlaylistCover(null);
                  setNewPlaylistIsPublic(false);
                  setCreateError(null);
                }}
                disabled={isSavingPlaylist}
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
                onPress={() => void handleCreatePlaylist()}
                disabled={isSavingPlaylist}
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
                  {isSavingPlaylist ? 'Saving...' : 'Create'}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
        {!isCreating && createError ? (
          <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
            {createError}
          </Text>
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
          title="Liked Songs"
          subtitle={`Pinned · ${libraryData?.favoriteSongs.length ?? 0} songs`}
          onPress={() =>
            navigation.navigate('PlaylistDetails', { playlistId: 'liked-songs' })
          }
        />
        {libraryData?.unavailableFavoriteCount > 0 ? (
          <Text style={[typography.bodySm, { color: colors.secondaryText }]}>
            {libraryData.unavailableFavoriteCount} saved provider track(s) could not be loaded right now.
          </Text>
        ) : null}
        {libraryData?.unavailableFollowedArtistCount > 0 ? (
          <Text style={[typography.bodySm, { color: colors.secondaryText }]}>
            {libraryData.unavailableFollowedArtistCount} followed provider artist(s) could not be loaded right now.
          </Text>
        ) : null}

        {/* User-Created Playlists & Saved Albums */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <SectionHeader title="Playlists & Saved Albums" />
          {isLoading ? (
            <ActivityIndicator color={colors.primaryOrange} />
          ) : loadError ? (
            <View style={[styles.libraryStatus, { gap: spacing.sm }]}>
              <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
                {loadError}
              </Text>
              <Pressable
                onPress={() => setRetryCount((current) => current + 1)}
                accessibilityRole="button"
              >
                <Text style={[typography.labelSm, { color: colors.primaryOrange }]}>
                  Retry
                </Text>
              </Pressable>
            </View>
          ) : filteredItems.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              {filteredItems.map((item) => (
                <LibraryItemRow
                  key={`${item.type}-${item.id}`}
                  title={item.title}
                  subtitle={item.subtitle}
                  artworkUrl={item.artworkUrl}
                  showMore={item.type === 'playlist'}
                  onPress={() => openLibraryItem(item)}
                  onMorePress={() => openLibraryItem(item)}
                />
              ))}
            </View>
          ) : (
            <Text style={typography.bodySm}>
              {selectedFilter === 'Albums'
                ? 'Saved albums will appear here.'
                : 'Your playlists and saved albums will appear here.'}
            </Text>
          )}
        </View>

        {/* Followed Artists */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <SectionHeader title="Followed Artists" />
          {libraryData?.artists.length ? (
            <View style={{ gap: spacing.sm }}>
              {libraryData.artists.map((item) => (
                <LibraryItemRow
                  key={item.id}
                  title={item.title}
                  subtitle={item.subtitle}
                  artworkUrl={item.artworkUrl}
                  isArtist
                  onPress={() => openLibraryItem(item)}
                />
              ))}
            </View>
          ) : (
            <Text style={typography.bodySm}>
              Artists you follow will appear here.
            </Text>
          )}
        </View>

        {/* Recently Played */}
        <View style={[styles.section, { gap: spacing.md }]}>
          <SectionHeader title="Recently Played" />
          <View style={{ gap: spacing.sm }}>
            {libraryData?.recentlyPlayed?.length ? (
              libraryData.recentlyPlayed.map((item) => (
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
                    selectTrack(item, [], 'Recently Played');
                    navigation.navigate('FullPlayer');
                  }
                }}
              />
              ))
            ) : (
              <Text style={typography.bodySm}>
                Recently played tracks will appear here.
              </Text>
            )}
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  libraryHeading: {
    flex: 1,
    minWidth: 0,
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
  coverPreview: {
    width: 72,
    height: 72,
    borderRadius: 10,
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
  libraryStatus: {
    alignItems: 'flex-start',
  },
  pressed: {
    opacity: 0.85,
  },
});
