# SYSTEM_ARCHITECTURE.md
# Partnership Procurement Governance (PPG) — System Architecture

**Version:** 0.3  
**Date:** 28 November 2026  
**Status:** Conceptual architecture; technology choices remain subject to validation.

**Consolidated working copy** — prepared in `PPG_Working` under approvals A-01 to A-26. Not yet signed off (independent review A-19 and Product Owner sign-off pending).  
**Built from (A-02 clause 5):** root `SYSTEM_ARCHITECTURE.md` labelled version 0.2, 27 Nov 2026, SHA-256 `fe0e450d858e8c35d7d585ca6f605934c8a3810128407b1b2cc8f41a64fb0ca7`. The original text is kept unchanged; v0.3 adds dated notes and references only.

Procurement rules live in `BUSINESS_RULES.md` (v0.3). Where this file and the Business Rules differ, follow `PROJECT_CONSTITUTION.md` §1 (authority order) and report the difference; do not choose one silently.

## 1. Architectural objective

Create a secure, maintainable, multi-tenant procurement governance platform that supports complete procurement lifecycles while allowing each organization to configure its own approved policy.

## 2. Architecture principles

1. Prefer a modular monolith for the first production architecture unless research or validated scale requirements justify another approach.
2. Enforce tenant isolation and authorization in server-side services, database policies and file storage.
3. Keep business rules in versioned policy configuration rather than scattered hard-coded conditions.
4. Keep Tender and Proforma workflows distinct.
5. Treat DAO as a verification-and-authorization record workflow, not a platform payment workflow.
6. Keep sealed bid storage and access controls separate from ordinary document storage.
7. Use an append-only audit service across sensitive modules.
8. Store monetary values using precise decimal types and explicit currency; never use floating-point arithmetic for financial calculations.
9. Keep production, staging and development environments separate.
10. Design for low-bandwidth and mobile-responsive supplier access.

## 3. Proposed high-level layers

### 3.1 Presentation layer
- Supplier portal.
- FCP/PD workspace.
- Accountant workspace.
- PF oversight and approval workspace.
- Evaluator workspace.
- Organization administration.
- Platform operations console.

### 3.2 Application/domain layer
- Organization and tenant management.
- Policy/rules engine.
- Identity, membership, roles and permissions.
- Supplier management.
- Procurement planning.
- Tender management.
- Proforma management.
- Fee and payment evidence.
- DAO verification and access authorization.
- Bid management and sealed storage.
- Opening management.
- Eligibility and evaluation.
- PF oversight and cancellation review.
- Award and contract management.
- Delivery and inspection.
- Complaints and appeals.
- Disclosure management.
- Audit, reporting and notifications.
- Document and storage service.

### 3.3 Data and infrastructure layer
- Relational database (PostgreSQL is a candidate).
- Private object storage for documents and sealed bids.
- Background jobs for notifications, scanning, reports and scheduled events.
- Authentication provider and organization-scoped membership.
- Logging, monitoring, backup and restore.
- CI/CD and environment configuration.

## 4. Candidate technology choices (NOT YET FINAL)

| Area | Candidate | Status / note |
|---|---|---|
| Web application | Next.js + TypeScript | Candidate; validate against product requirements |
| Backend | Next.js server-side services or dedicated TypeScript API | Open design decision |
| Database | PostgreSQL | Strong candidate |
| Database platform | Supabase or managed PostgreSQL | Not selected; assess security, cost, backup and operations |
| File storage | Private S3-compatible storage or equivalent | Not selected |
| Authentication | Managed auth or secure self-managed identity | Not selected |
| Background jobs | Queue/worker | Required capability; vendor open |
| Source control | GitHub private repository | Selected for development workflow |
| Deployment | Managed hosting with separate dev/staging/production | Vendor open |
| Code intelligence | Graphify local CLI/graph | Selected for evaluation and initial use |
| AI coding | Claude Code primary; Codex independent review | Selected workflow |

> **v0.3 note (28 Nov 2026):** Decisions since this table was written:
> - Graphify: D-042 makes it **optional** local derived context. "Selected for evaluation and initial use" above is the earlier wording, kept as recorded.
> - AI coding: confirmed by D-042 (Codex is review-only by default).
> - Source control: GitHub Free does not offer branch protection on private repositories; protection is a human rule plus local safeguards (D-027).
> - Development uses one PC (D-040). The engineering setup follows the Development Environment Blueprint v1.0 (D-041).
> - No candidate in this table is approved by the `PPG_AI_TECHNICAL_VALIDATION_REPORT.md`, which is evidence only (A-16).

