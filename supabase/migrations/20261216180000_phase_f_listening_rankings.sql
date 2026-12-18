CREATE INDEX IF NOT EXISTS favorites_song_id_idx
  ON public.favorites (song_id);

CREATE INDEX IF NOT EXISTS followed_artists_artist_id_idx
  ON public.followed_artists (artist_id);

CREATE INDEX IF NOT EXISTS saved_albums_album_id_idx
  ON public.saved_albums (album_id);

CREATE INDEX IF NOT EXISTS saved_playlists_playlist_id_idx
  ON public.saved_playlists (playlist_id);

ALTER TABLE public.listening_history
  ADD COLUMN IF NOT EXISTS play_session_id uuid;

CREATE UNIQUE INDEX IF NOT EXISTS listening_history_user_session_unique_idx
  ON public.listening_history (user_id, play_session_id)
  WHERE play_session_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS listening_history_user_played_desc_idx
  ON public.listening_history (user_id, played_at DESC);

CREATE TABLE IF NOT EXISTS public.provider_listening_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  provider text NOT NULL
    CHECK (provider = lower(btrim(provider)) AND provider ~ '^[a-z][a-z0-9_-]*$'),
  provider_track_id text NOT NULL
    CHECK (length(btrim(provider_track_id)) BETWEEN 1 AND 200),
  play_session_id uuid,
  played_at timestamptz NOT NULL DEFAULT now(),
  duration_listened_seconds integer
    CHECK (duration_listened_seconds IS NULL OR duration_listened_seconds >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS provider_listening_history_user_session_unique_idx
  ON public.provider_listening_history (user_id, provider, provider_track_id, play_session_id)
  WHERE play_session_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS provider_listening_history_user_played_desc_idx
  ON public.provider_listening_history (user_id, played_at DESC);

CREATE INDEX IF NOT EXISTS provider_listening_history_track_idx
  ON public.provider_listening_history (provider, provider_track_id, played_at DESC);

CREATE TABLE IF NOT EXISTS public.provider_play_counts (
  provider text NOT NULL
    CHECK (provider = lower(btrim(provider)) AND provider ~ '^[a-z][a-z0-9_-]*$'),
  provider_track_id text NOT NULL
    CHECK (length(btrim(provider_track_id)) BETWEEN 1 AND 200),
  play_count bigint NOT NULL DEFAULT 0 CHECK (play_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, provider_track_id)
);

ALTER TABLE public.provider_listening_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_play_counts ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.provider_listening_history TO authenticated;
GRANT SELECT ON public.provider_play_counts TO anon, authenticated;

CREATE POLICY provider_listening_history_own_all
  ON public.provider_listening_history FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY provider_play_counts_read_all
  ON public.provider_play_counts FOR SELECT TO anon, authenticated
  USING (true);

CREATE TABLE IF NOT EXISTS public.playback_queue (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  position integer NOT NULL CHECK (position >= 0),
  track_id text NOT NULL CHECK (length(btrim(track_id)) BETWEEN 1 AND 200),
  provider text,
  provider_track_id text,
  track_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, position)
);

CREATE INDEX IF NOT EXISTS playback_queue_user_position_idx
  ON public.playback_queue (user_id, position);

ALTER TABLE public.playback_queue ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.playback_queue TO authenticated;

CREATE POLICY playback_queue_own_all
  ON public.playback_queue FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP FUNCTION IF EXISTS public.record_song_play(uuid, integer);

