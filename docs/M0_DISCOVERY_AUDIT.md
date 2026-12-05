# NEXORA M0 — Repository and Supabase Discovery Audit

**Audit date:** 2026-12-05  
**Scope:** Read-only discovery; no application code, schema, policy, secret, integration, or deployment changes.  
**Repository:** https://github.com/Phoenix375/NEXORA  
**Supabase project:** `aqdaucnsyznmtlijswem` (NEXORA, eu-west-1)

## Executive summary

The dedicated NEXORA Supabase project is active and contains a useful initial schema foundation. The GitHub default branch is `main`; the repository API reports size 0 and GitHub code searches for `package.json`, `next.config`, and workflow paths returned no indexed matches. The repository therefore appears documentation-only at this point, but a complete recursive tree listing was not available through the connected GitHub actions during this audit. Do not treat absence from code search as proof that no files exist on every ref.

The database is **not yet approved as implementation-ready**. Supabase's security linter identified a callable public SECURITY DEFINER function. SQL inspection also found broad table grants, and schema relationships need stronger same-owner integrity. These should be remediated and verified before exposing the database to a client application.

## 1. GitHub inventory

- Repository: `Phoenix375/NEXORA`
- Visibility: public
- Default branch: `main`
- Branch search returned `main` only.
- Repository metadata reported size 0.
- README, development blueprint and implementation backlog are present on `main`.
- Code searches for `package.json`, `next.config` and workflow paths returned no indexed matches.
- No Next.js application source, package manager, lockfile, CI workflow or deployment workflow was verified.
- GitHub connector reports repository permissions including push/admin in its repository metadata; this is not a claim that every repository setting has been inspected.

**Conclusion:** Treat the repository as planning/documentation-first. Before scaffolding, obtain a complete recursive tree inventory and inspect repository Actions, rulesets/branch protection, environments, and Vercel linkage. Preserve any existing assets if discovered.

## 2. Supabase project baseline

- Project: `NEXORA`
- Ref: `aqdaucnsyznmtlijswem`
- Region: `eu-west-1`
- Status: `ACTIVE_HEALTHY`
- PostgreSQL: 17.12
- Migrations:
  - `20261205193409_nexora_core_foundation`
  - `20261205193418_nexora_music_and_preferences_rls_fix`
- Public tables reported with RLS enabled; inspected tables reported zero rows at audit time.
- No Edge Functions are deployed.
- Two private Storage buckets exist:
  - `nexora-avatars`: 5 MiB limit; JPEG, PNG, WebP.
  - `nexora-materials`: 50 MiB limit; PDF, DOC, DOCX, plain text, PNG, JPEG.
- Both buckets have owner-folder policies for authenticated users covering read/insert/update/delete.
- No public views were returned by the initial catalog query.
- Eight timestamp-update triggers were found across profiles, courses, materials, questions, assessment responses, AI conversations, study tasks and music playlists.

## 3. Security findings

### SEC-01 — Publicly executable SECURITY DEFINER function
**Severity: High / must fix before public application access**

Supabase security checks report that `public.handle_new_user()` is executable by `anon` and `authenticated`. It is a SECURITY DEFINER trigger function that creates profile and preference rows. Its function ACL includes PUBLIC/anon/authenticated execution. The Supabase linter reports both anonymous and authenticated execution warnings and identifies the function as callable through the Data API RPC route.

**Required remediation:** Revoke direct execution from PUBLIC, anon and authenticated; retain only the trigger's required execution path. Keep it in a non-exposed schema if appropriate. Review its trigger binding and ownership, then run Supabase security advisors and verify the RPC is no longer callable. Do not change the function's security mode casually: the trigger may legitimately need elevated rights to create a profile row.

### SEC-02 — Broad grants to anon and authenticated
**Severity: High / must fix before public application access**

Catalog inspection shows `anon` and `authenticated` have broad privileges on all 16 public tables, including DELETE, INSERT, SELECT, UPDATE, TRIGGER, REFERENCES and TRUNCATE. RLS controls row-level operations but does not protect against TRUNCATE. Anonymous roles currently have no matching policies on most user-owned tables, but broad grants are still unnecessary exposure and make future policy mistakes more dangerous.

