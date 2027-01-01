# IMPLEMENTATION_ROADMAP.md
# Partnership Procurement Governance (PPG) — Implementation Roadmap

**Version:** 0.3 | **Date:** 28 November 2026 | **Status:** Proposed sequence; gated by research and approvals.

**Consolidated working copy** — prepared in `PPG_Working` under approvals A-01 to A-26. Not yet signed off (independent review A-19 and Product Owner sign-off pending).  
**Built from (A-02 clause 5):** root `IMPLEMENTATION_ROADMAP.md` labelled version 0.1, SHA-256 `a7b9fce2eac8b183adebb438d16ced80cbe273ef89556b60c526091ba24ca6dc`. The original text is kept unchanged; v0.3 adds dated notes only.  
This document does not authorize software implementation.

> **Current status (12 Dec 2026).** *This replaces the sentence "Software implementation has not started", which stopped being true on 30 Nov 2026.*
>
> | Item | Status |
> |---|---|
> | Feature 01 (Organization and FCP management) | Development gate approved on 2 Dec 2026 (D-051). Extended on 13 Dec 2026 by FCP code rules (D-065, D-067), correction of an FCP's name only (D-066), and a country and approved FCP code format for each Organization (D-068), and on 14 Dec 2026 by Rwanda-only operation with a separate country catalogue (D-070). Code exists on `feature/01-organization-fcp-management`. Only synthetic data is authorized (D-051); this is a limit, not a description of every local file: the local development database holds real records, its use is not authorized, and how to handle those records is not decided (`DECISION_LOG.md` §2.16). **Not merged.** It stays unmerged until database-level tenant isolation is resolved |
> | Every other feature | Not authorized. Each needs its own feature gate |
> | Database and tenant isolation (`OI-017`) | OPEN. PostgreSQL with row-level security is the preferred design basis for continued design only (D-060). Nothing is installed or tested *(15 Dec 2026: a one-off local trial ran on PostgreSQL 18.7 with synthetic data, and the Product Owner decided D-071 to D-096. ADR revision 12 is drafted, not reviewed and not approved. Nothing is implemented; an installation for development needs its own approval)* |
> | Pilot, production | Not authorized |
>
> The gates, with their evidence, reviewers and approvers, are in `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md`. That file is the one home for gate status.
>
> **Update (30 Dec 2026), replacing the `OI-017` row above:** the database architecture is approved (ADR-001, 16 Dec 2026). Its database half is built and accepted on branch `feature/01-postgresql-move` (build steps B1 to B5: installation, migrations `0001` to `0005`, row-level security, test harness). **PPG itself still runs on SQLite.** Connecting it is build step B6, which is BLOCKED. `OI-017` stays OPEN, and Feature 01 stays unmerged.

## Implementation milestones

| | What PPG gets | State |
|---|---|---|
| **M1** | Organizations and FCPs work on PostgreSQL, and every group of tests gets its own fresh database | **ACCEPTED** on 30 Dec 2026, within its authorized scope: disposable test installations only. Results and limits: `06_EXECUTION_READINESS/M1_IMPLEMENTATION_REPORT_2026-12-30.md` |
| **M2** | Sign-in, sign-out and accounts work on PostgreSQL (below) | **ACCEPTED** on 30 Dec 2026, within its authorized scope: disposable test installations only, migration `0006` included (your decision C). Results and limits: `06_EXECUTION_READINESS/M2_IMPLEMENTATION_REPORT_2026-12-30.md` |
| **M3 part 1** | PPG stops when somebody changes the database's protection (D-056), and stays stopped | **ACCEPTED** on 1 Jan 2027, within its authorized scope: disposable test installations only. Condition 3 for the watcher's account stays not met. Results and limits: `06_EXECUTION_READINESS/M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md` |
| **M3 part 2** | PPG can come back after a stop | Not authorized. Waits for questions 4 to 8 in `06_EXECUTION_READINESS/B6_DESIGN/B6_PO_DECISIONS_AND_M3_READINESS.md` |
| **M4** | PPG runs on the development installation | Waits for M3, the acceptance of B6, and the review and approval of `0006` for that installation (PO-R4-07) |

