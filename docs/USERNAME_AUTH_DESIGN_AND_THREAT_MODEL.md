# NEXORA Username Authentication — Design Spike and Threat Model

**Status:** Product policies approved; four migrations replayed successfully in isolated CI; Supabase SSR cookie lifecycle and real Next.js App Router HTTP cookie tests both passed in CI  
**Updated:** 2026-12-11  
**Scope:** Dashboard authentication foundation only. No My Courses work, production deployment, or production promotion.

## 1. Approved product policies

- Users sign in with a username and password, never with their email address as the public sign-in identifier.
- A private recovery email is mandatory at registration and must be verified before email-based recovery is enabled.
- Usernames are case-insensitive and unique.
- Username policy for the initial release: ASCII letters and digits plus underscore; 3–32 characters; normalize to lowercase; trim surrounding whitespace; no Unicode confusables. This matches the existing profile length constraint and case-insensitive uniqueness index, but the stricter allowed-character rule must be enforced consistently at the application and database boundary.
- Username changes are not supported in the initial release. Revisit only after a secure re-authentication and audit workflow is designed.
- MFA is a later security milestone, not a launch blocker. The architecture must not prevent adding it.
- Account switching always signs out the current account before authenticating another account; accounts are never implicitly merged.
- The private recovery email must never appear in public profile output, browser username lookup responses, analytics, or logs.

## 2. Selected authentication architecture

Supabase password authentication natively accepts an email address or phone number, not a username. NEXORA therefore requires a trusted server-side username-resolution boundary.

The selected application architecture is Next.js App Router with Supabase SSR cookie-based sessions (PKCE flow). The identity bridge was validated in a disposable local Supabase environment and implemented through a same-origin Next.js Route Handler. Do not assume that an Edge Function can safely establish Next.js SSR cookies directly.

Implemented flow:

1. Browser submits username and password over HTTPS to a trusted NEXORA endpoint.
2. Endpoint validates request size and input shape, normalizes the username, and applies abuse controls.
3. A private, non-exposed mapping resolves the normalized username to the Supabase Auth identity.
4. The trusted endpoint authenticates using the supported Supabase Auth password flow.
5. The resulting session is handed to the Next.js application using a documented, supported flow; private email and lookup details are never returned.
6. Next.js establishes/refreshes the session using the supported SSR cookie pattern, and protected server routes independently verify the authenticated user.
7. All database reads and writes remain scoped to the authenticated user; RLS is a second line of defence.

The spike must compare:
- A Next.js server route using a narrowly scoped server-only identity lookup and supported Auth APIs.
- A Supabase Edge Function that returns a standard session result for the Next.js client to establish using the supported SSR/browser session pattern.

Choose the simplest supported option that does not expose private email, service credentials, or identity mappings. Do not invent a custom token format or persist access/refresh tokens in local storage.

## 3. Identity-bridge spike findings (2026-12-08)

### Compatibility evidence

- Current application framework is Next.js 15.5.29. Supabase's current Next.js SSR guidance therefore uses the Next.js 15 middleware convention (`middleware.ts`), not the Next.js 16 `proxy.ts` convention.
- Supabase's supported SSR package is `@supabase/ssr`, with a server client that persists Auth session changes through its configured cookie adapter. The current guide requires cookie-backed sessions and recommends `getClaims()` for request-time identity verification.
- Supabase's standard password flow remains email/phone based. A username resolver is still required before calling the supported password-auth method.
- Supabase's current SSR guidance warns against trusting an unverified cookie session, sharing a request-scoped client across users, or caching responses that set refreshed auth cookies.

### Preferred implementation direction — Next.js Route Handler

Prefer a same-origin Next.js Route Handler as the browser-facing login boundary, rather than having the browser call an Edge Function directly.

1. Browser submits username/password to the NEXORA Route Handler over HTTPS. Enforce body-size limits, strict input validation, origin/CSRF checks, and rate limits before lookup.
2. Route Handler normalizes the username and resolves it through a private identity mapping using a server-only credential/path. The mapping must not be available through the public Data API or to anon/authenticated browser clients.
3. Route Handler obtains the associated Auth email through a server-only trusted path; neither the email nor mapping result is returned to the browser.
4. A request-scoped Supabase SSR server client performs the supported password sign-in and persists the returned session using its cookie adapter. Do not return access/refresh tokens in JSON, store them in localStorage, or share the client between requests.
5. Return a generic success/failure response and a safe same-origin destination. Mark auth responses private/no-store.
6. Next.js 15 middleware refreshes the cookie session using the current Supabase SSR guidance. Protected server routes independently call `getClaims()` (and `getUser()` when a fresh server-confirmed user record is required).

### Why this direction

