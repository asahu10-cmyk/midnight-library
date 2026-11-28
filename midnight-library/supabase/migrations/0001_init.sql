-- Midnight Library initial schema. Apply with: supabase db reset (local) / supabase db push (prod)
create extension if not exists pg_trgm;
create extension if not exists "uuid-ossp";

-- ENUMS
create type user_role as enum ('reader','writer','moderator','admin');
create type story_status as enum ('ongoing','completed','hiatus');
create type maturity as enum ('everyone','teen','mature');
create type chapter_status as enum ('draft','scheduled','published');
create type shelf as enum ('reading','want_to_read','finished');
create type report_status as enum ('pending','actioned','dismissed');
create type report_target as enum ('story','chapter','comment','profile');
create type notif_type as enum ('new_chapter','comment_reply','chapter_comment','new_follower','story_follow','moderation');

-- HELPERS
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- PROFILES
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-zA-Z0-9_]{3,24}$'),
  display_name text,
  avatar_url text,
  bio text check (char_length(bio) <= 500),
  role user_role not null default 'reader',
  birthdate date,
  show_mature boolean not null default false,
  suspended_until timestamptz,
  follower_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on profiles for each row execute function set_updated_at();

create or replace function is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('moderator','admin'));
$$;

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare base text; cand text; n int := 0;
begin
  base := regexp_replace(lower(coalesce(split_part(new.email,'@',1),'user')), '[^a-z0-9_]', '', 'g');
  if char_length(base) < 3 then base := base || 'user'; end if;
  base := left(base, 18); cand := base;
  while exists (select 1 from profiles where username = cand) loop
    n := n + 1; cand := base || n::text;
  end loop;
  insert into profiles (id, username, display_name, avatar_url)
  values (new.id, cand, coalesce(new.raw_user_meta_data->>'full_name', cand), new.raw_user_meta_data->>'avatar_url');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- GENRES
create table genres (
  id serial primary key,
  slug text unique not null,
  name text not null
);
insert into genres (slug,name) values
('fantasy','Fantasy'),('romance','Romance'),('sci-fi','Science Fiction'),('mystery','Mystery & Thriller'),
('horror','Horror'),('litrpg','LitRPG'),('action','Action & Adventure'),('drama','Drama'),
('comedy','Comedy'),('historical','Historical'),('young-adult','Young Adult'),('fanfiction','Fanfiction'),
('slice-of-life','Slice of Life'),('poetry','Poetry'),('non-fiction','Non-fiction');

-- STORIES
create table stories (
  id uuid primary key default uuid_generate_v4(),
  author_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  slug text unique not null,
  blurb text check (char_length(blurb) <= 2000),
  cover_url text,
  language text not null default 'en',
  status story_status not null default 'ongoing',
  maturity maturity not null default 'everyone',
  tags text[] not null default '{}' check (cardinality(tags) <= 15),
  is_published boolean not null default false,
  is_hidden boolean not null default false,          -- set by moderators
  is_featured boolean not null default false,
  rights_confirmed boolean not null default false,
  view_count bigint not null default 0,
  vote_count int not null default 0,
  follower_count int not null default 0,
  chapter_count int not null default 0,
  word_count int not null default 0,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  published_at timestamptz,
  last_chapter_at timestamptz,
  search tsvector not null default ''::tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create or replace function set_story_search() returns trigger language plpgsql as $$
begin
  new.search :=
    setweight(to_tsvector('english', coalesce(new.title,'')), 'A') ||
    setweight(to_tsvector('english', array_to_string(new.tags,' ')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.blurb,'')), 'C');
  return new;
end $$;
create trigger stories_search before insert or update of title, tags, blurb on stories
  for each row execute function set_story_search();
create index stories_search_idx on stories using gin (search);
create index stories_title_trgm on stories using gin (title gin_trgm_ops);
create index stories_tags_idx on stories using gin (tags);
create index stories_author_idx on stories (author_id);
create index stories_listing_idx on stories (is_published, is_hidden, last_chapter_at desc);
create trigger stories_updated before update on stories for each row execute function set_updated_at();

create table story_genres (
  story_id uuid references stories(id) on delete cascade,
  genre_id int references genres(id) on delete cascade,
  primary key (story_id, genre_id)
);

-- CHAPTERS
create table chapters (
  id uuid primary key default uuid_generate_v4(),
  story_id uuid not null references stories(id) on delete cascade,
  number int not null check (number > 0),
  title text not null check (char_length(title) between 1 and 150),
  content jsonb not null default '{}'::jsonb,        -- Tiptap JSON
  content_html text not null default '',             -- sanitized server-side
  word_count int not null default 0,
  status chapter_status not null default 'draft',
  scheduled_for timestamptz,
  published_at timestamptz,
  author_note text,
  view_count bigint not null default 0,
  vote_count int not null default 0,
  comment_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (story_id, number)
);
create index chapters_story_idx on chapters (story_id, status, number);
create index chapters_sched_idx on chapters (status, scheduled_for);
create trigger chapters_updated before update on chapters for each row execute function set_updated_at();

