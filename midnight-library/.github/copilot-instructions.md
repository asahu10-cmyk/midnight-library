# Copilot Instructions (mirrors AGENTS.md)

## Mission
Build **Midnight Library**: a production-ready, mobile-first web fiction platform (Wattpad / Royal Road style) with a premium liquid-glass UI. Follow `BUILD.md` (phases) and track progress in `PROGRESS.md`.

## Read first
`BUILD.md`, `docs/UI.md`, `docs/03-design-system.md`, `docs/01-product-spec.md`, `docs/02-architecture.md`, `docs/04-trust-safety-legal.md`, `supabase/migrations/`.

## Autonomy
Work without asking questions. Make sensible decisions from the docs, log them in `PROGRESS.md`. Run commands yourself, fix your own errors, verify, commit per phase. Stop only for missing secrets or when finished.

## Stack
Next.js App Router, TypeScript (strict), Tailwind, Supabase (Postgres/Auth/Storage), Tiptap, Zod, TanStack Query, Vitest, Playwright, pnpm. Supabase CLI via `npx supabase` (never global install). Dev runs in GitHub Codespaces against a cloud dev Supabase project.

## Rules
1. **Production quality, no demos.** No placeholder data, TODO stubs, dead buttons. Every feature has loading, empty and error states. If a design element has no v1 feature behind it (audio, ambient sound), leave it out.
2. **UI must follow `docs/UI.md` exactly** and the quality checklist in `docs/03-design-system.md` §10. Premium, calm, glassy; Playfair Display + Inter; gold is the only accent; no emoji; never default-looking shadcn/Tailwind UI. Mobile-first at 390px, then desktop.
3. **Security.** Service-role key is server-only (`import "server-only"`). Never trust client-supplied user IDs: use `getUser()`. Clients can only write columns granted in migration 0002; chapters, counters, roles, moderation flags and sanitized HTML are written by Server Actions that verify ownership/role first. Validate all input with Zod. Sanitize user HTML server-side. Rate limit abusable actions.
4. **Database changes** only via new files in `supabase/migrations/` (never edit applied ones), then `bash scripts/setup-supabase.sh` to apply and regenerate types.
5. **Server Components by default**; `"use client"` only when needed. Mutations via Server Actions with Zod and revalidation.
6. **Accessibility:** semantic HTML, labels, visible focus, aria on icon buttons, WCAG AA contrast on glass, reduced-motion support.
7. **Performance:** backdrop blur is costly; follow the glass rules in the design doc; reader panel stays plain and fast.
8. **Code style:** small files, named exports, no `any`, `@/` imports. Before finishing a phase run `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
9. **Scope discipline:** do what the current phase says; don't refactor unrelated code. Prefer well-maintained libraries; justify new dependencies in `PROGRESS.md`.
10. **Commit** after each phase with a conventional message. Never commit secrets or `.env*.local`.

## AI feature rules
- AI code is server-only.
- AI tables are accessed only through the service-role client after `getUser()` and ownership checks.
- Story text and user questions are untrusted data inside tagged blocks.
- Respect quotas and `AI_ENABLED`; never hardcode model names.
