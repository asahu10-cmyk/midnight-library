-- Chapter reordering is performed in one transaction so the unique
-- (story_id, number) constraint never observes duplicate chapter positions.
create or replace function reorder_story_chapters(p_story_id uuid, p_chapter_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  chapter_total integer;
  offset_by integer;
begin
  if not exists (select 1 from stories where id = p_story_id) then
    raise exception 'Story not found';
  end if;

  select count(*) into chapter_total from chapters where story_id = p_story_id;
  if chapter_total <> cardinality(p_chapter_ids)
     or (select count(distinct requested.id) from unnest(p_chapter_ids) as requested(id)) <> chapter_total
     or exists (
       select 1 from unnest(p_chapter_ids) as requested(id)
       where not exists (
         select 1 from chapters c where c.id = requested.id and c.story_id = p_story_id
       )
     ) then
    raise exception 'Chapter order must contain every story chapter exactly once';
  end if;

  select coalesce(max(number), 0) + chapter_total + 1
    into offset_by from chapters where story_id = p_story_id;
  update chapters set number = number + offset_by where story_id = p_story_id;
  update chapters c
    set number = requested.ordinality::integer
    from unnest(p_chapter_ids) with ordinality as requested(id, ordinality)
    where c.id = requested.id and c.story_id = p_story_id;
end;
$$;

revoke all on function reorder_story_chapters(uuid, uuid[]) from public, anon, authenticated;
grant execute on function reorder_story_chapters(uuid, uuid[]) to service_role;

create index if not exists chapters_due_schedule_idx
  on chapters (scheduled_for) where status = 'scheduled';
