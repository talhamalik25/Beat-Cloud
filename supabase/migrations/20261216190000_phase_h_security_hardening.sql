CREATE SCHEMA IF NOT EXISTS extensions;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_extension
    WHERE extname = 'pg_trgm'
      AND extnamespace = 'public'::regnamespace
  ) THEN
    ALTER EXTENSION pg_trgm SET SCHEMA extensions;
  END IF;
END;
$$;

DROP INDEX IF EXISTS public.idx_listening_history_user_played;

UPDATE public.listening_history
SET play_session_id = gen_random_uuid()
WHERE play_session_id IS NULL;

ALTER TABLE public.listening_history
  ALTER COLUMN play_session_id SET NOT NULL;

ALTER TABLE public.listening_history
  DROP CONSTRAINT IF EXISTS listening_history_user_session_unique_idx;

CREATE UNIQUE INDEX IF NOT EXISTS listening_history_user_session_unique_idx
  ON public.listening_history (user_id, play_session_id);

ALTER TABLE public.provider_listening_history
  ADD COLUMN IF NOT EXISTS track_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb;

UPDATE public.provider_listening_history
SET play_session_id = gen_random_uuid()
WHERE play_session_id IS NULL;

ALTER TABLE public.provider_listening_history
  ALTER COLUMN play_session_id SET NOT NULL;

DROP INDEX IF EXISTS public.provider_listening_history_user_session_unique_idx;

CREATE UNIQUE INDEX provider_listening_history_user_session_unique_idx
  ON public.provider_listening_history
    (user_id, provider, provider_track_id, play_session_id);

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own
  ON public.profiles FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own
  ON public.profiles FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS playlists_read_visible ON public.playlists;
CREATE POLICY playlists_read_visible
  ON public.playlists FOR SELECT TO anon, authenticated
  USING (is_public = true OR owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS playlists_insert_own ON public.playlists;
CREATE POLICY playlists_insert_own
  ON public.playlists FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS playlists_update_own ON public.playlists;
CREATE POLICY playlists_update_own
  ON public.playlists FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS playlists_delete_own ON public.playlists;
CREATE POLICY playlists_delete_own
  ON public.playlists FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS playlist_tracks_read_visible ON public.playlist_tracks;
CREATE POLICY playlist_tracks_read_visible
  ON public.playlist_tracks FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.playlists AS p
      WHERE p.id = playlist_tracks.playlist_id
        AND (
          p.is_public = true
          OR p.owner_id = (SELECT auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS playlist_tracks_insert_own ON public.playlist_tracks;
CREATE POLICY playlist_tracks_insert_own
  ON public.playlist_tracks FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.playlists AS p
      WHERE p.id = playlist_id
        AND p.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS playlist_tracks_update_own ON public.playlist_tracks;
CREATE POLICY playlist_tracks_update_own
  ON public.playlist_tracks FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.playlists AS p
      WHERE p.id = playlist_id
        AND p.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.playlists AS p
      WHERE p.id = playlist_id
        AND p.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS playlist_tracks_delete_own ON public.playlist_tracks;
CREATE POLICY playlist_tracks_delete_own
  ON public.playlist_tracks FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.playlists AS p
      WHERE p.id = playlist_id
        AND p.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS favorites_own_all ON public.favorites;
CREATE POLICY favorites_own_all
  ON public.favorites FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS listening_history_own_all ON public.listening_history;
CREATE POLICY listening_history_own_all
  ON public.listening_history FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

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
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  IF p_song_id IS NULL THEN
    RAISE EXCEPTION 'invalid_song';
  END IF;
  IF p_play_session_id IS NULL THEN
    RAISE EXCEPTION 'invalid_play_session';
  END IF;
  IF p_duration_listened_seconds IS NULL
    OR p_duration_listened_seconds < 30
  THEN
    RETURN false;
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM public.songs AS s
    WHERE s.id = p_song_id
  ) THEN
    RAISE EXCEPTION 'song_not_found';
  END IF;

  INSERT INTO public.listening_history (
    user_id,
    song_id,
    duration_listened_seconds,
    play_session_id
  )
  VALUES (
    v_user_id,
    p_song_id,
    p_duration_listened_seconds,
    p_play_session_id
  )
  ON CONFLICT (user_id, play_session_id) DO NOTHING;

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
  p_play_session_id uuid DEFAULT NULL,
  p_track_snapshot jsonb DEFAULT '{}'::jsonb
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
  IF p_play_session_id IS NULL THEN
    RAISE EXCEPTION 'invalid_play_session';
  END IF;
  IF p_duration_listened_seconds IS NULL
    OR p_duration_listened_seconds < 30
  THEN
    RETURN false;
  END IF;

  INSERT INTO public.provider_listening_history (
    user_id,
    provider,
    provider_track_id,
    play_session_id,
    duration_listened_seconds,
    track_snapshot
  )
  VALUES (
    v_user_id,
    v_provider,
    v_track_id,
    p_play_session_id,
    p_duration_listened_seconds,
    coalesce(p_track_snapshot, '{}'::jsonb)
  )
  ON CONFLICT (
    user_id,
    provider,
    provider_track_id,
    play_session_id
  ) DO NOTHING;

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
  public.record_provider_song_play(text, text, integer, uuid, jsonb)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
  public.record_provider_song_play(text, text, integer, uuid, jsonb)
  TO authenticated;

DROP FUNCTION IF EXISTS public.get_recently_played_songs(integer, integer);

CREATE FUNCTION public.get_recently_played_songs(
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id text,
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
  (
    SELECT
      s.id::text,
      s.title,
      a.name,
      al.title,
      coalesce(s.cover_url, al.cover_url, a.avatar_url),
      s.duration_seconds,
      s.audio_provider,
      s.provider_track_id,
      lh.played_at
    FROM public.listening_history AS lh
    JOIN public.songs AS s ON s.id = lh.song_id
    JOIN public.artists AS a ON a.id = s.artist_id
    LEFT JOIN public.albums AS al ON al.id = s.album_id
    WHERE lh.user_id = (SELECT auth.uid())
  )
  UNION ALL
  (
    SELECT
      ph.provider_track_id,
      coalesce(ph.track_snapshot->>'title', ph.provider_track_id),
      coalesce(ph.track_snapshot->>'artist', 'Unknown artist'),
      ph.track_snapshot->>'albumTitle',
      ph.track_snapshot->>'artworkUrl',
      ph.duration_listened_seconds,
      ph.provider,
      ph.provider_track_id,
      ph.played_at
    FROM public.provider_listening_history AS ph
    WHERE ph.user_id = (SELECT auth.uid())
  )
  ORDER BY played_at DESC
  LIMIT greatest(1, least(coalesce(p_limit, 20), 100))
  OFFSET greatest(coalesce(p_offset, 0), 0);
$$;

REVOKE ALL ON FUNCTION public.get_recently_played_songs(integer, integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_recently_played_songs(integer, integer)
  TO authenticated;
