# Prompt 05 — Story Page

Do:
1. `/story/[slug]` SSR with `generateMetadata` (title, description, OpenGraph image from cover, JSON-LD `Book`).
2. Layout: cover, title, author link, genres/tags (linked to browse), status badge, stats (views, votes, followers, chapters, words, rating), blurb with "read more".
3. Actions: **Start/Continue reading** (uses progress), Add to library (shelf menu), Follow story (notifications), Share (Web Share API + copy link), Report.
4. Tabs: **Chapters** (paginated list, shows read/unread for the user, published date), **Reviews** (star rating form for logged-in users who have read ≥1 chapter, list with sort), **About** (author card).
5. Maturity gate interstitial for mature stories (age-confirmed users only).
6. Server actions for review create/update/delete with zod; update aggregates via existing triggers.
7. 404 for hidden/unpublished (unless author/staff).

Verify: share card preview renders; rating average updates after a review; author can preview their own draft story.
