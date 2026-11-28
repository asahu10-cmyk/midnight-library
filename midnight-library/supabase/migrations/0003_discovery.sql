create or replace function refresh_rankings() returns void
language sql
security definer
set search_path = public
as $$
  refresh materialized view story_rankings_weekly;
$$;

revoke all on function refresh_rankings() from public, anon, authenticated;
grant execute on function refresh_rankings() to service_role;

create or replace function search_story_titles(search_term text)
returns setof stories
language sql
stable
set search_path = public
as $$
  select s.*
  from stories s
  where s.is_published
    and not s.is_hidden
    and s.title % search_term
    and (
      s.maturity <> 'mature'
      or exists (
        select 1
        from profiles p
        where p.id = auth.uid()
          and p.show_mature
          and p.birthdate <= (current_date - interval '18 years')::date
      )
    )
  order by similarity(s.title, search_term) desc, s.title
  limit 12;
$$;
