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
> | Database and tenant isolation (`OI-017`) | OPEN. PostgreSQL with row-level security is the preferred design basis for continued design only (D-060). Nothing is installed or tested *(15 Dec 2026: a one-off local trial ran on PostgreSQL 18.7 with synthetic data, and the Product Owner decided D-071 to D-074. ADR revision 11 is drafted and reviewed by Codex, not approved. Nothing is implemented; an installation for development needs its own approval)* |
> | Pilot, production | Not authorized |
>
> The gates, with their evidence, reviewers and approvers, are in `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md`. That file is the one home for gate status.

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

- Status row for `OI-017`: added the local trial, D-071 to D-074 and ADR revision 11. No phase, stage or exit criterion was changed.
