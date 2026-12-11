# M1 Dashboard implementation log

**Status:** Dashboard UI, authentication foundation, and user-scoped data/search integration implemented in the feature branch. CI and live account acceptance are tracked separately below.  
**Branch:** `feat/dashboard-m1`  
**Scope:** Approved Dashboard only. My Courses, merge, and production deployment are excluded.

## Implemented
- Dashboard shell, approved visual direction, theme-specific hero assets, navigation, responsive styling, deadline side panel and honest empty states.
- Light / Dark / Auto theme selection with system preference support.
- Username/password sign-in, signup with private email verification, username-based recovery, sign-out, PKCE callback, and password update endpoint.
- Server-side username-to-private-email resolution using Supabase Auth Admin API. The private email is not returned to browser code.
- HTTP-only, SameSite=Lax session cookies; Secure flag in production; refresh-token renewal.
- Middleware redirects unauthenticated Dashboard visits to sign-in.
- User-scoped Dashboard API for profile, courses, upcoming study tasks and assessment attempts. Queries use the user's access token so RLS remains in force.
- Authenticated global search for the user's course and study-material records.
- Deadline, course, and activity lists use bounded internal scrolling rather than fabricating records.
- Username migration applied to the connected Supabase project after confirming there were no existing profile rows. Usernames are now required and the signup trigger persists normalized usernames.
- Safe environment-variable template committed as `.env.example`.

## Verified database facts
- Connected Supabase project contains profiles, courses, study_tasks and assessment_attempts with RLS enabled.
- Public tables contained zero rows at the time of integration, so no existing user records were altered.
- `profiles.username` is now NOT NULL and checked against normalized lowercase ASCII letters, digits and underscore, 3–24 characters.
- The existing case-insensitive unique index is retained.
- Supabase security and performance issue checks returned no warning-level findings after the migration.

## CI verification
- Earlier failures were caught and corrected during integration (route conflict, JSX rendering branches, search state initialization, and lint typing).
- The full workflow completed successfully on commit `21372938035db3ecef4a42f70d54f4d0c5127a2e`: `npm ci`, `npm audit --audit-level=moderate`, TypeScript typecheck, and Next.js production build.
- PKCE callback changes are in later commits and require their own final workflow run before acceptance.

## Required before real account testing
- Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and server-only `SUPABASE_SECRET_KEY` in the preview host.
- Enable Supabase Auth email confirmations and allow the exact preview callback URL ending in `/auth/callback`.
- Verify Supabase confirmation and recovery email templates preserve the PKCE authorization-code redirect.
- Test signup, verification, username collision, case-insensitive sign-in, recovery, session refresh, logout, and two-user RLS isolation.
- Add edge-level throttling for username lookup and origin/CSRF checks before public launch.
- Browser-test keyboard navigation, responsive layouts, reduced motion, and cross-browser session behavior.

## Not included
- OpenAI Tutor requests, music playback provider, notifications, and persisted account-level sound/theme preference synchronization.
- My Courses implementation, merge, or production deployment.

The GitHub repository currently has no linked Vercel project, and no preview or production deployment has been created.
