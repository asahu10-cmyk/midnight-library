# Prompt 07 — Library & History

Do:
1. `/library` with tabs: Reading, Want to Read, Finished, Following (story_follows), History. Each item shows cover, title, progress bar (chapters read / total), "N new chapters" badge (published after last read), and a Resume button.
2. Shelf change menu, remove from library, sorting (recent, title, updated).
3. SQL view or RPC `library_with_progress(uid)` via new migration to avoid N+1 queries.
4. Empty states with CTAs to Browse.
5. Cross-device resume: confirm `reading_progress` powers "Continue reading" on home.

Verify: two browsers logged in as the same user show the same resume point; badge appears after author publishes a new chapter.
