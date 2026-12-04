# 05 — Deployment (end to end)

## A. Supabase (production)
1. Create a **production** project (keep a separate one for staging if you can).
2. Link and push the schema with the repository script:
```bash
bash scripts/setup-supabase.sh
```
The script deliberately defers migration `0007_ai_rag.sql` and the `embed` function until P16. Do not run a plain `supabase db push` before then. During P16 only, explicitly set `APPLY_AI_MIGRATION=true` and follow that phase's deployment steps.
3. Auth → URL Configuration: Site URL = `https://yourdomain.com`; add redirect URLs `https://yourdomain.com/**` and the Vercel preview pattern `https://*-yourteam.vercel.app/**`.
4. Auth → Providers: enable Google (create OAuth client in Google Cloud Console; redirect URI = `https://YOUR_REF.supabase.co/auth/v1/callback`).
5. Auth → SMTP: use Resend SMTP (host `smtp.resend.com`, port 465, user `resend`, pass = API key) so auth emails send from your domain.
6. Auth → Rate limits: keep defaults or tighten.
7. Database → Backups: enable daily backups (Pro plan gives PITR; upgrade before launch).
8. Storage: confirm `covers` and `avatars` buckets exist and policies applied.

## B. Vercel
1. Push repo to GitHub.
2. vercel.com → Add New → Project → import repo. Framework: Next.js.
3. Environment variables (Production + Preview): everything in `.env.example`.
4. Deploy. Every push to `main` deploys to production; PRs get preview URLs.
5. Settings → Domains → add `yourdomain.com` and `www`. Add the DNS records Vercel shows (A/CNAME) at your registrar.
6. Enable Vercel Analytics + Speed Insights.

## C. Email (Resend)
Add domain in Resend → add the DKIM/SPF/DMARC DNS records → verify. Set `RESEND_API_KEY` and `EMAIL_FROM="Midnight Library <hello@yourdomain.com>"` to enable new-chapter and comment-reply emails. Both settings are optional during development; when they are absent or `EMAIL_FROM` is the example placeholder, in-app notifications continue normally and email delivery is skipped. Readers can manage these email types in Settings or use the signed unsubscribe link in an email.

Comment throttling uses an atomic Supabase counter keyed by account with a rolling 60-second window, avoiding a separate rate-limit service and remaining consistent across app instances.

## D. Cron jobs (Vercel Cron or Supabase pg_cron)
- Every 5 min: publish scheduled chapters (`/api/cron/publish-scheduled`).
- Hourly: refresh rankings materialized view.
- Daily: send digest emails (optional), cleanup orphan uploads.
Protect endpoints with `CRON_SECRET`.

## E. Monitoring
- Sentry DSN set; test by throwing an error in a preview deploy.
- Uptime monitor (BetterStack/UptimeRobot) on `/` and `/api/health`.
- Supabase dashboard alerts for DB CPU/storage.

## F. CI/CD (GitHub Actions)
Workflow runs on PR: install → lint → typecheck → unit tests → build → Playwright smoke. Block merge on failure. Database migrations: add new files in `supabase/migrations`, never edit applied ones; run `supabase db push` after merge (or via a deploy workflow with `SUPABASE_ACCESS_TOKEN`).

## G. Rollback
Vercel → Deployments → Promote a previous deployment. For DB, write a forward "down" migration; never reset production.

## H. Local administrator promotion
From a trusted local checkout with `.env.local` configured, run `pnpm make-admin account@example.com`. The script promotes an existing account by exact email using the service-role key and refuses to run in production deployments. Never commit or share the key.