M1 changes no status of B6 (BLOCKED), D-056 (OPEN) or `OI-017` (OPEN), and neither do M2 and M3 part 1.

### M2 (accepted 30 Dec 2026): sign-in, sign-out and accounts on PostgreSQL

*Prepared by Claude on 30 Dec 2026. A build task, not an approval.* When M2 is done, the whole of Feature 01 runs on PostgreSQL from sign-in to sign-out. The technical detail is in the sign-in design, `06_EXECUTION_READINESS/B6_DESIGN/PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_3_PROPOSED_2026-12-24.md` ("SD…" below).

**What gets built, in this order:**

| Part | Content | Detail |
|---|---|---|
| **A. Database** | Migration `0006` as a draft: the functions for sign-in, sign-out and accounts, the table for failed sign-out records, no audit event without its person and role, and the safer removal of an FCP assignment. The account `ppg_login`, with exactly the rights already decided (PO-R4-08) | SD1, SD2.4, SD8.1, SD8.2 |
| **B. Sign-in and "who am I?"** | PPG checks the password outside a database transaction, without holding up other users. PPG refuses any database that isn't disposable and any address but this PC | SD2, SD2.8, SD3 |
| **C. Sign-out** | The session ends even if the audit event can't be saved; the failure is recorded; PPG never says "signed out" without proof (D-054) | SD4.2 to SD4.5 |
| **D. Accounts** | The script that makes the made-up users works on PostgreSQL, inside a change window. It accepts only `@example.test` addresses | SD5 |
| **E. Tests** | The 41 tests that M1 couldn't run, and the new tests below. Defects are corrected as part of M2 | SD8.4, SD8.5 |

**Acceptance criteria:**

| | Criterion | Tests |
|---|---|---|
| 1 | The 41 tests that were BLOCKED in M1 run on PostgreSQL and pass | Runner, `PLAN` |
| 2 | Sign-in works, wrong passwords and unknown addresses get the same answer, and no session exists without its audit event. Other requests keep answering while many people sign in | T16.1, T17.1, T17.3, T26 (d) |
| 3 | `ppg_login` can do exactly what SD2.4 lists, and `ppg_app` can do none of it | T17.2 |
| 4 | Every outcome of a sign-out gives the session state, record and message of its row in SD4.3 | T14.L1 to L11 and L13 to L16. Not L12 or the refusal of the next start: they belong to M3 |
| 5 | A sign-out in the middle of another action never leaves an event without a person | T16.2, T16.3 |
| 6 | An FCP assignment is never removed without a record | T35.1 to T35.4 |
| 7 | `0006` is saved completely or not at all, and leaves no extra right behind | SD8.2, a forced error at each step |
| 8 | No password, token or hash in any log, and nothing of one request reaches the next, for both accounts | T18, T20, T26 (b) |
| 9 | PPG refuses an unmarked database and another address. Accounts outside `@example.test` are refused. The two passwords lie in separate files | T17.4 |
| 10 | Everything that passed in M1 still passes: SQLite 400 of 400, all PostgreSQL groups, the runner's 38 checks. The older database scripts pass with `0006` | All |
| 11 | No expectation is weakened. Each changed expectation is listed with its old and new text | T23.4 |

**Outstanding items, and where each one is solved:**

