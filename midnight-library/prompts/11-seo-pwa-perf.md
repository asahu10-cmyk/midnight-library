# Prompt 11 — SEO, PWA, Performance, Analytics

Do:
1. `app/sitemap.ts` (stories, chapters, genres, profiles; paginated if >50k), `robots.ts`, canonical URLs, OpenGraph/Twitter cards, dynamic OG images via `/api/og` (cover + title). Mature content `noindex`.
2. JSON-LD: `Book`/`CreativeWorkSeries`, `BreadcrumbList`, `Person` for authors.
3. PWA: `manifest.webmanifest`, icons (192/512 + maskable), service worker (Serwist or next-pwa — pick the maintained one) caching app shell and last-read chapters for offline reading; install prompt UI that doesn't nag.
4. Performance: `next/image` everywhere, font subsetting, dynamic imports for Tiptap and charts, route-level loading.tsx skeletons, cache headers, DB indexes review via `EXPLAIN` on the top 5 queries (add migration for missing indexes).
5. Analytics: PostHog (consent-aware) events: signup, story_view, chapter_read, library_add, vote, comment, publish_chapter. Sentry with PII scrubbing (strip chapter content and comments).
6. Accessibility pass: axe on key pages, fix issues; reduced-motion support.

Verify: Lighthouse mobile ≥ 90 on all four categories for home/story/reader; app installable; offline shows cached chapter.
