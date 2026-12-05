# NEXORA Information Architecture and Core User Journeys

**Status:** Discovery draft for review  
**Date:** 2026-12-05  
**Scope:** Product structure and navigation only; no UI implementation.

## 1. Product hierarchy

### Public experience
- Sign in
- Create account
- Recover account / recover username
- Privacy and terms

The dashboard is never shown as a public page.

### Authenticated application
1. **Dashboard** — current learning overview, next tasks and quick access; only real persisted information.
2. **My Courses** — course list, course detail, topics and course-specific activity.
3. **Study Calendar** — tasks, due dates, completion and rescheduling; optional one-way export to Google Calendar.
4. **Objective Test** — setup, question selection, timed/untimed attempt, deterministic marking and results.
5. **Theory Test** — setup, written answers/workings, submission and rubric-based marking.
6. **Practice & AI Tutor** — course-aware practice, hints, explanations and adaptive learning.
7. **Review & Reports** — overview, objective report, theory report, user-confirmed export/import.
8. **Solutions & Explanations** — worked solutions and feedback linked to questions and attempts.
9. **Study Materials** — upload, organize, process and globally search course materials.
10. **Music Library** — catalogue, playlists, queue and persistent playback controls.
11. **Settings** — profile, avatar, theme, sound, security, privacy and connected services.

## 2. Global application shell

### Desktop
- Persistent left navigation with clear active state.
- Top bar with page context/breadcrumb, global search entry point where relevant, and profile/account menu.
- Main content area with consistent max width and spacing.
- Persistent music mini-player only when playback is available/active; never display a false playing state.

### Mobile
- Compact top bar and accessible navigation drawer or bottom navigation for high-frequency destinations.
- Navigation must not obscure assessment controls or the music player.
- Search, profile and primary page actions remain reachable without horizontal scrolling.

### Global behaviours
- Route protection: unauthenticated users are sent to sign-in; authenticated users are routed to the app.
- Account switching signs out safely before another account is activated; accounts are never silently merged.
- Theme preference persists per user/device as designed.
- Loading, empty, error and success states are consistent.
- Dashboard/report metrics appear only when backed by real records.

## 3. Core journeys

### J-01 — New account
1. Visitor opens NEXORA and sees sign-in/create-account actions.
2. User creates an account with username and password; private email may be collected for recovery/verification if that policy is enabled.
3. Username is normalized and uniqueness is enforced server-side/database-side.
4. Account creation creates the profile and default preferences safely.
5. User is signed in and routed to an onboarding/dashboard state.
6. No fabricated course, activity or progress data is inserted.

### J-02 — Returning sign-in
1. User enters username and password.
2. Trusted server-side operation resolves username to the private Auth identity.
3. Authentication returns a normal Supabase session to the client.
4. Failed attempts return generic messages; rate limits and abuse controls apply.
5. Authenticated route loads only after server-side session verification.

### J-03 — Create and organize a course
1. User opens My Courses and creates a course.
2. User adds course metadata and topics.
3. User opens course detail to see its materials, questions, assessments and tasks.
4. All related records are constrained to the same owner at database level.
5. Archive/delete actions explain effects on dependent records.

### J-04 — Add and find study materials
1. User selects a course and optionally a topic.
2. User uploads a supported file or adds an allowed source link.
3. File is stored in a private bucket under the user's UUID folder.
4. Processing status moves through pending/processing/ready/failed.
5. Search indexes title, description and extracted text only after processing completes.
6. Global search results identify course/topic and open the correct material.
7. Failed processing provides a retry path and does not claim the material is searchable.

### J-05 — Objective assessment
1. User selects course/topic, difficulty, question count and duration.
2. System shows an overview of selected settings and question count before starting.
3. User starts the attempt; timer state is authoritative and recoverable.
4. Responses are saved against a snapshot of each question.
5. On submission, objective responses are marked deterministically using validated answer keys.
6. User sees score, review policy and explanations.
7. Attempt data contributes to reports only after the appropriate submission/marking state.

### J-06 — Theory assessment
1. User selects course/topic, difficulty, question count and duration.
2. User sees a test overview before starting.
3. User writes structured responses and mathematical workings.
4. Draft responses are saved; submission freezes a response snapshot.
5. Rubric-based marking is applied; AI assistance remains provisional and transparent.
6. User sees marks by criterion, feedback and any review status.
7. Corrections/re-marking are auditable and do not silently overwrite the original submission.

### J-07 — Practice and AI Tutor
1. User chooses a course/topic or asks a general study question.
2. Tutor uses relevant selected materials when available and identifies the basis of its response.
3. User can request hints, simpler explanations, worked steps or more practice.
4. Generated questions and answer keys remain drafts until validated.
5. Usage limits, errors and model/provider status are visible without exposing internal secrets.

### J-08 — Review reports
1. User opens Review & Reports.
2. Overview summarizes only supported submitted/marked attempts.
3. Objective and Theory sections provide distinct analysis.
4. Topic-level trends appear only when sample size is meaningful.
5. Export clearly previews the content leaving NEXORA and asks for confirmation.
6. Imported AI analysis is marked as unverified until validated and linked to the correct records.

### J-09 — Calendar management
1. User creates a task or assessment-related study task in NEXORA.
2. Task is visible in calendar and dashboard quick access.
3. User edits, completes or reschedules the task.
4. If connected, user explicitly exports selected tasks to Google Calendar.
5. NEXORA remains source of truth; sync state and errors are shown.
6. Google events are not imported into NEXORA in the initial release.

### J-10 — Music playback
1. User opens Music Library and filters/searches verified catalogue entries.
2. User selects a track and playback begins only if its provider source is verified and available.
3. Player exposes play/pause, next/previous, queue, shuffle and repeat according to provider capability.
4. Track failure is surfaced honestly with retry/skip behaviour.
5. Ghanaian music and Victony are catalogue goals subject to rights, source and playback verification.

### J-11 — Account and preferences
1. User opens Settings/profile menu.
2. User updates profile, avatar, theme and sound preferences.
3. Password/recovery settings are handled through secure auth flows.
4. Connected services show scope and connection state; disconnect revokes tokens where supported.
5. Account deletion requires confirmation and explains data/integration consequences.

## 4. Information architecture rules

- Course is the organizing parent for topics, materials, questions, attempts and related tasks.
- Every child record must be proven to belong to the same user as its parent; UI filters are not sufficient.
- Global Study Materials search is distinct from course-specific filtering.
- Objective and Theory remain separate entry points but share consistent setup, overview and attempt lifecycle patterns.
- Solutions are reachable from questions, reports and attempt review.
- Reports aggregate real assessment records; they do not generate synthetic performance.
- Music is a first-class module but must not compromise study workflows or autoplay unexpectedly.

## 5. Review decisions still needed

- Onboarding content and whether users can skip it.
- Whether email is mandatory for recovery or optional.
- Final mobile navigation pattern after wireframes.
- Exact dashboard Overview and Quick Access content when no data exists.
- Whether courses are personal-only initially or can later be shared.
- Material extraction/indexing provider and supported file formats.
- Calendar export handling for NEXORA-side task deletion and Google disconnect.
- Which music providers are approved after rights and playback tests.
