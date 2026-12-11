# NEXORA Username Authentication — Design Spike and Threat Model

**Status:** Architecture selected; implementation pending dependency installation, local verification, and a reviewed database migration  
**Date:** 2026-12-11  
**Scope:** Authentication design supporting the approved Dashboard milestone. No production auth schema, function, policy, secret, or application changes are authorized by this document alone.

## 1. Confirmed product decisions

- Users sign in with a username and password, not an email address.
- Usernames are normalized and unique without case sensitivity.
- A verified private email address is mandatory during registration.
- The verified email is used for account verification and password recovery only; it is not the sign-in identifier and is never a public profile field.
- The browser must never query a username-to-email or username-to-auth-identity mapping directly.
- Authentication failures must not reveal whether a username exists.

## 2. Recommended high-level flow

Use a trusted server-side authentication boundary for username resolution.

1. Browser submits username, password, and email during registration over HTTPS. For sign-in, it submits only username and password.
2. The server validates input shape and normalizes the username using one documented rule. Username character set and Unicode policy remain open.
3. Signup reserves the normalized username atomically and creates the Auth identity with the private email. Registration remains pending until the email is verified.
4. The server applies layered abuse controls: per-IP and per-identity throttles, progressive delay, monitoring, and a challenge after suspicious activity.
5. The server resolves the normalized username through a private mapping that is not exposed through the public Data API.
6. The selected, documented Supabase Auth flow authenticates the submitted password against the mapped identity.
7. The browser receives only the session material required by the supported Supabase client flow. It never receives the mapped email as a username-lookup result or internal lookup details.
8. The Next.js application establishes and refreshes sessions using the supported Supabase SSR pattern. Server-rendered routes independently verify authentication and authorization.

Unknown usernames and incorrect passwords must produce the same public error shape and broadly comparable response behaviour. Never log passwords, raw tokens, mapped emails, or full authentication request bodies.

## 3. Identity bridge — selected architecture

**Decision:** Use the existing `public.profiles` row as the username-to-auth-user lookup, but perform lookup only in a trusted Next.js server route using a server-only Supabase secret key. Do not create a second identity table unless implementation testing proves it is necessary.

1. Registration uses Supabase Auth email/password signup. The browser submits the user's email, password, and username as signup metadata.
2. The existing `auth.users` insert trigger is updated in a reviewed migration to normalize and persist the username into `public.profiles.username`. The database's case-insensitive unique index remains the final concurrency-safe uniqueness control.
3. Sign-in submits username and password to a Next.js Route Handler. The handler normalizes the username, looks up only the matching profile ID with a server-only admin client, and retrieves that Auth user's private email through the Supabase Admin API.
4. The handler then authenticates with the submitted password through a cookie-aware `@supabase/ssr` server client. The email remains server-side and is never included in the response.
5. The Route Handler returns only a generic success/failure response. Unknown usernames and incorrect passwords follow the same outward response path, including a dummy invalid-domain identity attempt when no username is found.
6. Authenticated server components and route handlers verify the session with the supported Supabase SSR APIs. The service-role/secret key is used only for the narrow server-side username lookup and is never exposed through a `NEXT_PUBLIC_` variable.

**Why this option:** The existing profile table already has a unique username constraint and a case-insensitive unique index, and its RLS policy restricts ordinary authenticated users to their own profile. This avoids introducing a redundant identity registry. The server-only lookup bypasses RLS only in the trusted route; the browser cannot query another user's profile.

**Username policy default:** 3–24 characters; ASCII letters, digits, and underscore only; case-insensitive; trim surrounding whitespace; store the normalized lowercase value. Reject reserved route/system names. This is a predictable initial policy and avoids Unicode confusable-character ambiguity. The current database allows 3–32 characters, so the migration must tighten the database check to match the application rule before signup is enabled.

**Session implementation:** Use `@supabase/ssr` cookie-based sessions for Next.js App Router. On Next.js 15.5.29, use `middleware.ts` (not Next.js 16's `proxy.ts`) for token refresh and session propagation. Use `getClaims()` for server-side authentication checks and verify authorization separately through RLS and ownership predicates.

**Dependencies:** Pin compatible versions of `@supabase/supabase-js` and `@supabase/ssr`, update `package-lock.json` through npm, and require CI to run `npm ci`, audit, typecheck, and build. Neither dependency is installed in the current branch yet.

**Not approved as a shortcut:** no synthetic permanent email addresses, no client-side username-to-email lookup, no custom JWT creation, no manual cookie serialization, and no public RPC that returns private identity data.

## 4. Signup, verification, recovery, and account lifecycle

- A verified private email is mandatory before a new account becomes an active, usable account.
- Email verification links/tokens must be one-time, expire, and avoid disclosing account existence.
- Signup reserves the normalized username atomically; concurrent attempts must not create duplicates.
- Username format, minimum/maximum length, reserved names, Unicode handling, and rename policy must be documented before schema design.
- Password reset uses the verified private email and must not reveal whether a username or email exists.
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
| Account takeover through recovery | Verified recovery email, one-time expiring tokens, re-authentication for sensitive changes |
| Session theft | HTTPS, secure HttpOnly cookies where applicable, short-lived access tokens, refresh-token rotation/revocation |
| CSRF | SameSite cookie policy and CSRF/origin checks for cookie-authenticated mutations |
| Open redirect | Allowlisted post-login return paths |
| Logging leakage | Redact passwords, tokens, private email, and request bodies |
| Privilege escalation | Server-side role checks; never trust client-supplied user IDs or metadata |
| Denial of service | Request size limits, rate limits, bounded lookup cost, abuse monitoring |

## 6. Required implementation tests

- Username matching is case-insensitive and follows the documented normalization rule.
- Concurrent signup attempts cannot reserve the same normalized username.
- New accounts cannot access authenticated application routes before email verification.
- Unknown username and wrong password return indistinguishable public errors.
- Anonymous clients cannot read or mutate username mappings.
- A user cannot authenticate as another user by changing request fields or metadata.
- Rate limits operate across IP and normalized identity dimensions.
- Verification and password reset do not disclose account existence.
- Session creation, refresh, logout, revocation, and account switching work in the actual Next.js App Router environment.
- Two-user tests prove profile, course, material, assessment, AI, task, and music data remain isolated.
- Logs and analytics contain no passwords, auth tokens, private email, or raw authentication payloads.

## 7. Remaining technical/product decisions

1. Which username character set and normalization policy should be supported? ASCII letters, digits, and underscore is the simplest predictable starting point.
2. Are username changes allowed after signup, and if so, how often?
3. Is MFA required for launch or scheduled as a later security milestone?
4. Which identity bridge is supported cleanly by the current Supabase Auth and Next.js SSR APIs?
5. What exact account lifecycle and retention rules apply to unverified registrations and deleted accounts?

## 8. Implementation gate

The verified private recovery-email requirement is approved. The identity bridge, username format, and session lifecycle still require technical verification before authentication code or production schema changes. Complete the Auth API/session spike in an isolated development context, select the identity bridge, and prepare automated enumeration, rate-limit, verification, session, and cross-user tests before implementation.