**Required remediation:** Revoke unnecessary privileges from `anon` across user-owned tables; grant only the minimum operations required to `authenticated`. Explicitly remove TRUNCATE, TRIGGER and REFERENCES from client roles unless a reviewed use case requires them. Preserve only deliberate public catalogue read access, if required, with a narrowly scoped policy. Verify Data API access and RLS after changes.

### SEC-03 — Cross-owner relationship integrity is not enforced by foreign keys
**Severity: High / must fix before multi-user use**

RLS policies generally scope rows by their own `user_id`, but several foreign keys reference only a parent row ID. Examples include topics→courses, materials→courses/topics, questions→courses/topics/materials, responses→attempts/questions, AI messages→conversations, and music sources/playlists→tracks. A valid foreign key proves that the parent exists; it does not prove that the parent and child have the same owner. A user could potentially create an owned child row that points at another user's parent if they obtain its identifier.

**Required remediation:** Add database-enforced same-owner relationship integrity (for example composite unique keys and composite foreign keys that include owner IDs, or carefully designed transactional server-side operations with equivalent guarantees). Audit all child relationships, including playlist membership and AI messages. Test with two separate users attempting cross-owner inserts, updates and reads. Do not rely on UI filtering.

### SEC-04 — Username field does not yet meet finalized login requirements
**Severity: High / blocks username-auth implementation**

`profiles.username` is nullable, has a simple case-sensitive UNIQUE constraint and a 3–32 character length check. This does not enforce normalized, case-insensitive uniqueness and does not ensure every account has a username. The current profile creation trigger does not populate username.

**Required remediation:** Design a private username-to-auth-identity mapping and normalized username policy. Require usernames at the appropriate signup stage, enforce case-insensitive uniqueness at the database layer, and prevent anonymous clients from reading the mapping. Login resolution must be server-side, rate-limited, and return generic failure messages that do not disclose whether a username exists. Keep email private for recovery/verification only.

### SEC-05 — Authenticated child rows can disagree with parent ownership
**Severity: High / overlaps SEC-03**

Several tables have an independent `user_id` plus a foreign key to a parent record. RLS policies check the child's `user_id` but do not visibly verify the parent row's owner in the policy predicate. This includes assessment responses and attempts, messages and conversations, and topic/material/question relationships. This is a concrete authorization and integrity review item, not proof that an exploit has been executed.

**Required remediation:** Implement same-owner constraints and explicit ownership checks in privileged operations; test cross-user IDOR/BOLA cases.

## 4. Storage and schema observations

- Storage buckets are private (`public=false`).
- Object policies constrain the first folder segment to the authenticated user's UUID.
- Upload replacement/upsert behaviour should be verified because Storage upsert requires INSERT + SELECT + UPDATE.
- Materials bucket allows common document/image formats but not spreadsheets or PowerPoint yet; confirm product requirements before expanding MIME types.
- Course/topic/material/question/attempt/response tables contain useful initial structure, including question verification status, objective/theory type, difficulty, answer keys, rubrics, response snapshots and AI marking metadata.
- `profiles.username` is nullable and case-sensitive unique as described above.
- Course/topic ownership and all foreign-key relationships need same-owner validation.
- The audit has not yet exercised real authenticated user sessions or run two-user adversarial tests.

## 5. Supabase advisor results

### Security
- Two warnings, both for `public.handle_new_user()` being executable as SECURITY DEFINER by anonymous and authenticated roles.
- No claim of a clean security certification is made.

### Performance
- 17 unindexed foreign-key findings were reported.
- 11 indexes were reported unused at audit time. Since the database is empty/new, unused-index findings are expected to be provisional; do not delete them without workload evidence.
- Prioritize indexes based on actual query patterns and foreign-key delete/update behaviour during implementation.

### Health
- No health lints were returned in the current check.

## 6. Required remediation sequence