> **Note (12 Dec 2026):**
> - **Database:** PostgreSQL with one shared schema, and row-level security enabled and forced on every tenant-owned table, is the preferred design basis for continued technical design (D-060). This is not final architecture adoption. `OI-017` stays OPEN, and no version, driver or hosting provider is selected.
> - **Password hashing and verification** take place in the application layer, not in the database (D-053, principle only). The algorithm is not selected.
> - **Current development build (Feature 01):** Node.js built-ins and SQLite. This is a provisional toolchain, not the `OI-017` decision (D-051). SQLite cannot enforce tenant isolation.
> - The order from design to production is in `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md`.

> **Note (15 Dec 2026):**
> - **Database for development:** PostgreSQL 18 or later, from the EDB zip checked by SHA-256, started by hand (D-073). Driver: node-postgres (`pg`), pinned and assessed before use, not yet added (D-075). The move is built on one new branch, created only at gate G (D-076).
> - **Schema-change log:** owned by its own limited role, design L (D-071). **Planner statistics:** cleared on named free-text columns, and money stored as `numeric` (D-072).
> - **Hosting, storage and authentication providers** (the "Database platform" row above) are now `OI-124` (D-074). None is selected.
> - `OI-017` stays OPEN. The design is ADR revision 12 (with D-075 to D-096), a draft that is not approved. This is still not final architecture adoption.

> **Note (30 Dec 2026), replacing the last point above and the "candidate" status of the database:**
> - **The database architecture is approved:** PostgreSQL 18, one shared schema, forced row-level security (`03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md`, 16 Dec 2026, A-6). Driver: `pg` 8.23.1 (A-4).
> - **Built and tested in the database:** migrations `0001` to `0005`, the access rules and the FCP boundary. **PPG itself still runs on SQLite.** Connecting it is build step B6, which is BLOCKED.
> - **Not selected:** hosting, storage and authentication providers (`OI-124`), web framework, background jobs. `OI-017` stays OPEN.

## 5. Tenant and policy model

Each organization is a tenant. Organization-owned records must carry tenant scope and be protected at all layers.

A tenant policy profile should be versioned and include:
- methods and thresholds;
- currency;
- required supplier documents and eligibility;
- fees, payer, recipient and verification;
- submission windows and freeze rules;
- opening procedure;
- evaluation stages;
- approval chain and delegated authority;
- cancellation/continuation decision points;
- disclosure and redaction;
- delivery, inspection and acceptance;
- complaints and appeals;
- retention and reporting.

> **v0.3 note (28 Nov 2026):** The list above is the content of a policy profile, not approved values. Profile items and activation rules: `BR-ORG-02`, `BR-ORG-08`, `BR-ORG-09`. Whether each FCP is its own tenant is OPEN (`BR-ORG-05`, `OI-030`). The Compassion/FCP settings are one profile and never universal defaults (A-13).
>
> **Note (12 Dec 2026), replacing "Whether each FCP is its own tenant is OPEN":** the Organization is the tenant, and several FCPs may belong to one Organization (D-049). Organization-level isolation therefore does **not** separate two FCPs in the same Organization. **Decided 12 Dec 2026:** each FCP is a protected boundary inside its Organization, enforced in the database (D-062). Revision 10 of the `OI-017` draft does not include this boundary. A draft design for it is in `PPG_OI-017_FCP_SEPARATION_rev11_INPUT_DRAFT.md` and must be reviewed and merged into revision 11 before the final ADR. *(Done: it is part of the approved ADR-001, §4.6. Approved 16 Dec 2026, A-2.)*

Each procurement stores the policy version used at initiation. Later profile changes apply only as permitted by approved policy and must not silently rewrite existing procurements.

## 6. Core conceptual entities

- Organization / Tenant
- PolicyProfile / PolicyVersion
- User / Membership / Role / Permission
- Supplier / SupplierDocument
- ProcurementPlan / PlanItem
- Procurement / ProcurementItem
- Tender / ProformaRequest
- FeeDefinition / FeeTransaction / PaymentEvidence
- DAOVerification / DAOAccessAuthorization
- Bid / BidVersion / BidItem / BidDocument
- OpeningSession / Attendance / OpeningFinding / Objection
- EligibilityFinding / Evaluation / EvaluationScore
- PFReview / CancellationDecision / AwardApproval
- Contract / Delivery / Inspection / Acceptance
- Complaint / Appeal
- AuditEvent / DisclosureRecord

This is a conceptual model, not a final database schema.

## 7. Critical workflow boundaries

### Tender
Draft → Internal Review/Approval → Publication Fee Confirmed → Published → DAO Verification → PD DAO Access Authorization → Submission Open → Submission Frozen → Opening → Eligibility Review → Evaluation → PF Review → Award Pending PF Approval → Award Approved → Contract/Order → Delivery → Accountant Quality Verification → PD Final Acceptance → Closed/Archived.

Cancellation Review is a policy-controlled branch. The platform must preserve the original tender and all submissions and reports if cancelled.

