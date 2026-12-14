import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEFAULT_PLAYLIST_TRACKS } from '../data/libraryData';

const PlayerContext = createContext(null);

function parseDurationToSeconds(durationStr) {
  if (!durationStr || typeof durationStr !== 'string') return 228;
  const parts = durationStr.split(':').map(Number);
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return 228;
  }
  return parts[0] * 60 + parts[1];
}

export function formatSeconds(totalSeconds) {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

const INITIAL_TRACK = DEFAULT_PLAYLIST_TRACKS[0];
const INITIAL_QUEUE = DEFAULT_PLAYLIST_TRACKS.slice(1);

/**
 * Provides local playback state, seek progress, shuffle/repeat,
 * favorites, and queue management across BeatCloud screens.
 */
export function PlayerProvider({ children }) {
  const [currentTrack, setCurrentTrack] = useState(INITIAL_TRACK);
  const [sourceTitle, setSourceTitle] = useState('After Hours Synth');
  const [queue, setQueue] = useState(INITIAL_QUEUE);
  const [history, setHistory] = useState([]);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(134 / 228); // 2:14 of 3:48
  const [isShuffle, setIsShuffle] = useState(true);
  const [repeatMode, setRepeatMode] = useState('off'); // 'off' | 'all' | 'one'
  const [favoriteIds, setFavoriteIds] = useState({
    [INITIAL_TRACK.id]: true,
    'song-1': true,
  });

  const durationSeconds = parseDurationToSeconds(currentTrack?.duration);
  const elapsedSeconds = Math.round(progress * durationSeconds);

  const selectTrack = useCallback((track, upcomingTracks, nextSourceTitle) => {
    if (!track) return;
    setCurrentTrack((prev) => {
      if (prev && prev.id !== track.id) {
        setHistory((h) => [prev, ...h.slice(0, 19)]);
      }
      return track;
    });
    if (Array.isArray(upcomingTracks)) {
      setQueue(upcomingTracks);
    }
    if (nextSourceTitle) {
      setSourceTitle(nextSourceTitle);
    }
    setProgress(0);
    setIsPlaying(true);
  }, []);

  const togglePlayPause = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const seekTo = useCallback((ratio) => {
    const clamped = Math.max(0, Math.min(1, ratio));
    setProgress(clamped);
  }, []);

  const toggleShuffle = useCallback(() => {
    setIsShuffle((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => {
      if (prev === 'off') return 'all';
      if (prev === 'all') return 'one';
      return 'off';
    });
  }, []);

  const toggleFavorite = useCallback(
    (trackId) => {
      const targetId = trackId ?? currentTrack?.id;
      if (!targetId) return;
      setFavoriteIds((prev) => ({
        ...prev,
        [targetId]: !prev[targetId],
      }));
    },
    [currentTrack?.id]
  );

  const playNext = useCallback(() => {
    if (repeatMode === 'one') {
      setProgress(0);
      return;
    }

    if (queue.length > 0) {
      const nextIndex = isShuffle
        ? Math.floor(Math.random() * queue.length)
        : 0;
      const nextTrack = queue[nextIndex];
      const remaining = queue.filter((_, idx) => idx !== nextIndex);

      if (currentTrack) {
        setHistory((h) => [currentTrack, ...h.slice(0, 19)]);
        if (repeatMode === 'all') {
          remaining.push(currentTrack);
        }
      }

      setCurrentTrack(nextTrack);
      setQueue(remaining);
      setProgress(0);
      return;
    }

    if (repeatMode === 'all' && history.length > 0) {
      const allTracks = [...history].reverse();
      const [first, ...rest] = allTracks;
      if (currentTrack) {
        rest.push(currentTrack);
      }
      setCurrentTrack(first);
      setQueue(rest);
      setHistory([]);
      setProgress(0);
    } else {
      setProgress(0);
    }
  }, [currentTrack, history, isShuffle, queue, repeatMode]);

  const playPrevious = useCallback(() => {
    if (history.length > 0) {
      const [previousTrack, ...restHistory] = history;
      if (currentTrack) {
        setQueue((q) => [currentTrack, ...q]);
      }
      setCurrentTrack(previousTrack);
      setHistory(restHistory);
      setProgress(0);
      return;
    }
    setProgress(0);
  }, [currentTrack, history]);

  const removeFromQueue = useCallback((trackId) => {
    setQueue((prev) => prev.filter((item) => item.id !== trackId));
  }, []);

  const moveQueueItemUp = useCallback((index) => {
    setQueue((prev) => {
      if (prev.length < 2) return prev;
      const copy = [...prev];
      const targetIndex = index === 0 ? copy.length - 1 : index - 1;
      [copy[index], copy[targetIndex]] = [copy[targetIndex], copy[index]];
      return copy;
    });
  }, []);

  const clearQueue = useCallback(() => {
    setQueue([]);
  }, []);

  const selectQueueTrack = useCallback(
    (track) => {
      if (!track) return;
      if (currentTrack) {
        setHistory((h) => [currentTrack, ...h.slice(0, 19)]);
      }
      setQueue((prev) => prev.filter((item) => item.id !== track.id));
      setCurrentTrack(track);
      setProgress(0);
      setIsPlaying(true);
    },
    [currentTrack]
  );

  const value = useMemo(
    () => ({
      currentTrack,
      sourceTitle,
      queue,
      isPlaying,
      progress,
      elapsedSeconds,
      durationSeconds,
      isShuffle,
      repeatMode,
      isCurrentFavorite: Boolean(favoriteIds[currentTrack?.id]),
      favoriteIds,
      selectTrack,
      togglePlayPause,
      playNext,
      playPrevious,
      seekTo,
      toggleShuffle,
      cycleRepeat,
      toggleFavorite,
      removeFromQueue,
      moveQueueItemUp,
      clearQueue,
      selectQueueTrack,
    }),
    [
      clearQueue,
      currentTrack,
      cycleRepeat,
      durationSeconds,
      elapsedSeconds,
      favoriteIds,
      isPlaying,
      isShuffle,
      moveQueueItemUp,
      playNext,
      playPrevious,
      progress,
      queue,
      removeFromQueue,
      repeatMode,
      seekTo,
      selectQueueTrack,
      selectTrack,
      sourceTitle,
      toggleFavorite,
      togglePlayPause,
      toggleShuffle,
    ]
  );

  return (
    <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return ctx;
}
