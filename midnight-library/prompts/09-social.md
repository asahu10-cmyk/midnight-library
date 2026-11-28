# Prompt 09 — Social: Votes, Comments, Notifications

Do:
1. Comments sheet in reader + chapter end: threaded (1 level of replies), newest/top sort, paginated, edit/delete own, report, author badge, optimistic posting, 2000-char limit, link/HTML stripped to plain text with auto-linked URLs disabled.
2. Rate limit comments (10/min/user) in the server action (DB-based counter or Upstash Ratelimit if added — justify).
3. Notifications: `/notifications` list (new chapter, reply, chapter comment for authors, new follower), mark read/all read, unread badge in nav (Supabase Realtime subscription). Add migration with triggers creating `comment_reply`, `chapter_comment`, and `new_follower` notifications.
4. Email notifications via Resend for new chapter + reply, with per-user preferences in settings (`profiles.email_prefs` already exists) and unsubscribe link. React Email templates.
5. Share/profile "followers" list page.

Verify: user A follows story; author publishes chapter; A gets in-app + email notification; replies produce notifications; spamming comments gets throttled.
