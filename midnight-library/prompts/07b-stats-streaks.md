# Prompt 07b — Stats, Streaks, Goals, Badges (Phase P9)

Backend already exists in migration 0002 (`reading_days`, `record_reading`, `my_stats()`, `current_streak`, `badges`, `user_badges`, `profiles.daily_goal_words`).

Do:
1. Header streak chip (glowing, quiet) and Home goal ring (today's words vs daily goal) using `my_stats()`.
2. `/stats` per UI.md Stats screen: level + XP ring (gold), streak calendar heatmap (violet shades, from `reading_days`), weekly words chart, genre donut (from reading history), goal setter (updates `daily_goal_words`), badge grid (locked/unlocked, gold frames for unlocked).
3. Charts are custom SVG/CSS (no heavy chart lib), accessible with text alternatives.
4. Empty states for new users ("Your chronicle begins with the first page").
5. Optional bookmark feature for the reader's Bookmark card using the `bookmarks` table (add/remove/list, jump to position).

Gate: reading in the reader increments today's words; streak and badges update; design checklist passes at 390 and 1280 widths.
