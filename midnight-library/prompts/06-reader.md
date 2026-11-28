# Prompt 06 — The Reader (core experience)

Route: `/read/[storySlug]/[chapterNumber]`.

Do:
1. Server-render the chapter (`content_html` is already sanitized; render with a typography-styled container, max width 680px).
2. **Seamless scroll:** when the user scrolls to ~70% of the chapter, prefetch and append the next chapter below with a divider; update URL (`history.replaceState`) and document title as chapters change; unmount far-above chapters to keep DOM small. Provide a visible Next/Prev fallback for no-JS/SEO.
3. **Controls:** tap center toggles top bar + bottom bar; top bar auto-hides on scroll down. Bottom bar: prev, TOC (bottom sheet with chapter list), vote (heart, optimistic), comments (sheet), settings.
4. **Reader settings sheet:** theme (light/dark/sepia/black), font family (Literata, Inter, Lexend), size 14–28, line height, paragraph spacing, text width. Persist in localStorage and sync to profile when logged in (`profiles.reader_settings` already exists).
5. **Progress & habit:** also call the `record_reading(words, seconds)` RPC (debounced, words actually scrolled past) to feed streaks/goals. **Progress:** debounced (3s) upsert to `reading_progress` with chapter_id and scroll_pct; on open, restore position; auto-add story to "Reading" shelf on first read; mark "Finished" when last chapter ends and story is completed.
6. **Views:** call `increment_chapter_view` from a server action once per user/session/chapter/hour (use a cookie or Redis-free approach with `sessionStorage` + server check).
7. Chapter end card: vote CTA, comments preview (top 3), next chapter button, follow author prompt (once).
8. Locked/missing chapter states, mature gate, keyboard shortcuts on desktop (←/→).
9. Performance: no layout shift, images lazy, controls don't cause re-render of text.

Verify: on a 390px viewport scroll through 3 chapters smoothly; reload restores position; settings persist; Lighthouse accessibility ≥ 95.
