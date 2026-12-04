# PROGRESS (agent updates this file; tick a phase only after its gate passes)

- [x] P0  Environment check (secrets, .env.local, Supabase linked, migrations applied, types)
- [x] P1  Scaffold (prompts/01-scaffold.md)
- [x] P2  Design system: Midnight Library glass (prompts/01b-design-system.md)
- [x] P3  Auth + onboarding (prompts/02-supabase-auth.md)
- [x] P4  Profiles + settings (prompts/03-profiles-settings.md)
- [x] P5  Discovery: home, browse, search (prompts/04-discovery.md)
- [x] P6  Story page (prompts/05-story-page.md)
- [x] P7  Reader (prompts/06-reader.md)
- [x] P8  Library + history (prompts/07-library.md)
- [x] P9  Stats, streaks, goals, badges (prompts/07b-stats-streaks.md)
- [x] P10 Writer studio (prompts/08-writer-studio.md)
- [ ] P11 Social + notifications (prompts/09-social.md)
- [ ] P12 Moderation, admin, legal (prompts/10-moderation-admin.md)
- [ ] P13 SEO, PWA, performance (prompts/11-seo-pwa-perf.md)
- [ ] P14 Tests + CI (prompts/12-testing-ci.md)
- [ ] P15 Hardening + deploy prep (prompts/13-deploy-launch.md)
- [ ] P16 AI foundation (prompts/14-ai-foundation.md)
- [ ] P17 Smart search, Similar, Ask the Archive (prompts/15-smart-search-ask.md)
- [ ] P18 Muse writing assistant (prompts/16-muse-writing-assistant.md)

## Log
(append dated notes: decisions, workarounds, blockers)

- 2026-11-28 P0: verified Node 24.22.2, pnpm 12.16.1, `.env.local`, and required Supabase environment variables. Supabase linking and type generation run with the P1 scaffold gate.
- 2026-11-28 P1: scaffolded Next.js 16 App Router with TypeScript, Tailwind, Supabase SSR/admin helpers, shadcn headless base, required scripts and fonts. Applied migrations 0001/0002 and generated types; remote migration 0003 was orphaned and marked reverted in migration history. Gate passed: lint, typecheck, test (no tests), build, dev server, and `/api/health`.
- 2026-11-28 P2: implemented liquid-glass tokens/themes, app shell, glass primitives, generated book covers, dev-only `/design`, and responsive QA runner. Mobile and desktop Playwright screenshots pass with no overflow or console errors and axe has no serious/critical violations. Production measurement of `/design` scored 96 performance and 98 accessibility. Added Lighthouse tooling and normalized Supabase project-ref URLs for Edge middleware.
- 2026-11-28 P3: implemented Supabase email/password, signup, magic-link, Google OAuth, auth callback, password reset, onboarding birthdate/genre/mature handling, and server-side current-user helpers. Added Next 16 proxy protection for `/library`, `/notifications`, `/settings`, `/studio`, `/stats`, `/admin`, and `/onboarding`, with moderator/admin role checks for `/admin`. Live unauthenticated checks return 307. Login/signup mobile and desktop Playwright/axe gates pass; 3 validator tests pass.
- 2026-11-28 P4: added public reader profiles, profile and reader-default editing, 30-day username changes, mature-age enforcement, avatar WebP uploads, email/password updates, follow/report actions, and account deletion with owned image cleanup. Added profile RLS pgTAP coverage and fixed clean-install migration ordering/search indexing needed by local DB tests. Full lint/typecheck/test/build gates, local flows (including test-account deletion), and authenticated mobile/desktop screenshots passed; axe found no serious or critical issues.
- 2026-11-28 P5: added cached public discovery feeds, continue reading, mature-aware Supabase search, genre/tag/status filters, cursor browse loading, ranking refresh SQL/cron, and guarded original dev seed content. Applied migrations 0003/0004 with `setup-supabase.sh`; lint, typecheck, tests, build, smoke, mobile/desktop screenshots, axe, and Lighthouse passed. Did not seed because the linked Supabase project is production.
- 2026-11-28 P6: implemented SSR story details and Book/OpenGraph metadata, age-confirmed mature interstitials, author/staff draft preview, chapter progress/list paging, library/follow/share/report actions, reviews with eligibility and aggregate refresh, and similar stories. Existing schema already supplies these tables and rating triggers, so no migration or Supabase push was needed. Lint, typecheck, tests, build, dev smoke, metadata checks, and mobile/desktop screenshots plus axe passed across all four tabs. The linked production database has no public stories; local Supabase could not start because its configured PostgREST image tag is unavailable, so visual/dev smoke used an isolated local PostgREST-compatible fixture and made no remote writes.
- 2026-11-28 P8: implemented responsive library shelves, following and reading-history tabs, search/filter/sort/grid-list controls, shelf updates/removal, chapter progress, resume links, and unread chapter badges from a single RLS-protected `library_with_progress(uid)` RPC. Applied migration 0005 and refreshed database types with `setup-supabase.sh`; verified anon cannot execute the RPC and authenticated can. `pnpm lint`, `typecheck`, `test`, and `build` pass; local dev smoke, two-context resume, shelf actions, and mobile/desktop screenshots with axe pass. Local pgTAP could not run because the local Postgres service is unavailable; screenshots are in `qa/screenshots/p8/`.
- 2026-11-28 P9: added the personalized `/stats` chronicle with XP/level and daily-goal rings, a year heatmap, accessible weekly SVG chart, reading-history genre donut, validated goal updates, and locked/earned badges. Home now shows today's goal and the app header links to live streak stats; existing `record_reading` and badge RPCs already provide the required writes, so no migration was needed. Re-ran `setup-supabase.sh` (production DB already up to date); lint, typecheck, 14 tests, build, authenticated goal/reader-activity smoke, and mobile/desktop overflow/console/axe screenshots pass (`qa/screenshots/p9/stats/`).
- 2026-11-28 P10: shipped `/studio` story creation/editing, rights confirmation and first-writer promotion, resized WebP cover uploads, chapter management/reordering, sanitized Tiptap editing with autosave/recovery, scheduling, and chapter analytics; added migration 0006 and a one-minute scheduled-publish cron. `setup-supabase.sh` applied migration 0006 and refreshed generated DB types; chapter writes remain server-only and scheduled publication reuses the existing notification trigger.
- P10 gates pass: lint, typecheck, 17 tests, production build, protected-route/cron/health smoke, offline local-draft recovery, and ten mobile/desktop screenshot + axe checks are green (`qa/screenshots/p10/`). Design QA used production-disabled fixture routes; live `/studio` was verified to redirect unauthenticated visitors rather than creating a test writer in the linked production project.
- 2026-12-04: AI add-on integrated per `AI-ADDON.md`: added `docs/08-ai-features.md`, migration `0007_ai_rag.sql`, Supabase `embed` Edge Function, and prompts for P16-P18. Added optional AI env settings, non-blocking Edge Function deployment to `setup-supabase.sh`, AI server/security rules, and BUILD instructions. No AI migration or deployment run during integration; P16 will apply it. Anthropic key is optional and `AI_ENABLED` defaults false unless the key is present.
