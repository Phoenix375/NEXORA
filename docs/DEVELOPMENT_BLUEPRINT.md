# NEXORA Development Blueprint

**Status:** Draft for product approval  
**Date:** 2026-12-05  
**Repository:** https://github.com/Phoenix375/NEXORA  
**Supabase project:** `aqdaucnsyznmtlijswem` (eu-west-1)  
**Deployment:** Vercel previews and production; GitHub remains the source of truth.

This document defines the intended product, architecture, integrations, delivery sequence, and acceptance criteria. It is a planning artifact, not a claim that the application has already been implemented.

## 1. Product vision

NEXORA is a multi-course learning workspace that brings course organization, study materials, assessment, AI-assisted learning, study planning, progress review, and music into one coherent application.

Product principles:

- Functional correctness before visual novelty.
- Calm, polished, responsive and accessible interface.
- Modular architecture so new courses and capabilities can be added without rebuilding the platform.
- No fabricated progress, analytics, grades, playback status, or integration status.
- Clear loading, empty, error, and success states.
- User-owned data protected by server-side authorization and database policies.
- Preserve working behaviour during refinements; do not redesign blindly.

## 2. Product scope and module requirements

### 2.1 Authenticated application shell
- Public entry points: sign in and account creation; the authenticated dashboard is not a public landing page.
- Profile menu, account settings, theme selection, responsive navigation, and sign-out.
- Account recovery and password management where password authentication is enabled.
- Multiple-account support means users can sign out and switch accounts safely; do not silently merge accounts.
- **Username-only sign-in is the selected product decision.** Users enter a unique username and password. Email may be collected privately for account recovery/verification if enabled, but it is not presented as the sign-in identifier. The implementation must use a secure server-side username-to-auth-identity lookup; never expose an unrestricted username-to-email lookup endpoint. Normalize usernames consistently, enforce uniqueness case-insensitively, rate-limit attempts, avoid account-enumeration leaks, and document recovery when a user forgets their username.

### 2.2 Dashboard
- Personalized overview based on persisted data.
- Clear entry points into courses and learning activities.
- Show only metrics that can be calculated from real records; otherwise use useful empty states.
- Quick access to recent courses, upcoming tasks, and recent activity when data exists.

### 2.3 My Courses
- Create, edit, archive, and open courses.
- Course overview with topics, materials, assessment activity, and relevant tasks.
- Course-specific navigation and search/filtering.
- Course ownership enforced by RLS and server-side checks.

### 2.4 Study Materials
- Upload and organize supported files by course and topic.
- Search across titles, descriptions, and extracted text.
- Processing states: pending, processing, ready, failed; expose retry/error detail where appropriate.
- File access through private storage policies or short-lived signed URLs.
- Do not claim a file is searchable until extraction/indexing has completed.
- Define supported file types, size limits, extraction provider, and retention rules during technical design.

### 2.5 Study Calendar
- Calendar views and task management backed by NEXORA's own study-task records.
- Create, edit, complete, and reschedule study tasks.
- Google Calendar connection is optional and permission-based.
- **Selected scope: one-way export from NEXORA to Google Calendar.** NEXORA remains the source of truth. Users explicitly connect Google Calendar and choose which study tasks to export. Support create/update and a clear sync status; define how NEXORA-side edits/deletions are reflected in Google before implementation. Do not import Google Calendar events or implement two-way conflict resolution in the initial release.
- Store OAuth credentials only server-side; never expose refresh tokens to the browser.

### 2.6 Objective Test
- Settings for course/topic, difficulty, question count, and duration.
- Generate/select a question set and show a clear test overview before start.
- Support timed and untimed practice where configured.
- Persist attempts and responses; calculate objective marks deterministically against validated answer keys.
- Show results and explanations after submission according to assessment mode.

### 2.7 Theory Test
- Mirror the objective-test setup and overview flow where appropriate.
- Support structured written responses, mathematical workings, and multi-step answers.
- Use a rubric and transparent marking breakdown.
- AI marking is provisional assistance, not an unquestionable authority; show uncertainty and allow review/correction.
- Preserve submitted response snapshots so later question edits do not rewrite historical attempts.

### 2.8 Practice and AI Tutor
- Course-aware conversation and practice support.
- Explain concepts, generate practice questions, provide hints, and adapt difficulty using observed learner performance where sufficient data exists.
- Ground course-specific answers in the user's selected course materials when available; distinguish sourced explanations from general model knowledge.
- Provide controls to regenerate, request a simpler explanation, or ask for worked steps.
- Persist conversations and relevant metadata with user ownership.
- Add rate limits, token/cost controls, abuse protection, and clear AI availability/error states.

