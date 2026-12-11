# NEXORA Username Authentication — Verified Architecture

**Status:** Implemented on the Dashboard branch; requires preview environment configuration and end-to-end security verification.  
**Scope:** Authentication foundation for the approved Dashboard milestone.

## Approved product rules

- Users sign in with username + password, never with email.
- A private email is mandatory for signup verification and password recovery.
- The private email is not a public profile field and is never returned by username lookup.
- Usernames are case-insensitive and stored normalized.
- Sign-in and recovery responses do not disclose whether a username exists.

## Architecture implemented

Supabase Auth's password grant accepts email or phone, not username. NEXORA therefore resolves a username to the corresponding private Auth email on the server:

1. Browser posts username/password to a same-origin Next.js Route Handler.
2. The handler normalizes and validates the username, then uses the server-only Supabase secret key to query `profiles.id`.
3. The handler calls the Supabase Auth Admin API to retrieve the private email for that user ID. The email stays inside the server.
4. It calls the Supabase password token endpoint with the private email and submitted password.
5. Access and refresh tokens are stored only in HTTP-only cookies. The browser never receives the private email or raw session tokens.
6. Protected server routes validate the access token with Supabase Auth and refresh expired sessions using the refresh token.
7. Authenticated Dashboard queries use the user's access token against PostgREST, so RLS remains active for profile, courses, tasks, assessments, and search.

This implementation uses the Supabase Auth/PostgREST HTTP APIs directly rather than adding the Supabase JavaScript SDK. It is a deliberate dependency-free server adapter, not an `@supabase/ssr` client. Cookie security, refresh handling, and API error handling therefore remain NEXORA code and must be covered by the explicit tests below.

## Email verification and recovery: PKCE

Signup and password recovery use the Supabase Auth PKCE flow:

- Generate a cryptographically random verifier and SHA-256 challenge on the server.
- Keep the verifier in a short-lived HTTP-only cookie scoped to `/auth/callback`.
- Send the challenge with the Auth signup/recovery request.
- Supabase redirects to the Next.js callback with a one-time authorization code.
- The callback exchanges the code and verifier at the Auth PKCE token endpoint.
- The callback writes access/refresh cookies and clears the verifier cookie.
- Recovery redirects to the password update page after code exchange.

Enable email confirmations in Supabase Auth settings and allow the deployed callback URL (`/auth/callback`) in the Auth redirect URL allowlist. The default email templates should retain Supabase's confirmation URL so the configured redirect receives the PKCE authorization code.

## Username policy and database state

- 3–24 characters.
- ASCII letters, digits, and underscore only.
- Trim surrounding whitespace and store lowercase.
- Case-insensitive uniqueness.
- Username rename is excluded from v1.

The connected Supabase project had zero profile rows when the migration was applied. The migration `20261211150000_username_auth.sql` is now applied:
- `profiles.username` is NOT NULL.
- A database check enforces lowercase normalized `^[a-z0-9_]{3,24}$`.
- The existing case-insensitive unique index is retained.
- `handle_new_user()` validates and stores signup username metadata and creates the existing user-preferences row.

## Session and abuse controls

- Session cookies are HTTP-only, SameSite=Lax, path-wide, and Secure in production.
- Refresh cookies are rotated by Supabase and rewritten after successful refresh.
- Password sign-in uses a generic error for unknown usernames, wrong passwords, and unverified email.
- Recovery always returns the same public message whether the account exists or not.
- The browser never receives privileged keys or the private Auth email.
- Supabase Auth rate limits apply to Auth endpoints, but the custom username lookup also needs edge-level/IP-based throttling and monitoring before public launch.
- Add origin/CSRF verification to state-changing cookie-authenticated endpoints before production launch.
- Never log passwords, tokens, private email, or raw auth request bodies.

## Environment

Required:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` (server-only; never prefix with `NEXT_PUBLIC_`)

A safe `.env.example` is committed. Real values must be configured in the preview host, never committed.

## Required acceptance tests

1. Signup creates a normalized username and sends a verification email.
2. No unverified account can sign in.
3. Username matching is case-insensitive.
4. Concurrent duplicate username signup is rejected by the database unique index.
5. Unknown username and wrong password return the same public error.
6. Private email never appears in browser responses, client logs, or search results.
7. PKCE callback rejects missing, expired, or reused authorization codes.
8. Password recovery uses the verified private email and redirects to password update.
9. Session refresh, logout, and invalid refresh-token handling work.
10. Two-user RLS isolation is verified for every Dashboard query.
11. Add abuse throttling, CSRF/origin checks, accessibility, responsive, and cross-browser tests before launch.

## Scope guard

The username migration has been applied to the connected Supabase project. This does not authorize production deployment. No production Vercel deployment or merge has been made. My Courses remains outside the current authorization.
