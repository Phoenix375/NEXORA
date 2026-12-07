# NEXORA Username Authentication — Design Spike and Threat Model

**Status:** Product policies approved; identity-bridge implementation spike in progress  
**Updated:** 2026-12-07  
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

## 2. Authentication architecture under evaluation

Supabase password authentication natively accepts an email address or phone number, not a username. NEXORA therefore requires a trusted server-side username-resolution boundary.

The selected application architecture is Next.js App Router with Supabase SSR cookie-based sessions (PKCE flow). The exact identity bridge is still subject to a short compatibility spike. Do not assume that an Edge Function can safely establish Next.js SSR cookies directly.

Candidate flow to validate:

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

## 7. Implementation gate

Proceed with the Dashboard authentication foundation on the dedicated feature branch only. First complete the identity-bridge compatibility spike and automated tests in a disposable development context. Do not apply new production schema changes, create real users, configure live secrets, deploy production, merge to `main`, or begin My Courses without the relevant approval and verification.
