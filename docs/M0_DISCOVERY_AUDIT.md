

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
- The current grants confirm that `anon` has no table privileges on the application tables. `authenticated` has the required CRUD grants, except direct profile deletion; neither client role has TRUNCATE. Client roles cannot directly execute the public trigger function.
- The current function catalog confirms `public.handle_new_user()` remains SECURITY DEFINER for its Auth-trigger purpose, but execution is denied to `anon` and `authenticated`.
- Both Storage buckets remain private, with the expected owner-folder SELECT/INSERT/UPDATE/DELETE policies, per-bucket MIME allowlists and size limits.
- Storage currently contains zero objects and Auth contains zero users; no test account or test object was left behind.
- No Edge Functions are deployed.
- Current Supabase issue checks completed for security, performance and health. No security or health findings and no unindexed-FK findings were returned. Twenty unused-index notices remain informational; with an empty/new workload, they are not grounds for deleting indexes.

### Important integration boundary

Supabase changed the Data API exposure default in 2026: newly created projects no longer automatically expose new public tables. Database grants and RLS are necessary controls, but they do not prove that the intended tables/schema are enabled in the project's Data API settings. The live database setting queried here does not expose that Dashboard-level configuration. Before the first application-to-Supabase integration, verify the Data API is enabled and that only the intended schema/tables are exposed in the Supabase Dashboard. Keep grants least-privilege and RLS enabled. Reference: https://supabase.com/docs/guides/api/securing-your-api

### M0 exit decision

**M0 is CLOSED FOR THE PURPOSE OF MOVING INTO M1 PRODUCT DESIGN, WITH EXPLICIT CARRY-FORWARD GATES.** The discovery outputs, architecture direction, repository baseline and database remediation evidence are documented. This is not a production-readiness approval or a formal security sign-off.

Carry-forward gates before real application integration/release:

1. Verify Data API enablement and exposed schemas/tables in the Supabase Dashboard.
2. Run real authenticated Auth/session and Data API CRUD tests using two test accounts.
3. Run real Storage API tests for upload, download, same-path upsert, cross-user denial, MIME/size rejection and deletion.
4. Verify authenticated DELETE paths and account/profile lifecycle.
5. Resolve username-to-Auth identity mapping, signup, recovery and rate-limit decisions before implementing username authentication.
6. Continue reviewing grants/default privileges after every schema migration because the connected role cannot change the platform-managed `supabase_admin` default ACL.
7. Complete formal penetration testing and release security review before production.

The connected tools expose database inspection and SQL operations but do not provide an authenticated end-user browser/API session or Storage upload client. No service-role credential was requested or used to simulate those missing end-to-end tests. These tests are therefore explicitly deferred to the application integration test stage, not marked as passed.

### Scope confirmation

No frontend or backend application code, Edge Function, user credential, API secret, OAuth connection, Vercel deployment, or production change was created as part of this close-out. The dedicated NEXORA Supabase project was the only database inspected; the separate `Phoenix-growth-os` project was not touched.

**Next milestone:** M1 — Product design, beginning with review and completion of the NEXORA information architecture, followed by the Figma design system and core screen flows.