CREATE OR REPLACE FUNCTION public.record_song_play(
  p_song_id uuid,
  p_duration_listened_seconds integer DEFAULT NULL,
  p_play_session_id uuid DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := (SELECT auth.uid());
  v_duration integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  IF p_song_id IS NULL THEN
    RAISE EXCEPTION 'invalid_song';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.songs AS s WHERE s.id = p_song_id) THEN
    RAISE EXCEPTION 'song_not_found';
  END IF;
  IF p_duration_listened_seconds IS NOT NULL
    AND p_duration_listened_seconds < 30
  THEN
    RETURN false;
  END IF;

  v_duration := p_duration_listened_seconds;

  INSERT INTO public.listening_history (
    user_id,
    song_id,
    duration_listened_seconds,
    play_session_id
  )
  VALUES (
    v_user_id,
    p_song_id,
    v_duration,
    p_play_session_id
  )
  ON CONFLICT DO NOTHING;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  INSERT INTO public.song_play_counts (song_id, play_count, updated_at)
  VALUES (p_song_id, 1, now())
  ON CONFLICT (song_id)
  DO UPDATE SET
    play_count = public.song_play_counts.play_count + 1,
    updated_at = now();

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.record_song_play(uuid, integer, uuid)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_song_play(uuid, integer, uuid)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.record_provider_song_play(
  p_provider text,
  p_provider_track_id text,
  p_duration_listened_seconds integer DEFAULT NULL,
  p_play_session_id uuid DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := (SELECT auth.uid());
  v_provider text := lower(btrim(coalesce(p_provider, '')));
  v_track_id text := btrim(coalesce(p_provider_track_id, ''));
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  IF v_provider <> 'audius'
    OR length(v_track_id) < 1
    OR length(v_track_id) > 200
  THEN
    RAISE EXCEPTION 'invalid_provider_track';
  END IF;
  IF p_duration_listened_seconds IS NOT NULL
    AND p_duration_listened_seconds < 30
  THEN
    RETURN false;
  END IF;

  INSERT INTO public.provider_listening_history (
    user_id,
    provider,
    provider_track_id,
    play_session_id,
    duration_listened_seconds
  )
  VALUES (
    v_user_id,
    v_provider,
    v_track_id,
    p_play_session_id,
    p_duration_listened_seconds
  )
  ON CONFLICT DO NOTHING;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  INSERT INTO public.provider_play_counts (
    provider,
    provider_track_id,
    play_count,
    updated_at
  )
  VALUES (v_provider, v_track_id, 1, now())
  ON CONFLICT (provider, provider_track_id)
  DO UPDATE SET
    play_count = public.provider_play_counts.play_count + 1,
    updated_at = now();

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION
  public.record_provider_song_play(text, text, integer, uuid)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
  public.record_provider_song_play(text, text, integer, uuid)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.get_recently_played_songs(
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  title text,
  artist_name text,
  album_title text,
  cover_url text,
  duration_seconds integer,
  audio_provider text,
  provider_track_id text,
  played_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    s.id,
    s.title,
    a.name AS artist_name,
    al.title AS album_title,
    coalesce(s.cover_url, al.cover_url, a.avatar_url) AS cover_url,
    s.duration_seconds,
    s.audio_provider,
    s.provider_track_id,
    lh.played_at
  FROM public.listening_history AS lh
  JOIN public.songs AS s ON s.id = lh.song_id
  JOIN public.artists AS a ON a.id = s.artist_id
  LEFT JOIN public.albums AS al ON al.id = s.album_id
  WHERE lh.user_id = (SELECT auth.uid())
  ORDER BY lh.played_at DESC
  LIMIT greatest(1, least(coalesce(p_limit, 20), 100))
  OFFSET greatest(coalesce(p_offset, 0), 0);
$$;

REVOKE ALL ON FUNCTION public.get_recently_played_songs(integer, integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_recently_played_songs(integer, integer)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.get_personalized_song_recommendations(
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  title text,
  artist_name text,
  album_title text,
  cover_url text,
  duration_seconds integer,
  audio_provider text,
  provider_track_id text,
  relevance_score bigint,
  play_count bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH user_genres AS (
    SELECT sg.genre_id
    FROM public.favorites AS f
    JOIN public.song_genres AS sg ON sg.song_id = f.song_id
    WHERE f.user_id = (SELECT auth.uid())

    UNION

    SELECT sg.genre_id
    FROM public.listening_history AS lh
    JOIN public.song_genres AS sg ON sg.song_id = lh.song_id
    WHERE lh.user_id = (SELECT auth.uid())
  ),
  listened_or_saved AS (
    SELECT f.song_id
    FROM public.favorites AS f
    WHERE f.user_id = (SELECT auth.uid())

    UNION

    SELECT lh.song_id
    FROM public.listening_history AS lh
    WHERE lh.user_id = (SELECT auth.uid())
  ),
  scored AS (
    SELECT
      s.id,
      s.title,
      a.name AS artist_name,
      al.title AS album_title,
      coalesce(s.cover_url, al.cover_url, a.avatar_url) AS cover_url,
      s.duration_seconds,
      s.audio_provider,
      s.provider_track_id,
      count(DISTINCT ug.genre_id)::bigint
        AS relevance_score,
      coalesce(pc.play_count, 0)::bigint AS play_count
    FROM public.songs AS s
    JOIN public.artists AS a ON a.id = s.artist_id
    LEFT JOIN public.albums AS al ON al.id = s.album_id
    LEFT JOIN public.song_genres AS sg ON sg.song_id = s.id
    LEFT JOIN public.song_genres AS ug
      ON ug.song_id = s.id
     AND ug.genre_id IN (SELECT genre_id FROM user_genres)
    LEFT JOIN public.song_play_counts AS pc ON pc.song_id = s.id
    WHERE NOT EXISTS (
      SELECT 1
      FROM listened_or_saved AS excluded
      WHERE excluded.song_id = s.id
    )
    GROUP BY
      s.id,
      s.title,
      a.name,
      al.title,
      s.cover_url,
      al.cover_url,
      a.avatar_url,
      s.duration_seconds,
      s.audio_provider,
      s.provider_track_id,
      pc.play_count
  )
  SELECT *
  FROM scored
  ORDER BY relevance_score DESC, play_count DESC, title ASC
  LIMIT greatest(1, least(coalesce(p_limit, 20), 100))
  OFFSET greatest(coalesce(p_offset, 0), 0);
$$;

REVOKE ALL ON FUNCTION public.get_personalized_song_recommendations(integer, integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_personalized_song_recommendations(integer, integer)
  TO authenticated;
