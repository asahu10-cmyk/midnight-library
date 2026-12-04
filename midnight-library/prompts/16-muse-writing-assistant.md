# Prompt 16 — Muse: AI Writing Assistant (Phase P18)

Spec: `docs/08-ai-features.md` feature 3. Follow `docs/UI.md`; the editor stays calm and fast.

Do:
1. Sparkle button in the Studio editor toolbar opening the Muse sheet (bottom sheet on mobile, right panel on desktop) with tabs: Draft chapter, Continue from cursor, Rewrite selection, Brainstorm. Controls as specified (brief, beats, length chips, tone chips, Match my style, Use story memory, paste style sample).
2. `POST /api/ai/write` streaming route: auth, ownership check, quota, context builder, prompt caching, abort support, usage logging. Modes: draft, continue, rewrite (with preset or custom instruction), brainstorm.
3. Preview card with Insert / Replace selection / Retry / Shorter / Longer / Refine / Copy. Convert model output into Tiptap nodes server-side or via a safe client converter (paragraphs and scene-break rule only), sanitize, insert as a single undo step, and set `ai_assisted` (with an untick option). Show an "AI-assisted" chip in the reader when set.
4. Cold-start path for stories without chapters (brief, blurb, genres, tone only) and "Learn my style" after the first saved chapter; Studio "Voice & memory" panel to view/edit `author_notes`, characters, world notes, and the learned style profile.
5. Content Policy/ToS/Privacy text updates for AI use (see doc), shown in the pre-use consent note the first time an author opens Muse.
6. Tests: context builder excludes AI-assisted chapters from voice samples; quota; output converter strips HTML/script; abort handling.

Gate: from a one-line brief, a brand-new story and a story with 5+ chapters each produce a usable draft; insert is one undo step; limits enforced; design checklist passes on mobile and desktop; no secrets reach the client bundle.