| Item from M1 | Goes to |
|---|---|
| 41 tests BLOCKED on PostgreSQL | M2, criterion 1 |
| 1 test without an equivalent on PostgreSQL | Stays NOT TESTED |
| 25 browser tests with a prepared answer to "who am I?" | M2: they use PPG's real answer |
| A user without an Organization costs a connection per list | M2: the new profile function answers without an error |
| PostgreSQL restarts or disappears while PPG runs; many sign-ins at once | M2: criteria 2 and 4 |
| Type errors that are older than M1 (11) | M2: 1 in `pg-access-test.ts`, and 3 in `pg.ts`, to be solved outside that file. M3: 7 in the D-056 prototypes |
| Isolation of records that belong to one FCP alone | The first feature that saves such records. A test from M1 fails as soon as such a table exists. NOT TESTED until then |
| Speed, power cut | Before a pilot |
| A superuser can delete an FCP | Not decided |

**Limits of M2:** disposable test installations and made-up data only. The three files of `ee97471` stay unchanged. Not in M2: the development installation, the D-056 stop, the recovery and the end of all sessions, real accounts, password reset, limits on sign-in attempts (`OI-021`), Codex, commits. The function `sessions_exist` comes with `0006`, but PPG doesn't use it yet. Your acceptance of the risk F-02 has no effect yet, and M2 doesn't rely on it: sign-in runs only inside tests.

**The Product Owner's authorization of 30 Dec 2026, in short:**
1. M2 may be built in disposable test installations with made-up data. B6 stays BLOCKED, and the sign-in design stays unapproved (PO-R4-26): only what approved decisions already support may be built from it.
2. `0006` may be prepared, applied and tested in **disposable installations with synthetic data only**, without a separate approval at each step (your decision C of 30 Dec 2026; it replaces the stricter rule of the same morning). Development, production and real user data still need the separate review and your approval of its exact SHA-256 (PO-R4-07). The scripts enforce this: its line in `app/db/migrations/approved.sha256` says `disposable-only`, and counts nowhere else.
3. `ppg_login` gets exactly the approved rights, and nothing more.
4. `pg.ts` stays unchanged and is PPG's only way to PostgreSQL. For the second account, `postgres.ts` sets the name `ppg_login` on a second pool made by the same file, and asks the database at the start which account it is.

**Changed expectations on PostgreSQL:** you approved new expected results for two sign-out tests on 30 Dec 2026 (decisions A and B). A third one ("changes nothing while the database is busy…") changes by your own answers PO-R4-02 and PO-R4-03. Every changed expectation is in the M2 report, section 5, with its old and new text.

## Guiding rule
Do not rush into coding before competitor research, policy validation and security foundations. The goal is a reliable governance platform, not merely a fast demo.

> **Note (12 Dec 2026):** Competitor research is no longer a prerequisite for coding or architecture (D-050). Policy validation and security foundations still are. PPG is validated first through the Compassion Rwanda FCP pilot and expands only after that pilot succeeds.

## Phase 0 — Preserve and validate the product foundation
**Status:** In progress.

- Establish this documentation pack in the project repository.
- Review all CONFIRMED, INITIAL PROFILE, OPEN and VALIDATION REQUIRED labels.
- Resolve the threshold/direct-purchase conflict (OI-001).
- Validate current FCP procurement workflow with authorized stakeholders.
- Preserve unresolved items without inventing defaults.

**Exit criteria:** Product Owner accepts the baseline; P0 policy issues have owners and a resolution plan.

> **v0.3 note (28 Nov 2026):** Labels to review also include PROPOSED and the decision statuses in `PROJECT_CONSTITUTION.md` §11. P0 items now include `OI-018` (P0 for the sealed-bid module only, A-12/A-22), `OI-104` and `OI-105`, and the eight recorded conflicts in `BUSINESS_RULES.md` §18. The 14 rules marked "pending Product Owner confirmation" (A-08) and the 17 candidate issues in `OPEN_ISSUES.md` §5 (A-12) also need decisions before this phase can exit.

## Phase 1 — Competitive intelligence and product gap
**Status:** Required before final architecture/coding, per prior project decision.

Investigate:
- P2P-Tugure;
- e-Bid Rwanda;
- Irembo Procure;
- UMUCYO.

