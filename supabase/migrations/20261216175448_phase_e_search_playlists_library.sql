CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX songs_title_trigram_idx
  ON public.songs USING gin (title gin_trgm_ops);

CREATE INDEX artists_name_trigram_idx
  ON public.artists USING gin (name gin_trgm_ops);

CREATE INDEX albums_title_trigram_idx
  ON public.albums USING gin (title gin_trgm_ops);

CREATE INDEX genres_name_trigram_idx
  ON public.genres USING gin (name gin_trgm_ops);

CREATE TABLE public.saved_albums (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  album_id uuid NOT NULL REFERENCES public.albums (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, album_id)
);

CREATE INDEX saved_albums_user_created_idx
  ON public.saved_albums (user_id, created_at DESC);

CREATE TABLE public.followed_artists (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  artist_id uuid NOT NULL REFERENCES public.artists (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, artist_id)
);

CREATE INDEX followed_artists_user_created_idx
  ON public.followed_artists (user_id, created_at DESC);

CREATE TABLE public.saved_playlists (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  playlist_id uuid NOT NULL REFERENCES public.playlists (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, playlist_id)
);

CREATE INDEX saved_playlists_user_created_idx
  ON public.saved_playlists (user_id, created_at DESC);

CREATE TABLE public.provider_favorites (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  provider text NOT NULL
    CHECK (provider = lower(btrim(provider)) AND provider ~ '^[a-z][a-z0-9_-]*$'),
  provider_track_id text NOT NULL
    CHECK (length(btrim(provider_track_id)) BETWEEN 1 AND 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, provider, provider_track_id)
);

CREATE INDEX provider_favorites_user_created_idx
  ON public.provider_favorites (user_id, created_at DESC);

CREATE TABLE public.provider_artist_follows (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  provider text NOT NULL
    CHECK (provider = lower(btrim(provider)) AND provider ~ '^[a-z][a-z0-9_-]*$'),
  provider_artist_id text NOT NULL
    CHECK (length(btrim(provider_artist_id)) BETWEEN 1 AND 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, provider, provider_artist_id)
);

CREATE INDEX provider_artist_follows_user_created_idx
  ON public.provider_artist_follows (user_id, created_at DESC);

CREATE TABLE public.search_history (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  query text NOT NULL
    CHECK (query = btrim(query) AND length(query) BETWEEN 1 AND 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, query)
);

CREATE INDEX search_history_user_created_idx
  ON public.search_history (user_id, created_at DESC);

ALTER TABLE public.saved_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followed_artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_artist_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON public.saved_albums TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.followed_artists TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.saved_playlists TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.provider_favorites TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.provider_artist_follows TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.search_history TO authenticated;

CREATE POLICY saved_albums_own_all
  ON public.saved_albums FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY followed_artists_own_all
  ON public.followed_artists FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY saved_playlists_read_own
  ON public.saved_playlists FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY saved_playlists_insert_visible
  ON public.saved_playlists FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1
      FROM public.playlists AS p
      WHERE p.id = playlist_id
        AND (p.owner_id = (SELECT auth.uid()) OR p.is_public)
    )
  );

