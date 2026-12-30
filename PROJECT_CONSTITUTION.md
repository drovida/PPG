# PROJECT_CONSTITUTION.md
# Partnership Procurement Governance (PPG) — Project Constitution

**Version:** 0.3  
**Date:** 28 November 2026  
**Status:** Working baseline; governance and policy validation required  
**Authority:** Product Owner / Founder & Product Architect  
**Consolidated working copy** — prepared in `PPG_Working` under approvals A-01 to A-26. Not yet signed off (independent review A-19 and Product Owner sign-off pending).

**Built from (A-02 clause 5):** root `PROJECT_CONSTITUTION.md` labelled version 0.1, with the 27 Nov 2026 section, SHA-256 `1aec4b251b2b444bdf9600ed776b0fc1103a11b3ff8bddbdd237c821f57b49c9`.  
**Known gap:** the 15 Nov 2026 v0.2 Constitution is **missing** (not in the pack, not in the Library). Decision Log v0.2 cites its §3 (labels) and §4 (document hierarchy, D-024). Nothing below reconstructs that version.  
**Scope of this amendment (A-14):** limited. It adds the authority order (A-13), the status labels (A-07) and summaries of decisions D-039 to D-046, and fixes the duplicated section number. No other clause was rewritten.

## 1. Purpose and authority

This Constitution defines the non-negotiable product principles, engineering guardrails, decision authority and AI-agent conduct for Partnership Procurement Governance (PPG).

It is the highest-level project guidance for product and engineering work. It does **not** supersede approved Compassion/FCP procurement policies, applicable law, donor requirements, or decisions made by authorized organizational officers. Where those sources are not yet confirmed, the matter must remain OPEN.

If this Constitution conflicts with a more detailed project document, do not guess. Record the conflict in `OPEN_ISSUES.md`, identify the affected requirements and request a product-owner decision. A later approved decision must be recorded in `DECISION_LOG.md` and reflected here.

> **v0.3 note (28 Nov 2026):** **Authority order (A-13).** When sources disagree, the higher one governs:
> 1. External law and the organization's own approved rules (for the pilot: Compassion/FCP procurement policy, donor requirements, decisions of authorized officers).
> 2. This Constitution.
> 3. The approved `DECISION_LOG.md` (CONFIRMED entries only).
> 4. `BUSINESS_RULES.md`.
> 5. Technical enforcement documents: `SECURITY_GOVERNANCE.md`, `SYSTEM_ARCHITECTURE.md`.
> 6. Product direction and roadmap: `PRODUCT_VISION.md`, `IMPLEMENTATION_ROADMAP.md`.
> 7. Operational references: agent instruction files, README files, registers, research and audit reports.
>
> **Tenant-specific policies are never universal defaults.** A Compassion/FCP rule applies to the Compassion/FCP profile only.
>
> Decision D-024 (v0.2: document hierarchy and "one rule, one home", citing the missing v0.2 Constitution §4) stays **PROPOSED**. This list records approval A-13; whether it also settles D-024 is for the Product Owner to say.


## 2. Product identity

The product is **Partnership Procurement Governance (PPG)**: a configurable, multi-organization Procurement Governance & Tender Management Platform. It is not simply a public tender-notice board.

The first reference configuration is based on Compassion International Rwanda FCP procurement practices. The proposed initial pilot cohort is 11 Rwanda FCPs, subject to authorization, readiness and validation.

The product must not permanently hard-code Compassion-specific rules into the core platform. Different organizations must be able to configure their own approved thresholds, procurement methods, roles, fees, approval chains, disclosure rules and retention requirements.

## 3. Constitutional principles

1. **Policy before automation.** Software must implement approved policy, not create policy.
2. **No invented rules.** An unresolved matter must remain an explicit decision point or blocked configuration item.
3. **Fair competition.** All suppliers in the same procurement receive the same approved tender conditions, amendments, clarifications and deadlines.
4. **Confidentiality before opening.** Sealed bids and competitor information must not be exposed before the authorized opening.
5. **Separation of duties.** Sensitive actions must be assigned to the correct authorized roles; no single role should control every sensitive stage.
6. **Evidence-based decisions.** Important actions and decisions must record actor, authority, timestamp, reason and supporting evidence.
7. **Preservation of history.** Procurement records, bid versions, approvals, complaints and audit events must not be silently rewritten or deleted by ordinary users.
8. **Tenant isolation.** Each organization’s users, data, configuration, files and financial records must be isolated.
9. **Configurable governance.** Organization-specific policy belongs in versioned configuration, not scattered hard-coded conditions.
10. **Human accountability.** AI may assist with completeness checks, comparisons, summaries and risk flags; it must not autonomously select a winning supplier or make reserved procurement decisions.
11. **Security by design.** Authorization must be enforced server-side and at database and file-storage layers, not only by hiding interface controls.
12. **Traceability.** A reviewer must be able to reconstruct what happened, who acted, under which policy version, and why.

