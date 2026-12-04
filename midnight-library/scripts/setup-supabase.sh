#!/usr/bin/env bash
# Links the dev Supabase project, applies all migrations, generates DB types.
set -euo pipefail
cd "$(dirname "$0")/.."

for v in SUPABASE_ACCESS_TOKEN SUPABASE_PROJECT_REF SUPABASE_DB_PASSWORD; do
  if [ -z "${!v:-}" ]; then echo "MISSING_SECRET: $v (see docs/00-START-HERE.md step 4)"; exit 1; fi
done
export SUPABASE_ACCESS_TOKEN
SB="npx --yes supabase"

[ -f supabase/config.toml ] || [ -f supabase/config.jsonc ] || printf 'n\nn\n' | $SB init
$SB link --project-ref "$SUPABASE_PROJECT_REF"

ai_migration="supabase/migrations/0007_ai_rag.sql"
ai_backup="supabase/0007_ai_rag.sql.pending"
restore_ai_migration() {
  if [ -f "$ai_backup" ]; then
    mv "$ai_backup" "$ai_migration"
  fi
}
if [ "${APPLY_AI_MIGRATION:-false}" != "true" ] && [ -f "$ai_migration" ]; then
  mv "$ai_migration" "$ai_backup"
  trap restore_ai_migration EXIT
  echo "Deferring migration 0007_ai_rag.sql until APPLY_AI_MIGRATION=true."
fi

if [ "${APPLY_AI_MIGRATION:-false}" = "true" ]; then
  $SB db push --remote --password "$SUPABASE_DB_PASSWORD" --yes --include-all
else
  $SB db push --remote --password "$SUPABASE_DB_PASSWORD" --yes
fi
if [ "${SKIP_EMBED_DEPLOY:-false}" = "true" ] || [ "${APPLY_AI_MIGRATION:-false}" != "true" ]; then
  echo "Skipping Supabase embed function deployment."
elif ! $SB functions deploy embed --project-ref "$SUPABASE_PROJECT_REF" --use-api; then
  echo "WARNING: Supabase embed function deployment failed; continuing setup." >&2
fi
mkdir -p src/types
$SB gen types typescript --project-id "$SUPABASE_PROJECT_REF" > src/types/database.ts
restore_ai_migration
trap - EXIT
echo "Supabase ready: migrations applied, types generated."
