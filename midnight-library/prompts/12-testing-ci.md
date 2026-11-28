# Prompt 12 — Testing & CI

Do:
1. Vitest unit tests: validators, slug generator, sanitizer (XSS cases), word counter, ranking/cursor helpers.
2. **RLS & hardening tests**: Vitest integration tests using supabase-js against the dev project (create two throwaway users with the service client, clean up after) proving, in addition to the below, that clients cannot update protected columns (counters, role, is_hidden, content_html) or write chapters directly: users can't read others' drafts, can't edit others' stories/chapters/profiles, can't vote twice, can't self-promote role, suspended users can't comment, hidden stories invisible.
3. Playwright e2e (mobile viewport project): signup→onboarding; writer creates story + publishes chapter; reader finds via search, reads, votes, comments; library shows progress; report flow.
4. GitHub Actions `.github/workflows/ci.yml`: pnpm cache, lint, typecheck, unit tests, Supabase dev-project secrets for integration tests, build, Playwright smoke on preview. Add `deploy-db.yml` to run `supabase db push` on main with secrets.
5. Pre-commit hook (lint-staged + husky) running format + lint on staged files.
6. Add `CONTRIBUTING.md` summarizing dev workflow.

Verify: CI green on a fresh PR; breaking an RLS policy makes a test fail.
