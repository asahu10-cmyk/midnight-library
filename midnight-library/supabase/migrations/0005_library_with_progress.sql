create or replace function library_with_progress(uid uuid)
returns table (
  story_id uuid,
  title text,
  slug text,
  cover_url text,
  author_id uuid,
  author_username text,
  author_display_name text,
  shelf shelf,
  is_following boolean,
  has_library_entry boolean,
  chapter_count integer,
  chapters_read integer,
  last_chapter_at timestamptz,
  resume_chapter_number integer,
  current_chapter_title text,
  scroll_pct real,
  last_read_at timestamptz,
  added_at timestamptz,
  followed_at timestamptz,
  new_chapters integer
)
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  with story_ids as (
    select le.story_id
    from library_entries le
    where le.user_id = uid
    union
    select sf.story_id
    from story_follows sf
    where sf.user_id = uid
    union
    select rp.story_id
    from reading_progress rp
    where rp.user_id = uid
  ),
  published_chapter_counts as (
    select c.story_id,
           count(*)::integer as chapter_count,
           min(c.number)::integer as first_chapter_number,
           max(c.published_at) as last_chapter_at
    from chapters c
    where c.status = 'published'
    group by c.story_id
  ),
  read_counts as (
    select c.story_id, count(*)::integer as chapters_read
    from reading_progress rp
    join chapters current_chapter
      on current_chapter.id = rp.chapter_id
     and current_chapter.status = 'published'
    join chapters c
      on c.story_id = rp.story_id
     and c.status = 'published'
     and c.number <= current_chapter.number
    where rp.user_id = uid
    group by c.story_id
  ),
  new_chapter_counts as (
    select c.story_id, count(*)::integer as new_chapters
    from reading_progress rp
    join chapters current_chapter
      on current_chapter.id = rp.chapter_id
     and current_chapter.status = 'published'
    join chapters c
      on c.story_id = rp.story_id
     and c.status = 'published'
     and c.number > current_chapter.number
    where rp.user_id = uid
    group by c.story_id
  )
  select s.id,
         s.title,
         s.slug,
         s.cover_url,
         s.author_id,
         p.username,
         p.display_name,
         le.shelf,
         (sf.user_id is not null),
         (le.user_id is not null),
         coalesce(pcc.chapter_count, 0),
         coalesce(rc.chapters_read, 0),
         pcc.last_chapter_at,
         coalesce(read_chapter.number, pcc.first_chapter_number),
         read_chapter.title,
         rp.scroll_pct,
         rp.updated_at,
         le.added_at,
         sf.created_at,
         coalesce(ncc.new_chapters, 0)
  from story_ids ids
  join stories s on s.id = ids.story_id
  join profiles p on p.id = s.author_id
  left join library_entries le
    on le.story_id = s.id and le.user_id = uid
  left join story_follows sf
    on sf.story_id = s.id and sf.user_id = uid
  left join reading_progress rp
    on rp.story_id = s.id and rp.user_id = uid
  left join chapters read_chapter
    on read_chapter.id = rp.chapter_id and read_chapter.status = 'published'
  left join published_chapter_counts pcc on pcc.story_id = s.id
  left join read_counts rc on rc.story_id = s.id
  left join new_chapter_counts ncc on ncc.story_id = s.id
  where uid = auth.uid()
    and s.is_published
    and not s.is_hidden
    and (
      s.maturity <> 'mature'
      or exists (
        select 1
        from profiles reader
        where reader.id = auth.uid()
          and reader.show_mature
          and reader.birthdate <= (current_date - interval '18 years')::date
      )
    );
$$;

revoke all on function library_with_progress(uuid) from public, anon, authenticated;
grant execute on function library_with_progress(uuid) to authenticated;