## 4. Decision authority

- The **Product Owner / Founder & Product Architect** owns product direction, prioritization and project-level decisions.
- Authorized Compassion/FCP stakeholders own approval of organizational procurement policy, role authority, pilot authorization and compliance interpretations.
- Developers and AI agents may propose implementation options but may not convert proposals into policy.
- A system administrator may operate the platform but must not gain routine access to sealed bid content or authority to override procurement decisions.
- Every award requires PF approval under the initial FCP reference profile; the system must record that approval and its rationale.

> **v0.3 note (28 Nov 2026):** This bullet keeps the "initial FCP reference profile" scope. `BR-PF-02` (pending confirmation, A-08) and the §5 bullet "Every award requires PF approval." do not state that scope. The difference is recorded, not resolved.


## 5. Confirmed initial FCP reference rules

These are the currently recorded product-owner clarifications and must still be checked against formally approved organizational policy before pilot:

- Procurement plan remains private until the PD explicitly publishes it.
- Internal plan prices must not be exposed to suppliers by default.
- For the current reference profile, procurement below RWF 1,000,000 uses the Proforma path; procurement at or above RWF 1,000,000 uses the Tender path. A conflicting earlier direct-purchase threshold note is OPEN and must be resolved before implementation.
- Under the current reference profile, Proforma does not use DAO, sealed Tender bids or the Tender three-bid rule.
- Tender DAO payment is paid directly by the supplier to the FCP bank account; the platform does not collect, hold or process DAO funds.
- Accountant verifies the DAO payment; PD separately authorizes DAO access.
- Tender publication fee is paid by the FCP to the platform; Accountant confirms the FCP payment.
- Proforma submission fee is paid by the supplier to the platform before the Proforma submission is accepted. Exact amounts and payment operations remain OPEN.
- The system counts bids submitted on time. If fewer than three are submitted on time, the case enters cancellation review under the current baseline; the exact decision authority/outcome must follow approved policy and must not be auto-invented.
- If at least three bids were submitted on time but fewer than three pass document eligibility at opening, PF decides whether the tender continues or enters Cancellation Review. Do not hard-code an automatic outcome.
- Tender opening meeting includes FCP staff and suppliers; PF is not in the room. Required information is read aloud and objections are recorded.
- Every award requires PF approval.
- Accountant performs delivery quality verification together with PD; PD makes the separate final acceptance decision.
- If the FCP provides or pays transport, suppliers must not add transport cost to their quoted price; this must be clearly stated in tender conditions and applied equally to all suppliers.

> **v0.3 note (28 Nov 2026):** This list is a summary. The governing wording and labels are in `BUSINESS_RULES.md` v0.3. Points to read with it:
> - **Fee label mismatch (open):** this section lists the Tender publication fee and the Proforma submission fee among "confirmed" rules, but `BR-FEE-01` and `BR-FEE-02` are labelled INITIAL PROFILE. Not resolved here.
> - Thresholds: `BR-METH-01` / `BR-METH-02`, conflict K1, `OI-001`.
> - Opening: `BR-OPN-01` to `BR-OPN-05`; whether bank-verification status may be read out is conflict K6.
> - "Accountant performs delivery quality verification together with PD": the meaning is not settled (`BR-DEL-06`, PROPOSED / VALIDATION REQUIRED; `OI-039`). Each records its own decision (`BR-DEL-03` to `BR-DEL-05`).
> - Other rules: plan `BR-PLAN-02`, `BR-PLAN-04`; Proforma `BR-METH-04`; DAO `BR-FEE-03` to `BR-FEE-07`; minimum bids `BR-MIN-01` to `BR-MIN-04`; award `BR-PF-02`; transport `BR-PUB-02`, `BR-PUB-03`.
> - These are the Compassion/FCP reference profile, not universal defaults (A-13).
>
> **Note (12 Dec 2026):** One bullet above is now wider than the reference profile. The rule that the platform never collects, holds or processes DAO funds applies to **every tenant** (D-048). Conflict K8 is closed (`BUSINESS_RULES.md` §18). The other points listed above are still open.


