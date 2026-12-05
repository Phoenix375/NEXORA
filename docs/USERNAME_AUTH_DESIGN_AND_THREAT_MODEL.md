# NEXORA Username Authentication — Design Spike and Threat Model

**Status:** Proposed design for review; not implemented  
**Date:** 2026-12-05  
**Scope:** Design only. No schema, function, policy, secret, or application changes.

## 1. Confirmed product decision

- Users sign in with a username and password, not an email address.
- Usernames are normalized and unique without case sensitivity.
- An email address may be collected privately for verification and account recovery if that recovery method is enabled; it is not the sign-in identifier or a public profile field.
- The browser must never query a username-to-email or username-to-auth-identity mapping directly.
- Authentication failures must not reveal whether a username exists.

## 2. Recommended high-level flow

Use a trusted server-side authentication endpoint (initially a Supabase Edge Function) as the only username-resolution boundary.

1. Browser submits username and password over HTTPS to the endpoint.
2. Endpoint validates input shape and normalizes the username using one documented rule (trim permitted outer whitespace; Unicode policy and allowed characters must be explicitly decided; case-fold consistently).
3. Endpoint applies layered abuse controls before lookup: per-IP and per-username throttles, progressive delay, monitoring, and CAPTCHA or challenge after suspicious activity.
4. Endpoint resolves the normalized username through a private mapping that is not exposed through the public Data API.
5. Endpoint authenticates against Supabase Auth using the mapped identity and submitted password.
6. Endpoint returns only the session result required by the supported Supabase client flow. It never returns the mapped email or internal lookup details.
7. Browser establishes and refreshes the session using the supported Supabase SSR/browser session pattern. Server-rendered routes verify the session and authorization independently.

The endpoint must return the same public error shape and broadly comparable response behaviour for unknown usernames and incorrect passwords. Do not log passwords, raw tokens, mapped emails, or full authentication request bodies.

## 3. Identity storage options — decision still required

Supabase password sign-in is natively email/phone oriented, so username login requires a deliberate identity bridge. Two viable approaches need a short implementation spike before choosing:

### Option A — Private username-to-auth-user mapping

- Store normalized username and Supabase Auth user ID in a private, non-exposed schema/table.
- Resolve username to Auth user ID server-side.
- Determine a safe supported way to authenticate the password without disclosing or returning a private email to the client. Confirm the current Supabase Auth API supports the selected server-side flow before implementation.
- Keep the mapping inaccessible to anon/authenticated table clients and protect it with strict function privileges.

### Option B — Private username-to-auth-email mapping

- Store normalized username and the Auth email identity in a private, non-exposed mapping.
- The server resolves the username and calls the supported password sign-in flow using the mapped email and supplied password.
- The mapped email must never be returned to the browser, included in logs, or exposed through an RPC.
- This is only acceptable if the Edge Function can safely return the resulting session and the selected Supabase SSR flow can consume it without brittle custom token handling.

**Do not implement either option until the spike verifies current Supabase Auth behaviour, cookie/session handling, password reset, email verification, and account deletion end-to-end.** Do not use a predictable synthetic email address as a shortcut without a documented recovery and enumeration analysis.

## 4. Signup, recovery, and account lifecycle

- Signup reserves the normalized username atomically; concurrent attempts must not create duplicates.
- Username format, minimum/maximum length, reserved names, Unicode handling, and rename policy must be documented before schema design.
- If a private recovery email is required, verify it before enabling email-based recovery. If it is optional, define an equally safe recovery route before launch.
- Password reset must not reveal whether a username or email exists.
- Username changes require re-authentication, uniqueness checks, audit logging, and protection against account takeover.
- Account deletion must revoke sessions, remove or anonymize owned records according to the retention policy, and release the username only after the deletion workflow is complete.
- Switching accounts means sign out and authenticate the other account; never merge accounts implicitly.

## 5. Threat model and controls

| Threat | Required control |
|---|---|
| Username enumeration | Generic errors, private mapping, response normalization, rate limits |
| Brute-force/password spraying | Per-IP and per-identity throttles, progressive delay, challenge, alerting |
| Credential stuffing | Abuse detection, breached-password policy where feasible, MFA/passkey roadmap |
| Mapping-table disclosure | Private schema, no client grants, narrowly scoped server function |
| SQL injection | Parameterized queries; strict input validation; no string-built SQL |
| Account takeover through recovery | Verified recovery channel, one-time expiring tokens, re-authentication for sensitive changes |
| Session theft | HTTPS, secure HttpOnly cookies where applicable, short-lived access tokens, refresh-token rotation/revocation |
| CSRF | SameSite cookie policy and CSRF/origin checks for cookie-authenticated mutations |
| Open redirect | Allowlisted post-login return paths |
| Logging leakage | Redact passwords, tokens, email mapping, and request bodies |
| Privilege escalation | Server-side role checks; never trust client-supplied user IDs or metadata |
| Denial of service | Request size limits, rate limits, bounded lookup cost, abuse monitoring |

## 6. Required implementation tests

- Username matching is case-insensitive and follows the documented normalization rule.
- Concurrent signup attempts cannot reserve the same normalized username.
- Unknown username and wrong password return indistinguishable public errors.
- Anonymous clients cannot read or mutate username mappings.
- A user cannot authenticate as another user by changing request fields or metadata.
- Rate limits operate across IP and normalized identity dimensions.
- Password reset and verification do not disclose account existence.
- Session creation, refresh, logout, revocation, and account switching work in the actual Next.js App Router environment.
- Two-user tests prove profile, course, material, assessment, AI, task, and music data remain isolated.
- Logs and analytics contain no passwords, auth tokens, private email, or raw authentication payloads.

## 7. Open decisions before implementation

1. Is a verified private recovery email mandatory at signup, optional, or replaced by another recovery mechanism?
2. Which username character set and normalization policy should be supported (ASCII-only is simplest and least ambiguous)?
3. Are username changes allowed after signup, and if so, how often?
4. Is MFA required for launch or scheduled as a later security milestone?
5. Which identity bridge is supported cleanly by the current Supabase Auth and Next.js SSR APIs?

## 8. Implementation gate

This design is not authorization to modify Supabase or write application code. Before implementation, complete the Auth API/session spike in a disposable development context, select the identity bridge, approve the recovery policy, and add automated enumeration, rate-limit, session, and cross-user tests.
