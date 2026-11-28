# Prompt 01b — Design System (Phase P2)

Implement the Midnight Library liquid-glass system exactly as specified in `docs/UI.md` and `docs/03-design-system.md`.

Do:
1. `globals.css`: all tokens, three themes (Midnight default, Lavender Paper, Sepia reader), fixed aurora background, glass utilities with `-webkit-backdrop-filter` and `@supports not` fallbacks, thin violet scrollbars, focus rings, reduced-motion rules. Map tokens into the Tailwind theme.
2. Build every primitive in `docs/03-design-system.md` §3 under `components/glass/`, fully typed, accessible, with hover/active/focus/disabled/loading states. Restyle shadcn/Radix pieces (sheet, dialog, tabs, select, switch, slider, toast) to the glass look.
3. Build the app shell: floating glass `BottomNav` (mobile) and `NavPill` (desktop), slim top bar with streak chip (hidden until logged in), page transitions, safe-area handling, glass footer.
4. Dev-only `/design` route showing all primitives and states (returns `notFound()` in production).
5. Generated fallback `BookCover` from title hash.
6. Playwright script `scripts/qa-screens.ts` that screenshots given routes at 390x844 and 1280x800 into `qa/screenshots/<name>/`, checks horizontal overflow, console errors, and runs axe. Use it in every later UI phase.

Gate: `/design` looks premium on both viewports; design checklist (§10) passes; axe has no serious issues; Lighthouse mobile ≥ 90 on `/design`.
