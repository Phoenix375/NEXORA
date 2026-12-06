# NEXORA Engineering Constitution

**Status:** Approved baseline  
**Approval:** Product owner approved the six engineering categories and the no-hidden-technical-debt principle.  
**Scope:** All NEXORA application design, implementation, testing, integrations, data changes, and releases.

This constitution establishes the engineering standards for NEXORA. It is intended to guide implementation decisions as the product grows. It does not authorize application coding, production changes, or deployment by itself; those remain subject to the agreed milestone approvals.

## 1. Architecture and code quality

1. **Modular by design.** Organize the application around clear feature domains with explicit responsibilities and boundaries.
2. **Reusable components.** Build shared UI components and common logic once where reuse improves consistency and maintainability.
3. **Single source of truth.** Avoid duplicate records, conflicting state, and multiple competing sources for the same business fact.
4. **Type safety.** Use TypeScript strictly and avoid unnecessary use of `any`; model domain data and API contracts explicitly.
5. **Appropriate simplicity.** Choose the simplest architecture that supports the approved product scope and foreseeable growth. Do not add abstractions without a clear reason.

## 2. Data integrity and security

1. **Real data over fabricated data.** Dashboard statistics, course progress, deadlines, activity, and reports must be derived from real persisted records or clearly identified as illustrative during design and development.
2. **Security by default.** Authentication, authorization, and database-level access controls are required; frontend visibility is not an authorization boundary.
3. **User isolation.** A student must not be able to read, modify, or infer another student's private information through application, database, storage, or integration paths.
4. **Secure credentials.** Secrets and privileged credentials must remain server-side and must never be embedded in frontend bundles or committed to source control.
5. **Validated input.** Validate untrusted input at appropriate client and server boundaries; server-side validation is authoritative.
6. **Auditable changes.** Database schema and policy changes must be represented by version-controlled migrations and reviewed for their security and operational effects.

## 3. UI/UX engineering

1. **Respect approved design.** Implement the Figma designs and product decisions approved by the product owner; raise material deviations for discussion rather than silently redesigning.
2. **Consistent design system.** Use shared design tokens for colour, typography, spacing, borders, elevation, and interaction states.
3. **Consistent interaction patterns.** Navigation, controls, feedback, and page behaviours should remain coherent across modules.
4. **Functional controls.** Every interactive element presented as actionable must perform its stated action.
5. **Complete interface states.** Design and implement appropriate loading, empty, error, success, and disabled states.
6. **Accessibility.** Consider keyboard access, semantic structure, contrast, readable typography, and assistive technology from the beginning.
7. **Desktop-first, responsive-ready.** The current design milestone prioritizes desktop, while implementation choices should avoid blocking a later responsive mobile experience.

## 4. Testing and reliability

1. **Unit tests.** Test important functions, validation rules, calculations, and business logic.
2. **Integration tests.** Verify interactions between feature modules, the database, storage, and external services.
3. **End-to-end tests.** Verify critical student journeys through the application.
4. **Security tests.** Test authorization, account isolation, and access boundaries, including negative cases.
5. **Regression tests.** Changes must not silently break existing, verified functionality.
6. **Release checks.** Required checks must pass before a change is promoted to production.
7. **Evidence-based completion.** A page rendering or a successful build alone does not prove that a feature works. Completion claims must reflect the tests and verification actually performed.

## 5. AI and external integrations

1. **AI output is not automatically authoritative.** AI-generated answers, assessments, explanations, and marking must be treated according to their confidence and verification requirements.
2. **Clear distinction of AI results.** Provisional AI marking and generated content must be distinguishable from deterministic or human-verified results.
3. **Grounding in course materials.** Where relevant materials are available, AI assistance should use them and communicate when evidence is missing or insufficient.
4. **Controlled server-side integrations.** External providers should be accessed through appropriately secured server-side integration boundaries.
5. **Failure isolation.** An unavailable external provider must not unnecessarily break unrelated application features; provide useful fallback and error states.
6. **Calendar directionality.** The approved initial calendar integration is one-way from NEXORA to Google Calendar, with NEXORA remaining the source of truth.
7. **Privacy-conscious analytics.** Collect only data needed for legitimate product improvement, with appropriate minimization and privacy controls.

## 6. Development and collaboration

1. **GitHub is the source of truth.** Source code, documentation, migrations, and significant change history belong in the repository.
2. **Traceable changes.** Significant changes should be small enough to review and accompanied by clear commit messages and explanations.
3. **Milestone-based delivery.** Build and verify in small, reviewable milestones rather than making broad unverified changes.
4. **Test before promotion.** Use appropriate checks and preview deployments before production release.
5. **Document architecture decisions.** Record significant architectural choices, alternatives considered, and reasons in decision records.
6. **Product-owner involvement.** Discuss material product, design, and architectural changes with the product owner before adopting them.
7. **Honest status reporting.** Never describe a feature, test, integration, or deployment as complete unless it has actually been implemented and verified.

## 7. No hidden technical debt

This is an additional cross-cutting principle approved by the product owner.

1. Do not take shortcuts that create future technical debt without documenting the trade-off.
2. For each material shortcut, record what is being deferred, why it is being deferred, the likely impact, and the conditions or milestone for addressing it.
3. Distinguish intentional, time-bounded compromises from accidental neglect.
4. Do not disguise incomplete functionality with static data, non-functional controls, or claims of completion.
5. Revisit documented debt during milestone planning and before production release where it affects security, data integrity, reliability, accessibility, or maintainability.

## Applying this constitution

- These principles are the approved engineering baseline for NEXORA.
- They guide future implementation plans and reviews; they do not automatically authorize work outside an approved milestone.
- If a principle conflicts with a product requirement, legal obligation, security requirement, or platform constraint, document the conflict and obtain a decision before proceeding.
- Amendments should be discussed with the product owner and recorded in GitHub so the constitution remains an auditable shared agreement.
