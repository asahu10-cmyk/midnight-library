# 02 — Architecture

## Stack (one backend shared with the future mobile app)
| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | SSR/SEO for stories, RSC, one codebase |
| UI | **Tailwind CSS + Radix/shadcn (headless base) + custom liquid-glass components, lucide-react** | Midnight Library look per `docs/UI.md` |
| Backend | **Supabase** (Postgres, Auth, Storage, Realtime) | Auth + DB + files with RLS; reusable by React Native |
| Editor | **Tiptap** | Best rich-text editing on mobile |
| Data | Server Components + Server Actions; TanStack Query for client interactivity | |
| Validation | **Zod** | Shared schemas |
| Email | **Resend** | |
| Search | Postgres full-text (`tsvector`) + `pg_trgm` | No extra service until scale |
| Hosting | **Vercel** + Supabase cloud | |
| Observability | Sentry, PostHog, Vercel Analytics | |
| Tests / CI | Vitest, Playwright, GitHub Actions | |

## Folder layout
```
src/
  app/
    (public)/   home, browse, search, story/[slug], read/[storySlug]/[chapter], u/[username]
    (auth)/     login, signup, callback, onboarding
    (app)/      library, notifications, settings
    studio/     dashboard, story/new, story/[id], chapter editor
    admin/      reports, users, featured
    api/        webhooks, cron, og
  components/   ui/, reader/, story/, studio/, layout/
  lib/          supabase/, validators/, queries/, actions/, utils/
  types/        database.ts (generated)
supabase/migrations/
```

## Key decisions
- **Chapter content**: Tiptap JSON (`content`) + sanitized HTML (`content_html`). Sanitize server-side always.
- **RLS everywhere.** The anon key is public; security lives in policies. Service-role key only on the server.
- **Counters** (views, votes) via triggers/RPC; views debounced (1 per user/session/chapter/hour).
- **Reader**: chapters load in pages; next chapter prefetches at 70% scroll; progress saved debounced to `reading_progress`.
- **Mobile-first**: design at 390px; reader max width 680px; tap targets ≥44px; bottom nav on mobile.
- **Rendering**: story/chapter pages SSR/ISR; user-specific state (library, votes) loads client-side.
- **Types**: `npx supabase gen types typescript --project-id $SUPABASE_PROJECT_REF > src/types/database.ts` (done by `scripts/setup-supabase.sh`).
- **Writes**: clients write only columns granted in migration 0002; chapters/counters/roles/moderation via Server Actions + service-role client after explicit checks.
- **Dev environment**: GitHub Codespaces + cloud dev Supabase project (no Docker needed).
- **Mobile app later**: Expo reusing Supabase + zod; extract `packages/shared` in a pnpm workspace.

## Security baseline
Rate limit auth/comment/report endpoints, CSP headers, sanitize user HTML, zod-validate every input, no secrets on client, storage policies limit uploads to own folder, image size/type limits.