### 2.9 Review and Reports
- Separate overview, objective assessment report, and theory assessment report.
- Use actual submitted and marked attempts only.
- Report topic-level strengths and areas to revisit only when there is enough evidence.
- Export reports in useful formats; any AI export/import workflow must explain what is sent, what is returned, and require user confirmation.
- Do not imply that an imported AI report is verified until it has been validated and associated with the correct user/course/attempt.

### 2.10 Solutions and Explanations
- Central place to review worked solutions, answer explanations, and feedback.
- Link explanations to their source question, course, topic, and attempt where possible.
- Keep solution visibility consistent with the assessment's reveal policy.

### 2.11 Music Library
- Curated tracks, playlists, search, queue, shuffle, repeat, and persistent playback controls.
- Music must actually play through a validated, permitted provider or direct stream; metadata or a thumbnail alone is not playable media.
- Verify each source URL/provider behaviour, geographic availability, embed restrictions, attribution, and applicable terms before publishing.
- Clearly distinguish playable, unavailable, and unverified tracks.
- Do not proxy or redistribute copyrighted audio without rights.
- Keep playback resilient to failed sources and provide useful error/retry behaviour.
- Carry forward the desired Ghanaian music coverage and Victony inclusion as catalogue requirements, subject to source and playback verification.

### 2.12 Settings
- Profile, avatar, theme, sound effects, account security, connected services, privacy, and account deletion.
- Explain consequences before disconnecting integrations or deleting data.
- Use least-privilege OAuth scopes.

## 3. Architecture

### 3.1 System boundaries

- **Web client:** responsive application UI, navigation, forms, media controls, and client-side state.
- **Supabase Auth:** identity and sessions.
- **Supabase Postgres:** canonical application data with RLS.
- **Supabase Storage:** private course materials and user assets.
- **Supabase Edge Functions:** privileged server-side operations and external API calls.
- **OpenAI API:** AI inference accessed only through server-side functions.
- **PostHog:** privacy-conscious product analytics.
- **Google Calendar API:** optional calendar synchronization through a server-side OAuth flow.
- **Music providers:** playback/embedding according to provider-supported methods and terms.
- **GitHub:** code, migrations, documentation, review, and immutable change history.
- **Vercel:** preview deployments for milestones and approved production deployment.
- **Figma and Canva:** design collaboration and visual assets.
- **Context7:** development-time documentation lookup; not a deployed application dependency.

### 3.2 Recommended application approach

Use **Next.js + TypeScript** as the selected frontend framework, with the App Router unless repository inspection identifies a concrete incompatibility. Use a component-based UI, server/client component boundaries deliberately, and maintainable route groups. Confirm the package manager and compatible dependency versions during Phase 1; pin versions and commit the lockfile.

Keep domain logic out of presentation components. Organize by product domain (auth, courses, materials, assessments, AI, calendar, music, reports, settings) with shared UI primitives and typed service boundaries.

### 3.3 Data flow

1. The client authenticates with Supabase Auth.
2. The client reads/writes user-owned records through the Supabase client under RLS, or calls an Edge Function for privileged workflows.
3. Edge Functions validate the user/session, input schema, ownership, rate limits, and authorization before calling external services.
4. AI outputs are validated and stored with provenance/status; they do not become trusted question-bank content automatically.
5. Analytics events are minimized and sent to PostHog without raw private study content.
6. External integrations report explicit connection and synchronization states.

## 4. Existing infrastructure baseline (inspected 2026-12-05)

### GitHub
- Repository: `Phoenix375/NEXORA`.
- README exists on the default branch.
- GitHub read/write access was tested previously by committing the initial README.
- No application source tree has yet been verified in this audit.

### Supabase
- Project: `NEXORA`, ref `aqdaucnsyznmtlijswem`, region `eu-west-1`, status `ACTIVE_HEALTHY`.
- PostgreSQL 17.
- Existing migrations: `20261205193409_nexora_core_foundation` and `20261205193418_nexora_music_and_preferences_rls_fix`.
- Existing public tables (all reported with RLS enabled): profiles, courses, course_topics, study_materials, questions, assessment_attempts, assessment_responses, ai_conversations, ai_messages, study_tasks, music_tracks, music_playlists, music_playlist_tracks, music_sources, music_playback_events, user_preferences.
- The inspected tables reported zero rows at audit time.
- This is a schema inventory, not a complete security certification. Before app implementation, inspect every policy, constraint, trigger, storage bucket policy, function privilege, and Data API grant. Confirm ownership predicates and cross-table authorization, especially for nested course/topic/material/assessment relationships.
- Do not reuse the separate existing Phoenix-growth-os Supabase project.

### Known design gaps to resolve
- No Google Calendar token/connection model has been verified.
- No PostHog integration or event taxonomy has been configured.
- No OpenAI Edge Function has been deployed.
- No music provider playback has yet been verified end-to-end.
- No deployed application or frontend source has yet been verified in the repository.