- It keeps the browser-facing contract same-origin and avoids exposing a custom session handoff to client JavaScript.
- It uses Supabase's documented SSR cookie storage model rather than inventing a token format.
- It avoids the additional browser session-establishment step required by a direct browser-to-Edge-Function design.

### Historical pre-implementation checklist — completed 11 December 2026

- The exact least-privilege boundary for the server-only lookup. The existing `public.profiles` table already contains `id` and `username`, has RLS enabled, and has only authenticated own-row SELECT access. The project grants `service_role` table access, so a server-only client could resolve a normalized username to a user ID without creating a duplicate username mapping table. It must never be instantiated in browser code or exposed through a `NEXT_PUBLIC_` variable.
- The Auth email can then be retrieved by user ID using the documented server-only `auth.admin.getUserById()` API. This requires the privileged service credential to remain strictly server-side; never return the email or the lookup result to the browser. If the team is unwilling to accept this server-only privileged boundary, design a narrower trusted lookup service before implementation.
- A significant existing policy gap was found: authenticated users currently have table-level UPDATE permission on `public.profiles`, and the `profile_update_own` RLS policy checks row ownership but does not prevent changing the `username` column. That conflicts with the approved “username changes disabled” policy. Before signup is enabled, enforce immutability at the database boundary (for example, a carefully scoped trigger rejecting changes to an already-set username) and test it under the authenticated role. Do not rely on hiding the edit field in the UI.
- The isolated Next.js 15.5.29 HTTP compatibility test has now passed in CI: a real App Router Route Handler wrote SSR cookies, a browser-style cookie jar retained and replayed them, a fresh request verified the same identity, refresh preserved the session, logout cleared it, and auth responses carried private/no-store headers. This proves the cookie lifecycle in the test fixture, not the complete username resolver or production login route.
- Cookie attributes, refresh, logout, revocation, account-switch behavior, generic error equivalence, rate-limit behavior, and response cache headers.
- A separate signup design that reserves usernames atomically and verifies the private recovery email before enabling recovery.

**Spike conclusion:** the Next.js Route Handler + Supabase SSR cookie model remains the preferred direction. The standalone SSR cookie lifecycle has passed in isolated CI; the real Next.js 15.5.29 HTTP Route Handler compatibility test is now added and awaiting its first CI result. No production auth implementation, production schema changes, or live credentials have been added.

## 3. Signup and recovery

- Registration reserves the normalized username atomically; concurrent attempts cannot claim the same username.
- The recovery email is verified before account recovery is enabled.
- Verification and password-reset responses must not disclose whether a username or email exists.
- Password reset must use a verified private recovery address and a one-time expiring token.
- Account deletion must revoke sessions, remove or anonymize owned records according to an approved retention policy, and release the username only after the deletion workflow is complete.
- Do not create real user accounts or use the product owner's personal details for tests without explicit instruction.

## 4. Abuse prevention and threat controls

| Threat | Required control |
|---|---|
| Username enumeration | Generic errors, private mapping, response normalization, rate limits |
| Brute-force/password spraying | Per-IP and per-normalized-identity throttles, progressive delay, challenge/alerting when suspicious |
| Credential stuffing | Abuse detection, breached-password policy where feasible, MFA roadmap |
| Mapping-table disclosure | Private schema, no anon/authenticated table grants, narrowly scoped server access |
| SQL injection | Parameterized queries; strict input validation |
| Account takeover through recovery | Verified recovery channel, one-time expiring tokens, re-authentication for sensitive changes |
| Session theft | HTTPS, secure HttpOnly cookies where applicable, short-lived access tokens, refresh-token rotation/revocation |
| CSRF | SameSite cookie policy and CSRF/origin checks for cookie-authenticated mutations |
| Open redirect | Allowlisted post-login return paths |
| Logging leakage | Redact passwords, tokens, recovery email, and request bodies |
| Privilege escalation | Server-side role checks; never trust client-supplied user IDs or user-editable metadata |
| Denial of service | Request size limits, rate limits, bounded lookup cost, abuse monitoring |

## 5. Existing project facts verified

- Supabase project contains the existing NEXORA public schema and has RLS enabled on the inspected public tables.
- Existing `public.profiles` has a case-insensitive unique index on `lower(btrim(username))`, and a 3–32 character check.
- `public.profiles` has RLS policies for authenticated users to select, insert, and update only their own row; however, the update policy currently permits changing the username column. A database-level immutability guard is required to honour the approved product policy.
- The `service_role` has SELECT access to `public.profiles`; this supports a server-only username-to-user-ID lookup, while Auth email retrieval can use the server-only Admin API. This is a proposed route, not yet implemented or integration-tested.
- Existing Supabase project currently has no Edge Functions.
- Existing application package does not yet include Supabase JS or SSR packages.
- Existing Supabase tables are empty; no test accounts were created.
- Vercel environment variables were previously found to be unconfigured. No secrets are stored in the repository.
- Supabase Auth and Next.js SSR compatibility must be proven before selecting the identity bridge.

