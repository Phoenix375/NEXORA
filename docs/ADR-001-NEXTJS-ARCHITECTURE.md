# ADR-001: NEXORA Web Application Architecture

**Status:** Accepted for implementation planning; not yet implemented  
**Date:** 2026-12-05  
**Decision owner:** NEXORA product owner

## Context

NEXORA is a multi-course learning workspace with authenticated course/material management, objective and theory assessments, AI tutoring/marking, study planning, reports and a music library. It needs a maintainable web architecture, secure session handling, server-side integrations, and a clear separation between UI and domain logic.

The product owner has already selected Next.js + TypeScript, with the App Router as the default unless repository inspection reveals a concrete incompatibility. The GitHub repository currently has no verified application source or package lockfile, so exact versions and package manager remain to be selected at scaffold time.

## Decision

Adopt **Next.js with TypeScript and the App Router**.

### Application structure

- Use route groups to separate public authentication screens from the protected application shell.
- Keep shared layouts and navigation in the app shell; protect authenticated route segments on the server.
- Use React Server Components for server-rendered data reads and page composition by default.
- Use Client Components only where interaction requires browser state: forms, assessment timers, rich response inputs, theme controls, media playback and interactive navigation.
- Use route handlers or Supabase Edge Functions for trusted server operations. External privileged calls (OpenAI, Google Calendar token exchange, username resolution) must not be made directly from browser code.
- Keep the domain logic in typed domain/service modules rather than embedding business rules in UI components.

### Suggested route map

- `/(public)/sign-in`
- `/(public)/sign-up`
- `/(app)/dashboard`
- `/(app)/courses`
- `/(app)/courses/[courseId]`
- `/(app)/calendar`
- `/(app)/objective-test`
- `/(app)/theory-test`
- `/(app)/practice`
- `/(app)/reports`
- `/(app)/solutions`
- `/(app)/materials`
- `/(app)/music`
- `/(app)/settings`

### Domain modules

- auth and identity
- profiles and preferences
- courses and topics
- study materials and search
- objective/theory assessments and attempts
- solutions and explanations
- AI tutor and question generation/marking
- calendar/tasks and Google Calendar export
- music catalogue, providers and playback
- reports and analytics

### Supabase integration

- Use Supabase Auth for identity and sessions.
- Use the supported Next.js server-side auth/session pattern with secure cookies and explicit server-side user verification.
- Use the publishable key only in browser-safe configuration; service-role/secret keys stay server-side.
- Treat RLS as a second line of defence, not a substitute for server authorization or same-owner relational constraints.
- Keep database access behind typed repositories/service functions. Privileged workflows go through Edge Functions or trusted route handlers.
- Pin Supabase packages and commit the lockfile once the package manager is selected.

### AI and external integrations

- OpenAI is called only from trusted server code, initially Supabase Edge Functions, behind a provider adapter.
- Google Calendar OAuth and refresh tokens remain server-side; export is one-way from NEXORA.
- PostHog receives minimized events only after privacy/consent decisions; no raw study materials, chat transcripts, theory answers, credentials or tokens.
- Music providers use separate adapters because playback, embed and regional rules differ.

### Quality and delivery

- Strict TypeScript.
- Lint, formatting, unit tests, integration tests and production build in CI.
- Test RLS and cross-user ownership with at least two test accounts.
- Preview deployments from GitHub through Vercel; production promotion requires explicit approval.
- Use accessible components, semantic markup, keyboard support and responsive layouts.
- Provide loading, empty, error and success states for every data-backed workflow.

## Consequences

### Positive
- One coherent framework for protected routes, server-rendered pages and interactive modules.
- Strong typing at UI/domain boundaries.
- Clear separation between user-facing client state and privileged server workflows.
- Good fit for GitHub-to-Vercel preview deployments.

### Trade-offs
- Server/client component boundaries need discipline.
- Supabase SSR cookie/session handling must follow current package documentation at implementation time.
- The username-only sign-in flow needs a trusted server-side identity resolution step; it cannot be implemented as a browser query against profiles.
- A framework decision does not itself secure database relationships; SEC-01 through SEC-05 in the M0 audit remain blockers.

## Deferred decisions

These are intentionally not guessed before the repository and design work:
- package manager (npm/pnpm/yarn/bun)
- exact dependency versions
- styling system and component library
- form/validation library
- test runner and browser E2E framework
- material extraction and full-text search implementation
- state management beyond local/server state
- hosting environment variable mapping

## Implementation gate

Do not scaffold until:
1. The repository's full tree/settings have been checked and existing work preserved.
2. The M0 Supabase security blockers have a reviewed remediation plan.
3. The information architecture and core user journeys are approved.
4. The product owner explicitly authorizes implementation.
