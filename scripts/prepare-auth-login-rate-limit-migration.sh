#!/usr/bin/env bash
set -euo pipefail

existing="$(find supabase/migrations -maxdepth 1 -type f -name '*_auth_login_rate_limits.sql' -print -quit)"
if [[ -n "$existing" ]]; then
  echo "Login rate-limit migration already exists: $existing"
  exit 0
fi

supabase migration new auth_login_rate_limits >/dev/null
migration_file="$(find supabase/migrations -maxdepth 1 -type f -name '*_auth_login_rate_limits.sql' -print | sort | tail -n 1)"
if [[ -z "$migration_file" ]]; then
  echo "Supabase CLI did not create the auth login rate-limit migration." >&2
  exit 1
fi

cat > "$migration_file" <<'SQL'
begin;

create table if not exists private.auth_login_rate_limits (
  key_hash text primary key check (key_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null,
  attempts integer not null check (attempts > 0),
  blocked_until timestamptz
);

revoke all on table private.auth_login_rate_limits from public, anon, authenticated, service_role;

create or replace function public.consume_auth_login_rate_limit(
  p_identity_hash text,
  p_ip_hash text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_key text;
  v_now timestamptz := clock_timestamp();
  v_attempts integer;
  v_blocked_until timestamptz;
begin
  if p_identity_hash !~ '^[a-f0-9]{64}$'
     or p_ip_hash !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  foreach v_key in array array[p_identity_hash, p_ip_hash] loop
    insert into private.auth_login_rate_limits as limits
      (key_hash, window_started_at, attempts, blocked_until)
    values (v_key, v_now, 1, null)
    on conflict (key_hash) do update
      set attempts = case
            when limits.window_started_at <= v_now - interval '15 minutes' then 1
            else limits.attempts + 1
          end,
          window_started_at = case
            when limits.window_started_at <= v_now - interval '15 minutes' then v_now
            else limits.window_started_at
          end,
          blocked_until = case
            when limits.window_started_at <= v_now - interval '15 minutes' then null
            when limits.attempts + 1 > 8 then v_now + interval '15 minutes'
            else limits.blocked_until
          end
    returning attempts, blocked_until into v_attempts, v_blocked_until;

    if v_attempts > 8 or (v_blocked_until is not null and v_blocked_until > v_now) then
      return false;
    end if;
  end loop;

  return true;
end;
$function$;

revoke all on function public.consume_auth_login_rate_limit(text, text) from public, anon, authenticated;
grant execute on function public.consume_auth_login_rate_limit(text, text) to service_role;

commit;
SQL

echo "Prepared $migration_file"