## 6. AI-agent operating constitution

All AI coding agents, including Claude Code and Codex, must:

1. Read this Constitution and the relevant project instructions before material work.
2. Read relevant business rules, architecture decisions and open issues before implementing a procurement workflow.
3. Treat labels in project documents literally: CONFIRMED, PROPOSED, OPEN, VALIDATION REQUIRED.

> **v0.3 note (28 Nov 2026):** The full label sets are in §11.

4. Never silently resolve a conflict, infer a procurement authority, invent a fee, or assume a policy threshold.
5. Ask for clarification or create an OPEN issue when a requirement is ambiguous.
6. Never change a confirmed business rule without an explicit product-owner instruction and a decision-log entry.
7. Never bypass security controls to make a test pass.
8. Never expose secrets, credentials, private supplier documents or real personal/banking data in source code, logs, prompts or test fixtures.
9. Make the smallest safe change consistent with the task; avoid unrelated refactoring.
10. Add or update tests for changed business rules, permissions and workflow transitions.
11. Explain affected modules and dependencies before broad changes.
12. Provide a clear implementation summary, files changed, tests run, test results, remaining risks and unresolved issues.
13. Do not deploy, migrate production data, publish a tender, send supplier communications or take other external/irreversible actions without explicit authorization.
14. Codex is an independent reviewer by default; it must report findings before changing implementation code.
15. Claude Code is the primary implementation agent by default; it must respond to review findings and demonstrate fixes with tests.

## 7. Change and evidence control

- `DECISION_LOG.md` records material decisions and their status.
- `OPEN_ISSUES.md` records unresolved questions and owners/next actions.
- `BUSINESS_RULES.md` is the detailed policy baseline.
- `SYSTEM_ARCHITECTURE.md` records architecture decisions and proposals.
- Tests must map critical business rules to executable acceptance criteria.
- Audit history in the application must be append-only for ordinary application roles. Corrections are represented by new events, not silent rewriting.

## 8. What this Constitution does not approve

This document does not itself approve:
- the final legal or organizational procurement policy;
- the exact procurement thresholds where conflicts remain;
- fee amounts, payment providers or refund rules;
- production technology vendors or hosting providers;
- the first production release scope;
- pilot deployment to the 11 FCPs;
- automatic AI evaluation or supplier selection.

## 9. Amendment procedure

A proposed amendment must state:
- the clause being changed;
- the reason;
- the evidence or stakeholder instruction;
- affected documents, modules, permissions and tests;
- whether the change applies to new procurements only or also to active records.

The Product Owner approves project-level amendments. Organizational policy amendments require the appropriate authorized organizational approval.


## 10. Current project identity and engineering decisions (27 November 2026)

*Numbered 9 in the root file, which had two sections numbered 9; renumbered in v0.3 (A-14).*

- The approved product name is **Partnership Procurement Governance (PPG)**. “FCP” remains a partner/programme context and is not the product name.
- Development will use one workstation. The exact active PC specifications must be verified before installing or tuning tools. The previous two-PC synchronization design is superseded.
- Claude Code remains the primary implementation agent; Codex is the independent reviewer.
- The Development Environment Blueprint v1.0 governs the engineering workstation and operating process.

> **v0.3 note (28 Nov 2026):** These points are recorded as decisions: product name D-039 (supersedes D-001); one development PC D-040 (supersedes D-013 and v0.2 D-033); Development Environment Blueprint v1.0 D-041; Claude Code primary, Codex review-only by default, Graphify optional local context D-042. The exact PC specifications are still to be verified before installation.
>
> **Note (12 Dec 2026):** The PC specifications were verified on 29 Nov 2026 (Gate 0, `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` §2).

## 11. Status labels (A-07, A-14)

### 11.1 Decisions (`DECISION_LOG.md`)

Each decision has exactly one **Decision Status** and zero or more **Qualifications**. A Qualification never changes the Decision Status. The original label is kept word for word.

- **CONFIRMED** — Product-owner choice or explicit requirement.
- **PROPOSED** — Recommendation. No authority until the Product Owner explicitly approves it. Silence or a missing approval never promotes it.
- **REJECTED** — Considered and declined. Kept for history.
- **SUPERSEDED** — Fully replaced by a later entry. Kept for history.
- **PARTLY SUPERSEDED** — Part replaced by a later entry; the remaining part keeps its own stated status and is never promoted by the supersession.