1. Review and tighten public function execution privileges.
2. Review and narrow table grants, especially TRUNCATE/TRIGGER/REFERENCES and anon access.
3. Design and implement same-owner relationship integrity for every child/parent relation.
4. Finalize normalized username storage and secure server-side login resolution.
5. Run Supabase security advisors again and record the results.
6. Run two-user RLS/IDOR tests for courses, topics, materials, questions, attempts, responses, AI conversations/messages, tasks and music.
7. Verify private Storage access and upsert semantics.
8. Only then approve the Supabase foundation for application integration.

**At the time of the initial audit, no remediation had been applied.**

## 7. Limitations and open checks

- Full recursive GitHub tree and repository settings were not available from the connected GitHub actions used in this pass.
- Data API exposed-schema configuration was not independently confirmed.
- No test users were created; no adversarial user-session tests were run.
- No Edge Functions exist yet, so runtime AI/calendar/auth flows cannot be reviewed.
- Google Calendar OAuth, PostHog, OpenAI runtime and music playback remain unconfigured/unverified.
- This is a read-only discovery audit, not a penetration test or formal security certification.


## 8. Follow-up verification — 2026-12-05 21:10 UTC

A second read-only pass was completed against the live project and default GitHub branch.

### Repository tree and settings
- The complete visible root listing on `main` contains `README.md` and `docs/`.
- The visible `docs/` listing contains the blueprint, backlog, architecture ADR, information architecture, this audit, and username-auth design/threat model.
- A `.github/` directory lookup returned 404; no GitHub Actions workflow files were visible.
- Branch listing returned only `main`; GitHub reports the branch as **not protected**.
- Repository metadata reports `has_pages=false`, `has_pull_requests=true`, and public visibility.
- This strengthens the conclusion that the current default branch is documentation-only. It does not inspect private settings or external Vercel project configuration.

### Confirmed security verification
- A fresh Supabase security-advisor run still reports two warnings for `public.handle_new_user()`: executable by `anon` and `authenticated` while SECURITY DEFINER.
- A direct read-only privilege query confirms `EXECUTE` is granted to `PUBLIC`, `anon`, and `authenticated` for that function.
- Direct table-grant inspection confirms both `anon` and `authenticated` have broad privileges across public tables, including `TRUNCATE`, `TRIGGER`, and `REFERENCES`. This is not a theoretical inference from the RLS policies.
- The RLS policy review shows owner predicates on most user-owned rows, but child policies commonly validate only the child's `user_id`; they do not consistently prove that referenced parent records share the same owner. Playlist membership checks playlist ownership but the track relationship still needs an explicit public/private ownership rule.
- Storage object policies for both private buckets constrain the first path segment to `auth.uid()` for read/insert/update/delete. Actual two-user upload/download and upsert tests remain outstanding.
- The fresh performance advisor reports 17 unindexed foreign keys and 11 unused indexes. Because the project is new and tables were empty at inspection, treat unused-index notices as provisional; prioritize indexes against real query paths.
- The health advisor returned no lints in this run.

### Username authentication design
- The repository already contains `docs/USERNAME_AUTH_DESIGN_AND_THREAT_MODEL.md`.
- It documents the server-side username resolution boundary, enumeration/rate-limit protections, session risks, recovery lifecycle and implementation tests.
- The identity bridge (private username-to-user ID vs private username-to-auth-email mapping), recovery-email requirement, allowed username characters/normalization and username-change policy remain intentionally undecided pending an isolated Auth/SSR spike and product approval.

### Updated M0 assessment
- NEX-001: default-branch tree and visible repository settings inspected; Vercel linkage and non-public settings remain unverified.
- NEX-002: schema, policies, storage policy shape, function/table grants and advisors inspected. Security blockers are confirmed; no fixes or adversarial two-user tests have been applied.
- NEX-003: architecture ADR is documented.
- NEX-010: information architecture and journeys are documented.
- NEX-030: username authentication design/threat model exists; implementation-level identity bridge and recovery policy remain open.

**Boundary remains unchanged:** this was a read-only audit. No SQL mutation, migration, policy/grant change, function change, application code, secret, OAuth setup or deployment was performed.


