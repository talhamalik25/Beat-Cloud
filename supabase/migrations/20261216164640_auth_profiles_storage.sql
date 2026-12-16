ALTER TABLE public.profiles
  ADD COLUMN username text,
  ADD COLUMN preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD CONSTRAINT profiles_username_format_check
    CHECK (username IS NULL OR username ~ '^[a-z0-9_]{3,30}$'),
  ADD CONSTRAINT profiles_preferences_object_check
    CHECK (jsonb_typeof(preferences) = 'object');

CREATE UNIQUE INDEX profiles_username_lower_unique_idx
  ON public.profiles (lower(username))
  WHERE username IS NOT NULL;

CREATE OR REPLACE FUNCTION public.set_profile_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profile_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_username text := lower(nullif(btrim(new.raw_user_meta_data ->> 'username'), ''));
  v_display_name text := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    ''
  );
BEGIN
  IF v_username !~ '^[a-z0-9_]{3,30}$' THEN
    v_username := NULL;
  END IF;

  BEGIN
    INSERT INTO public.profiles (id, display_name, username)
    VALUES (new.id, v_display_name, v_username);
  EXCEPTION WHEN unique_violation THEN
    INSERT INTO public.profiles (id, display_name)
    VALUES (new.id, v_display_name)
    ON CONFLICT (id) DO NOTHING;
  END;

  RETURN new;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'profile-avatars',
  'profile-avatars',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY profile_avatars_owner_all
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id = 'profile-avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  )
  WITH CHECK (
    bucket_id = 'profile-avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  );