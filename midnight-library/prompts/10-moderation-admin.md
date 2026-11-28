# Prompt 10 — Moderation, Admin & Legal Pages

Do:
1. Report dialog (reason select + note) on story, chapter, comment, profile → `reports` table; duplicate-report prevention; thank-you toast.
2. Auto-hide: comment with ≥5 pending reports becomes `is_hidden` via trigger (new migration).
3. (Hide/feature/suspend/role changes are Server Actions: verify role from DB, then use the service client; log to `moderation_actions`.)
3. `/admin` (moderator/admin only, enforced server-side AND by RLS): dashboard counts; **Reports queue** with target preview and actions (dismiss, hide, unpublish story, delete, warn, suspend N days) — each logged to `moderation_actions` and notifies the author (`moderation` notification); **Users** search + role change (admin only) + suspend; **Featured** toggle for editor's picks; **DMCA** log view.
4. Suspended users can't post/publish (enforce in RLS and actions).
5. Static legal pages from `content/legal/*.md` (ToS, Privacy, Content Policy, DMCA, Community Guidelines, Contact) with a footer linking them; generate drafts from `docs/04-trust-safety-legal.md` and mark them "REVIEW WITH A LAWYER" in a comment (not visible on the page).
6. Cookie consent banner (analytics loads only after consent where required).
7. Script `scripts/make-admin.ts` to promote a user by email using the service-role key (run locally only).

Verify: report → appears in queue → unpublish → author notified and story 404s publicly; reader account gets 403 on admin routes.