## 5. Actual integrations vs development tools

### Runtime integrations

#### OpenAI API
- Access only from Supabase Edge Functions or another trusted server.
- Store the API key in Supabase secrets; never commit it or expose it in browser environment variables.
- Use a provider adapter so model/provider changes do not affect feature modules.
- Define task-specific model configuration, structured output schemas, timeout/retry rules, rate limits, budget ceilings, and logging that excludes sensitive content.
- Validate AI-generated questions, answer keys, rubrics, and explanations before marking them as reviewed/verified.
- Keep deterministic objective marking separate from AI-based theory marking.
- Treat AI grades as provisional until the product's review policy says otherwise.
- Provide user-facing disclosure when AI is used.

#### PostHog
- Integrate the browser SDK only after consent/privacy requirements are settled.
- Use a documented event taxonomy for key journeys: signup, course created/opened, material upload/search, assessment started/submitted, AI feature used, calendar sync, and playback outcome.
- Do not send passwords, access tokens, raw document contents, full chat transcripts, or raw theory answers.
- Configure retention, consent, identity handling, and opt-out behaviour.
- PostHog's ChatGPT connector/plugin, if separately enabled, is an operator convenience and is not the same as adding PostHog analytics to NEXORA.

#### Google Calendar
- Optional OAuth connection with least-privilege scopes.
- Initial proposal: NEXORA-to-Google one-way event creation/update; evaluate two-way sync separately.
- Protect refresh tokens server-side and implement disconnect/revoke handling.

#### Music providers
- Provider-specific playback adapters; do not assume Spotify/YouTube/direct URLs behave interchangeably.
- Validate terms, availability, autoplay restrictions, embeds, and rights before implementation.

### Development tools

#### Context7
- Used during implementation to retrieve current documentation for frameworks and libraries.
- Not bundled in the application, not a production dependency, and does not need a NEXORA runtime secret.
- It complements official vendor documentation; it does not replace testing.

#### Figma and Canva
- Figma is the design source for agreed screens/components where used.
- Canva is for brand assets and supporting visual material.
- Exported assets are reviewed and committed or otherwise versioned appropriately.

## 6. Security, privacy, and reliability requirements

- RLS enabled on every exposed table; policies must enforce actual row ownership and role permissions, not merely authenticated status.
- Validate ownership across related records to prevent IDOR/BOLA access.
- Never expose Supabase service-role/secret keys, OpenAI keys, OAuth client secrets, or refresh tokens to the browser.
- Use server-side validation, rate limits, request size limits, and abuse controls for AI and upload endpoints.
- Use private storage buckets and policies; signed URLs should be short-lived.
- Avoid trusting user-editable metadata for authorization.
- Review views for RLS bypass behaviour; use security-invoker views where appropriate.
- Pin dependencies, scan for vulnerabilities, and commit lockfiles.
- Provide privacy notice, consent controls where required, data export/deletion behaviour, and clear integration disconnect flows.
- Log operational metadata without storing unnecessary private content.
- Back up and test recovery procedures before production.

## 7. Delivery sequence and gates

### Phase 0 — Blueprint approval
Deliverables: approved product scope, user journeys, architecture decisions, integration boundaries, acceptance criteria, and unresolved-decision register.
Gate: user approves the blueprint before application implementation.

### Phase 1 — Repository and technical foundation
Deliverables: application scaffold, framework decision record, environment templates with placeholders only, lint/typecheck/test scripts, CI checks, local setup instructions, and Vercel preview pipeline.
Gate: clean install, build, tests, and preview deployment succeed.

### Phase 2 — Design system and application shell
Deliverables: responsive navigation, typography, spacing, colour tokens, light/dark themes, accessible primitives, authenticated shell, loading/empty/error patterns.
Gate: core shell reviewed at desktop and mobile sizes.

### Phase 3 — Auth, profile, courses, and materials
Deliverables: secure auth flows, profile settings, course CRUD, topics, file upload/processing, and global materials search.
Gate: ownership and RLS tests pass with at least two separate test users.

### Phase 4 — Assessments and learning records
Deliverables: objective and theory setup flows, attempt lifecycle, response persistence, deterministic objective marking, theory rubric workflow, explanations, and report foundations.
Gate: end-to-end tests cover start, save, submit, mark, review, and resume/abandon behaviour.

### Phase 5 — AI capabilities
Deliverables: provider adapter, secure Edge Functions, tutor, grounded material context, question generation, feedback, theory marking, cost/rate controls, and audit metadata.
Gate: prompt-injection, malformed-output, access-control, budget, and quality evaluations pass.

### Phase 6 — Calendar and music
Deliverables: study calendar, optional Google Calendar export, music catalogue, provider adapters, verified playback, queue/shuffle/repeat, and error recovery.
Gate: integration permission, disconnect, failure, and playback tests pass.

