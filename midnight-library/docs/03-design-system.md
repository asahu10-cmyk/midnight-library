# 03 — Design System: Midnight Library (Liquid Glass v2)

`docs/UI.md` is the **visual source of truth** (tokens, glass recipe, orb, components, screens). This file turns it into an implementation spec for a **mobile-first** product and defines the quality bar. Where they differ, UI.md wins on look; this file wins on mobile behaviour and performance.

## 1. Non-negotiables
- Dark, mystical, premium. Frosted glass over a glowing violet night sky. **Gold (#FFD98A) is the only accent.**
- Playfair Display for titles and book text, Inter for UI. No emoji. Lucide icons only (1.5 stroke).
- Never ship default shadcn/Tailwind looks: restyle every primitive to the glass system.
- Reader panel stays plain and fast; heavy effects only on Home, Login, Stats, Book Detail hero.

## 2. Tokens (CSS variables, in `globals.css`; map into Tailwind theme)
```css
:root {
  --bg-deep:#0D0722; --violet:#7C4DFF; --magenta:#C46BFF; --indigo:#3D2BB0;
  --primary-from:#A47BFF; --primary-to:#6A3DF0; --gold:#FFD98A;
  --text:#FFFFFF; --text-soft:#EFE8FF; --text-muted:#D9CEFF;
  --glass-border:rgba(255,255,255,.22);
  --glass-fill:linear-gradient(135deg,rgba(255,255,255,.17),rgba(255,255,255,.04));
  --glass-solid:rgba(34,20,74,.86);            /* fallback + reader panel */
  --blur:26px;  --radius-card:28px; --radius-cover:14px;
  --glow-primary:0 0 32px rgba(140,90,255,.65);
  --shadow-glass:inset 0 1px 0 rgba(255,255,255,.38),0 24px 60px rgba(8,2,30,.45);
  --ease:cubic-bezier(.22,.61,.36,1);
}
@media (max-width:768px){ :root{ --blur:18px; } }
/* Lavender Paper (light) */
[data-theme="light"]{ --bg-deep:#F2F0FF; --text:#1B1236; --text-soft:#2C2150; --text-muted:#5B4B8A;
  --glass-fill:rgba(255,255,255,.55); --glass-border:rgba(124,77,255,.22); --gold:#9A6A10;
  --glass-solid:rgba(255,255,255,.9); }
/* Sepia Hearth (reader only) */
[data-reader-theme="sepia"]{ --reader-bg:#F4ECD8; --reader-text:#3B2F1E; }
```
Background (fixed, behind everything, `position:fixed; inset:0; z-index:-1`): the three radial gradients + `--bg-deep` from UI.md. In light mode use soft lavender/pink radials.

Gradient progress bar: `linear-gradient(90deg,#8A5CFF,#FFD98A)` + glow. Primary button: `linear-gradient(135deg,var(--primary-from),var(--primary-to))`, 1px `rgba(255,255,255,.4)` border, `--glow-primary`, fully rounded.

## 3. Primitives to build first (`components/glass/`)
`AuroraBackground`, `GlassCard` (variants: default, strong, quote), `GlassOrb` (decorative, `aria-hidden`, max 3 per screen, never over text), `GlowButton` (primary/glass/ghost, sizes, loading), `Chip`, `NavPill`, `BottomNav`, `ProgressBar`, `ProgressRing` (conic gold), `BookCover` (gold 1px border + violet glow; **generated fallback cover** from title hash: gradient + serif title), `BookCard`, `QuoteBlock`, `SectionLabel` (11px uppercase .2em), `Sheet` (glass bottom sheet), `Skeleton` (glass shimmer), `EmptyState`, `Avatar`, `StatTile`, inputs (`GlassInput` pill with icon, `GlassTextarea`, `GlassSelect`, `Switch`, `Slider`).
Provide a `/design` dev-only route showing every primitive in every state (used for QA screenshots; excluded from production via `notFound()` in prod).

## 4. Glass rules
- `.glass` recipe from UI.md. Add `-webkit-backdrop-filter`. `@supports not (backdrop-filter: blur(1px))` → use `--glass-solid`.
- Max **3 stacked backdrop-filter layers** in any viewport; never glass inside glass inside glass (inner elements use plain translucent fills, no blur).
- Large scrolling lists: cards use cheaper `--glass-solid`-tinted fill without blur; reserve real blur for nav, hero, sheets, dialogs.
- Text on glass must pass WCAG AA against the **actual rendered** background (check worst case behind a bright blob). If not, strengthen fill/blur.

## 5. Typography
- H1 Playfair 600, 32/40 mobile, 48/56 desktop; H2 24/32; labels Inter 11px uppercase `letter-spacing:.2em`, `--text-muted`.
- Body UI Inter 400/500, 15–16px. Reader body Playfair/serif 18px, line-height 1.75, adjustable 14–26px. Quotes Playfair italic.
- Load fonts with `next/font` (subset latin, `display:swap`).

## 6. Motion
200–300ms `--ease`. Hover: stronger glow + 2px lift (pointer devices only). Press: scale .98. Page content fades up 8px on mount. Orbs drift slowly (CSS transform only, ≤ 20s loops). Honour `prefers-reduced-motion` (disable drift/lift/parallax). No layout-shifting animations.

## 7. Mobile-first layout
- Design at 390px. Page gutters 16px. Safe-area insets respected.
- **Mobile nav:** floating glass `BottomNav` pill, 16px above the bottom + `env(safe-area-inset-bottom)`; items Home, Explore, Library, Write, Profile; active = glowing violet chip. Slim top bar (logo left, streak chip right).
- **Desktop nav:** glass pill nav top-center: logo, Explore, Library, Studio, Curations; streak chip right.
- Book grid: 2 cols mobile, 3–4 tablet, 5–6 desktop. Carousels use scroll-snap with peek of next card.
- Tap targets ≥ 44px. One primary action per screen region.
- Sheets (not modals) for settings/TOC/comments on mobile; dialogs on desktop.

## 8. Screens (UI.md → this product)
| UI.md screen | Route | Notes |
|---|---|---|
| Home | `/` | Hero "Resume reading" glass card (cover, title, author, gold progress, last quote only if user saved one), goal ring (today's words vs goal), "Midnight Curations" rows (Trending, New, Updated, Editor's Picks). Logged-out hero: tagline + Explore + Sign up. |
| Reading Room | `/read/...` | Plain glass reading panel; side cards on ≥1024px: **Almanac** (story info, chapter list), **Bookmark** (saved bookmarks), **Whispers** (comments). On mobile these are bottom sheets. Floating glass pill: prev/next, gold progress, Aa, theme (Midnight, Lavender, Sepia). |
| Library | `/library` | Segmented glass tabs (Reading/Want/Finished + Following), search, filter chips, grid/list toggle, thin glowing progress bars. No fake "add" FAB; use "Explore" CTA in empty state. |
| Book Detail | `/story/[slug]` | Large glowing cover, serif title, rating, genre chips, reading time, synopsis glass card, glowing Start/Continue Reading, glass Add to shelf. Tabs About / Chapters / Reviews / Similar. **Omit "Listen"** (no audio in v1). |
| Stats | `/stats` | Level + XP ring, streak heatmap (violet shades), weekly words chart, genre donut, goal setting, badges (locked/unlocked, gold frames). |
| Login | `/login`, `/signup` | Centered glass card, aurora + orbs, serif "Welcome back", pill inputs with icons, show/hide password, Google button. |
| Audio Player | — | Deferred (roadmap). |
| Extend the same system to | Search, Studio dashboard, Chapter editor, Notifications, Settings, Profile, Admin | Editor and admin stay calm and mostly solid-glass for focus and speed. |

Gamification copy is quiet and literary ("Night streak", "Chronicle", "Whispers"), never pushy; no loss-aversion popups.

## 9. Content & states
Every list has: glass skeleton, empty state (serif headline + one line + one CTA), error state with retry. No lorem ipsum, no placeholder avatars that look broken. Toasts are glass pills (sonner restyled).

## 10. Premium QA checklist (run per screen at 390×844 and 1280×800)
- [ ] Only one gold accent element cluster per section; nothing else gold.
- [ ] ≤ 3 blur layers visible; ≤ 3 orbs; orbs never overlap text.
- [ ] Spacing on a 4px scale; consistent 28px card radius, 14px covers, pill buttons; aligned grid; no cramped edges (≥16px gutters).
- [ ] Text contrast AA verified on glass; muted text still readable.
- [ ] All interactive elements: hover, active, `:focus-visible` ring (violet/gold), disabled, loading.
- [ ] Skeleton, empty, error states present and styled.
- [ ] Covers never grey boxes (generated fallback), images via `next/image`, no layout shift.
- [ ] Fonts: Playfair titles/book text, Inter UI, labels 11px uppercase spaced.
- [ ] No emoji, no default browser form controls, no default shadcn look, no unstyled scrollbars (thin violet scrollbars).
- [ ] No horizontal scroll; safe-area handled; bottom nav doesn't cover content (page bottom padding).
- [ ] Reader: fast, plain panel, AA contrast in all 3 themes, no jank while scrolling.
- [ ] Reduced-motion and no-backdrop-filter fallbacks verified.
- [ ] Lighthouse mobile: Performance ≥ 85 on Home (glass is costly), ≥ 90 on Reader; Accessibility ≥ 95.

## 11. Tweak levers (from UI.md §6)
Too dark → lighter lavender glass. Too busy → fewer decorations, one accent per section. Readability → stronger blur and fill.
