#!/usr/bin/env bash
set -euo pipefail

existing="$(find supabase/migrations -maxdepth 1 -type f -name '*_auth_username_policy.sql' -print -quit)"
if [[ -n "$existing" ]]; then
  echo "Username policy migration already exists: $existing"
  exit 0
fi

supabase migration new auth_username_policy
generated="$(find supabase/migrations -maxdepth 1 -type f -name '*_auth_username_policy.sql' -print -quit)"
if [[ -z "$generated" ]]; then
  echo "Supabase CLI did not create the expected username policy migration file." >&2
  exit 1
fi

cp scripts/auth-username-policy-migration.sql "$generated"
echo "Generated username policy migration with Supabase CLI: $generated"