Qualifications (examples): VALIDATION REQUIRED, MECHANISM CONSTRAINED, POLICY DETAILS OPEN, COMMERCIAL DETAILS OPEN, HISTORICAL ONLY.

### 11.2 Business rules (`BUSINESS_RULES.md`)

Definitions of the first three are copied from the root `BUSINESS_RULES.md` §1 (27 Nov 2026). The other two had no written definition in any available file; the short descriptions below come from how Business Rules v0.2 §1 uses them.

- **CONFIRMED** — explicitly clarified by the product owner as the current product baseline.
- **INITIAL PROFILE** — current Compassion/FCP reference configuration; requires validation against approved policy before pilot.
- **OPEN** — unresolved or conflicting; do not hard-code.
- **PROPOSED** — a recommendation; not in force until the Product Owner approves it.
- **VALIDATION REQUIRED** — must be checked against the approved policy before use.
- Labels kept as recorded in the 27 Nov 2026 addendum: **CONFIRMED PRODUCT REQUIREMENT** and **SECURITY REQUIREMENT**. Compound labels in v0.2 (for example "OPEN — CRITICAL") are kept as recorded; their meaning is an open point (Business Rules Audit AUD-006).
- Markers added in v0.3: **Effective status: OPEN** (a recorded conflict makes that part unusable, A-11) and **Pending Product Owner confirmation** (A-08).

## 12. Decisions recorded 27 November 2026 (summary)

The full entries are in `DECISION_LOG.md`. Product requirements D-043 to D-046 apply to the Compassion/FCP profile; their open details stay open.

- **D-039** — Official product name: Partnership Procurement Governance (PPG). CONFIRMED.
- **D-040** — One development PC; the two-PC plan is superseded. CONFIRMED.
- **D-041** — Development Environment Blueprint v1.0 governs the initial engineering setup. CONFIRMED.
- **D-042** — Claude Code primary implementer; Codex independent review-only by default; Graphify optional local derived context. CONFIRMED.
- **D-043** — DAO published online as a protected document; after Accountant verification and separate PD authorization, the supplier can download it at once. CONFIRMED; MECHANISM CONSTRAINED (`OI-101`, `OI-102`).
- **D-044** — PF has role-scoped access to assigned process information, although the PF is not in the opening room. CONFIRMED (`OI-103`).
- **D-045** — At opening, suppliers present physical originals; the FCP checks them against the online submission without replacing it. CONFIRMED; POLICY DETAILS OPEN (`OI-104`).
- **D-046** — The platform compares supplier price with the approved budget and shows the variance to authorized users; the PF advises and works with the FCP on an above-budget decision. CONFIRMED; authority matrix open (`OI-105`, conflict K2).

> **Note (12 Dec 2026):** Decisions recorded after 27 Nov 2026 are D-047 to D-064 (`DECISION_LOG.md` §2.2 to §2.11). They are not repeated here. `DECISION_LOG.md` is their only home.
>
> **Note (30 Dec 2026):** The recorded decisions now run to D-104 (`DECISION_LOG.md` §2.2 to §2.31).

---

## Revision notes (root 0.1 → 0.3, 28 Nov 2026)

- Version jumps from 0.1 to 0.3 because the 15 Nov v0.2 Constitution is missing; 0.3 matches the other consolidated core documents (A-02).
- Added the authority order to §1 (A-13). D-024 not promoted.
- Added §11 status labels (A-07) and §12 decision summaries (A-14).
- Renumbered the second "§9" to §10 (A-14).
- Added dated notes in §1, §4, §5 and §6. Recorded as open: the fee label mismatch, the PF-approval scope difference, and the meaning of "together with PD".
- No other clause was changed.

## Notes added 12 December 2026

- Dated notes in §5 (D-048, conflict K8), §10 (Gate 0 verification) and §12 (pointer to D-047 to D-064), under the Product Owner's documentation consolidation assignment of 12 Dec 2026. **No clause was changed**, so this is not an amendment under §9.

## Notes added 30 December 2026

- A dated note in §12 (pointer to D-104), under the Product Owner's document governance reset of 30 Dec 2026. **No clause was changed**, so this is not an amendment under §9.