### Phase 7 — Reports, analytics, and polish
Deliverables: review/report screens, PostHog event instrumentation, privacy controls, accessibility/performance refinements, and product QA.
Gate: analytics payload review and regression suite pass.

### Phase 8 — Production readiness
Deliverables: production environment, secrets, domains, monitoring, backups, deployment checklist, rollback plan, and user acceptance test.
Gate: explicit production approval.

## 8. Testing and acceptance criteria

- Unit tests for domain rules, scoring, validation, and provider adapters.
- Integration tests for Supabase queries, RLS, storage, and Edge Functions.
- Cross-user authorization tests: user A cannot read or mutate user B's private records.
- End-to-end tests for critical journeys: sign up/sign in, create course, upload/search material, take both test types, use AI, manage tasks, and play a verified track.
- Responsive checks at common phone, tablet, and desktop sizes.
- Accessibility checks for keyboard navigation, focus visibility, labels, contrast, and screen-reader semantics.
- Performance checks for page load, search responsiveness, upload flow, and AI latency.
- Failure-path tests for expired sessions, offline/network failures, provider outages, rate limits, and invalid AI outputs.
- No release based solely on a successful build; critical user journeys must pass.

## 9. Environment and release management

- Separate local, preview/staging, and production environment variables and service credentials.
- GitHub is the source of truth; all meaningful changes are committed with reviewable messages.
- Vercel preview deployments are used at milestones; production deploys require approval.
- GitHub Pages is not the primary deployment target under the current decision.
- No secrets in Git, issue comments, logs, screenshots, or frontend bundles.
- Maintain rollback instructions and document database migration compatibility before each production release.

## 10. External service setup register

| Service | Purpose | Setup needed | Runtime? |
|---|---|---|---|
| OpenAI API | NEXORA AI features | API account, billing/limits, key stored as Supabase secret | Yes |
| PostHog | Product analytics | Workspace/project, region, project key, privacy/event policy | Yes |
| Context7 | Current developer documentation | Development-tool access | No |
| Google Calendar | Study task sync | OAuth app, scopes, redirect URLs, server-side token storage | Optional |
| Figma | Interface design | Connected workspace and approved design files | No |
| Canva | Brand/visual assets | Connected workspace and approved assets | No |
| Vercel | Preview/production hosting | Project linked to GitHub and environment configuration | Hosting |
| Supabase | Auth/data/storage/functions | Existing NEXORA project and audited configuration | Yes |

Never paste secrets into chat. Enter them only into the relevant provider's secure settings or Supabase secret manager when the corresponding implementation phase begins.

## 11. Finalized product and architecture decisions

The following decisions were confirmed by the product owner on 2026-12-05 and are no longer open questions:

1. **Frontend:** Next.js + TypeScript; App Router is the implementation default, subject to repository compatibility inspection.
2. **Authentication identifier:** username-only sign-in with password. Email can be used for private verification/recovery if configured, but not as the login identifier. The username lookup must be server-side, protected against enumeration and brute force, and must not reveal account email addresses.
3. **Calendar:** one-way export from NEXORA to Google Calendar. NEXORA remains the source of truth; no Google-to-NEXORA event import or two-way sync in the initial release.
4. **AI provider:** OpenAI first behind a provider abstraction, with model and cost ceilings defined before enabling broad generation.

The following remain implementation decisions to resolve during the relevant phase, without reopening the finalized choices above:

- Music sources: approve only providers and tracks whose playback method, regional availability, and terms have been validated.
- Analytics consent: determine and implement the appropriate consent/opt-out model for the intended user base before enabling PostHog tracking.
- Username recovery: decide the exact private recovery/verification flow and whether an email address is mandatory at registration.
- Calendar export lifecycle: define idempotency, update/delete behaviour, disconnect handling, and token revocation before enabling sync.

## 12. Immediate next actions

1. Inspect repository contents and the Supabase policies, storage buckets, functions, triggers, and grants in detail.
2. Record the Next.js technical decision and auth username mapping design.
3. Prepare and review the implementation backlog in `docs/IMPLEMENTATION_BACKLOG.md`.
4. Configure only the minimum development and preview infrastructure required for Phase 1.
5. Begin application scaffolding only after the user explicitly authorizes implementation.

**Implementation boundary:** this blueprint and backlog are planning artifacts. No frontend application code, Supabase schema changes, Edge Functions, OpenAI runtime calls, PostHog instrumentation, calendar OAuth flow, music playback implementation, or deployment has been started by this planning update.

**Current state:** planning and infrastructure foundation only. No frontend application, runtime OpenAI integration, PostHog instrumentation, Context7 deployment, or production deployment is claimed by this document.