## 6. Required implementation tests

- Username normalization and case-insensitive matching.
- ASCII-only username validation and 3–32 character boundary cases.
- Concurrent signup attempts cannot reserve the same normalized username.
- Unknown username and wrong password return indistinguishable public errors.
- Anonymous clients cannot read or mutate username mappings.
- A user cannot authenticate as another user by changing request fields or metadata.
- Rate limits operate across IP and normalized identity dimensions.
- Verification and password reset do not disclose account existence.
- Session creation, refresh, logout, revocation, and account switching work in the actual Next.js App Router environment.
- Two-user tests prove profile, course, material, assessment, AI, task, and music data remain isolated.
- Logs and analytics contain no passwords, auth tokens, private email, or raw authentication payloads.

## 7. Local test environment readiness (2026-12-08)

A zero-additional-cloud-cost local Supabase test stack is the preferred route after declining the quoted paid development-branch cost.

Current repository readiness check:
- The repository contains only two migration files: `20261205211453_nexora_security_hardening.sql` and `20261205211516_nexora_security_fk_indexes.sql`.
- The linked Supabase project's migration history reports four applied migrations: `20261205193409_nexora_core_foundation`, `20261205193418_nexora_music_and_preferences_rls_fix`, `20261205211453_nexora_security_hardening`, and `20261205211516_nexora_security_fk_indexes`.
- The two earlier baseline migrations (`nexora_core_foundation` and `nexora_music_and_preferences_rls_fix`) were missing from every checked Git branch (`main`, `feat/dashboard-m1`, and `feat/dashboard-auth-foundation`).
- Their exact SQL source was recovered read-only from `supabase_migrations.schema_migrations.statements[1]` in the linked project. The migration rows contained one SQL statement each.
- Both original SQL files have now been restored verbatim to `feat/dashboard-auth-foundation`:
  - `20261205193409_nexora_core_foundation.sql` (15,546 characters)
  - `20261205193418_nexora_music_and_preferences_rls_fix.sql` (298 characters)
- The four repository migration files now correspond to the four recorded migration versions in the linked project. No migration was executed against that project during recovery.
- A local-only `supabase/config.toml`, local development guide, and GitHub Actions migration-replay workflow have been added. The workflow uses Supabase CLI 3.5.0, a fresh Docker-backed local stack, and no hosted-project credentials. Its first run exposed that the old `[inbucket]` section is no longer supported by CLI v3; the config was corrected to `[local_smtp]` and Mailpit terminology. The corrected workflow completed successfully: all four migrations replayed, migration history was verified, the disposable synthetic identity signed in, cookie state persisted across fresh SSR clients, refresh succeeded, logout cleared the session, and the local stack stopped cleanly.\n- The production application package manifest still has no Supabase JS/SSR dependencies; CI installs pinned test dependencies transiently.

Next actions:
1. Add a local Supabase CLI configuration and a CI job that starts a fresh local stack and replays all four migrations, without linking the CLI to the production project.
2. Validate the resulting local schema, RLS, triggers, storage buckets and policies against the read-only metadata captured from the linked project.
3. Only after schema parity passes, add pinned Supabase dependencies and implement isolated Next.js 15.5.29 SSR-cookie compatibility tests.

The local-only configuration, migration replay, standalone SSR lifecycle, and Next.js HTTP cookie lifecycle have now been exercised successfully in CI. The synthetic account is deleted by test cleanup. No production project was modified and no production credentials were used.

## 8. Implementation gate

Proceed with the Dashboard authentication foundation on the dedicated feature branch only. First complete the identity-bridge compatibility spike and automated tests in a disposable development context. Do not apply new production schema changes, create real users, configure live secrets, deploy production, merge to `main`, or begin My Courses without the relevant approval and verification.


## 7. Disposable local SSR cookie lifecycle test

With explicit product-owner approval, the repository now includes `scripts/test-local-ssr-auth.mjs`. The CI workflow runs it only after starting the unlinked, isolated local Supabase stack and replaying the committed migrations.

The test:
- Creates one synthetic `@example.test` identity through the local Auth Admin API using the local-only service-role key.
- Signs in through `createServerClient` from pinned `@supabase/ssr@0.12.7` and verifies that the cookie adapter receives session cookies.
- Constructs a fresh server client over the same cookie jar and verifies the identity with `auth.getUser()`.
- Refreshes the session, constructs another client, and verifies the refreshed cookie state.
- Signs out, verifies cookie removal and unauthenticated state, then deletes the synthetic identity in a `finally` cleanup path.

The workflow reads local-only connection values from `supabase status --output env`; no hosted credentials are configured or used. The test dependencies are pinned in the workflow and are not added to the production application dependency manifest.