> **v0.3 note (28 Nov 2026):** Rule references for the Tender path: publication `BR-PUB-01` to `BR-PUB-11`; DAO `BR-FEE-03` to `BR-FEE-14`; freeze `BR-BID-03`; minimum bids `BR-MIN-01` to `BR-MIN-06`; opening `BR-OPN-01` to `BR-OPN-15` (including the physical-original check, `BR-OPN-11` to `BR-OPN-15`); evaluation `BR-EVAL-01` to `BR-EVAL-10`; award `BR-PF-02`, `BR-DEL-01`; delivery `BR-DEL-03` to `BR-DEL-07`; cancellation `BR-DEL-10`, `BR-DEL-11`. Method selection is blocked until `OI-001` is closed (`BR-METH-02`, conflict K1).

### Proforma
Draft → Issued/Published → Supplier Fee Paid → Proforma Submitted → Review → Price-versus-Plan Check → configured approval path → Accepted/Rejected → Order/Delivery → Accountant Quality Verification → PD Final Acceptance → Closed.

The Proforma path must not inherit Tender-only DAO, sealed-bid opening or three-bid rules under the initial profile.

> **v0.3 note (28 Nov 2026):** Rule references for the Proforma path: `BR-PRO-01` to `BR-PRO-05`, `BR-FEE-02`, `BR-METH-04`, `BR-MIN-07`. The "configured approval path" is OPEN (`BR-PRO-05`, `OI-007`). Two points are recorded conflicts with no winner chosen: who decides above plan (**K2**) and how many proformas are needed (**K4**), see `BUSINESS_RULES.md` §18.

## 8. Integration boundaries

- No bank integration is approved. DAO verification is based on evidence and Accountant confirmation unless a future approved integration is added.
- No tax, donor or government integration is approved.
- Notifications must not leak confidential bids, internal estimates or personal/banking data.
- File access must use private storage and short-lived authorized links.
- AI services must not receive secrets or unnecessary supplier personal data.

## 9. Non-functional requirements

- Security: role- and tenant-scoped access, secure authentication, MFA support, encryption in transit and at rest, secret management.
- Integrity: bid freeze, version history, timestamps, integrity hashes or equivalent, append-only audit.
- Availability: backups, restore tests, monitoring and incident procedures.
- Performance: responsive queries, asynchronous/resumable large uploads.
- Scalability: support additional tenants without weakening tenant boundaries.
- Usability: mobile responsive, low-bandwidth aware, clear statuses and deadlines.
- Accessibility: keyboard navigation, readable contrast, accessible forms and clear errors.
- Localization: currencies, time zones, languages and country-specific policy profiles.
- Maintainability: modular code, tests, documented rules, migrations and CI/CD.

> **Note (12 Dec 2026):**
> - **Offline work (established requirement, missing from this list):** PPG must support appropriate work during intermittent network outages, with safe synchronization when the connection returns (`PRODUCT_VISION.md` §5.3, D-061). Scope and design are OPEN.
> - **PROPOSED design constraints for offline work (not approved):**
>   - the server stays authoritative for time, authorization and status;
>   - authorization and tenant scope are checked again at synchronization;
>   - synchronized changes are new events, never silent overwrites;
>   - repeated uploads have one effect only;
>   - local data is encrypted, limited in time, and covered by a lost-device plan.
> - **No measurable target** exists for performance, availability, accessibility, languages or scale (candidate 23 in `OPEN_ISSUES.md` §5.1). Until targets exist, these lines cannot be tested.

## 10. Architecture decisions still open

- Confirm modular monolith after competitor and technical research.
- Confirm the final frontend/backend/database stack.
- Select hosting, storage, authentication and background-job providers.
- Finalize tenant data model and supplier identity strategy.
- Finalize policy configuration schema and effective-date behavior.
- Define sealed-bid encryption and privileged-access model.
- Define backup, restore, retention and disaster recovery.
- Confirm performance and availability targets.

> **v0.3 note (28 Nov 2026):** All final architecture decisions stay behind the D-012 research gate (`OI-016`). The Technical Validation Report cannot lift that gate (A-16). The sealed-bid encryption and privileged-access model is `OI-018`, P0 for the sealed-bid module (A-12, A-22).
>
> **Note (12 Dec 2026):**
> - The D-012 research gate no longer applies; D-050 replaced it on 2 Dec 2026. Architecture decisions still need their own evidence and Product Owner approval.
> - In the first bullet above, "after competitor and technical research" now means technical evidence only.
> - Also open and missing from the list above: details of the separation between FCPs (principle decided 12 Dec 2026, D-062; candidate 18), offline scope and synchronization (candidate 19), key management outside sealed bids, and monitoring.

## 11. DAO protected publication and access service

