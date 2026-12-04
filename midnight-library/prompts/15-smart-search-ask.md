# Prompt 15 — Smart Search, Similar Stories, Ask the Archive (Phase P17)

Spec: `docs/08-ai-features.md` features 1 and 2. UI must follow `docs/UI.md` and the checklist in `docs/03-design-system.md` §10.

Do:
1. Smart search mode in `/search` (fusion of full-text and semantic via RRF), respecting maturity gating. Subtle "Matched by meaning" hint.
2. Similar tab on the story page using `similar_stories`.
3. "Ask the Archive" glass sheet in the reader (and Almanac card on desktop): starter chips, streaming answers, chapter citations, daily-limit message, clear "uses only chapters you've read" note. Endpoint `POST /api/ai/ask` (auth, quota, `furthest_chapter_number` from `reading_progress`, authors may query all chapters of their own story).
4. Loading, empty, error and rate-limit states in the glass style.
5. Tests: spoiler-safety (a reader at chapter 3 never receives chapter 5 content), quota enforcement, prompt-injection sample in a chapter does not change behavior.

Gate: design checklist passes at 390x844 and 1280x800; spoiler test passes; Lighthouse accessibility >= 95 on the reader with the sheet closed.
