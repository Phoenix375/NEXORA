# M1 Dashboard implementation log

**Status:** Dashboard UI scaffold and first authentication/data integration pass committed. Final acceptance requires environment configuration and end-to-end verification.  
**Branch:** `feat/dashboard-m1`  
**Scope:** Approved Dashboard only. My Courses and production deployment are excluded.

## Implemented
- Dashboard shell, approved visual direction, hero assets, navigation, responsive styling, deadline side panel and honest empty states.
- Username/password sign-in, signup with private email verification, username-based recovery request, sign-out, confirmation callback and password update endpoint.
- Server-side username-to-private-email resolution using Supabase Admin API. Email is not returned to browser code.
- HTTP-only, SameSite=Lax session cookies; Secure flag in production; refresh-token renewal.
- Middleware redirects unauthenticated Dashboard visits to sign-in.
- User-scoped Dashboard API for profile, courses, upcoming study tasks and assessment attempts. Queries use the user's access token so RLS remains in force.
- Authenticated global search endpoint for the user's course and study-material titles/descriptions.
- Username migration applied to the connected Supabase project after confirming the existing public tables were empty; username is now required and the signup trigger persists normalized usernames.
- Theme artwork and responsive UI retained.

## Verified database facts
- Connected Supabase project contains profiles, courses, study_tasks and assessment_attempts with RLS enabled.
- Current project reports zero rows across its public tables.
- Existing profile trigger did not store signup username metadata; the new migration adds this behavior and a 3–24 character normalized username constraint.

## Required before real account testing
- Configure NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and server-only SUPABASE_SECRET_KEY in the preview environment.
- Review and apply the new migration to a non-production environment first.
- Configure Supabase email confirmation and recovery templates to redirect to /auth/confirm; verify both hash-based redirects and token-hash templates.
- Test signup, verification, username collision, case-insensitive sign-in, recovery, session refresh and two-user RLS isolation.
- Run GitHub Actions npm ci, audit, typecheck and production build.
- Browser-test keyboard, responsive layouts, reduced motion and cross-device session behavior.

## Not included
- OpenAI Tutor, music playback provider, notifications, and persisted theme/audio preference controls.
- My Courses implementation, merge, or production deployment.
