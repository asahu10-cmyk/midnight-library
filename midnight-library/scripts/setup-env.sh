#!/usr/bin/env bash
# Writes .env.local from Codespaces secrets. Safe to re-run. Never fails the shell.
cd "$(dirname "$0")/.." || exit 0

if [ -n "${CODESPACE_NAME:-}" ]; then
  SITE="https://${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
else
  SITE="http://localhost:3000"
fi

missing=""
for v in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY SUPABASE_SERVICE_ROLE_KEY; do
  [ -z "${!v:-}" ] && missing="$missing $v"
done
if [ -n "$missing" ]; then
  echo "MISSING_SECRETS:$missing"
  echo "Add them as Codespaces secrets (docs/00-START-HERE.md, step 4), then restart the Codespace."
  exit 0
fi

if [[ "${NEXT_PUBLIC_SUPABASE_URL}" =~ ^[a-z0-9]{20}$ ]]; then
  SUPABASE_PUBLIC_URL="https://${NEXT_PUBLIC_SUPABASE_URL}.supabase.co"
else
  SUPABASE_PUBLIC_URL="${NEXT_PUBLIC_SUPABASE_URL}"
fi

CRON="${CRON_SECRET:-}"
if [ -z "$CRON" ] && [ -f .env.local ]; then CRON="$(grep '^CRON_SECRET=' .env.local | cut -d= -f2-)"; fi
[ -z "$CRON" ] && CRON="$(openssl rand -hex 32)"

AI_ENABLED_VALUE=false
if [ -n "${ANTHROPIC_API_KEY:-}" ]; then AI_ENABLED_VALUE=true; fi

cat > .env.local <<ENV
NEXT_PUBLIC_SITE_URL=$SITE
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_PUBLIC_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_ROLE_KEY
CRON_SECRET=$CRON
RESEND_API_KEY=${RESEND_API_KEY:-}
EMAIL_FROM=${EMAIL_FROM:-Midnight Library <hello@example.com>}
NEXT_PUBLIC_SENTRY_DSN=${NEXT_PUBLIC_SENTRY_DSN:-}
NEXT_PUBLIC_POSTHOG_KEY=${NEXT_PUBLIC_POSTHOG_KEY:-}
NEXT_PUBLIC_POSTHOG_HOST=${NEXT_PUBLIC_POSTHOG_HOST:-https://us.i.posthog.com}
ALLOW_SEED=true
ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY:-}
AI_ENABLED=$AI_ENABLED_VALUE
AI_WRITER_MODEL=${AI_WRITER_MODEL:-claude-sonnet-5-5}
AI_UTILITY_MODEL=${AI_UTILITY_MODEL:-claude-haiku-5-5}
AI_DAILY_LIMIT_WRITER=${AI_DAILY_LIMIT_WRITER:-15}
AI_DAILY_LIMIT_ASK=${AI_DAILY_LIMIT_ASK:-30}
EMBEDDINGS_PROVIDER=${EMBEDDINGS_PROVIDER:-supabase}
ENV
echo ".env.local written (site: $SITE)"