CREATE POLICY saved_playlists_delete_own
  ON public.saved_playlists FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY provider_favorites_own_all
  ON public.provider_favorites FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY provider_artist_follows_own_all
  ON public.provider_artist_follows FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY search_history_select_own
  ON public.search_history FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY search_history_insert_own
  ON public.search_history FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY search_history_update_own
  ON public.search_history FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY search_history_delete_own
  ON public.search_history FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.append_playlist_track(
  p_playlist_id uuid,
  p_song_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_owner_id uuid;
  v_position integer;
BEGIN
  IF p_playlist_id IS NULL OR p_song_id IS NULL THEN
    RAISE EXCEPTION 'invalid_playlist_track';
  END IF;

  SELECT p.owner_id
  INTO v_owner_id
  FROM public.playlists AS p
  WHERE p.id = p_playlist_id
  FOR UPDATE;

  IF NOT FOUND OR v_owner_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'not_playlist_owner';
  END IF;

  SELECT coalesce(max(pt.position) + 1, 0)
  INTO v_position
  FROM public.playlist_tracks AS pt
  WHERE pt.playlist_id = p_playlist_id;

  INSERT INTO public.playlist_tracks (playlist_id, song_id, position)
  VALUES (p_playlist_id, p_song_id, v_position);

  RETURN v_position;
END;
$$;

ALTER TABLE public.playlist_tracks
  DROP CONSTRAINT playlist_tracks_playlist_id_position_key,
  ADD CONSTRAINT playlist_tracks_playlist_id_position_key
    UNIQUE (playlist_id, position) DEFERRABLE INITIALLY IMMEDIATE;

CREATE OR REPLACE FUNCTION public.reorder_playlist_tracks(
  p_playlist_id uuid,
  p_song_ids uuid[]
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_owner_id uuid;
  v_track_count integer;
BEGIN
  IF p_playlist_id IS NULL OR p_song_ids IS NULL THEN
    RAISE EXCEPTION 'invalid_playlist_order';
  END IF;

  SELECT p.owner_id
  INTO v_owner_id
  FROM public.playlists AS p
  WHERE p.id = p_playlist_id
  FOR UPDATE;

  IF NOT FOUND OR v_owner_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'not_playlist_owner';
  END IF;

  SELECT count(*)::integer
  INTO v_track_count
  FROM public.playlist_tracks AS pt
  WHERE pt.playlist_id = p_playlist_id;

  IF cardinality(p_song_ids) <> v_track_count
    OR cardinality(p_song_ids) <> (
      SELECT count(DISTINCT requested.song_id)
      FROM unnest(p_song_ids) AS requested(song_id)
    )
    OR EXISTS (
      SELECT 1
      FROM unnest(p_song_ids) AS requested(song_id)
      LEFT JOIN public.playlist_tracks AS pt
        ON pt.playlist_id = p_playlist_id
        AND pt.song_id = requested.song_id
      WHERE pt.song_id IS NULL
    )
  THEN
    RAISE EXCEPTION 'playlist_order_must_contain_every_track_once';
  END IF;

  SET CONSTRAINTS playlist_tracks_playlist_id_position_key DEFERRED;

  UPDATE public.playlist_tracks AS pt
  SET position = (requested.ordinality - 1)::integer
  FROM unnest(p_song_ids) WITH ORDINALITY AS requested(song_id, ordinality)
  WHERE pt.playlist_id = p_playlist_id
    AND pt.song_id = requested.song_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reorder_playlist_tracks(uuid, uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reorder_playlist_tracks(uuid, uuid[]) TO authenticated;
REVOKE ALL ON FUNCTION public.append_playlist_track(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.append_playlist_track(uuid, uuid) TO authenticated;

CREATE TRIGGER playlists_set_updated_at
  BEFORE UPDATE ON public.playlists
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'playlist-covers',
  'playlist-covers',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
);

CREATE POLICY playlist_covers_select_visible
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (
    bucket_id = 'playlist-covers'
    AND EXISTS (
      SELECT 1
      FROM public.playlists AS p
      WHERE p.id::text = (storage.foldername(name))[2]
        AND p.owner_id::text = (storage.foldername(name))[1]
        AND (p.is_public OR p.owner_id = (SELECT auth.uid()))
    )
  );

CREATE POLICY playlist_covers_insert_owner
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'playlist-covers'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1
      FROM public.playlists AS p
      WHERE p.id::text = (storage.foldername(name))[2]
        AND p.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY playlist_covers_update_owner
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'playlist-covers'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1
      FROM public.playlists AS p
      WHERE p.id::text = (storage.foldername(name))[2]
        AND p.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    bucket_id = 'playlist-covers'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1
      FROM public.playlists AS p
      WHERE p.id::text = (storage.foldername(name))[2]
        AND p.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY playlist_covers_delete_owner
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'playlist-covers'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1
      FROM public.playlists AS p
      WHERE p.id::text = (storage.foldername(name))[2]
        AND p.owner_id = (SELECT auth.uid())
    )
  );