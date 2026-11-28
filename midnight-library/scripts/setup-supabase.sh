#!/usr/bin/env bash
# Links the dev Supabase project, applies all migrations, generates DB types.
set -euo pipefail
cd "$(dirname "$0")/.."

for v in SUPABASE_ACCESS_TOKEN SUPABASE_PROJECT_REF SUPABASE_DB_PASSWORD; do
  if [ -z "${!v:-}" ]; then echo "MISSING_SECRET: $v (see docs/00-START-HERE.md step 4)"; exit 1; fi
done
export SUPABASE_ACCESS_TOKEN
SB="npx --yes supabase"

[ -f supabase/config.toml ] || printf 'n\nn\n' | $SB init
$SB link --project-ref "$SUPABASE_PROJECT_REF" --password "$SUPABASE_DB_PASSWORD"
printf 'y\n' | $SB db push --password "$SUPABASE_DB_PASSWORD"
mkdir -p src/types
$SB gen types typescript --project-id "$SUPABASE_PROJECT_REF" > src/types/database.ts
echo "Supabase ready: migrations applied, types generated."