## 9. Security remediation applied — 2026-12-05 21:17 UTC

This section supersedes the pre-remediation status above. The following changes were applied to the dedicated NEXORA Supabase project and recorded as migrations in GitHub:

- `20261205211453_nexora_security_hardening`
- `20261205211516_nexora_security_fk_indexes`

### Changes applied

1. **Function execution**
   - Revoked `PUBLIC`, `anon`, and `authenticated` execution on functions in the exposed `public` schema.
   - `public.handle_new_user()` remains SECURITY DEFINER because the Auth insert trigger needs to create profile and preferences rows across RLS boundaries. Its empty search path remains set, and it is no longer callable as a client RPC.
   - The music visibility helper is in the non-exposed `private` schema, is SECURITY INVOKER, and is not directly executable by client roles.

2. **Table grants**
   - Removed all existing table grants from `anon` and `authenticated`, then granted authenticated CRUD on the app tables.
   - Profile deletion is not granted directly; account deletion must use the controlled Auth lifecycle.
   - Anonymous clients have no direct table privileges. Authenticated clients have no TRUNCATE, TRIGGER, or REFERENCES privileges.

3. **Ownership integrity**
   - Added composite unique keys and same-owner foreign keys across course/topic/material/question, assessment attempt/response, AI conversation/message, and task relationships.
   - Kept original single-column foreign keys so their existing cascade and set-null deletion behaviour is preserved.
   - Added music relationship guards so playlists, sources, and playback events can reference a user's own private tracks or public tracks, but not another user's private track.
   - Added a check preventing private music tracks without an owner.

4. **Username uniqueness**
   - Added a case-insensitive unique index on trimmed usernames.
   - Username remains nullable intentionally. The signup/authentication identity bridge, character policy, and recovery policy are not yet approved, so making it NOT NULL now would break signup without a complete username registration flow.

5. **Foreign-key indexes**
   - Added indexes for all foreign keys identified by the advisor after the new ownership constraints were installed.

### Verification results

- Security advisor: **0 lints**.
- Health advisor: **0 lints**.
- Performance advisor: **0 unindexed foreign-key findings**.
- Performance advisor still reports 33 unused indexes. The project is new and its tables are empty outside rollback tests; these indexes are not being removed without workload evidence.
- Privilege checks confirm:
  - `anon` cannot select from app tables.
  - `anon` and `authenticated` cannot execute `handle_new_user()`.
  - `authenticated` cannot TRUNCATE app tables.
- Rollback-only synthetic-user tests confirm:
  - The Auth user-created trigger still creates profile and preference rows.
  - A cross-owner course/topic relationship is rejected.
  - A playlist cannot include another user's private track.
  - A user can create their own course/topic/material relationships.
  - A user's own private track and a public track can be referenced in playlists.
  - User B cannot read User A's course; User B can still create their own course.
- Test rows were rolled back. No test accounts or test content were retained.

### Remaining limitations and release gates

- Storage's two-user upload/download/upsert behaviour has not yet been exercised through real Storage API sessions.
- Full two-user tests for every module and formal penetration testing remain outstanding.
- Username is not yet required and no username-to-Auth identity mapping exists. NEX-030 remains a design/implementation spike.
- Default privileges for future objects created by `postgres` in `public` were tightened. The connected database role cannot alter `supabase_admin`'s default privileges (the role membership check is false and the attempted change was denied). Existing app objects are secured; until this platform-managed default is addressed, create future app schema objects through the recorded postgres-owned migrations and audit grants after each migration.
- No application code, Edge Functions, secrets, OAuth configuration, or deployment were created.

**Current assessment:** the previously confirmed public-function and broad-table-grant blockers are remediated. Database-enforced ownership checks and music visibility guards are installed and the focused synthetic-user checks passed. NEX-002 remains partially open for Storage API tests, wider per-module isolation tests, and the platform-managed default-privilege limitation. Do not mark the whole product security-ready or production-ready yet.


## 10. Storage policy verification — 2026-12-05

A further read-only inspection was completed against the live Storage catalog and current Supabase security checks.