- DAO files are stored in private object storage and linked to a tender-specific DAO version.
- Supplier-facing tender pages expose availability and payment instructions, not the protected DAO object itself.
- DAO payment evidence/reference, Accountant verification and PD authorization are separate state transitions and audit events.
- A download authorization is issued only when all required states are satisfied. Deliver through an authenticated endpoint or short-lived signed URL with strict tender/supplier scope; never use a permanent public URL.
- Record download events, DAO version, actor, timestamp, outcome and relevant authorization references.
- Support revocation of access where policy permits, while preserving historical download/audit evidence.
- A future payment-provider integration is an optional, unapproved integration. It must not be assumed in the first implementation.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-PUB-10`, `BR-PUB-11`, `BR-FEE-11` to `BR-FEE-14`; decision D-043 (MECHANISM CONSTRAINED). Whether DAO access is per supplier or per tender, and DAO revision handling, are OPEN (`OI-102`). The download mechanism is `OI-101`.

## 12. PF oversight workspace and information boundaries

- Provide a PF workspace scoped to assigned cluster(s) and explicit temporary delegation.
- Before opening, expose process metadata needed for oversight (status, milestones, deadlines, outstanding actions, exceptions and permitted complaints) but deny access to sealed bid files, submitted prices and sensitive supplier identity/banking information.
- After formal opening/release, expose only the records required for the PF's assigned review/decision. Apply server-side authorization at API, database and object-storage layers.
- PF recommendations, advice and approvals are separate immutable workflow records; PF cannot rewrite supplier submissions or FCP opening records.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-PF-08` to `BR-PF-12`; decision D-044. PF permission matrix: `OI-103`. "Cluster" and the Oversight Agreement (`BR-ORG-06`, PROPOSED) are not yet reconciled into one model.

## 13. Opening-day physical-to-digital document verification

- Add an OpeningDocumentCheck (or equivalent) record linking the online submitted file/version to the physical original inspected by the FCP opening team.
- Capture document type, match result, discrepancy category, reviewer(s), timestamp, notes and any supplier objection.
- Preserve the original online file and its integrity hash. Physical inspection must not replace or mutate the sealed digital submission.
- Eligibility consequences remain policy-configurable; no automatic disqualification is inferred from a mismatch until the policy owner approves the rule.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-OPN-11` to `BR-OPN-15`; decision D-045 (POLICY DETAILS OPEN); `OI-104` (P0).

## 14. Budget variance and above-budget decision workflow

- Add a server-side budget comparison service that compares submitted price with the applicable approved budget line using decimal arithmetic and currency validation.
- For sealed tenders, compute/reveal the comparison only after authorized opening/release. Keep it unavailable to suppliers and unauthorized roles.
- Display variance amount and percentage to authorized FCP decision-makers and assigned PF users.
- Route above-budget cases to a configured decision workflow that records PF advice, FCP deliberation, final decision, authority basis, rationale and supporting evidence.
- Do not hard-code automatic award/rejection, negotiation, cancellation or budget increase.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-EVAL-07` to `BR-EVAL-10`; decision D-046. Decision authority is conflict **K2** and `OI-105` (P0). "Procurement currency" here and "tenant currency" in `BR-METH-05` are not yet reconciled.

## 15. Additional conceptual records

- DAOVersion / DAOPaymentEvidence / DAOPaymentVerification / DAOAccessAuthorization / DAODownloadEvent
- PFProcessAccessGrant / PFAdvice / PFDecision / DelegatedClusterAssignment
- OpeningDocumentCheck / OpeningDiscrepancy
- BudgetVariance / AboveBudgetReview / AboveBudgetDecision

These are conceptual entities for design discussion, not a finalized database schema.

---

## Revision notes (root 0.2 of 27 Nov → 0.3, 28 Nov 2026)

- Added the working-copy header and source hash (A-02).
- Added dated notes linking sections to the v0.3 Business Rule IDs, decisions D-012, D-027 and D-039 to D-046, and Open Issues (A-04, A-10).
- Recorded the later status of Graphify (D-042), branch protection (D-027) and the single PC (D-040) beside the candidate-technology table, without changing the table.
- Recorded the Technical Validation Report as evidence only (A-16) and the D-012 gate.
- Linked conflicts K1, K2 and K4 (A-11). Recorded as OPEN: per-supplier DAO access (`OI-102`).
- No original sentence was changed or removed.

## Notes added 12 December 2026

- Dated notes in §4 (D-051, D-053, D-060), §5 (D-049), §9 (offline requirement, missing targets) and §10 (D-050). No original sentence was changed or removed.

## Notes added 15 December 2026

- A dated note in §4 for D-071 to D-076. No original sentence was changed or removed.

## Notes added 30 December 2026

- Dated notes in §4 (ADR-001 approved, what is built) and §5 (the FCP design is approved). No original sentence was changed or removed.
