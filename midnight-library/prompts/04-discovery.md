# Prompt 04 — Discovery: Home, Browse, Search

Do:
1. `lib/queries/stories.ts`: typed queries for trending (use `story_rankings_weekly`), new (by `published_at`), recently updated (`last_chapter_at`), editor's picks (`is_featured`), by genre, by tag, by author. All exclude hidden/unpublished and respect maturity (hide `mature` unless profile.show_mature and ≥18; logged-out sees none).
2. **Home** `/`: search bar, "Continue reading" (logged-in; from `reading_progress`), carousels (Trending, New, Updated, Editor's Picks, per favorite genre). Snap-scrolling carousels, skeleton loaders. ISR with `revalidate=300` for public sections.
3. **Browse** `/browse` and `/browse/[genre]`: filter sheet (status, min chapters, sort: popular/new/updated/rating), infinite scroll via cursor pagination (not offset).
4. **Search** `/search?q=`: Postgres full-text on `stories.search` + trigram fallback on title; also match author username; tag chips; debounce; empty state; recent searches in localStorage.
5. `StoryCard` component (cover 2:3 with `next/image`, title, author, genres, stats) with generic cover fallback.
6. Rankings refresh: add SQL function `refresh_rankings()` and cron route `/api/cron/refresh-rankings` protected by `CRON_SECRET`.
7. `scripts/seed-dev.ts` (run with `pnpm seed`): uses the service-role client to create 3 sample authors, 6 stories and several chapters of original sample text. It must refuse to run unless `ALLOW_SEED=true`, and must be excluded from production builds.

Verify (plus design checklist in docs/03-design-system.md §10): Lighthouse mobile ≥ 85 on home; searching "dragon" ranks title matches first; mature stories hidden when logged out.
