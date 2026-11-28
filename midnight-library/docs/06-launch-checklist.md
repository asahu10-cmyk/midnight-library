# 06 — Launch Checklist

## Product
- [ ] Sign up → verify email → onboarding → pick genres works on phone
- [ ] Writer: create story → add 3 chapters → publish → appears on home/browse/search
- [ ] Reader: scroll between chapters, progress resumes on another device
- [ ] Vote, comment, reply, follow, add to library, review
- [ ] Notifications arrive; emails deliver (not spam)
- [ ] Mature content gating works; logged-out users can't see mature
- [ ] Delete account works

## Security
- [ ] RLS enabled on every table; tested with a second user (can't edit others' data)
- [ ] Service-role key only in server env
- [ ] Rate limiting live; CSP headers set; HTML sanitized
- [ ] Storage upload limits and mime checks

## Legal & trust
- [ ] ToS, Privacy, Content Policy, DMCA pages live; DMCA agent registered
- [ ] Report buttons + admin queue tested; first admin account created
- [ ] Cookie consent where required

## Quality
- [ ] Lighthouse mobile ≥ 90 (Perf/SEO/A11y) on home, story, reader
- [ ] Tested on iOS Safari, Android Chrome, desktop Chrome/Firefox
- [ ] 404/500 pages; empty states; loading skeletons
- [ ] Sitemap + robots.txt + OpenGraph images verified
- [ ] PWA installs

## Ops
- [ ] Backups on; Sentry + uptime monitor + analytics live
- [ ] Custom domain + HTTPS; auth redirect URLs correct for prod
- [ ] Seed content: 10–20 stories by real/invited writers (a platform with no books isn't ready)

## Cold-start plan
Invite 30–50 writers before opening readers; each seeds 5+ chapters. Launch in communities (Reddit, Discord, TikTok BookTok). Run a weekly featured-story spotlight.