Compare:
- planning and budget linkage;
- configurable policies and thresholds;
- roles and approvals;
- tender publication and amendments;
- supplier onboarding and fees;
- sealed bids and opening;
- eligibility and evaluation;
- cancellation and award governance;
- complaints and appeals;
- contracts, delivery and quality acceptance;
- auditability, disclosure, reporting and security;
- operational cost, usability and integration.

**Exit criteria:** Evidence-based competitor matrix, user gaps, differentiated product scope and architecture implications approved by Product Owner.

> **v0.3 note (28 Nov 2026):** This phase is decision D-012 (`OI-016`). The `PPG_AI_TECHNICAL_VALIDATION_REPORT.md` is evidence only and does not complete or replace this phase (A-16).
>
> **Note (12 Dec 2026):** "Required before final architecture/coding" no longer applies. D-050 replaced D-012 on 2 Dec 2026. This phase is **not complete**: the 30 Nov 2026 study is partial, and P2P-Tugure was not identified. `OI-016` stays OPEN at P3. Return to it before Phase 8 expansion.

## Phase 2 — Development environment foundation
**Status:** Blueprint prepared; installation not started.

- Configure Windows 11 Home PC and Office PC consistently.
- Establish private GitHub repository and protected main branch.
- Establish documented branch, commit, pull and push workflow.
- Configure Claude Code as primary developer.
- Configure Codex as independent reviewer.
- Install Graphify locally on each PC and verify local code graph.
- Test MCP access for both agents.
- Establish environment-variable and secret-handling rules.
- Add CI checks for lint, type-check, tests and security scanning.

**Exit criteria:** Both PCs can clone, build, test, update and review the same project without losing work; graph is demonstrably current.

> **v0.3 note (28 Nov 2026):** Parts of this phase are superseded or corrected. The original lines above are kept as history.
> - **One PC, not two** (D-040). "Home PC and Office PC" and "Both PCs" no longer apply. The exact PC specifications must be verified before installation.
> - **No protected main branch on GitHub Free** for a private repository. Protection is a human rule plus local safeguards: a local pre-push hook and a checklist (D-027).
> - **Graphify is optional** local derived context, on the one PC (D-042). The multi-PC graph question `OI-024` is closed (basis D-040); `OI-025` and `OI-026` are kept with their v0.1 wording.
> - The setup follows the Development Environment Blueprint v1.0 (D-041).
> - Read the exit criteria as: the one PC can clone, build, test, update and back up the project, and Codex can review it, without losing work.
>
> **Note (12 Dec 2026):** "Installation not started" is out of date.
> - **Done, with evidence:** workstation verified (29 Nov 2026); private repository; local pre-push hook; backups of 28 and 29 Nov 2026 with passed restore tests; Claude Code installed and signed in.
> - **Partly done:** Claude Code permission scope (Gate 2); Codex, used read-only for one review on 2 Dec 2026 (Gate 3); local quality gate `node --run check`.
> - **Not done:** type checking, lint, CI, secret and dependency scanning. Lint, type checking and CI depend on the stack (`OI-017`), so this phase cannot fully close before that decision.
> - The status of each Blueprint gate is in `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` §15.

## Phase 3 — Policy and workflow specification
- Finalize tenant policy profile schema.
- Define method-selection and threshold rules.
- Define Tender and Proforma state machines.
- Define role-permission matrix.
- Define fee and DAO evidence workflows.
- Define opening, eligibility, evaluation and PF decision records.
- Define complaints, disclosure and retention.
- Define delivery verification and acceptance.
- Map each confirmed rule to acceptance tests.

> **Note (12 Dec 2026):** This phase must also define which workflows work offline (`PRODUCT_VISION.md` §5.3). The current map from requirements to tests is `06_EXECUTION_READINESS/REQUIREMENTS_COMPLETENESS_MATRIX.md`. Only Feature 01 has executed tests.

**Exit criteria:** Authorized policy baseline and testable requirements approved for the first release.

