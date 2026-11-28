# Prompt 02 — Auth + Onboarding (Phase P3)

Context: schema and RLS are in `supabase/migrations/0001` and `0002` (already applied by `scripts/setup-supabase.sh`). Add new migrations for changes, then re-run the script.

Do:
1. Middleware refreshing sessions; protect `/library`, `/notifications`, `/settings`, `/studio`, `/stats`, `/admin` (admin requires moderator/admin role verified server-side).
2. Auth UI per the Login screen in UI.md: signup (email, password, username availability check), login, magic link, Google OAuth button (enabled only when configured), forgot/reset password, `/auth/callback`. Zod validation, clear friendly errors.
3. Onboarding after first login: display name, **birthdate** (required, block under 13; saved by a Server Action with service client, as clients can't write it), pick 3+ genres (`profile_genres`), mature opt-in only if 18+ (Server Action sets `show_mature`).
4. `getCurrentUser()` server helper returning user + profile. Sign-out action. Redirect logic that honors the Codespaces forwarded origin (`NEXT_PUBLIC_SITE_URL`).
5. Vitest tests for validators.

Gate: sign up (no email confirmation in dev), onboarding completes, profile row exists, protected routes redirect, reader cannot open `/admin`. Login screen matches UI.md.