### Confirmed configuration

- `nexora-avatars` and `nexora-materials` are both private buckets (`public=false`).
- Avatar limit: 5 MiB; allowed MIME types: JPEG, PNG and WebP.
- Materials limit: 50 MiB; allowed MIME types: PDF, DOC, DOCX, plain text, PNG and JPEG.
- Both buckets have authenticated-user policies for SELECT, INSERT, UPDATE and DELETE.
- Each policy constrains the first object path segment to the current `auth.uid()`; UPDATE has both USING and WITH CHECK ownership predicates.
- The INSERT, SELECT and UPDATE policy combination is present for each bucket, which is the required policy shape for Storage upload upsert.
- A fresh Supabase security-issues query returned no security findings (check status: complete).

### What this does and does not prove

This confirms the database-side policy configuration is structurally consistent with private per-user storage and the documented INSERT + SELECT + UPDATE requirements for upsert. It does **not** prove end-to-end Storage API behaviour: no authenticated sessions were available through the connected tools to perform real uploads, downloads, overwrites, cross-user denial checks, or MIME/size rejection tests. No service-role key was used, no test accounts were created, and no storage objects were written.

Supabase's current Storage documentation confirms that uploads require INSERT and upsert additionally requires SELECT and UPDATE. It also distinguishes private object access from public-bucket access. Reference: https://supabase.com/docs/guides/storage/security/access-control

### Remaining NEX-002 gates

1. Run two real authenticated test users through Storage API tests:
   - User A upload/read/update/delete in their own UUID folder.
   - User B denied read/update/delete of User A's object.
   - User B denied writing into User A's UUID folder.
   - Same-path upsert succeeds for the owner and fails for the other user.
   - Disallowed MIME types and files over bucket limits are rejected.
2. Run broader cross-user isolation tests for every application module.
3. Continue to audit grants on every future migration while the connected role cannot modify platform-managed `supabase_admin` default privileges.

**Updated assessment:** Storage policy configuration has passed a read-only structural review, but Storage API isolation/upsert testing remains unverified. NEX-002 remains partial; this is not production approval.


## 11. Cross-user isolation verification — 2026-12-05

A broader database-level adversarial pass was run against the live NEXORA project using two disposable synthetic Auth identities. All setup, test mutations and rows were enclosed in transactions and rolled back. No real user accounts or persistent test data were created.

### Coverage and results

- Confirmed RLS is enabled on all 16 public application tables.
- Exercised authenticated-user visibility for both synthetic users across profiles, preferences, courses, topics, study materials, questions, assessment attempts/responses, AI conversations/messages, study tasks, music playlists/membership/sources/playback events and music tracks.
- Both users saw only their own private rows in each user-owned table. Each could see their own private music track; public music catalogue visibility remained available.
- Bidirectional UPDATE attempts across all 16 tables were asserted to affect zero rows when targeting the other user's records.
- Cross-owner INSERT attempts were asserted to fail for topic/course, material/course/topic, question/course, attempt/course, response/attempt/question, AI conversation/course, AI message/conversation, and task/course relationships.
- Cross-user private music-track references were rejected for playlist membership, source records and playback events.
- A fresh Supabase issue check completed: no security or health findings were returned. Performance findings are informational unused-index notices only (20 at this check); no unindexed-FK or security finding was reported in this run.
- Explicit cleanup query confirmed zero remaining synthetic Auth users and zero synthetic course rows. Test transactions ended with ROLLBACK.

### Interpretation and limitations

These are database-level tests that simulate authenticated roles and JWT subject claims inside PostgreSQL transactions. They provide stronger evidence than policy inspection alone, but are not a substitute for end-to-end requests using real Supabase Auth sessions and the public Data/Storage APIs.

Still outstanding:
1. Real authenticated Storage API tests for upload, download, overwrite/upsert, cross-user denial, and MIME/size enforcement.
2. End-to-end API tests for Auth/session lifecycle and representative CRUD journeys.
3. DELETE-path checks through authenticated API sessions, plus formal penetration testing before production.
4. The platform-managed `supabase_admin` default-privilege limitation: keep auditing grants after every migration until it is resolved.
5. Username identity mapping, signup/login and recovery policy remain unimplemented.

