# 01 — Product Spec

## Vision
The fastest, cleanest place on a phone to read and publish serialized fiction. Reading feels like scrolling a feed; writing feels like a notes app.

## Competitor analysis (what to copy, what to fix)
| Platform | Strengths to learn from | Weaknesses to exploit |
|---|---|---|
| **Wattpad** | Vertical scroll reading, strong social layer (votes, comments), follow authors | Cluttered UI, heavy ads, weak discovery for new writers |
| **Royal Road / Webnovel** | Serial release schedules, rankings, deep genres and tags | Dated mobile UI, harsh paywalls (Webnovel) |
| **Goodreads** | Shelves (Want/Reading/Read), ratings, reviews, lists | Not a reading platform; no original content |
| **Joyread-style apps** | Short addictive chapters, coin unlocks, daily check-ins | Dark patterns, low trust |

**Positioning:** clean Wattpad-style reader + Goodreads-style library + fair writer tools. No dark patterns.

## Users
- **Reader:** finds a story in under 30s, resumes where they left off, no friction.
- **Writer:** writes on phone or desktop, publishes chapters, sees stats and comments.
- **Moderator/Admin:** handles reports, takedowns, featured lists.

## Launch scope (MUST ship — real users, not a demo)
**Accounts:** email+password, magic link, Google login, username, avatar, bio, public profile, delete account.
**Discovery:** home feed (trending, new, editor's picks, continue reading), browse by genre/tag, full-text search (title/author/tags), weekly rankings, maturity filter.
**Story page:** cover, blurb, genres/tags, status, stats, chapter list, follow/add to library, rating + reviews, share.
**Reader:** vertical scroll with seamless next-chapter loading, themes (light/dark/sepia), font size/family, line height, auto-saved position, chapter TOC drawer, chapter votes, comments, report.
**Library:** shelves (Reading, Want to Read, Finished), history, resume button, new-chapter indicators.
**Writer Studio:** create/edit story, cover upload, genres/tags, maturity rating, rich-text chapter editor with autosave and word count, draft/publish/schedule, reorder chapters, analytics (views, votes, followers).
**Reading habit:** daily word goal ring, night streak, XP/level, stats page (heatmap, weekly words, genres), a few badges, bookmarks. Quiet and literary, no dark patterns.
**Social:** votes, threaded comments, follow authors, notifications (new chapter, reply, follower).
**Trust & safety:** report content, moderation queue, mature-content gating, DMCA process, ToS, Privacy, Content Policy, rate limits.
**Platform:** SEO (SSR, sitemap, OpenGraph), PWA (installable), WCAG AA accessibility, analytics, error tracking, transactional email, DB backups.

## NOT in v1
Payments/coins, ads, native apps, audio player and ambient sounds (shown in UI.md, deferred), translation, DMs, clubs/forums. See `07-roadmap.md`.

## Success metrics
Week-1 retention, chapters read per session, % readers adding to library, writers publishing 3+ chapters, comment rate.
