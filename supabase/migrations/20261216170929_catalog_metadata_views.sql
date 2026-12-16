ALTER TABLE public.genres
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.artists
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.albums
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.songs
  ADD COLUMN audio_provider text,
  ADD COLUMN provider_track_id text,
  ADD COLUMN release_date date,
  ADD COLUMN track_number integer,
  ADD COLUMN is_explicit boolean NOT NULL DEFAULT false,
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now(),
  ADD CONSTRAINT songs_audio_provider_format_check
    CHECK (
      audio_provider IS NULL
      OR (
        audio_provider = lower(btrim(audio_provider))
        AND length(audio_provider) > 0
      )
    ),
  ADD CONSTRAINT songs_provider_track_id_check
    CHECK (
      provider_track_id IS NULL
      OR (
        audio_provider IS NOT NULL
        AND length(btrim(provider_track_id)) > 0
      )
    ),
  ADD CONSTRAINT songs_track_number_check
    CHECK (
      track_number IS NULL
      OR (album_id IS NOT NULL AND track_number > 0)
    );

CREATE UNIQUE INDEX songs_provider_track_unique_idx
  ON public.songs (audio_provider, provider_track_id)
  WHERE audio_provider IS NOT NULL AND provider_track_id IS NOT NULL;

CREATE UNIQUE INDEX songs_album_track_number_unique_idx
  ON public.songs (album_id, track_number)
  WHERE album_id IS NOT NULL AND track_number IS NOT NULL;

CREATE INDEX songs_created_at_desc_idx
  ON public.songs (created_at DESC, id);

CREATE INDEX songs_release_date_desc_idx
  ON public.songs (release_date DESC)
  WHERE release_date IS NOT NULL;

CREATE INDEX albums_artist_release_date_idx
  ON public.albums (artist_id, release_date DESC)
  WHERE release_date IS NOT NULL;

CREATE INDEX song_genres_genre_song_idx
  ON public.song_genres (genre_id, song_id);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER genres_set_updated_at
  BEFORE UPDATE ON public.genres
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER artists_set_updated_at
  BEFORE UPDATE ON public.artists
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER albums_set_updated_at
  BEFORE UPDATE ON public.albums
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER songs_set_updated_at
  BEFORE UPDATE ON public.songs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE VIEW public.song_rankings
WITH (security_invoker = true)
AS
SELECT
  s.id,
  s.title,
  s.artist_id,
  a.name AS artist_name,
  s.album_id,
  al.title AS album_title,
  s.duration_seconds,
  s.audio_url,
  s.cover_url,
  coalesce(pc.play_count, 0) AS play_count,
  s.audio_provider,
  s.provider_track_id,
  s.release_date,
  s.track_number,
  s.is_explicit,
  s.created_at,
  s.updated_at,
  a.avatar_url AS artist_avatar_url,
  al.cover_url AS album_cover_url
FROM public.songs AS s
JOIN public.artists AS a ON a.id = s.artist_id
LEFT JOIN public.albums AS al ON al.id = s.album_id
LEFT JOIN public.song_play_counts AS pc ON pc.song_id = s.id;

CREATE VIEW public.popular_albums
WITH (security_invoker = true)
AS
SELECT
  al.id,
  al.title,
  al.artist_id,
  a.name AS artist_name,
  al.cover_url,
  al.release_date,
  al.created_at,
  al.updated_at,
  count(DISTINCT s.id)::integer AS song_count,
  coalesce(sum(pc.play_count), 0)::bigint AS play_count
FROM public.albums AS al
JOIN public.artists AS a ON a.id = al.artist_id
LEFT JOIN public.songs AS s ON s.album_id = al.id
LEFT JOIN public.song_play_counts AS pc ON pc.song_id = s.id
GROUP BY al.id, a.name
HAVING coalesce(sum(pc.play_count), 0) > 0;

CREATE VIEW public.popular_artists
WITH (security_invoker = true)
AS
SELECT
  a.id,
  a.name,
  a.bio,
  a.avatar_url,
  a.created_at,
  a.updated_at,
  count(DISTINCT s.id)::integer AS song_count,
  coalesce(sum(pc.play_count), 0)::bigint AS play_count
FROM public.artists AS a
LEFT JOIN public.songs AS s ON s.artist_id = a.id
LEFT JOIN public.song_play_counts AS pc ON pc.song_id = s.id
GROUP BY a.id
HAVING coalesce(sum(pc.play_count), 0) > 0;

GRANT SELECT ON public.song_rankings TO anon, authenticated;
GRANT SELECT ON public.popular_albums, public.popular_artists TO anon, authenticated;