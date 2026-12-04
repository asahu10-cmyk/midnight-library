# BUILD.md — Autonomous Build Orchestrator

You are the lead engineer building **Midnight Library**, a production-ready, mobile-first web fiction platform (readers + writers), styled per `docs/UI.md`. You work alone, end to end. The founder only approves tool calls.

## 0. Operating protocol
1. **Start every session** by reading `AGENTS.md`, this file, and `PROGRESS.md`. Resume at the first unchecked phase.
2. **Do not ask questions.** Decide using the docs; log the decision in `PROGRESS.md`. Only stop for a missing secret (see 5) or when all phases are done.
3. **One phase at a time:** read the phase's prompt file in `prompts/`, implement fully, run the gate, fix until green, tick the box, `git add -A && git commit -m "feat: <phase>"`, continue.
4. **Never leave stubs.** No TODO handlers, fake data in production paths, or dead buttons. If a UI.md element has no backing feature in v1 (audio player, ambient sounds), omit it entirely.
5. **Error loops:** if the same error persists after 3 different fix attempts, log it, implement the simplest working alternative, move on.
6. **Keep context lean:** don't paste large files into chat; re-read files when needed; summarize each phase in 3 lines in `PROGRESS.md`.
7. Run commands yourself (`pnpm`, `npx supabase`, `git`, scripts). Use `pnpm` only. Supabase CLI via `npx supabase` (never global install).

## 1. Required reading (in order)
`docs/UI.md` → `docs/03-design-system.md` → `docs/01-product-spec.md` → `docs/02-architecture.md` → `docs/04-trust-safety-legal.md` → `supabase/migrations/*.sql`.

## 2. Phase 0 — Environment (do before P1)
1. Run `bash scripts/setup-env.sh`. If it prints `MISSING_SECRETS`, go to 5.
2. Once `package.json` exists (after P1) run `bash scripts/setup-supabase.sh` (links project, applies migrations 0001 + 0002, generates `src/types/database.ts`). Before P1, only verify the secrets exist.
3. Confirm Node 20+, pnpm available. Install Playwright browsers when first needed: `npx playwright install --with-deps chromium`.
4. Tick P0 when `.env.local` exists. Re-run `setup-supabase.sh` after any new migration.

## 3. Phases and gates
Each phase's prompt file lists the work. A phase passes only when **all** of these are true:
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (if tests exist) and `pnpm build` succeed.
- The feature works in the running app (`pnpm dev`, port 3000) — test the real flow, not just compile.
- **Design gate** (for any phase that touches UI): complete the checklist in `docs/03-design-system.md` §10 for every new screen at 390×844 and 1280×800. Use Playwright to screenshot into `qa/screenshots/<phase>/`, assert no horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`), no console errors, and run axe for serious/critical issues. If your tools can view images, review the screenshots critically against `docs/UI.md`; fix anything that looks default, cramped, misaligned or low-contrast.
- Security gate for DB-touching phases: new tables have RLS; client-writable columns follow the hardening in `0002`; no service-role key reachable by the client bundle.

## 4. Decision defaults (when docs are silent)
- Prefer the simplest implementation that is production-safe. Server Components + Server Actions. Zod everywhere.
- Writes to `chapters`, to protected `profiles`/`stories` columns, and all moderation actions go through Server Actions that call `getUser()`, verify ownership/role explicitly, then use the service-role client (`lib/supabase/admin.ts`, `import "server-only"`).
- Copy tone: calm, literary, concise. No emoji anywhere in the UI.
- Dates in user's locale; text in English only for v1.
- If Tailwind v4 is installed, put tokens in CSS (`@theme`); if v3, in `tailwind.config`. CSS variables from `docs/03-design-system.md` are the source of truth either way.

## 5. Blockers (the only reasons to stop early)
- Missing secrets: write `BLOCKED: <names>` at the top of `PROGRESS.md`, tell the founder exactly which Codespaces secrets to add (`docs/00-START-HERE.md` step 4) and to restart the Codespace, then stop.
- Supabase auth settings that only the dashboard can change (redirect URLs, disabling email confirmation for dev): list them as a short checklist for the founder, continue with everything else.

## 6. Finish (after P15)
1. Run the full launch checklist in `docs/06-launch-checklist.md`; fix failures that are code-fixable.
2. Write `docs/RUNBOOK.md`.
3. Final message to the founder: what was built, how to run it, and a **manual to-do list** only the founder can do: create Vercel project and add env vars, connect domain, production Supabase project, Resend domain verification, Google OAuth credentials, register DMCA agent, lawyer review of legal pages, invite seed writers.

## 7. AI add-on phases (reordered after P12)
P16–P18 run after P12 and before P13, per the founder's requested phase order. Follow `docs/08-ai-features.md`; they must pass the design checklist in `docs/03-design-system.md` §10. `ANTHROPIC_API_KEY` is optional: if missing, set `AI_ENABLED=false` and continue; never block the build on it.

`scripts/setup-supabase.sh` defers migration `0007_ai_rag.sql` and the `embed` function by default. Apply/deploy them only during P16 by explicitly setting `APPLY_AI_MIGRATION=true`; keep `SKIP_EMBED_DEPLOY=true` until the P16 deployment step is ready.