## Phase 4 — Architecture and security design
- Confirm modular monolith or justified alternative.
- Finalize database and tenant model.
- Finalize sealed-bid storage and access model.
- Define audit event architecture.
- Define authentication, MFA and session policies.
- Define backup, restore, monitoring and incident response.
- Review threat model and data flows.

> **v0.3 note (28 Nov 2026):** `OI-018` (sealed-bid threat model, encryption and exceptional access) is P0 for the sealed-bid module. Close it before designing or building that module (A-12, A-22).
>
> **Note (12 Dec 2026), `OI-017` sequence.** The draft ADR asked for every decision to be closed before installation, but two decisions (ADR D8 and D18) need evidence from an installed database. The Product Owner's approval in principle of a small local trial before final ADR approval (12 Dec 2026, `DECISION_LOG.md` §2.9) removes that circle. The steps are now separate, and each needs its own approval: technical design, trial plan, installation authorization, trial and tests, remaining decisions, final ADR approval, implementation authorization, production. Details: `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md` §4.

**Exit criteria:** Architecture decision record and security design reviewed and accepted.

## Phase 5 — Engineering implementation
Suggested build order:
1. Repository quality gates and CI.
2. Tenant, identity, membership, roles and permissions.
3. Policy profiles and versioning.
4. Procurement plan and internal estimates.
5. Tender and Proforma distinct workflows.
6. Fees and DAO verification/authorization.
7. Supplier registration and submissions.
8. Sealed bid storage, freeze and integrity.
9. Opening records and objections.
10. Eligibility and evaluation.
11. PF oversight, cancellation review and award approval.
12. Contract/order, delivery and two-stage acceptance.
13. Complaints, disclosure and audit reporting.
14. Notifications, dashboards and operational controls.

Every module must include tests, permission checks, audit events and documentation.

> **v0.3 note (28 Nov 2026):** Module 8 (sealed bid storage) waits for `OI-018`. Module 5 needs method selection, which waits for `OI-001` (conflict K1). Modules 6, 9 and 10 depend on `OI-101` to `OI-106`. OPEN rules stay configurable or blocked (`BUSINESS_RULES.md` §1).
>
> **Note (12 Dec 2026):** Feature 01 (D-051) covers a small part of item 2. It has Organizations, FCPs, sign-in and two Organization roles. It does not have user registration, role management or database-level isolation. Item 1 is partly done (local quality gate only, no CI).
>
> **Note (13 Dec 2026):** Feature 01 now also has platform-wide unique FCP codes (D-065), refuses child codes as Rwanda FCP codes (D-067), checks codes against the approved format of their own Organization (D-068), and has an audited correction of an FCP's name (D-066). Editing other fields, phasing out FCPs and managing members remain outside Feature 01. PF functionality (a PF is a person, the Partner Facilitator, D-069) needs its own approved feature scope.
>
> **Note (14 Dec 2026):** only Rwanda is approved for operation (D-070). A country activation table and screen ("Stage B") are deferred until a second country is approved.

## Phase 6 — Independent review and hardening
- Codex reviews each meaningful implementation milestone.
- Claude responds to review findings and fixes accepted defects.
- Run unit, integration, end-to-end, authorization, tenant-isolation and security tests.
- Test edge cases and failure recovery.
- Verify audit trail completeness.
- Conduct independent security review before real supplier data.

> **v0.3 note (28 Nov 2026):** Codex works review-only by default (D-042). For these documents, Codex review comes after Claude's consolidation and before Product Owner sign-off (A-19).

**Exit criteria:** No unresolved critical/high security findings; all release acceptance criteria pass.

## Phase 7 — Controlled pilot readiness
- Obtain formal written authorization.
- Validate policy profile and online procedure.
- Train PDs, Accountants, PFs, opening committee members, suppliers and administrators.
- Test support and incident procedures.
- Use synthetic or approved test data before real procurement.
- Pilot with approved FCP cohort only after readiness sign-off.