**Updated assessment:** Database-level read isolation, bidirectional update isolation, key same-owner relationship constraints, and private music-track visibility have passed rollback-only synthetic-user tests. NEX-002 remains **partially complete**, not production-approved. Do not claim formal security certification.


## 12. M0 close-out verification — 2026-12-05

A final read-only checkpoint was completed before transitioning from discovery to product design.

### Live project snapshot

- Project `NEXORA` (`aqdaucnsyznmtlijswem`) is `ACTIVE_HEALTHY` in `eu-west-1`, running PostgreSQL 17.12.0.002.
- The database migration ledger contains all four expected migrations:
  - `20261205193409_nexora_core_foundation`
  - `20261205193418_nexora_music_and_preferences_rls_fix`
  - `20261205211453_nexora_security_hardening`
  - `20261205211516_nexora_security_fk_indexes`
- All 16 public application tables have RLS enabled.
- Current grants confirm that `anon` has no table privileges on the application tables. `authenticated` has CRUD grants, except direct profile deletion; neither client role has TRUNCATE. Client roles cannot directly execute the public Auth trigger function.
- `public.handle_new_user()` remains SECURITY DEFINER for its Auth-trigger purpose, but execution is denied to `anon` and `authenticated`.
- Both Storage buckets remain private, with owner-folder SELECT/INSERT/UPDATE/DELETE policies, per-bucket MIME allowlists and size limits.
- Storage currently contains zero objects and Auth contains zero users; no test account or test object was left behind.
- No Edge Functions are deployed.
- Current Supabase issue checks completed for security, performance and health. No security or health findings and no unindexed-FK findings were returned. Twenty unused-index notices remain informational; with a new/empty workload, they are not grounds for deleting indexes.

### Important integration boundary

Supabase changed the Data API exposure default in 2026: newly created projects no longer automatically expose new public tables. Database grants and RLS are necessary controls, but they do not prove that the intended tables/schema are enabled in the project's Data API settings. The live database query does not expose that Dashboard-level configuration. Before the first application-to-Supabase integration, verify that the Data API is enabled and only intended schemas/tables are exposed in the Supabase Dashboard. Keep grants least-privilege and RLS enabled. Reference: https://supabase.com/docs/guides/api/securing-your-api

### M0 exit decision

**M0 is CLOSED FOR THE PURPOSE OF MOVING INTO M1 PRODUCT DESIGN, WITH EXPLICIT CARRY-FORWARD GATES.** Discovery outputs, architecture direction, repository baseline and database remediation evidence are documented. This is not production-readiness approval or a formal security sign-off.

Carry-forward gates before real application integration/release:

1. Verify Data API enablement and exposed schemas/tables in the Supabase Dashboard.
2. Run real authenticated Auth/session and Data API CRUD tests using two test accounts.
3. Run real Storage API tests for upload, download, same-path upsert, cross-user denial, MIME/size rejection and deletion.
4. Verify authenticated DELETE paths and account/profile lifecycle.
5. Resolve username-to-Auth identity mapping, signup, recovery and rate-limit decisions before implementing username authentication.
6. Continue reviewing grants/default privileges after every schema migration because the connected role cannot change the platform-managed `supabase_admin` default ACL.
7. Complete formal penetration testing and release security review before production.

The connected tools expose database inspection and SQL operations but do not provide an authenticated end-user browser/API session or Storage upload client. No service-role credential was requested or used to simulate those missing end-to-end tests. These tests are therefore deferred to the application integration test stage, not marked as passed.

### Scope confirmation

No frontend or backend application code, Edge Function, user credential, API secret, OAuth connection, Vercel deployment, or production change was created as part of this close-out. The dedicated NEXORA Supabase project was the only database inspected; the separate `Phoenix-growth-os` project was not touched.

**Next milestone:** M1 — Product design, beginning with review and completion of the NEXORA information architecture, followed by the Figma design system and core screen flows.
