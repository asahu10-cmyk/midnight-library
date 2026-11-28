# Midnight Library — Mobile-first Web Fiction Platform (Starter Kit)

A Wattpad / Royal Road / Goodreads-style platform with a premium liquid-glass UI (`docs/UI.md`). Built autonomously by an AI agent in GitHub Codespaces.

## The 3-step flow
1. Follow `docs/00-START-HERE.md` (repo, Supabase project, Codespaces secrets).
2. Open the Codespace, choose **Autopilot** (or Agent + Bypass Approvals).
3. Paste `PROMPT.txt` into Copilot Chat. If it stops, paste `PROMPT-CONTINUE.txt`.

## Files
| Path | Purpose |
|---|---|
| `PROMPT.txt`, `PROMPT-CONTINUE.txt` | The single prompt and the resume prompt |
| `BUILD.md`, `PROGRESS.md` | Agent orchestrator and live checklist |
| `AGENTS.md`, `.github/copilot-instructions.md` | Rules every agent follows |
| `.devcontainer/` | Codespaces environment (Node 20, pnpm, Copilot settings) |
| `scripts/` | `setup-env.sh`, `setup-supabase.sh` |
| `docs/UI.md` | Your design spec (source of truth for visuals) |
| `docs/00..07` | Start guide, product spec, architecture, design system, trust and legal, deployment, launch checklist, roadmap |
| `supabase/migrations/` | `0001_init.sql` (schema, RLS), `0002_hardening_and_engagement.sql` (column security, streaks, badges, bookmarks) |
| `prompts/` | Per-phase instructions the agent follows (manual mode optional) |
