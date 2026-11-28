create or replace function refresh_rankings() returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  refresh materialized view story_rankings_weekly;
end;
$$;

revoke all on function refresh_rankings() from public, anon, authenticated;
grant execute on function refresh_rankings() to service_role;
