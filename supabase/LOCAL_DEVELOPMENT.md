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

The CLI prints local API, database, Studio, and Inbucket URLs and local-only keys. Keep these values on your machine; do not copy them into Vercel or commit them.

## Rebuild the local database

```bash
npx --yes supabase@3.5.0 db reset
npx --yes supabase@3.5.0 migration list
```

The reset is destructive to the **local Docker database only**. It replays every committed migration from an empty local database. The expected migration versions are:

- `20261205193409` — `nexora_core_foundation`
- `20261205193418` — `nexora_music_and_preferences_rls_fix`
- `20261205211453` — `nexora_security_hardening`
- `20261205211516` — `nexora_security_fk_indexes`

The local Auth email confirmation flow is enabled. Use the local Inbucket inbox shown by `supabase start` to inspect test confirmation emails.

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

## Current validation status

The original migration files have been restored from the hosted project's recorded migration statements. The local stack replay still needs to pass in GitHub Actions or on a Docker-capable developer machine before schema parity or auth-cookie compatibility can be declared verified.
