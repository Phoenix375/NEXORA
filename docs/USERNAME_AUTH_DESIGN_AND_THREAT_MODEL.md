# NEXORA Username Authentication — Verified Architecture

**Status:** Technical architecture selected; implementation is not yet complete.  
**Date:** 2026-12-11  
**Scope:** Authentication required by the approved Dashboard milestone. This document does not authorize production schema changes or deployment.

## 1. Approved product rules

- Users sign in with a username and password, never an email address.
- A verified private email is mandatory for registration, account verification, and password recovery.
- The email is never a public profile field and is never returned by username lookup.
- Username matching is case-insensitive.
- Authentication errors must not disclose whether a username exists.
- The browser must never query another user's identity mapping.

## 2. Verified technical architecture

**Selected identity bridge:** Next.js Route Handler + existing `public.profiles` table + Supabase Admin API, with Supabase SSR cookies for the actual session.

The Supabase Auth password endpoint accepts email or phone, not username. Therefore username resolution must happen on the trusted server:

1. Browser posts username and password to a same-origin Next.js sign-in Route Handler over HTTPS.
2. The handler validates and normalizes the username, then uses a server-only Supabase client created with the project's secret key to query only `profiles.id` for the normalized username.
3. The handler uses `auth.admin.getUserById` to obtain the user's private Auth email. This value remains inside the server process.
4. A separate cookie-aware `@supabase/ssr` server client, configured with the publishable key and Next.js Route Handler cookie adapter, calls `signInWithPassword({ email, password })`. The SSR client writes the session cookies to the HTTP response.
5. The response contains only a generic success or failure result. It never includes the private email or lookup details.
6. Protected Server Components and Route Handlers verify the session using the supported SSR APIs; database authorization remains enforced by RLS and ownership predicates.

The secret key must be server-only, never prefixed with `NEXT_PUBLIC_`, never returned to the browser, and never used as the user's session client. The publishable key is used by browser-safe and cookie-aware SSR clients.

**Why this architecture:** It keeps username-to-email resolution on the server, reuses the existing profile identity row, avoids a redundant identity table, and lets the SSR client establish the cookie session through the supported Supabase Auth password flow.

## 3. Database findings verified against the connected project

Project: `aqdaucnsyznmtlijswem`.

- `public.profiles` exists and has `id`, nullable `username`, `display_name`, avatar/profile fields, timezone, theme, sound preference, and timestamps.
- The table has RLS enabled. Existing user profile access is owner-scoped.
- Unique indexes exist on `username` and on `lower(btrim(username))` for non-null usernames. The latter provides case/outer-whitespace collision protection.
- The `on_auth_user_created` trigger invokes `public.handle_new_user()`.
- The current trigger creates a profile using display-name metadata and creates user preferences, but **does not populate `profiles.username`**.
- The current database username column is nullable. The application policy below therefore still needs a reviewed migration and corresponding tests before signup can be enabled.
- Supabase's current security issue check returned no warning-level security findings. This does not replace application-level authentication tests.

No production database schema was changed during this verification.

## 4. Username policy

Use this v1 rule consistently in the form, Route Handlers, and database constraint:

- 3–24 characters.
- ASCII letters, digits, and underscore only.
- Trim surrounding whitespace, then normalize to lowercase.
- Case-insensitive uniqueness.
- Reject reserved system/route names.
- Store the normalized lowercase value.

This policy avoids Unicode confusable-character ambiguity and is compatible with the existing case-insensitive unique index. The database currently allows nullable usernames and must be tightened in a reviewed migration before registration is enabled.

## 5. Signup, verification, and recovery

- Signup uses Supabase Auth email/password signup with the username included as validated signup metadata.
- A reviewed `handle_new_user` trigger migration must validate and normalize that metadata, create the profile username, and retain the existing profile/preferences creation behavior.
- The unique database index is the final concurrency-safe reservation control. Duplicate-username trigger failures must fail registration safely; they must not leave a usable account without a profile.
- New accounts remain unusable for protected application data until Supabase email confirmation is complete.
- Password reset uses the private verified email. Public responses must not reveal whether an account exists.
- Username rename is not part of the initial Dashboard milestone; treat usernames as immutable in v1 until a separate approved lifecycle design exists.
- Unverified-account cleanup and account deletion/retention require a separate lifecycle policy before launch.

## 6. Session and abuse controls

- Use `@supabase/ssr` cookie-based sessions and the PKCE-compatible SSR defaults.
- On this repository's Next.js 15.5.29 version, use `middleware.ts` for refresh/session propagation (do not copy Next.js 16's `proxy.ts` convention).
- Route Handler cookie writes must use the SSR cookie adapter; do not hand-serialize tokens or cookies.
- Use `getClaims()` for normal server-side JWT/session validation and separately enforce authorization through RLS. Use an auth-server lookup such as `getUser()` when immediate server-side revocation status is required.
- Apply request size limits, same-origin/CSRF checks for cookie-authenticated mutations, and layered throttling/monitoring for sign-in and signup. Supabase Auth's built-in rate limits are necessary but do not by themselves provide a complete per-username abuse policy.
- Return the same public error shape for unknown username and incorrect password. Do not log passwords, tokens, private emails, or raw request bodies.
- Add a dummy invalid-identity password attempt for unknown usernames only if timing tests show it is needed and its rate-limit implications are understood; do not assume it alone prevents enumeration.

## 7. Dependencies and environment

The branch currently has no Supabase client dependencies. Before coding:

- Pin compatible `@supabase/supabase-js` and `@supabase/ssr` versions and commit the regenerated lockfile.
- Required environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and a server-only `SUPABASE_SECRET_KEY`.
- Add a safe `.env.example` with placeholders only. Never commit real project keys.
- CI must run install from lockfile, dependency audit, typecheck, and production build.

The current Supabase documentation confirms the SSR cookie-client pattern and the need to keep the secret key server-side. The Supabase Auth password API accepts email or phone rather than username, which is why the server-side bridge is required.

## 8. Required implementation and verification gates

1. Install pinned dependencies and commit the lockfile.
2. Add browser/server/admin client factories with server-only boundaries.
3. Add sign-up, username sign-in, sign-out, verification callback, and password-recovery routes.
4. Add a reviewed migration that updates the profile trigger, validates username metadata, makes usernames non-null for new/active profiles as appropriate, and aligns database constraints with the 3–24 character policy.
5. Add middleware refresh and protected Dashboard server checks.
6. Connect Dashboard profile, tasks/deadlines, courses, and activity to real user-scoped data only where the existing schema supports it. Keep honest empty states when a user has no records. Do not create fake course/statistical content.
7. Test signup, email verification, duplicate/concurrent usernames, case-insensitive matching, unknown-user vs wrong-password responses, password reset, logout/session refresh, unverified-account access denial, and two-user RLS isolation.
8. Run Supabase security/performance issues after schema changes and rerun CI.

## 9. Scope guard

This work remains limited to the approved Dashboard and its authentication foundation. Do not implement My Courses, merge the branch, or deploy to production without explicit user approval. Do not apply a schema migration to the connected production project as part of this documentation/architecture step.
