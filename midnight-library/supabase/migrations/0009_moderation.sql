create index reports_pending_target_idx
  on reports (target_type, target_id)
  where status = 'pending';
create index reports_reporter_created_idx
  on reports (reporter_id, created_at desc);

alter table comments
  add column if not exists hidden_by_reports boolean not null default false;

create or replace function enforce_report_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare recent_count integer;
begin
  perform 1 from profiles where id = new.reporter_id for update;
  select count(*) into recent_count
    from reports
    where reporter_id = new.reporter_id
      and created_at > now() - interval '1 minute';
  if recent_count >= 5 then
    raise exception 'Report limit exceeded. Please wait before sending another report.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function enforce_report_rate_limit() from public, anon, authenticated;

create trigger reports_rate_limit
  before insert on reports
  for each row execute function enforce_report_rate_limit();

create or replace function update_reported_comment_visibility()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_comment uuid;
  pending_count integer;
begin
  if new.target_type <> 'comment' then
    return null;
  end if;

  target_comment := new.target_id;
  perform 1 from comments where id = target_comment for update;
  if not found then
    return null;
  end if;

  select count(*) into pending_count
    from reports
    where target_type = 'comment'
      and target_id = target_comment
      and status = 'pending';

  if pending_count >= 5 then
    update comments
      set is_hidden = true, hidden_by_reports = true
      where id = target_comment and not is_hidden;
  elsif pending_count < 5 then
    update comments
      set is_hidden = false, hidden_by_reports = false
      where id = target_comment and hidden_by_reports;
  end if;
  return null;
end;
$$;
revoke all on function update_reported_comment_visibility() from public, anon, authenticated;

create trigger reports_auto_hide_comment
  after insert or update of status on reports
  for each row execute function update_reported_comment_visibility();

create or replace function is_user_active(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from profiles
    where id = uid and (suspended_until is null or suspended_until <= now())
  );
$$;
revoke all on function is_user_active(uuid) from public, anon;
grant execute on function is_user_active(uuid) to authenticated, service_role;

drop policy if exists "stories insert own" on stories;
create policy "stories insert own active" on stories for insert
  with check (author_id = auth.uid() and is_user_active(auth.uid()));

drop policy if exists "stories update own" on stories;
create policy "stories update own active or staff" on stories for update
  using ((author_id = auth.uid() or is_staff()) and is_user_active(auth.uid()))
  with check ((author_id = auth.uid() or is_staff()) and is_user_active(auth.uid()));

drop policy if exists "chapters write own" on chapters;
create policy "chapters write own active or staff" on chapters for all
  using (
    (exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid())
      or is_staff()) and is_user_active(auth.uid())
  )
  with check (
    (exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid())
      or is_staff()) and is_user_active(auth.uid())
  );

drop policy if exists "comments insert" on comments;
create policy "comments insert active" on comments for insert with check (
  user_id = auth.uid() and is_user_active(auth.uid())
);

drop policy if exists "comments update own" on comments;
create policy "comments update own active or staff" on comments for update
  using ((user_id = auth.uid() or is_staff()) and is_user_active(auth.uid()))
  with check ((user_id = auth.uid() or is_staff()) and is_user_active(auth.uid()));

drop policy if exists "reviews write own" on reviews;
create policy "reviews write own active" on reviews for all
  using (user_id = auth.uid() and is_user_active(auth.uid()))
  with check (user_id = auth.uid() and is_user_active(auth.uid()));
