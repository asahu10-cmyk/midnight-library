# Prompt 08 — Writer Studio

Do:
1. `/studio` dashboard: my stories (cover, status, chapters, views, votes, followers), "New story" button, writer onboarding (explain rights confirmation).
2. **New/Edit story** form: title, auto-slug (unique, handle collisions), blurb, cover upload (crop to 2:3, resize 400x600 WebP, ≤2MB → `covers/{uid}/…`), genres (1–3), tags (≤15, autocomplete), language, status, maturity, required `rights_confirmed` checkbox, publish/unpublish toggle (requires ≥1 published chapter). Promote user role reader→writer on first story.
3. **Chapter manager**: list with drag-and-drop reorder (updates `number` safely in one RPC transaction), status badges, create/delete.
4. **Chapter editor** `/studio/story/[id]/chapter/[chapterId]`: full-screen Tiptap (bold, italic, underline, headings H2/H3, blockquote, hr, lists, undo/redo, scene break), keyboard-friendly mobile toolbar that sits above the on-screen keyboard, autosave every 5s + on blur with "Saved/Saving…" indicator, word count, optional author note, preview mode using reader styles, Publish / Schedule (date-time picker) / Save draft.
5. **Server-side (all chapter writes are Server Actions: `getUser()`, verify story ownership, sanitize, then write with the service client — clients cannot write `chapters` directly per migration 0002):** on save, sanitize HTML with `sanitize-html` (whitelist tags/attrs), compute word count, store both JSON and HTML. Reject unsafe content. Limit chapter size (e.g. 100k chars).
6. Cron route `/api/cron/publish-scheduled` publishes due chapters (idempotent), triggers notifications via existing trigger.
7. Analytics page per story: views/votes/comments per chapter (table + simple chart), follower count, top chapters.
8. Warn on unsaved changes; recover local draft if network fails (IndexedDB/localStorage).

Verify: write a chapter on a phone-sized viewport, kill network mid-edit, reconnect without losing text; scheduled chapter publishes; XSS payload `<script>` in content is stripped.
