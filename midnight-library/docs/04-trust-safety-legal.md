# 04 — Trust, Safety & Legal (required before public launch)

> Not legal advice. Have a lawyer review ToS/Privacy before launch.

## Pages to ship
Terms of Service, Privacy Policy, Content Policy, Copyright/DMCA Policy, Community Guidelines, Contact.

## Copyright
- Writers must confirm originality or rights when publishing (checkbox + ToS clause).
- DMCA flow: designated agent registered with the US Copyright Office; `/dmca` page with takedown + counter-notice instructions; admin can unpublish content and log the action.
- Repeat-infringer policy: 3 strikes → account suspension.

## Content rules
- Prohibited: sexual content involving minors (zero tolerance, report to NCMEC where applicable), real-person sexual content, doxxing, hate speech, incitement to violence, spam.
- Maturity ratings: Everyone / Teen / Mature (18+). Mature content hidden from logged-out users and users under 18 by default; require confirmed birthdate (min age 13, 16 in EU-style regions — decide with counsel).

## Moderation system
- Report button on stories, chapters, comments, profiles with reason + note.
- Admin queue (`/admin/reports`): review, hide, unpublish, warn, suspend, dismiss; every action logged in `moderation_actions`.
- Auto-hide a comment after 5 reports pending review.
- Rate limits: comments (10/min), reports (5/min), signups per IP.
- Block/mute user (v1.1).

## Privacy
- Collect minimum data. Cookie banner for EU analytics. Data export + account deletion (delete cascades or anonymizes comments).
- Don't log chapter content to third parties (Sentry scrubbing on).

## Payments later
Use Stripe; handle tax, payouts and KYC through Stripe Connect. Not in v1.
