create table comment_rate_limits (
  user_id uuid primary key references profiles(id) on delete cascade,
  window_start timestamptz not null,
  request_count integer not null check (request_count between 1 and 11)
);
alter table comment_rate_limits enable row level security;
revoke all on comment_rate_limits from public, anon, authenticated;

create or replace function consume_comment_rate_limit()
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  current_window timestamptz := now();
  current_count integer;
begin
  if uid is null then
    return false;
  end if;

  insert into comment_rate_limits (user_id, window_start, request_count)
  values (uid, current_window, 1)
  on conflict (user_id) do update
    set window_start = case
          when comment_rate_limits.window_start > current_window - interval '60 seconds'
            then comment_rate_limits.window_start
          else current_window
        end,
        request_count = case
          when comment_rate_limits.window_start > current_window - interval '60 seconds'
            then least(comment_rate_limits.request_count + 1, 11)
          else 1
        end
  returning request_count into current_count;

  return current_count <= 10;
end;
$$;
revoke all on function consume_comment_rate_limit() from public, anon;
grant execute on function consume_comment_rate_limit() to authenticated;

create or replace function validate_comment_parent()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare parent_chapter uuid; parent_parent uuid;
begin
  if new.parent_id is null then
    return new;
  end if;
  select chapter_id, parent_id into parent_chapter, parent_parent
    from comments where id = new.parent_id;
  if parent_chapter is distinct from new.chapter_id or parent_parent is not null then
    raise exception 'Replies must reference a top-level comment in the same chapter';
  end if;
  return new;
end;
$$;
create trigger comments_parent_valid
  before insert or update of parent_id, chapter_id on comments
  for each row execute function validate_comment_parent();

create or replace function notify_chapter_published()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare story_author uuid;
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    update chapters set published_at = coalesce(published_at, now())
      where id = new.id and published_at is null;
    select author_id into story_author from stories where id = new.story_id;
    insert into notifications (user_id, type, story_id, chapter_id, actor_id)
      select sf.user_id, 'new_chapter', new.story_id, new.id, story_author
      from story_follows sf
      where sf.story_id = new.story_id and sf.user_id <> story_author;
  end if;
  return null;
end;
$$;

create or replace function notify_comment_activity()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  story_id uuid;
  author_id uuid;
  recipient_id uuid;
  notification_type notif_type;
begin
  select c.story_id, s.author_id into story_id, author_id
    from chapters c join stories s on s.id = c.story_id
    where c.id = new.chapter_id;

  if new.parent_id is not null then
    select user_id into recipient_id from comments where id = new.parent_id;
    notification_type := 'comment_reply';
  else
    recipient_id := author_id;
    notification_type := 'chapter_comment';
  end if;

  if recipient_id is not null and recipient_id <> new.user_id then
    insert into notifications
      (user_id, type, actor_id, story_id, chapter_id, comment_id, message)
    values
      (recipient_id, notification_type, new.user_id, story_id, new.chapter_id,
       new.id, case when notification_type = 'comment_reply'
         then 'replied to your comment'
         else 'commented on your chapter'
       end);
  end if;
  return new;
end;
$$;
create trigger comments_notify_activity
  after insert on comments for each row execute function notify_comment_activity();

create or replace function notify_new_follower()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into notifications (user_id, type, actor_id, message)
  values (new.followee_id, 'new_follower', new.follower_id, 'started following you');
  return new;
end;
$$;
create trigger follows_notify_new_follower
  after insert on follows for each row execute function notify_new_follower();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'notifications'
     ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

create index comments_parent_idx on comments (parent_id, created_at desc)
  where parent_id is not null;
revoke insert, update, delete on comments from authenticated;
