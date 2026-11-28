# 00 — Start Here (GitHub Codespaces, ~20 minutes of setup, then it builds itself)

You will: put this kit in a GitHub repo, add a few secrets, open a Codespace, paste ONE prompt, and approve.

## 1. Create the repo
1. GitHub → New repository → name `midnight-library` → Private → create.
2. Unzip this kit on your computer. Upload **all** files and folders into the repo (GitHub → Add file → Upload files → drag the contents). Hidden folders (`.devcontainer`, `.github`) must go too. On Mac press Cmd+Shift+. in Finder to show them; on Windows enable Hidden items.
3. Commit to `main`.

## 2. Create a Supabase project (dev)
1. supabase.com → New project (free tier is fine). Save the **database password**.
2. Project Settings → API: copy **Project URL**, **anon** key, **service_role** key.
3. Project Settings → General: copy the **Project ID** (project ref).
4. Account (top-right) → Access Tokens → create a token.
5. Authentication → Sign In / Providers → Email: turn **off** "Confirm email" (dev only; makes sign-up instant).
6. Authentication → URL Configuration: add Redirect URL `https://*.app.github.dev/**` and `http://localhost:3000/**`.

## 3. (Optional now) Other services
Resend, Sentry, PostHog can be added later; the app must work without them.

## 4. Add Codespaces secrets
GitHub → your repo → Settings → Secrets and variables → **Codespaces** → New repository secret. Add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key |
| `SUPABASE_ACCESS_TOKEN` | access token |
| `SUPABASE_PROJECT_REF` | project ID |
| `SUPABASE_DB_PASSWORD` | database password |

## 5. Open the Codespace
Repo → Code → Codespaces → Create codespace on main. Choose **4-core or larger** (the app build is heavy). Wait for it to load; `.env.local` is created automatically.

## 6. Turn on autonomy (one time)
In the Copilot Chat panel:
- Pick a strong model in the model picker (Claude Sonnet/Opus or GPT-5 class if available on your plan).
- Pick **Autopilot** in the mode picker (auto-approves tools and keeps iterating until done). If you don't see it, use **Agent** mode and either set permissions to **Bypass Approvals**, or type `/autoApprove` in the chat. Names vary slightly between VS Code versions.
- A Codespace is disposable and holds only dev keys, so auto-approval is reasonable. Never put production secrets here.

## 7. Paste the single prompt
Open `PROMPT.txt`, copy everything, paste into Copilot Chat, press Enter. It reads the files, builds all 15 phases, tests, commits, and logs progress in `PROGRESS.md`.

If it stops (rate limit, context full, Codespace timeout), open a new chat and paste `PROMPT-CONTINUE.txt`. It resumes from `PROGRESS.md`. A full build is long; expect a few resumes.

## 8. See it
Codespaces forwards port 3000 (Ports tab → open in browser). Test on your phone with that URL (set port visibility Public only while testing).

## 9. Go live (the agent can't do these for you)
Follow `docs/05-deployment.md`: create the production Supabase project, import the repo into Vercel, add env vars, connect your domain. Then work through `docs/06-launch-checklist.md`.

## Troubleshooting
- `MISSING_SECRETS` in terminal: add the secret, then Command Palette → "Codespaces: Rebuild Container" (or stop/start the Codespace).
- Login redirect error: recheck Supabase redirect URL `https://*.app.github.dev/**`.
- Out of Codespaces hours: check GitHub billing; stop the Codespace when idle.
