import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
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
  AppIconButton,
  ScreenContainer,
  SearchBar,
  SearchResultRow,
  SectionHeader,
  SkeletonBox,
} from '../components';
import { useAuth } from '../context/AuthContext';
import { formatSeconds, usePlayer } from '../context/PlayerContext';
import { getFavoriteSongs } from '../lib/favorites';
import { searchMusic } from '../lib/search';
import {
  addPlaylistTrack,
  deletePlaylist,
  getPlaylistDetails,
  isPlaylistSaved,
  removePlaylistTrack,
  reorderPlaylistTracks,
  savePlaylist,
  unsavePlaylist,
  updatePlaylist,
  uploadPlaylistCover,
} from '../lib/playlists';
import { useTheme } from '../theme';

const TOP_EDGES = ['top', 'left', 'right'];

/**
 * BeatCloud Playlist Details Screen implementing the Stitch 7._playlist_details layout.
 */
export function PlaylistDetailsScreen({ navigation, route }) {
  const { colors, radius, spacing, typography } = useTheme();
  const { user } = useAuth();
  const { selectTrack, favoriteIds, toggleFavorite, favoriteError } = usePlayer();
  const playlistId = route?.params?.playlistId;
  const isLikedSongs = playlistId === 'liked-songs';
  const [playlistData, setPlaylistData] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [selectedTrackId, setSelectedTrackId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isShuffled, setIsShuffled] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editIsPublic, setEditIsPublic] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [addTrackQuery, setAddTrackQuery] = useState('');
  const [addTrackResults, setAddTrackResults] = useState([]);
  const [isSearchingTracks, setIsSearchingTracks] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);
    const loadPlaylist = async () => {
      try {
        if (isLikedSongs) {
          const favorites = await getFavoriteSongs();
          if (!active) return;
          const likedSongs = {
            id: 'liked-songs',
            title: 'Liked Songs',
            description: 'Songs you have saved to your library.',
            artworkUrl: null,
            ownerId: user?.id,
            isPublic: false,
            tracks: favorites.items,
            unavailableCount: favorites.unavailableCount,
          };
          setPlaylistData(likedSongs);
          setTracks(favorites.items);
          setSelectedTrackId(favorites.items[0]?.id ?? null);
          setIsSaved(true);
          return;
        }

        if (!playlistId) throw new Error('A playlist ID is required.');
        const playlist = await getPlaylistDetails(playlistId);
        const saved =
          playlist.ownerId === user?.id
            ? true
            : await isPlaylistSaved(playlist.id);
        if (!active) return;
        setPlaylistData(playlist);
        setTracks(playlist.tracks);
        setSelectedTrackId(playlist.tracks[0]?.id ?? null);
        setEditTitle(playlist.title);
        setEditDescription(playlist.description ?? '');
        setEditIsPublic(playlist.isPublic);
        setIsSaved(saved);
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : 'Unable to load this playlist.'
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void loadPlaylist();
    return () => {
      active = false;
    };
  }, [isLikedSongs, playlistId, retryCount, user?.id]);

  useEffect(() => {
    let active = true;
    const term = addTrackQuery.trim();
    if (!term || isLikedSongs || !playlistData?.ownerId || playlistData.ownerId !== user?.id) {
      setAddTrackResults([]);
      setIsSearchingTracks(false);
      return undefined;
    }

    setIsSearchingTracks(true);
    const timeout = setTimeout(() => {
      searchMusic(term, { limit: 10 })
        .then((results) => {
          if (active) {
            setAddTrackResults(
              results.songs.items.map((song) => ({
                ...song,
                subtitle: song.artist ? `Song · ${song.artist}` : 'Song',
              }))
            );
          }
        })
        .catch((error) => {
          if (active) {
            setActionError(
              error instanceof Error ? error.message : 'Unable to search catalog songs.'
            );
          }
        })
        .finally(() => {
          if (active) setIsSearchingTracks(false);
        });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [addTrackQuery, isLikedSongs, playlistData?.ownerId, user?.id]);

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

  const isOwner = Boolean(
    !isLikedSongs && playlistData && playlistData.ownerId === user?.id
  );

  const refreshPlaylist = () => setRetryCount((current) => current + 1);

  const handleSaveChanges = async () => {
    setIsSaving(true);
    setActionError(null);
    try {
      const updated = await updatePlaylist(playlistData.id, {
        title: editTitle,
        description: editDescription,
        isPublic: editIsPublic,
      });
      setPlaylistData((current) => ({ ...current, ...updated }));
      setIsEditing(false);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update this playlist.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handlePickCover = async () => {
    setActionError(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setActionError('Allow photo library access to choose a playlist cover.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled) return;
      const artworkUrl = await uploadPlaylistCover(
        playlistData.id,
        result.assets[0]
      );
      setPlaylistData((current) => ({
        ...current,
        artworkUrl,
        coverUrl: artworkUrl,
      }));
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update the playlist cover.'
      );
    }
  };

  const handleDeletePlaylist = async () => {
    setIsSaving(true);
    setActionError(null);
    try {
      await deletePlaylist(playlistData.id);
      navigation.goBack();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to delete this playlist.'
      );
      setConfirmDelete(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleSave = async () => {
    setIsSaving(true);
    setActionError(null);
    try {
      if (isSaved) {
        await unsavePlaylist(playlistData.id);
        setIsSaved(false);
      } else {
        await savePlaylist(playlistData.id);
        setIsSaved(true);
      }
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update saved playlists.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddTrack = async (track) => {
    try {
      await addPlaylistTrack(playlistData.id, track.id);
      setAddTrackQuery('');
      setAddTrackResults([]);
      refreshPlaylist();
      setActionError(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to add this track.'
      );
    }
  };

  const handleRemoveTrack = async (track) => {
    try {
      await removePlaylistTrack(playlistData.id, track.id);
      refreshPlaylist();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to remove this track.'
      );
    }
  };

  const handleMoveTrack = async (index, direction) => {
    const nextTracks = [...tracks];
    const destination = index + direction;
    if (destination < 0 || destination >= nextTracks.length) return;
    [nextTracks[index], nextTracks[destination]] = [
      nextTracks[destination],
      nextTracks[index],
    ];
    try {
      await reorderPlaylistTracks(
        playlistData.id,
        nextTracks.map((track) => track.id)
      );
      setTracks(nextTracks);
      setActionError(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to reorder tracks.'
      );
    }
  };

  if (isLoading) {
    return (
      <ScreenContainer edges={TOP_EDGES} padded>
        <View style={{ gap: spacing.lg, paddingTop: spacing.xl }}>
          <SkeletonBox width={180} height={180} borderRadius={radius.lg} style={{ alignSelf: 'center' }} />
          <SkeletonBox width="60%" height={24} style={{ alignSelf: 'center' }} />
          <View style={{ gap: spacing.sm }}>
            {[0, 1, 2, 3, 4].map((idx) => (
              <SkeletonBox key={idx} height={60} borderRadius={radius.md} />
            ))}
          </View>
        </View>
      </ScreenContainer>
    );
  }

  if (loadError || !playlistData) {
    return (
      <ScreenContainer edges={TOP_EDGES} padded>
        <View style={[styles.centerState, { gap: spacing.md }]}>
          <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
            {loadError ?? 'Playlist details are unavailable.'}
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Pressable
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
            >
              <Text style={[typography.labelSm, { color: colors.secondaryText }]}>
                Back
              </Text>
            </Pressable>
            <Pressable
              onPress={refreshPlaylist}
              accessibilityRole="button"
            >
              <Text style={[typography.labelSm, { color: colors.primaryOrange }]}>
                Retry
              </Text>
            </Pressable>
          </View>
        </View>
      </ScreenContainer>
    );
  }

  const playlistStats = `${tracks.length} songs`;
  const totalKnownDuration = tracks.every(
    (track) => Number.isFinite(track.durationSeconds) && track.durationSeconds > 0
  );
  const playlistDuration = totalKnownDuration
    ? formatSeconds(
        tracks.reduce((total, track) => total + track.durationSeconds, 0)
      )
    : null;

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

        {isOwner ? (
          <AppIconButton
            size={40}
            active={isEditing}
            accessibilityLabel={isEditing ? 'Close playlist editor' : 'Edit playlist'}
            onPress={() => {
              setIsEditing((current) => !current);
              setActionError(null);
            }}
            icon={({ color }) => (
              <MaterialIcons
                name={isEditing ? 'close' : 'edit'}
                size={20}
                color={isEditing ? colors.primaryOrange : color}
              />
            )}
          />
        ) : !isLikedSongs ? (
          <AppIconButton
            size={40}
            active={isSaved}
            accessibilityLabel={isSaved ? 'Remove playlist from library' : 'Save playlist'}
            onPress={() => void handleToggleSave()}
            icon={({ color }) => (
              <MaterialIcons
                name={isSaved ? 'bookmark' : 'bookmark-border'}
                size={20}
                color={isSaved ? colors.primaryOrange : color}
              />
            )}
          />
        ) : null}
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
            {playlistData.artworkUrl ? (
              <Image
                source={
                  typeof playlistData.artworkUrl === 'string'
                    ? { uri: playlistData.artworkUrl }
                    : playlistData.artworkUrl
                }
                style={styles.coverImage}
                resizeMode="cover"
              />
            ) : (
              <MaterialIcons
                name={isLikedSongs ? 'favorite' : 'queue-music'}
                size={56}
                color={colors.primaryOrange}
                style={styles.coverPlaceholder}
              />
            )}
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
              {playlistDuration
                ? `${playlistStats} · ${playlistDuration}`
                : playlistStats}
            </Text>
          </View>

          {isEditing ? (
            <View style={[styles.editBox, { gap: spacing.sm }]}>
              <TextInput
                value={editTitle}
                onChangeText={setEditTitle}
                placeholder="Playlist name"
                placeholderTextColor={colors.secondaryText}
                style={[
                  styles.editInput,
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
                value={editDescription}
                onChangeText={setEditDescription}
                placeholder="Description"
                placeholderTextColor={colors.secondaryText}
                maxLength={500}
                style={[
                  styles.editInput,
                  {
                    color: colors.primaryText,
                    backgroundColor: colors.elevatedSurface,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                  },
                ]}
              />
              <View style={[styles.editActions, { gap: spacing.sm }]}>
                <Pressable
                  onPress={() => void handlePickCover()}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.editAction,
                    { borderColor: colors.border, borderRadius: radius.full },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[typography.labelSm, { color: colors.primaryText }]}>
                    Change cover
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setEditIsPublic((current) => !current)}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: editIsPublic }}
                  accessibilityLabel="Make playlist public"
                  style={({ pressed }) => [
                    styles.editAction,
                    {
                      borderColor: editIsPublic
                        ? colors.primaryOrange
                        : colors.border,
                      borderRadius: radius.full,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[typography.labelSm, { color: colors.primaryText }]}>
                    {editIsPublic ? 'Public' : 'Private'}
                  </Text>
                </Pressable>
              </View>
              <View style={[styles.editActions, { gap: spacing.sm }]}>
                <Pressable
                  onPress={() => {
                    setEditTitle(playlistData.title);
                    setEditDescription(playlistData.description ?? '');
                    setEditIsPublic(playlistData.isPublic);
                    setIsEditing(false);
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.editAction,
                    { borderColor: colors.border, borderRadius: radius.full },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[typography.labelSm, { color: colors.secondaryText }]}>
                    Cancel
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleSaveChanges()}
                  disabled={isSaving}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.editAction,
                    {
                      backgroundColor: colors.primaryOrange,
                      borderColor: colors.primaryOrange,
                      borderRadius: radius.full,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[typography.labelSm, { color: colors.onPrimary }]}>
                    {isSaving ? 'Saving...' : 'Save changes'}
                  </Text>
                </Pressable>
                {!confirmDelete ? (
                  <Pressable
                    onPress={() => setConfirmDelete(true)}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.editAction,
                      { borderColor: colors.secondaryOrange, borderRadius: radius.full },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[typography.labelSm, { color: colors.secondaryOrange }]}>
                      Delete
                    </Text>
                  </Pressable>
                ) : (
                  <>
                    <Pressable
                      onPress={() => setConfirmDelete(false)}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.editAction,
                        { borderColor: colors.border, borderRadius: radius.full },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[typography.labelSm, { color: colors.secondaryText }]}>
                        Cancel delete
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => void handleDeletePlaylist()}
                      disabled={isSaving}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.editAction,
                        {
                          backgroundColor: colors.secondaryOrange,
                          borderColor: colors.secondaryOrange,
                          borderRadius: radius.full,
                        },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[typography.labelSm, { color: colors.onPrimary }]}>
                        Confirm delete
                      </Text>
                    </Pressable>
                  </>
                )}
              </View>
            </View>
          ) : null}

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

        {actionError || favoriteError ? (
          <Text style={[typography.bodySm, { color: colors.secondaryOrange }]}>
            {actionError ?? favoriteError}
          </Text>
        ) : null}
        {isLikedSongs && playlistData.unavailableCount > 0 ? (
          <Text style={[typography.bodySm, { color: colors.secondaryText }]}>
            {playlistData.unavailableCount} saved provider track(s) could not be loaded right now.
          </Text>
        ) : null}

        {isOwner ? (
          <View style={[styles.addTrackSection, { gap: spacing.md }]}>
            <SectionHeader title="Add songs" />
            <SearchBar
              value={addTrackQuery}
              onChangeText={setAddTrackQuery}
              onClear={() => setAddTrackQuery('')}
              placeholder="Search catalog songs"
            />
            {isSearchingTracks ? (
              <ActivityIndicator color={colors.primaryOrange} />
            ) : addTrackResults.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                {addTrackResults.map((track) => (
                  <SearchResultRow
                    key={track.id}
                    item={track}
                    onPress={() => void handleAddTrack(track)}
                  />
                ))}
              </View>
            ) : addTrackQuery.trim() ? (
              <Text style={typography.bodySm}>No catalog songs matched.</Text>
            ) : null}
          </View>
        ) : null}

        {/* Song List */}
        <View style={{ gap: spacing.sm }}>
          {tracks.length === 0 ? (
            <Text style={typography.bodySm}>
              {isLikedSongs
                ? 'Favorite songs will appear here.'
                : 'No songs have been added to this playlist.'}
            </Text>
          ) : null}
          {tracks.map((track, index) => {
            const isActive = selectedTrackId === track.id;
            const isFavorited = Boolean(favoriteIds[track.id]);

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
                  {track.artworkUrl ? (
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
                  ) : (
                    <View
                      style={[
                        styles.trackArtwork,
                        styles.trackArtworkPlaceholder,
                        {
                          borderRadius: radius.thumb,
                          backgroundColor: colors.elevatedSurface,
                        },
                      ]}
                    >
                      <MaterialIcons
                        name="music-note"
                        size={20}
                        color={colors.secondaryText}
                      />
                    </View>
                  )}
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
                  <Text style={typography.monoSm}>{track.duration ?? '--:--'}</Text>
                </Pressable>

                <Pressable
                  onPress={() => void toggleFavorite(track)}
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
                    name={isFavorited ? 'favorite' : 'favorite-border'}
                    size={20}
                    color={
                      isFavorited ? colors.primaryOrange : colors.secondaryText
                    }
                  />
                </Pressable>
                {isOwner ? (
                  <View style={[styles.trackActions, { gap: 4 }]}>
                    <Pressable
                      onPress={() => void handleMoveTrack(index, -1)}
                      disabled={index === 0}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Move ${track.title} up`}
                    >
                      <MaterialIcons
                        name="keyboard-arrow-up"
                        size={22}
                        color={index === 0 ? colors.border : colors.secondaryText}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => void handleMoveTrack(index, 1)}
                      disabled={index === tracks.length - 1}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Move ${track.title} down`}
                    >
                      <MaterialIcons
                        name="keyboard-arrow-down"
                        size={22}
                        color={
                          index === tracks.length - 1
                            ? colors.border
                            : colors.secondaryText
                        }
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => void handleRemoveTrack(track)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${track.title} from playlist`}
                    >
                      <MaterialIcons
                        name="remove-circle-outline"
                        size={20}
                        color={colors.secondaryOrange}
                      />
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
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
  coverPlaceholder: {
    alignSelf: 'center',
    marginTop: 74,
  },
  heroMeta: {
    alignItems: 'center',
  },
  editBox: {
    width: '100%',
  },
  editInput: {
    minHeight: 44,
    borderWidth: 1,
    paddingVertical: 10,
  },
  editActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  editAction: {
    minHeight: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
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
  addTrackSection: {
    width: '100%',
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
  trackArtworkPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackMeta: {
    flex: 1,
    minWidth: 0,
  },
  trackActions: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
