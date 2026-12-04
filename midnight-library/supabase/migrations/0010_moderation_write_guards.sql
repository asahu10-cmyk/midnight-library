drop policy if exists "reports staff update" on reports;
revoke insert, update, delete on reports from public, anon, authenticated;
revoke insert (reporter_id, target_type, target_id, reason, note)
  on reports from public, anon, authenticated;
grant select on reports to authenticated;
grant insert (reporter_id, target_type, target_id, reason, note)
  on reports to authenticated;

drop policy if exists "modactions staff" on moderation_actions;
drop policy if exists "modactions staff read" on moderation_actions;
create policy "modactions staff read" on moderation_actions for select
  using (is_staff());
revoke insert, update, delete on moderation_actions from public, anon, authenticated;
grant select on moderation_actions to authenticated;
