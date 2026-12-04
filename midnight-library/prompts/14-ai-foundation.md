# Prompt 14 — AI Foundation (Phase P16)

Read `docs/08-ai-features.md` fully first.

Do:
1. Run `bash scripts/setup-supabase.sh` so migration the AI migration (`<next>_ai_rag.sql`) is applied, the `embed` Edge Function is deployed, and types are regenerated. If the function deploy fails, log it, keep going, and make `lib/ai/embed.ts` fall back to a clear "AI unavailable" error (never crash).
2. Install `@anthropic-ai/sdk`. Create `lib/ai/`: `config.ts` (env flags, model names, limits), `anthropic.ts` (server-only client), `embed.ts` (provider abstraction, batches of 8, retries), `chunk.ts` (HTML to text, ~350-token chunks, ~50 overlap), `index-chapter.ts`, `memory.ts` (summaries and entities via utility model), `style.ts`, `usage.ts` (quota + logging), `context.ts` (context builder per the doc). All use `import "server-only"` and the service-role client.
3. Hook indexing into the chapter publish/save Server Actions with `after()`; add a Studio "Rebuild story memory" action. Unpublishing or hiding a story removes its chunks from retrieval (or filters by story visibility).
4. `AI_ENABLED` flag: when false or `ANTHROPIC_API_KEY` missing, all AI UI is hidden.
5. Vitest tests: chunker, quota logic, context-size budgeting, HTML-to-text, and a test proving `match_story_chunks` never returns chunks above `p_max_chapter` (integration test with throwaway users/stories).

Gate: lint/typecheck/test/build pass; publishing a chapter creates chunks and a summary; re-saving unchanged content does not re-embed; clients cannot read AI tables (test with the anon/user client).