-- keep story aggregates in sync
create or replace function refresh_story_aggregates(sid uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update stories s set
    chapter_count = coalesce(c.cnt,0),
    word_count = coalesce(c.wc,0),
    last_chapter_at = c.last_pub
  from (select count(*) cnt, sum(word_count) wc, max(published_at) last_pub
        from chapters where story_id = sid and status = 'published') c
  where s.id = sid;
end $$;

create or replace function chapters_after_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform refresh_story_aggregates(coalesce(new.story_id, old.story_id));
  return null;
end $$;
create trigger chapters_aggr after insert or update or delete on chapters for each row execute function chapters_after_change();

-- LIBRARY & PROGRESS
create table library_entries (
  user_id uuid references profiles(id) on delete cascade,
  story_id uuid references stories(id) on delete cascade,
  shelf shelf not null default 'reading',
  added_at timestamptz not null default now(),
  primary key (user_id, story_id)
);
create table reading_progress (
  user_id uuid references profiles(id) on delete cascade,
  story_id uuid references stories(id) on delete cascade,
  chapter_id uuid references chapters(id) on delete set null,
  scroll_pct real not null default 0 check (scroll_pct between 0 and 1),
  updated_at timestamptz not null default now(),
  primary key (user_id, story_id)
);
create index progress_user_idx on reading_progress (user_id, updated_at desc);

-- SOCIAL
create table follows (
  follower_id uuid references profiles(id) on delete cascade,
  followee_id uuid references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create table story_follows (
  user_id uuid references profiles(id) on delete cascade,
  story_id uuid references stories(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, story_id)
);
create table chapter_votes (
  user_id uuid references profiles(id) on delete cascade,
  chapter_id uuid references chapters(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, chapter_id)
);
create table comments (
  id uuid primary key default uuid_generate_v4(),
  chapter_id uuid not null references chapters(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  parent_id uuid references comments(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index comments_chapter_idx on comments (chapter_id, created_at);
create table reviews (
  story_id uuid references stories(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text check (char_length(body) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

-- counters
create or replace function bump_counts() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'follows' then
    update profiles set follower_count = follower_count + (case when tg_op='INSERT' then 1 else -1 end)
      where id = coalesce(new.followee_id, old.followee_id);
  elsif tg_table_name = 'story_follows' then
    update stories set follower_count = follower_count + (case when tg_op='INSERT' then 1 else -1 end)
      where id = coalesce(new.story_id, old.story_id);
  elsif tg_table_name = 'chapter_votes' then
    update chapters set vote_count = vote_count + (case when tg_op='INSERT' then 1 else -1 end)
      where id = coalesce(new.chapter_id, old.chapter_id);
    update stories set vote_count = vote_count + (case when tg_op='INSERT' then 1 else -1 end)
      where id = (select story_id from chapters where id = coalesce(new.chapter_id, old.chapter_id));
  elsif tg_table_name = 'comments' then
    update chapters set comment_count = comment_count + (case when tg_op='INSERT' then 1 else -1 end)
      where id = coalesce(new.chapter_id, old.chapter_id);
  end if;
  return null;
end $$;
create trigger t_follows after insert or delete on follows for each row execute function bump_counts();
create trigger t_story_follows after insert or delete on story_follows for each row execute function bump_counts();
create trigger t_votes after insert or delete on chapter_votes for each row execute function bump_counts();
create trigger t_comments after insert or delete on comments for each row execute function bump_counts();

create or replace function refresh_story_rating() returns trigger language plpgsql security definer set search_path = public as $$
declare sid uuid := coalesce(new.story_id, old.story_id);
begin
  update stories set
    rating_avg = coalesce((select round(avg(rating)::numeric,2) from reviews where story_id = sid),0),
    rating_count = (select count(*) from reviews where story_id = sid)
  where id = sid;
  return null;
end $$;
create trigger t_reviews after insert or update or delete on reviews for each row execute function refresh_story_rating();

-- views (called from server; debounce in app layer)
create or replace function increment_chapter_view(cid uuid) returns void language sql security definer set search_path = public as $$
  update chapters set view_count = view_count + 1 where id = cid and status = 'published';
  update stories set view_count = view_count + 1 where id = (select story_id from chapters where id = cid);
$$;

-- NOTIFICATIONS
create table notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  type notif_type not null,
  actor_id uuid references profiles(id) on delete set null,
  story_id uuid references stories(id) on delete cascade,
  chapter_id uuid references chapters(id) on delete cascade,
  comment_id uuid references comments(id) on delete cascade,
  message text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notif_user_idx on notifications (user_id, read_at, created_at desc);

create or replace function notify_chapter_published() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    update chapters set published_at = coalesce(published_at, now()) where id = new.id and published_at is null;
    insert into notifications (user_id, type, story_id, chapter_id, actor_id)
      select sf.user_id, 'new_chapter', new.story_id, new.id, (select author_id from stories where id = new.story_id)
      from story_follows sf where sf.story_id = new.story_id;
  end if;
  return null;
end $$;
create trigger t_chapter_notify after insert or update on chapters for each row execute function notify_chapter_published();

-- MODERATION
create table reports (
  id uuid primary key default uuid_generate_v4(),
  reporter_id uuid not null references profiles(id) on delete cascade,
  target_type report_target not null,
  target_id uuid not null,
  reason text not null check (reason in ('copyright','sexual_minors','sexual_content','hate','harassment','spam','violence','other')),
  note text check (char_length(note) <= 1000),
  status report_status not null default 'pending',
  handled_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);
create table moderation_actions (
  id uuid primary key default uuid_generate_v4(),
  moderator_id uuid not null references profiles(id),
  target_type report_target not null,
  target_id uuid not null,
  action text not null,
  note text,
  created_at timestamptz not null default now()
);

-- RANKINGS
create materialized view story_rankings_weekly as
  select s.id as story_id,
         (s.vote_count * 3 + s.follower_count * 5 + least(s.view_count, 100000) * 0.1) as score
  from stories s where s.is_published and not s.is_hidden;
create unique index on story_rankings_weekly (story_id);

-- ROW LEVEL SECURITY
alter table profiles enable row level security;
alter table genres enable row level security;
alter table stories enable row level security;
alter table story_genres enable row level security;
alter table chapters enable row level security;
alter table library_entries enable row level security;
alter table reading_progress enable row level security;
alter table follows enable row level security;
alter table story_follows enable row level security;
alter table chapter_votes enable row level security;
alter table comments enable row level security;
alter table reviews enable row level security;
alter table notifications enable row level security;
alter table reports enable row level security;
alter table moderation_actions enable row level security;

create policy "profiles readable" on profiles for select using (true);
create policy "own profile update" on profiles for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from profiles where id = auth.uid()));
create policy "staff update profiles" on profiles for update using (is_staff());

create policy "genres readable" on genres for select using (true);

create policy "stories public read" on stories for select
  using ((is_published and not is_hidden) or author_id = auth.uid() or is_staff());
create policy "stories insert own" on stories for insert with check (author_id = auth.uid());
create policy "stories update own" on stories for update using (author_id = auth.uid() or is_staff());
create policy "stories delete own" on stories for delete using (author_id = auth.uid() or is_staff());

create policy "story_genres read" on story_genres for select using (true);
create policy "story_genres write own" on story_genres for all
  using (exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()))
  with check (exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()));

create policy "chapters read published" on chapters for select using (
  (status = 'published' and exists (select 1 from stories s where s.id = story_id and s.is_published and not s.is_hidden))
  or exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid())
  or is_staff());
create policy "chapters write own" on chapters for all
  using (exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()))
  with check (exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()));

create policy "library own" on library_entries for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "progress own" on reading_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "follows read" on follows for select using (true);
create policy "follows write" on follows for insert with check (follower_id = auth.uid());
create policy "follows delete" on follows for delete using (follower_id = auth.uid());
create policy "story_follows own" on story_follows for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "votes read" on chapter_votes for select using (true);
create policy "votes insert" on chapter_votes for insert with check (user_id = auth.uid());
create policy "votes delete" on chapter_votes for delete using (user_id = auth.uid());

create policy "comments read" on comments for select using (not is_hidden or user_id = auth.uid() or is_staff());
create policy "comments insert" on comments for insert with check (
  user_id = auth.uid() and not exists (select 1 from profiles p where p.id = auth.uid() and p.suspended_until > now()));
create policy "comments update own" on comments for update using (user_id = auth.uid() or is_staff());
create policy "comments delete own" on comments for delete using (user_id = auth.uid() or is_staff());

create policy "reviews read" on reviews for select using (true);
create policy "reviews write own" on reviews for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "notifs own read" on notifications for select using (user_id = auth.uid());
create policy "notifs own update" on notifications for update using (user_id = auth.uid());

create policy "reports insert" on reports for insert with check (reporter_id = auth.uid());
create policy "reports staff read" on reports for select using (is_staff() or reporter_id = auth.uid());
create policy "reports staff update" on reports for update using (is_staff());
create policy "modactions staff" on moderation_actions for all using (is_staff()) with check (is_staff());

-- STORAGE
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('covers','covers', true, 2097152, array['image/jpeg','image/png','image/webp']),
  ('avatars','avatars', true, 1048576, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "public read images" on storage.objects for select using (bucket_id in ('covers','avatars'));
create policy "upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id in ('covers','avatars') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "update own folder" on storage.objects for update to authenticated
  using (bucket_id in ('covers','avatars') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own folder" on storage.objects for delete to authenticated
  using (bucket_id in ('covers','avatars') and (storage.foldername(name))[1] = auth.uid()::text);
