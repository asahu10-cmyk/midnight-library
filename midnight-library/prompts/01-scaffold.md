# Prompt 01 — Scaffold (Phase P1)

Create the Next.js project in the current folder (keep `docs/`, `prompts/`, `supabase/`, `scripts/`, `.devcontainer/`, `.github/`, `AGENTS.md`, `BUILD.md`, `PROGRESS.md`).

Do:
1. Next.js (latest stable), TypeScript strict, App Router, `src/` dir, Tailwind, ESLint, `@/*` alias, pnpm.
2. Install: `@supabase/supabase-js @supabase/ssr zod @tanstack/react-query lucide-react clsx tailwind-merge class-variance-authority next-themes sonner date-fns sanitize-html server-only`; dev: `supabase vitest @testing-library/react @playwright/test @axe-core/playwright prettier prettier-plugin-tailwindcss @types/sanitize-html tsx`.
3. Fonts via `next/font`: **Playfair Display** (500/600/italic) and **Inter** (400/500/600). No other fonts.
4. Init shadcn/ui only as a headless base where useful (dialog, sheet, tabs, dropdown, select, switch, slider, sonner). All visuals get replaced by the glass system in P2; do not ship default shadcn styling.
5. Scripts: `lint`, `typecheck`, `test`, `format`, `e2e`, `seed`. Add `.prettierrc`, `.gitignore` (include `.env*.local`, `qa/`), `.nvmrc` (20).
6. Add `/api/health` returning `{ok:true}`.
7. Security headers in `next.config` (CSP report-only first, X-Frame-Options, Referrer-Policy, Permissions-Policy). Allow Codespaces dev origins (`allowedDevOrigins` / server actions `allowedOrigins` for `*.app.github.dev`).
8. `lib/supabase/{client,server,middleware,admin}.ts` (`admin.ts` uses `import "server-only"` and the service-role key).
9. Run `bash scripts/setup-supabase.sh` to apply migrations 0001/0002 and generate types.

Gate: `pnpm dev` runs; `pnpm lint && pnpm typecheck && pnpm build` pass; `/api/health` OK.
