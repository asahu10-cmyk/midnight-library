# Prompt 13 — Production Hardening & Deploy

Do:
1. Rate limiting for auth, comments, reports, uploads (Upstash Ratelimit or Supabase-based); IP-aware; friendly 429 UI.
2. Switch CSP from report-only to enforced after testing; allow only Supabase, PostHog, Sentry, Resend-free domains, fonts via `next/font`.
3. Error boundaries, `not-found`, `error.tsx`, `global-error.tsx`; friendly empty/offline states.
4. `vercel.json` cron entries (publish-scheduled every 5 min, refresh-rankings hourly) with `CRON_SECRET` auth.
5. Write `scripts/check-env.ts` that fails the build when required env vars are missing.
6. Produce `docs/RUNBOOK.md`: how to deploy, roll back, restore DB backup, make an admin, handle a DMCA, rotate keys, respond to an outage.
7. Final checklist: walk through `docs/06-launch-checklist.md`, fix anything failing, and output a pass/fail table.

Then (manually, per `docs/05-deployment.md`): create prod Supabase, `supabase db push`, set Vercel env vars, connect domain, configure SMTP/Google OAuth, create first admin with `scripts/make-admin.ts`, invite seed writers.

Verify: production smoke test end to end on a real phone; Sentry receives a test error; uptime monitor green.
