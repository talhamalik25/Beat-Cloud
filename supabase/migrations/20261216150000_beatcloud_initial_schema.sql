-- BeatCloud initial schema: auth profiles, catalog, playlists, favorites,
-- listening history, play counts, and rankings view.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.genres (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.artists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  bio text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist_id uuid not null references public.artists (id) on delete cascade,
  cover_url text,
  release_date date,
  created_at timestamptz not null default now()
);

create table public.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist_id uuid not null references public.artists (id) on delete cascade,
  album_id uuid references public.albums (id) on delete set null,
  duration_seconds integer check (duration_seconds > 0),
  audio_url text,
  cover_url text,
  created_at timestamptz not null default now()
);

create table public.song_genres (
  song_id uuid not null references public.songs (id) on delete cascade,
  genre_id uuid not null references public.genres (id) on delete cascade,
  primary key (song_id, genre_id)
);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text,
  cover_url text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.playlist_tracks (
  playlist_id uuid not null references public.playlists (id) on delete cascade,
  song_id uuid not null references public.songs (id) on delete cascade,
  position integer not null check (position >= 0),
  added_at timestamptz not null default now(),
  primary key (playlist_id, song_id),
  unique (playlist_id, position)
);

create table public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  song_id uuid not null references public.songs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, song_id)
);

create table public.listening_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  song_id uuid not null references public.songs (id) on delete cascade,
  played_at timestamptz not null default now(),
  duration_listened_seconds integer check (duration_listened_seconds >= 0)
);

create table public.song_play_counts (
  song_id uuid primary key references public.songs (id) on delete cascade,
  play_count bigint not null default 0 check (play_count >= 0),
  updated_at timestamptz not null default now()
);

create index idx_albums_artist_id on public.albums (artist_id);
create index idx_songs_artist_id on public.songs (artist_id);
create index idx_songs_album_id on public.songs (album_id);
create index idx_playlist_tracks_playlist_id on public.playlist_tracks (playlist_id);
create index idx_playlist_tracks_song_id on public.playlist_tracks (song_id);
create index idx_favorites_user_id on public.favorites (user_id);
create index idx_listening_history_user_played on public.listening_history (user_id, played_at desc);
create index idx_listening_history_song_id on public.listening_history (song_id);
create index idx_playlists_owner_id on public.playlists (owner_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      split_part(coalesce(new.email, ''), '@', 1),
      ''
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.record_song_play(
  p_song_id uuid,
  p_duration_listened_seconds integer default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  insert into public.listening_history (user_id, song_id, duration_listened_seconds)
  values (v_user_id, p_song_id, p_duration_listened_seconds);

  insert into public.song_play_counts (song_id, play_count, updated_at)
  values (p_song_id, 1, now())
  on conflict (song_id)
  do update
  set play_count = public.song_play_counts.play_count + 1,
      updated_at = now();
end;
$$;

revoke all on function public.record_song_play(uuid, integer) from public;
grant execute on function public.record_song_play(uuid, integer) to authenticated;

create or replace view public.song_rankings as
select
  s.id,
  s.title,
  s.artist_id,
  a.name as artist_name,
  s.album_id,
  al.title as album_title,
  s.duration_seconds,
  s.audio_url,
  s.cover_url,
  coalesce(pc.play_count, 0) as play_count
from public.songs s
join public.artists a on a.id = s.artist_id
left join public.albums al on al.id = s.album_id
left join public.song_play_counts pc on pc.song_id = s.id;

grant select, insert, update on public.profiles to authenticated;
grant select on public.genres to anon, authenticated;
grant select on public.artists to anon, authenticated;
grant select on public.albums to anon, authenticated;
grant select on public.songs to anon, authenticated;
grant select on public.song_genres to anon, authenticated;
grant select on public.song_play_counts to anon, authenticated;
grant select on public.song_rankings to anon, authenticated;
grant select, insert, update, delete on public.playlists to authenticated;
grant select, insert, update, delete on public.playlist_tracks to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert, delete on public.listening_history to authenticated;

alter table public.profiles enable row level security;
alter table public.genres enable row level security;
alter table public.artists enable row level security;
alter table public.albums enable row level security;
alter table public.songs enable row level security;
alter table public.song_genres enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;
alter table public.favorites enable row level security;
alter table public.listening_history enable row level security;
alter table public.song_play_counts enable row level security;

create policy profiles_select_own
  on public.profiles for select to authenticated
  using (auth.uid() = id);

create policy profiles_insert_own
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

create policy profiles_update_own
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy genres_read_all
  on public.genres for select to anon, authenticated
  using (true);

create policy artists_read_all
  on public.artists for select to anon, authenticated
  using (true);

create policy albums_read_all
  on public.albums for select to anon, authenticated
  using (true);

create policy songs_read_all
  on public.songs for select to anon, authenticated
  using (true);

create policy song_genres_read_all
  on public.song_genres for select to anon, authenticated
  using (true);

create policy song_play_counts_read_all
  on public.song_play_counts for select to anon, authenticated
  using (true);

create policy playlists_read_visible
  on public.playlists for select to anon, authenticated
  using (is_public = true or owner_id = auth.uid());

create policy playlists_insert_own
  on public.playlists for insert to authenticated
  with check (owner_id = auth.uid());

create policy playlists_update_own
  on public.playlists for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy playlists_delete_own
  on public.playlists for delete to authenticated
  using (owner_id = auth.uid());

create policy playlist_tracks_read_visible
  on public.playlist_tracks for select to anon, authenticated
  using (
    exists (
      select 1
      from public.playlists p
      where p.id = playlist_tracks.playlist_id
        and (p.is_public = true or p.owner_id = auth.uid())
    )
  );

create policy playlist_tracks_insert_own
  on public.playlist_tracks for insert to authenticated
  with check (
    exists (
      select 1
      from public.playlists p
      where p.id = playlist_id
        and p.owner_id = auth.uid()
    )
  );

create policy playlist_tracks_update_own
  on public.playlist_tracks for update to authenticated
  using (
    exists (
      select 1
      from public.playlists p
      where p.id = playlist_id
        and p.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.playlists p
      where p.id = playlist_id
        and p.owner_id = auth.uid()
    )
  );

create policy playlist_tracks_delete_own
  on public.playlist_tracks for delete to authenticated
  using (
    exists (
      select 1
      from public.playlists p
      where p.id = playlist_id
        and p.owner_id = auth.uid()
    )
  );

create policy favorites_own_all
  on public.favorites for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy listening_history_own_all
  on public.listening_history for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
