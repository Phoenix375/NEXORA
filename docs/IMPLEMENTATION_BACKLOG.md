# NEXORA Implementation Backlog

**Status:** Planning documented; database security remediation applied; application coding not started  
**Parent document:** [Development Blueprint](./DEVELOPMENT_BLUEPRINT.md)  
**Repository:** https://github.com/Phoenix375/NEXORA

This backlog translates the finalized blueprint into ordered, reviewable work. It is deliberately implementation-ready but does not authorize coding or database changes by itself.

## M0 discovery progress — 2026-12-05

**Milestone status: CLOSED FOR TRANSITION TO M1 (conditional; not production approval).** Discovery outputs and database-level remediation evidence are complete enough to begin product design. Real authenticated API/Storage tests, Data API Dashboard exposure verification, username identity implementation decisions and formal penetration testing remain explicit carry-forward gates before application integration or production. See Section 12 of the [M0 audit](./M0_DISCOVERY_AUDIT.md#12-m0-close-out-verification--2026-12-05).

The first read-only discovery pass has been completed and recorded in:
- [Repository and Supabase audit](./M0_DISCOVERY_AUDIT.md)
- [Next.js architecture decision](./ADR-001-NEXTJS-ARCHITECTURE.md)
- [Information architecture and core user journeys](./INFORMATION_ARCHITECTURE_AND_JOURNEYS.md)

**Progress (2026-12-05):** NEX-001 discovery inventory is complete for the visible default branch and accessible repository settings: only `main` exists, it is not protected, and no `.github/` workflow directory is present. External Vercel linkage and non-public settings remain unverified. NEX-002 database-level remediation and synthetic-user isolation checks are complete for the tested scope; real Auth/Data/Storage API sessions, Data API Dashboard exposure verification, DELETE-path API tests and formal penetration testing remain carry-forward gates. NEX-003 architecture ADR is documented. NEX-010 IA and journey map are a first draft to be reviewed in M1. NEX-030 username-auth threat model exists, but identity bridge and recovery policy remain open. Application code remains unstarted.


## Finalized decisions

- Frontend: Next.js + TypeScript; App Router default.
- Authentication: username-only sign-in with password. Email is private recovery/verification data if enabled, not a login identifier.
- Calendar: one-way export from NEXORA to Google Calendar; NEXORA remains the source of truth.
- AI: OpenAI first through a provider abstraction.
- Product analytics: PostHog runtime integration, subject to privacy/consent design.
- Source control: GitHub.
- Backend: existing dedicated NEXORA Supabase project `aqdaucnsyznmtlijswem`.
- Hosting: Vercel previews and approved production releases.

## Priority and status convention

- **P0** — required before the first usable release or before dependent work.
- **P1** — required for the complete initial product scope.
- **P2** — later enhancement after core workflows are stable.
- Each task must carry its actual status. Planning entries do not imply authorization; the two database remediation migrations recorded below are the separately authorized exception. Application implementation remains unstarted.

## Epic 0 — Discovery and technical audit

### NEX-001 — Inspect repository and establish baseline
- Priority: P0
- Dependencies: none
- Tasks:
  - Inventory all repository files, branches, settings relevant to build/deploy, and existing workflows.
  - Confirm whether the repo is truly documentation-only or contains hidden/branch-specific application assets.
  - Record baseline commit and default branch.
- Acceptance:
  - A repository inventory is committed.
  - No existing work is overwritten or discarded.
  - Framework scaffold is not created until the inventory is reviewed.

### NEX-002 — Supabase security and schema audit
- Status: Discovery and database remediation substantially complete; end-to-end API/session validation deferred to integration gates
- Migrations: `20261205211453_nexora_security_hardening`, `20261205211516_nexora_security_fk_indexes`
- Priority: P0
- Dependencies: none
- Tasks:
  - Inspect all RLS policies, grants, constraints, indexes, triggers, functions, views, and storage buckets/policies.
  - Trace ownership across courses, topics, materials, questions, attempts, responses, AI conversations, and music relationships.
  - Check cross-user access and IDOR/BOLA risks.
  - Verify auth profile creation and deletion lifecycle.
  - Review Data API exposure and function execute privileges.
- Acceptance:
  - Security findings are documented with severity and remediation.
  - Two-user isolation test plan exists.
  - No destructive migration is applied as part of the audit.

### NEX-003 — Next.js architecture decision record
- Priority: P0
- Dependencies: NEX-001
- Tasks:
  - Confirm Next.js + TypeScript compatibility with Vercel and Supabase.
  - Use App Router unless a documented blocker exists.
  - Select package manager, linting, formatting, test stack, styling approach, and component strategy.
  - Define route groups, domain modules, server/client boundaries, environment variable conventions, and error handling.
- Acceptance:
  - ADR is committed.
  - Decisions include rationale and trade-offs.
  - Dependency versions will be pinned and lockfile committed during scaffold.

## Epic 1 — UX and design system

### NEX-010 — Information architecture and navigation
- Priority: P0
- Dependencies: NEX-001
- Tasks:
  - Map primary navigation and module hierarchy.
  - Define desktop sidebar, mobile navigation, top profile area, breadcrumbs, and page-level actions.
  - Define authenticated and unauthenticated route behaviour.
- Acceptance:
  - Every planned module has a defined route and entry point.
  - Navigation remains usable at mobile and desktop breakpoints.

### NEX-011 — Figma design system and core screens
- Priority: P0
- Dependencies: NEX-010
- Tasks:
  - Define colour tokens, typography, spacing, radii, elevation, icon rules, and interaction states.
  - Design sign-in, dashboard, course list/detail, study materials, assessment setup, and assessment-taking screens.
  - Define light/dark themes, responsive behaviour, accessibility states, loading/empty/error patterns.
- Acceptance:
  - Design system and core screen flows are reviewed before implementation.
  - Designs use restrained visual hierarchy and do not invent statistics.

### NEX-012 — Canva brand assets
- Priority: P2
- Dependencies: NEX-011
- Tasks:
  - Create or refine logo/brand assets and optional illustration/cover assets.
  - Export optimized assets with documented usage.
- Acceptance:
  - Assets are approved and stored/versioned.
  - No decorative asset blocks core usability or harms performance.

## Epic 2 — Application foundation and delivery pipeline

### NEX-020 — Scaffold Next.js application
- Priority: P0
- Dependencies: NEX-001, NEX-003
- Tasks:
  - Create Next.js + TypeScript app using the selected package manager.
  - Configure App Router, strict TypeScript, lint, formatting, tests, and error boundaries.
  - Add environment example file containing names/placeholders only.
  - Add documented local development setup.
- Acceptance:
  - Clean install, typecheck, lint, test, and production build pass.
  - No secrets are committed.
  - Lockfile is committed.

### NEX-021 — GitHub CI and branch protections
- Priority: P0
- Dependencies: NEX-020
- Tasks:
  - Add CI checks for install, lint, typecheck, unit tests, and build.
  - Define branch/PR workflow and commit conventions.
  - Protect production-bound changes with review and passing checks where repository permissions allow.
- Acceptance:
  - Pull request checks run reproducibly.
  - Failed checks block promotion according to configured repository policy.

### NEX-022 — Vercel preview environment
- Priority: P0
- Dependencies: NEX-020, NEX-021
- Tasks:
  - Link Vercel project to GitHub repository.
  - Configure isolated preview and production environment variables.
  - Configure preview deployment per branch/PR.
  - Document rollback and promotion procedure.
- Acceptance:
  - Preview URL builds from GitHub commit.
  - Production deployment requires explicit approval.
  - No production secrets are exposed to preview builds unintentionally.

## Epic 3 — Authentication and user profile

### NEX-030 — Username identity design
- Status: Design spike documented; case-insensitive trimmed uniqueness index applied; identity bridge, required username, and recovery policy still open
- Reference: [Username authentication design and threat model](./USERNAME_AUTH_DESIGN_AND_THREAT_MODEL.md)
- Priority: P0
- Dependencies: NEX-002, NEX-020
- Tasks:
  - Design normalized username rules and case-insensitive uniqueness.
  - Decide private mapping between username and Supabase Auth identity.
  - Choose safe implementation: server-side Edge Function or trusted server route; never expose a public unrestricted username-to-email lookup.
  - Define signup, login, password reset, username recovery, email verification (if used), lockout/rate limit and account enumeration protections.
  - Decide whether email is mandatory for recovery.
- Acceptance:
  - Threat model and sequence diagrams are reviewed.
  - Username uniqueness and normalization rules are testable.
  - Invalid login responses do not reveal whether a username exists.
  - No username-to-email mapping is readable by anonymous clients.

### NEX-031 — Sign-up, sign-in, session and sign-out
- Priority: P0
- Dependencies: NEX-030
- Tasks:
  - Implement username + password registration and login UX.
  - Securely create/resolve Auth identity server-side.
  - Implement session persistence, expiry, sign-out and account switching.
  - Add rate limits and abuse monitoring.
- Acceptance:
  - New user can register and sign in with username/password.
  - Existing user can sign in without entering email as identifier.
  - Expired/invalid sessions are handled safely.
  - Cross-user data isolation passes.

### NEX-032 — Profile and account settings
- Priority: P1
- Dependencies: NEX-031
- Tasks:
  - Profile details, avatar upload, theme, sound preferences.
  - Password change and account recovery UX.
  - Account deletion confirmation and data lifecycle.
- Acceptance:
  - Profile edits persist to the correct account.
  - Avatar storage is private or appropriately scoped.
  - Account deletion process handles owned data and integration revocation consistently.

## Epic 4 — Courses and study materials

### NEX-040 — Course and topic management
- Priority: P0
- Dependencies: NEX-031, NEX-002
- Tasks:
  - Course create/edit/archive/delete flows.
  - Topic management and course overview.
  - Empty, loading, validation and error states.
- Acceptance:
  - Users can only access and mutate their own courses/topics.
  - Course/topic relationships remain consistent.

### NEX-041 — Study material upload and processing
- Priority: P0
- Dependencies: NEX-040, NEX-002
- Tasks:
  - Define allowed file types, size limits, storage lifecycle and retention.
  - Configure private Supabase Storage bucket and RLS policies.
  - Implement upload, metadata, processing status, retry and failure display.
  - Select and integrate text extraction strategy after format requirements are approved.
- Acceptance:
  - Unauthorized users cannot read another user's files.
  - Processing status accurately reflects the extraction pipeline.
  - Failed files are not represented as searchable/ready.

### NEX-042 — Global study materials search
- Priority: P1
- Dependencies: NEX-041
- Tasks:
  - Search material title, description, course/topic and extracted text.
  - Add filters and useful empty/no-results states.
  - Optimize query/index strategy after data volume assumptions are documented.
- Acceptance:
  - Search returns only records the user is authorized to see.
  - Results link to the correct course/material.
  - Search does not claim to index content that has not finished processing.

## Epic 5 — Assessment engine and learning records

### NEX-050 — Objective assessment workflow
- Priority: P0
- Dependencies: NEX-040
- Tasks:
  - Settings centre for course/topic, difficulty, question count and time.
  - Test overview and start confirmation.
  - Question navigation, answer persistence, timer and submit flow.
  - Deterministic scoring using validated answer keys.
- Acceptance:
  - Start/save/submit/results lifecycle works end-to-end.
  - Timer and answer state behave correctly across refresh/session recovery according to product rules.
  - Objective score is reproducible and not AI-dependent.

### NEX-051 — Theory assessment workflow
- Priority: P0
- Dependencies: NEX-050
- Tasks:
  - Reuse assessment setup pattern.
  - Support written responses, equations/workings and multi-step answer entry.
  - Persist response snapshots and marks.
  - Add rubric-based marking workflow and review states.
- Acceptance:
  - Responses and mathematical workings persist correctly.
  - Historical submissions remain unchanged when question bank content is edited.
  - Mark breakdown is visible and explainable.

### NEX-052 — Solutions and explanations
- Priority: P1
- Dependencies: NEX-050, NEX-051
- Tasks:
  - Link explanations to question, course, topic and attempt.
  - Respect assessment reveal rules.
  - Support worked steps and feedback.
- Acceptance:
  - Explanation provenance and visibility are correct.
  - No answer is revealed prematurely.

### NEX-053 — Review and reports
- Priority: P1
- Dependencies: NEX-050, NEX-051, NEX-052
- Tasks:
  - Overview, objective report and theory report.
  - Calculate summaries from persisted, submitted/marked attempts.
  - Topic-level trends only where sample size is adequate.
  - Export and AI report handoff with user confirmation.
- Acceptance:
  - Reports reconcile with source attempts and scores.
  - Empty states appear when there is insufficient evidence.
  - Export/import identifies source and verification status.

## Epic 6 — AI capabilities

### NEX-060 — OpenAI provider adapter and secure runtime
- Priority: P0 before AI features
- Dependencies: NEX-020, NEX-002
- Tasks:
  - Set OpenAI API key as Supabase Edge Function secret.
  - Create provider adapter and task-specific interfaces.
  - Define model configuration, structured outputs, timeouts, retries, token/cost ceilings and rate limits.
  - Validate authenticated user and resource ownership before inference.
  - Add safe operational logging without sensitive prompt/response content.
- Acceptance:
  - No OpenAI secret exists in browser bundles or Git.
  - Unauthorized requests are rejected.
  - Usage and failures are observable without logging private study content.
  - Provider can be replaced without rewriting domain modules.

### NEX-061 — AI Tutor grounded in course materials
- Priority: P1
- Dependencies: NEX-041, NEX-060
- Tasks:
  - Retrieve only materials authorized for the current user/course.
  - Provide citations/references to source materials when available.
  - Distinguish grounded source answers from general model knowledge.
  - Persist conversation and feedback.
- Acceptance:
  - Cross-user material leakage tests pass.
  - Responses identify supporting materials or disclose when no course source was used.
  - User can request hints, simpler explanations and worked steps.

### NEX-062 — AI question generation and validation
- Priority: P1
- Dependencies: NEX-050, NEX-051, NEX-060
- Tasks:
  - Generate objective and theory questions using course/topic context.
  - Validate schema, answer key, rubric, marks and explanation.
  - Store generated content as draft pending review.
- Acceptance:
  - Invalid/incomplete output is rejected or sent for regeneration.
  - Generated questions are never auto-labelled verified.
  - Provenance and model metadata are recorded safely.

### NEX-063 — AI theory marking and feedback
- Priority: P1
- Dependencies: NEX-051, NEX-060
- Tasks:
  - Apply explicit rubric to written response and workings.
  - Return provisional marks, reasoning, criterion breakdown and uncertainty.
  - Allow human review/correction and persist final mark separately from AI suggestion.
- Acceptance:
  - AI suggestion and final approved mark are distinguishable.
  - Missing or malformed rubric results in safe failure, not fabricated grading.
  - Marking quality is evaluated against a reviewed test set.

## Epic 7 — Calendar and external integrations

### NEX-070 — Internal study calendar and task management
- Priority: P1
- Dependencies: NEX-031
- Tasks:
  - Calendar views and task CRUD.
  - Course association, due dates, completion and rescheduling.
  - Time zone handling using user profile preference.
- Acceptance:
  - Task changes persist and render correctly across calendar views.
  - Time zones and daylight changes are handled consistently.

### NEX-071 — Google Calendar one-way export
- Priority: P1
- Dependencies: NEX-070
- Tasks:
  - Create OAuth consent and callback flow with least-privilege scopes.
  - Store access/refresh tokens server-side.
  - Export selected NEXORA tasks to Google Calendar.
  - Maintain mapping between NEXORA task and external event for idempotent updates.
  - Define NEXORA-side edit/delete and disconnect/revoke behaviour.
- Acceptance:
  - No Google event is imported into NEXORA.
  - Repeated export does not create duplicates.
  - Sync state and errors are visible.
  - Disconnect/revoke removes or invalidates stored credentials safely.

### NEX-072 — PostHog product analytics
- Priority: P1
- Dependencies: NEX-020, NEX-031
- Tasks:
  - Create event taxonomy and privacy/consent policy.
  - Integrate client SDK with appropriate consent/opt-out.
  - Track coarse product events and funnels.
  - Exclude credentials, document contents, chat transcripts and raw assessment answers.
- Acceptance:
  - Event payloads pass a privacy review.
  - User identity is handled consistently across sign-in/out.
  - Tracking respects consent/opt-out.
  - No sensitive content is sent as event properties.


## Epic 8 — Music library and playback

### NEX-080 — Music source and rights validation
- Priority: P0 before publishing music
- Dependencies: NEX-002
- Tasks:
  - Audit existing music schema and source records.
  - Evaluate provider playback/embedding rules, geographic availability and attribution.
  - Validate each source and catalogue item; retain Ghanaian music coverage and Victony as catalogue goals.
- Acceptance:
  - Each published track has a validated playback method and source state.
  - Unavailable/unverified tracks are not shown as playable.

### NEX-081 — Music player and playlist experience
- Priority: P1
- Dependencies: NEX-080
- Tasks:
  - Library browsing/search, playlists, queue, shuffle, repeat and persistent player.
  - Provider adapters and playback failure recovery.
  - Record minimal playback outcome events.
- Acceptance:
  - A user can play, pause, skip, shuffle and repeat supported tracks.
  - Failed sources show accurate status and recovery options.
  - Playback is not simulated with metadata-only records.

## Epic 9 — Quality, release and operations

### NEX-090 — Automated test strategy
- Priority: P0
- Dependencies: NEX-020
- Tasks:
  - Unit, integration and end-to-end test suites.
  - RLS cross-user tests.
  - Accessibility, responsive, performance and failure-path checks.
- Acceptance:
  - Critical journeys have repeatable automated coverage.
  - Release gates fail on critical regressions.

### NEX-091 — Production readiness and rollback
- Priority: P0 before production
- Dependencies: all P0/P1 release epics
- Tasks:
  - Production secrets, domain, monitoring, backup and recovery.
  - Database migration compatibility and rollback strategy.
  - User acceptance testing and release checklist.
- Acceptance:
  - Explicit release sign-off exists.
  - Rollback procedure has been rehearsed.
  - No unresolved critical security or data integrity issues.

## Suggested milestone order

1. **M0 — Discovery:** NEX-001 to NEX-003, plus security audit and unresolved-risk register.
2. **M1 — Product design:** NEX-010 to NEX-012; approve key flows before UI implementation.
3. **M2 — Technical foundation:** NEX-020 to NEX-022; deploy a minimal preview shell.
4. **M3 — Secure core:** NEX-030 to NEX-042; auth, profiles, courses and materials.
5. **M4 — Learning engine:** NEX-050 to NEX-053; assessments, explanations and reports.
6. **M5 — AI:** NEX-060 to NEX-063; controlled rollout after evaluation.
7. **M6 — Calendar, analytics and music:** NEX-070 to NEX-081.
8. **M7 — Release readiness:** NEX-090 to NEX-091.

## First execution batch (still awaiting implementation authorization)

The first work batch should be limited to:
1. NEX-001 repository inventory.
2. NEX-002 Supabase security/schema audit.
3. NEX-003 Next.js architecture decision record.
4. NEX-030 username authentication design spike (design only; no auth schema changes).
5. NEX-010 navigation and user journey map.

Deliver these as reviewable documentation and recommendations. Do not scaffold the app, change Supabase, create secrets, connect production integrations, or deploy until separately authorized.

## Explicit non-goals for the planning stage

- No frontend/application code.
- No schema migration or database mutation.
- No OpenAI or PostHog runtime configuration.
- No OAuth credential storage.
- No music catalogue insertion or playback changes.
- No Vercel deployment or production release.


## Security remediation checkpoint — 2026-12-05

NEX-002 is **partially complete**. The public SECURITY DEFINER RPC exposure and excessive anon/authenticated table grants have been remediated. Same-owner composite foreign keys and music track visibility guards are installed. Security and health advisors return zero lints; the performance advisor returns zero unindexed foreign-key findings. Focused rollback-only synthetic-user tests passed.

Remaining NEX-002 work: real authenticated Storage API tests (including upload upsert), end-to-end Auth/session and CRUD checks, DELETE-path API checks, formal penetration testing, and continued grant audits due to the platform-managed `supabase_admin` default-privilege limitation. Database-level synthetic-user tests now pass for read and bidirectional UPDATE isolation across all 16 public tables, cross-owner relationship inserts, and private music-track references. See [M0 Discovery Audit](./M0_DISCOVERY_AUDIT.md#11-cross-user-isolation-verification--2026-12-05).

The final live snapshot confirms four migrations, RLS on all 16 public application tables, no anon table grants, no client execution of the public Auth trigger function, private owner-scoped Storage policies, and no current security/health/unindexed-FK advisor findings. Twenty unused-index notices remain informational. M0 is closed for transition to M1 only; this is not production approval. Before the first app integration, verify Data API enablement/exposed tables in the Dashboard and run real Auth, Data API, Storage and DELETE-path tests. The connected tools did not provide real authenticated end-user sessions or a Storage upload client, so these tests were not claimed as passed. See [M0 close-out](./M0_DISCOVERY_AUDIT.md#12-m0-close-out-verification--2026-12-05).

The exact applied SQL is versioned in:
- `supabase/migrations/20261205211453_nexora_security_hardening.sql`
- `supabase/migrations/20261205211516_nexora_security_fk_indexes.sql`

**No application scaffold, frontend code, Edge Function, secret, OAuth integration, or deployment has been created.**