**Test boundary:** this is an isolated compatibility smoke test of Supabase SSR's cookie adapter and Auth session lifecycle. It is not yet an end-to-end Next.js HTTP Route Handler test, does not test the username-to-identity resolver, and does not establish that browser-visible cookie attributes are correct in a deployed environment. Those remain explicit follow-up tests before auth implementation can be considered complete. The GitHub Actions run passed on 2026-12-09. It verifies the adapter/session lifecycle only; the actual Next.js HTTP test below remains pending.


## 8. Next.js App Router HTTP compatibility test

After the isolated Supabase SSR cookie lifecycle passed, a second test was added in `scripts/test-next-route-handler-auth.mjs`. It creates a temporary Next.js 15.5.29 App Router fixture outside the product source tree, starts a real local Next.js development server, and exercises a test-only Route Handler over HTTP.

The test is designed to verify:
- The Route Handler can call the asynchronous Next.js `cookies()` API and persist Supabase SSR cookies through the response.
- A browser-style cookie jar can retain the returned `Set-Cookie` values and send them on a subsequent request.
- A fresh Route Handler request can verify the same identity from those cookies.
- Explicit refresh preserves the same identity and returns updated cookie state.
- Logout clears the cookie-backed session.
- Authentication responses carry private/no-store cache headers.

The workflow installs pinned Next.js 15.5.29, React 19.3.1, React DOM 19.3.1, `@supabase/ssr@0.12.7`, and `@supabase/supabase-js@2.114.0` transiently. It runs the standalone SSR test followed by the actual Next.js HTTP test, both against a fresh local Supabase stack and disposable `@example.test` identity. The identity is deleted in a `finally` cleanup path. CI run `48262709623` completed successfully on 2026-12-11; every job step, including both tests and local stack shutdown, succeeded.

**Current status (2026-12-11):** the workflow run `48262709623` completed successfully. All four migrations replayed; the standalone SSR lifecycle test and the real Next.js App Router HTTP cookie lifecycle test both passed; the disposable synthetic identity was cleaned up and the local Supabase stack stopped. This remains test-only infrastructure, not a production login route. The username resolver, database username constraints/immutability, rate limits, and complete login flow remain unimplemented.

## 9. Implementation gate

Continue with the Dashboard authentication foundation on the dedicated feature branch only. Do not apply production schema changes, create real users, configure live secrets, deploy production, merge to `main`, or begin My Courses without the relevant approval and verification.


## Current implementation and verification — 11 December 2026

This section supersedes earlier references above to an unimplemented identity bridge or pending local compatibility spike.

### Implemented authentication

- Username/password sign-in through `POST /api/auth/sign-in`. Usernames are normalized and resolved to a private Auth email only on the server.
- Registration through `POST /api/auth/sign-up`, with a mandatory private recovery email and email confirmation before sign-in is permitted.
- Email confirmation callback through `/auth/callback`.
- Username-based recovery through `POST /api/auth/recover`; known and unknown usernames receive the same response.
- Password reset through `/reset-password` and `POST /api/auth/reset-password`.
- Sign-out and account switching through an explicit sign-out action before another account is used.
- HttpOnly, SameSite session cookies, Secure in production, request-scoped Supabase SSR clients, middleware session refresh, and protected server-rendered Dashboard routes.
- Server-only service-role access for private username-to-email resolution. The private email is never returned to browser responses or analytics.
- Durable per-normalized-username and per-IP throttling. Only HMAC-derived identity/IP keys are stored in the private schema; the rate-limit function is callable by the service role only.
- Username constraints are enforced by the database: lowercase ASCII, 3–32 characters, `[a-z0-9_]`, uniqueness, and immutability after first assignment.

### Verification

GitHub Actions run [`48781627908`](https://github.com/Phoenix375/NEXORA/actions/runs/48781627908) completed successfully. It verified:

- Dependency audit, lint, TypeScript, and production build.
- Full local migration replay on a disposable Supabase stack.
- Username format, uniqueness, and immutability.
- Per-username and per-IP throttling.
- Supabase SSR cookie sign-in, refresh, and logout.
- Next.js App Router cookie lifecycle.
- Real username sign-in, protected Dashboard access, sign-out, and generic credential errors.
- Registration remains blocked from sign-in until its email is verified.
- Actual local email confirmation callback and recovery-email/password-reset round trips through Mailpit.
- Recovery responses do not disclose whether a username exists.
- Dashboard data access, owner-scoped task completion, and persisted audio preferences.

### Explicitly deferred

- MFA is deferred to a later security milestone.
- Account deletion, retention, anonymisation, and username-release policy remain undecided and are not implemented.
- No hosted Supabase migration, production credential, production deployment, or merge to `main` was performed.
- My Courses is not part of this branch's implementation scope; it is the next product module after this Dashboard/auth milestone.
