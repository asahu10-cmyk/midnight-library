-- 0002: security hardening (column-level privileges), engagement (streaks, goals, badges, bookmarks)

-- ===== New profile columns =====
alter table profiles add column if not exists reader_settings jsonb not null default '{}'::jsonb;
alter table profiles add column if not exists email_prefs jsonb not null default '{"new_chapter":true,"comment_reply":true}'::jsonb;
alter table profiles add column if not exists username_changed_at timestamptz;
alter table profiles add column if not exists daily_goal_words int not null default 1000 check (daily_goal_words between 100 and 20000);

create table profile_genres (
  user_id uuid references profiles(id) on delete cascade,
  genre_id int references genres(id) on delete cascade,
  primary key (user_id, genre_id)
);
alter table profile_genres enable row level security;
create policy "profile_genres own" on profile_genres for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ===== Bookmarks =====
create table bookmarks (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  story_id uuid not null references stories(id) on delete cascade,
  chapter_id uuid not null references chapters(id) on delete cascade,
  scroll_pct real not null default 0 check (scroll_pct between 0 and 1),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index bookmarks_user_idx on bookmarks (user_id, story_id);
alter table bookmarks enable row level security;
create policy "bookmarks own" on bookmarks for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ===== Reading days, streaks, XP =====
create table reading_days (
  user_id uuid references profiles(id) on delete cascade,
  day date not null,
  words_read int not null default 0,
  minutes int not null default 0,
  primary key (user_id, day)
);
alter table reading_days enable row level security;
create policy "reading_days own read" on reading_days for select using (user_id = auth.uid());

create table badges (
  id serial primary key,
  slug text unique not null,
  name text not null,
  description text not null
);
create table user_badges (
  user_id uuid references profiles(id) on delete cascade,
  badge_id int references badges(id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);
alter table badges enable row level security;
alter table user_badges enable row level security;
create policy "badges read" on badges for select using (true);
create policy "user_badges read own" on user_badges for select using (user_id = auth.uid());
insert into badges (slug,name,description) values
 ('first-chapter','First Chapter','Read your first chapter.'),
 ('week-streak','Seven Nights','Read seven days in a row.'),
 ('month-streak','Thirty Nights','Read thirty days in a row.'),
 ('bookworm','Bookworm','Read 100,000 words.');

create or replace function current_streak(uid uuid) returns int language sql stable security definer set search_path = public as $$
  with d as (select day from reading_days where user_id = uid and words_read > 0),
  grp as (select day, day - (row_number() over (order by day))::int as g from d),
  runs as (select g, count(*) c, max(day) last_day from grp group by g)
  select coalesce((select c from runs where last_day >= current_date - 1 order by last_day desc limit 1), 0)::int;
$$;

create or replace function award_badges(uid uuid) returns void language plpgsql security definer set search_path = public as $$
declare tw bigint; st int;
begin
  select coalesce(sum(words_read),0) into tw from reading_days where user_id = uid;
  st := current_streak(uid);
  insert into user_badges (user_id, badge_id)
    select uid, b.id from badges b where
      (b.slug = 'first-chapter' and tw > 0) or (b.slug = 'week-streak' and st >= 7)
      or (b.slug = 'month-streak' and st >= 30) or (b.slug = 'bookworm' and tw >= 100000)
  on conflict do nothing;
end $$;

-- called by the reader (debounced). Values are capped to limit abuse.
create or replace function record_reading(p_words int, p_seconds int) returns void
language plpgsql security definer set search_path = public as $$
declare w int := least(greatest(coalesce(p_words,0),0),3000);
        m int := least(greatest(coalesce(p_seconds,0),0),1800) / 60;
begin
  if auth.uid() is null then return; end if;
  insert into reading_days (user_id, day, words_read, minutes) values (auth.uid(), current_date, w, m)
  on conflict (user_id, day) do update
    set words_read = reading_days.words_read + excluded.words_read,
        minutes = reading_days.minutes + excluded.minutes;
  perform award_badges(auth.uid());
end $$;

create or replace function my_stats() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'total_words', coalesce(sum(words_read),0),
    'xp', (coalesce(sum(words_read),0) / 20)::int,
    'level', floor(sqrt((coalesce(sum(words_read),0) / 20) / 50.0))::int + 1,
    'streak', current_streak(auth.uid()),
    'today_words', coalesce(sum(words_read) filter (where day = current_date), 0),
    'goal', (select daily_goal_words from profiles where id = auth.uid())
  ) from reading_days where user_id = auth.uid();
$$;

-- ===== Security hardening: clients may only write safe columns =====
-- Everything else (counters, roles, moderation flags, chapter HTML) is written by
-- Server Actions using the service-role key after explicit ownership/role checks.
revoke update on profiles from authenticated;
grant update (display_name, avatar_url, bio, reader_settings, email_prefs, daily_goal_words) on profiles to authenticated;

revoke insert, update on stories from authenticated;
grant insert (author_id, title, slug, blurb, cover_url, language, status, maturity, tags, rights_confirmed, is_published) on stories to authenticated;
grant update (title, blurb, cover_url, language, status, maturity, tags, rights_confirmed, is_published) on stories to authenticated;

-- chapter content is sanitized server-side, so clients cannot write chapters directly
revoke insert, update, delete on chapters from authenticated;

revoke insert, update on comments from authenticated;
grant insert (chapter_id, user_id, parent_id, body) on comments to authenticated;
grant update (body) on comments to authenticated;

revoke update on notifications from authenticated;
grant update (read_at) on notifications to authenticated;

revoke insert on reports from authenticated;
grant insert (reporter_id, target_type, target_id, reason, note) on reports to authenticated;

revoke execute on function increment_chapter_view(uuid) from public, anon, authenticated;
revoke execute on function refresh_story_aggregates(uuid) from public, anon, authenticated;
revoke execute on function award_badges(uuid) from public, anon, authenticated;
grant execute on function increment_chapter_view(uuid) to service_role;
