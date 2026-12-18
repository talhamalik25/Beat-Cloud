import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { getFavoriteIds, toggleFavorite as toggleSavedFavorite } from '../lib/favorites';
import { resolvePlayableStream } from '../lib/musicProviders';
import {
  createPlaySessionId,
  recordCatalogSongPlay,
  recordProviderSongPlay,
} from '../lib/listening';
import { getPersistedQueue, persistQueue } from '../lib/queue';
import { supabase } from '../lib/supabase';

const PlayerContext = createContext(null);

function parseDurationToSeconds(durationStr) {
  if (typeof durationStr !== 'string' || !/^\d+:[0-5]\d$/.test(durationStr)) {
    return null;
  }
  const [minutes, seconds] = durationStr.split(':').map(Number);
  return minutes * 60 + seconds;
}

export function formatSeconds(totalSeconds) {
  const safe = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

/**
 * Provides local playback state, seek progress, shuffle/repeat,
 * favorites, and queue management across BeatCloud screens.
 */
export function PlayerProvider({ children }) {
  const [currentTrack, setCurrentTrack] = useState(null);
  const [sourceTitle, setSourceTitle] = useState(null);
  const [queue, setQueue] = useState([]);
  const [history, setHistory] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isResolvingStream, setIsResolvingStream] = useState(false);
  const [streamUrl, setStreamUrl] = useState(null);
  const [playbackError, setPlaybackError] = useState(null);
  const [favoriteError, setFavoriteError] = useState(null);
  const [retryToken, setRetryToken] = useState(0);
  const [isShuffle, setIsShuffle] = useState(true);
  const [repeatMode, setRepeatMode] = useState('off'); // 'off' | 'all' | 'one'
  const [favoriteIds, setFavoriteIds] = useState({});
  const activePlaySessionRef = useRef(null);
  const recordedPlaySessionRef = useRef(null);
  const queueHydratedRef = useRef(false);

  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);
  const trackDuration = Number(currentTrack?.durationSeconds);
  const parsedDuration = parseDurationToSeconds(currentTrack?.duration);
  const durationSeconds =
    currentTrack?.durationSeconds != null &&
    Number.isFinite(trackDuration) &&
    trackDuration >= 0
      ? trackDuration
      : Number.isFinite(playerStatus?.duration) && playerStatus.duration > 0
        ? playerStatus.duration
        : parsedDuration ?? 0;
  const elapsedSeconds = Math.round(progress * durationSeconds);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'mixWithOthers',
    }).catch((error) => {
      console.error('Unable to configure audio playback', error);
      setPlaybackError('Audio playback could not be initialized.');
      setIsPlaying(false);
    });
  }, []);

  useEffect(() => {
    let active = true;
    let loadTimer;
    const loadFavorites = async () => {
      try {
        const ids = await getFavoriteIds();
        if (active) {
          setFavoriteIds(ids);
          setFavoriteError(null);
        }
      } catch (error) {
        if (active) {
          console.error('Unable to load saved favorites', error);
          setFavoriteError(
            error instanceof Error
              ? error.message
              : 'Unable to load saved favorites.'
          );
        }
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setFavoriteIds({});
        setFavoriteError(null);
        return;
      }
      loadTimer = setTimeout(() => {
        void loadFavorites();
      }, 0);
    });

    void loadFavorites();
    return () => {
      active = false;
      if (loadTimer) clearTimeout(loadTimer);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    queueHydratedRef.current = false;
    getPersistedQueue()
      .then((items) => {
        if (active) setQueue(items);
      })
      .catch((error) => {
        console.error('Unable to restore playback queue', error);
      })
      .finally(() => {
        if (active) queueHydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!queueHydratedRef.current) return undefined;
    const timer = setTimeout(() => {
      void persistQueue(queue).catch((error) => {
        console.error('Unable to persist playback queue', error);
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [queue]);

  useEffect(() => {
    let active = true;
    setPlaybackError(null);
    setStreamUrl(null);
    if (!currentTrack) {
      setIsResolvingStream(false);
      setIsPlaying(false);
      return () => {
        active = false;
      };
    }

    setIsResolvingStream(true);
    resolvePlayableStream(currentTrack)
      .then((source) => {
        if (!active) return;
        setStreamUrl(source);
        player.replace(source);
      })
      .catch((error) => {
        if (!active) return;
        setPlaybackError(
          error instanceof Error
            ? error.message
            : 'Unable to load audio for this track.'
        );
        setIsPlaying(false);
      })
      .finally(() => {
        if (active) setIsResolvingStream(false);
      });

    return () => {
      active = false;
    };
  }, [currentTrack, player, retryToken]);

  useEffect(() => {
    if (!streamUrl || !playerStatus.isLoaded) return;
    if (isPlaying && !playbackError) {
      player.play();
    } else {
      player.pause();
    }
  }, [isPlaying, playbackError, player, playerStatus.isLoaded, streamUrl]);

  useEffect(() => {
    if (!playerStatus.error) return;
    setPlaybackError(playerStatus.error);
    setIsPlaying(false);
  }, [playerStatus.error]);

  useEffect(() => {
    if (playerStatus.duration > 0) {
      setProgress(playerStatus.currentTime / playerStatus.duration);
    }
  }, [playerStatus.currentTime, playerStatus.duration]);

  useEffect(() => {
    activePlaySessionRef.current = createPlaySessionId();
    recordedPlaySessionRef.current = null;
  }, [currentTrack?.id]);

  useEffect(() => {
    if (!currentTrack || !isPlaying) return;
    const sessionId = activePlaySessionRef.current;
    if (!sessionId || recordedPlaySessionRef.current === sessionId) return;

    const knownDuration =
      Number.isFinite(durationSeconds) && durationSeconds > 0
        ? durationSeconds
        : null;
    const elapsed = Math.round(playerStatus.currentTime || 0);
    const meaningfulThreshold =
      knownDuration != null
        ? Math.min(30, knownDuration)
        : 30;
    const reachedMeaningfulPoint =
      elapsed >= meaningfulThreshold
      || (knownDuration != null && elapsed >= knownDuration * 0.5);
    if (!reachedMeaningfulPoint) return;

    recordedPlaySessionRef.current = sessionId;
    const provider = currentTrack.audioProvider ?? null;
    const providerTrackId =
      currentTrack.providerTrackId ?? currentTrack.audiusId ?? null;

    if (provider === 'audius' && providerTrackId) {
      void recordProviderSongPlay({
        provider,
        providerTrackId,
        durationSeconds: elapsed,
        playSessionId: sessionId,
        track: currentTrack,
      }).catch((error) => {
        console.error('Unable to record provider listening history', error);
      });
      return;
    }

    if (typeof currentTrack.id === 'string'
      && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(currentTrack.id)
    ) {
      void recordCatalogSongPlay({
        songId: currentTrack.id,
        durationSeconds: elapsed,
        playSessionId: sessionId,
      }).catch((error) => {
        console.error('Unable to record listening history', error);
      });
    }
  }, [
    currentTrack,
    durationSeconds,
    isPlaying,
    playerStatus.currentTime,
  ]);

  const retryPlayback = useCallback(() => {
    setPlaybackError(null);
    setIsPlaying(true);
    setRetryToken((token) => token + 1);
  }, []);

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
    if (playbackError) {
      retryPlayback();
      return;
    }
    setIsPlaying((prev) => !prev);
  }, [playbackError, retryPlayback]);

  const seekTo = useCallback((ratio) => {
    const clamped = Math.max(0, Math.min(1, ratio));
    const targetSeconds = clamped * durationSeconds;
    if (durationSeconds <= 0 || !playerStatus.isLoaded) return;
    setProgress(clamped);
    player.seekTo(targetSeconds).catch((error) => {
      setPlaybackError(
        error instanceof Error ? error.message : 'Unable to seek in this track.'
      );
    });
  }, [durationSeconds, player, playerStatus.isLoaded]);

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
    async (trackOrId) => {
      const targetTrack =
        typeof trackOrId === 'object'
          ? trackOrId
          : currentTrack?.id === trackOrId
            ? currentTrack
            : null;
      if (!targetTrack) {
        setFavoriteError('Choose a valid track to favorite.');
        return;
      }

      try {
        const isFavorite = await toggleSavedFavorite(targetTrack);
        setFavoriteIds((prev) => ({
          ...prev,
          [targetTrack.id]: isFavorite,
        }));
        setFavoriteError(null);
      } catch (error) {
        console.error('Unable to update favorite', error);
        setFavoriteError(
          error instanceof Error ? error.message : 'Unable to update favorite.'
        );
      }
    },
    [currentTrack]
  );

  const playNext = useCallback(() => {
    if (repeatMode === 'one') {
      setProgress(0);
      setIsPlaying(true);
      player.seekTo(0).catch((error) => {
        setPlaybackError(
          error instanceof Error ? error.message : 'Unable to restart this track.'
        );
      });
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
      setIsPlaying(true);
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
      setIsPlaying(true);
    } else {
      setProgress(0);
      setIsPlaying(false);
    }
  }, [currentTrack, history, isShuffle, player, queue, repeatMode]);

  const playPrevious = useCallback(() => {
    if (history.length > 0) {
      const [previousTrack, ...restHistory] = history;
      if (currentTrack) {
        setQueue((q) => [currentTrack, ...q]);
      }
      setCurrentTrack(previousTrack);
      setHistory(restHistory);
      setProgress(0);
      setIsPlaying(true);
      return;
    }
    setProgress(0);
  }, [currentTrack, history]);

  useEffect(() => {
    if (playerStatus.didJustFinish) {
      playNext();
    }
  }, [playNext, playerStatus.didJustFinish]);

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
      durationLabel: durationSeconds > 0 ? formatSeconds(durationSeconds) : '--:--',
      isLoading:
        isResolvingStream ||
        (Boolean(streamUrl) && !playerStatus.isLoaded && !playbackError),
      playbackError,
      favoriteError,
      isShuffle,
      repeatMode,
      isCurrentFavorite: Boolean(favoriteIds[currentTrack?.id]),
      favoriteIds,
      favoriteError,
      selectTrack,
      togglePlayPause,
      retryPlayback,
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
      isResolvingStream,
      isPlaying,
      isShuffle,
      playbackError,
      playerStatus.isLoaded,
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
      streamUrl,
      sourceTitle,
      toggleFavorite,
      togglePlayPause,
      toggleShuffle,
      retryPlayback,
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
