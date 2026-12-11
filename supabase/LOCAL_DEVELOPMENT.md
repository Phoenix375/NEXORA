# NEXORA local Supabase development

This folder is configured for a **local-only** Supabase stack. It is not linked to the hosted NEXORA project and contains no production credentials or user data.

## Requirements

- Docker Desktop or another Docker-compatible runtime
- Node.js 20+
- Network access to download the Supabase CLI and local service images on first run

## Start the local stack

From the repository root:

```bash
npx --yes supabase@3.5.0 start
```

The CLI prints local API, database, Studio, Mailpit URLs and local-only keys. Keep these values on your machine; do not copy them into Vercel or commit them.

## Configure the local Next.js app

Copy the example file and fill it with the values from the local Supabase CLI:

```bash
cp .env.example .env.local
npx --yes supabase@3.5.0 status --output env
```

Map the CLI output as follows:

- `API_URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `ANON_KEY` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SERVICE_ROLE_KEY` → `SUPABASE_SERVICE_ROLE_KEY`

The service-role key is server-only. Never prefix it with `NEXT_PUBLIC_`, expose it to browser code, or commit it. `.env.local` is ignored by Git.

Then start the application:

```bash
npm run dev
```

The local Auth configuration uses email confirmation and the `localhost:3000` callback. Inspect verification and recovery messages in the local Mailpit inbox printed by `supabase start`.

## Rebuild the local database

```bash
npx --yes supabase@3.5.0 db reset
npx --yes supabase@3.5.0 migration list
```

The reset is destructive to the **local Docker database only**. It replays every committed migration from an empty local database. The expected migration versions on this feature branch are:

- `20261205193409` — `nexora_core_foundation`
- `20261205193418` — `nexora_music_and_preferences_rls_fix`
- `20261205211453` — `nexora_security_hardening`
- `20261205211516` — `nexora_security_fk_indexes`
- `20261211113050` — `auth_username_policy`
- `20261211120512` — `auth_login_rate_limits`

The username policy migration enforces normalized ASCII usernames, length and allowed-character constraints, uniqueness, and immutability after assignment. The rate-limit migration stores only HMAC-derived identity/IP keys in the private schema; its callable function is restricted to the service role.

## Stop the stack

```bash
npx --yes supabase@3.5.0 stop
```

## Safety rules

- Do **not** run `supabase link` for this local test workflow.
- Do **not** run remote migration, reset, push, or branch commands as part of local validation.
- Do not use production credentials, real user emails, or production data in local tests.
- Local default keys are for local development only. Never deploy them.
- The GitHub Actions workflow starts a fresh local stack and replays migrations without hosted-project credentials.
- The two auth migrations are committed to the feature branch; they have **not** been applied to the hosted Supabase project.

## Current validation status

GitHub Actions run [`48781627908`](https://github.com/Phoenix375/NEXORA/actions/runs/48781627908) completed successfully on 11 December 2026. It passed dependency audit, lint, TypeScript, production build, complete local migration replay, username policy/immutability tests, durable per-username and per-IP throttling tests, Supabase SSR cookie lifecycle, Next.js Route Handler cookie lifecycle, and the real NEXORA sign-in/Dashboard integration test. The integration test verifies real course/deadline data, owner-scoped task completion, saved audio preferences, unverified registration blocking, email confirmation, recovery email delivery, password reset, and sign-in using the recovered password through local Mailpit.

No hosted database, production credentials, production deployment, or `main` branch merge was used.