**Exit criteria:** Formal go-live approval and documented support/rollback plan.

## Phase 8 — Evaluation and expansion
- Measure cycle time, participation, completeness, complaints, audit evidence, delivery acceptance and incidents.
- Gather supplier and FCP feedback.
- Prioritize improvements.
- Add other organizations only after tenant-isolation and configurable-policy behavior are proven.

## Release stages (PROPOSED, 12 Dec 2026)

This is a recommendation for the Product Owner. It approves no scope. `PROJECT_CONSTITUTION.md` §8 says the first release scope is not yet approved.

| Stage | Proposed content | Main blockers |
|---|---|---|
| **MVP** (development only, synthetic data) | Organizations and FCPs, accounts and roles, audit trail, database-level isolation, policy profile, procurement plan, Proforma path | `OI-017`, FCP separation details (D-062, D-063), `OI-001`, conflicts K1, K2 and K4 |
| **Pilot** (11 FCPs, real use) | MVP plus Tender path: DAO, sealed bids, opening, evaluation, PF approval, delivery, complaints, notifications and basic reports; offline support for the approved workflows | Every P0 and P1 issue that affects these workflows, `OI-004`, `OI-018`, `OI-034`, outside security review |
| **Later releases** | Supplier subscription, advanced dashboards, growth toward the 462 Compassion Rwanda FCPs | Pilot results, `OI-015`, scale targets |
| **Future** | Other countries and organizations, bank or government integrations | D-050, `OI-016`, separate approvals |

**Why Proforma first:** it does not need DAO, sealed bids or the opening session, so fewer P0 issues block it. It would prove roles, audit, plan prices and isolation before the most sensitive workflow is built.

## Release gate
No phase is considered complete because code exists. It is complete only when its exit criteria, tests, evidence and approvals are recorded.

---

## Revision notes (root 0.1 → 0.3, 28 Nov 2026)

- Version moves to 0.3 to match the other consolidated core documents (A-02).
- Phase 2: recorded the single-PC decision D-040, the branch-protection correction D-027, optional Graphify D-042 and the Blueprint D-041. Original lines kept.
- Phases 0, 1, 4, 5 and 6: added dated notes on the D-012 gate, the evidence-only Technical Validation Report (A-16), `OI-018` as P0 for the sealed-bid module (A-22), and the Codex review step (A-19).
- No original sentence was changed or removed.

## Notes added 12 December 2026

- Replaced the header sentence "Software implementation has **not** started and is not authorized by this document." with a current status table. The old sentence is quoted there.
- Added dated notes on D-050 (Guiding rule, Phase 1), real progress (Phase 2), offline scope (Phase 3), the `OI-017` sequence (Phase 4) and Feature 01 (Phase 5).
- Added "Release stages", labelled PROPOSED.

## Notes added 13 December 2026

- Feature 01 status row and Phase 5: added D-065 to D-069. No phase, stage or exit criterion was changed.
- 14 Dec 2026: Feature 01 status row and a Phase 5 note: added D-070. No phase, stage or exit criterion was changed.
- 14 Dec 2026: Feature 01 status row: "with synthetic data only" now says that this is the limit set by D-051, and that the local development database holds real records that may not be used. No permission was added or changed.

## Notes added 15 December 2026

- Status row for `OI-017`: added the local trial, D-071 to D-096 and ADR revision 12. No phase, stage or exit criterion was changed.

## Notes added 30 December 2026

- Added the status update below the table and the section "Next implementation milestone". No phase, stage or exit criterion was changed, and no scope was approved.
- That section is now "Implementation milestones": M1 recorded as accepted, and the build task M2 prepared, then authorized the same day for disposable installations. No phase, stage or exit criterion was changed.

## Notes added 1 January 2027

- Milestone M3 split into its two parts: part 1 recorded as accepted, part 2 not authorized. No phase, stage or exit criterion was changed.
