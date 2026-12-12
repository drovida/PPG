# DECISION_LOG.md
# Partnership Procurement Governance (PPG) — Decision Log

**Version:** 0.3  
**Date:** 28 November 2026  
**Status:** Living record. Never delete an entry. Never reuse an ID.  
**Consolidated working copy** — prepared in `PPG_Working` under approvals A-01 to A-26. Not yet signed off (independent review A-19 and Product Owner sign-off pending).

**Built from (A-02 clause 5):**
- `03_ORIGINAL_SOURCE_MATERIAL/DECISION_LOG_standalone_Library_copy.txt` — Decision Log v0.2, 15 Nov 2026 (approved baseline). SHA-256 `df0cfe1b40ea6d6ff4e8fe5085af272b60a9b0a9133d00a2d99b02ea4d6080ef`.
- Root `DECISION_LOG.md` — labelled version 0.1, with entries added 27 Nov 2026. SHA-256 `39ad719693c51c14311f225c18d5ae0e8fedb9aba2ccf7388b6dd55242845ea9`.
- History only: Decision Log v0.1, 08 Nov 2026, inside `05_ARCHIVE_SUPERSEDED/Foundation_Pack_v0.1_original.zip` (SHA-256 `dd149d82a83ff9c3ff732785458f7fd06dbe4549e5234259505917b9ddb82657`).

**Supersedes:** v0.2 (15 Nov 2026) and the root 27 Nov 2026 edition. Both originals remain unchanged in `PPG_Project`.

---

## 1. Status vocabulary (A-07)

Each decision has exactly **one Decision Status** and zero or more **Qualifications**. A Qualification never changes the Decision Status. The original label is kept word for word in the column "Recorded as".

**Decision Status**
- **CONFIRMED** — Product-owner choice or explicit requirement.
- **PROPOSED** — Recommendation. It has no authority until the Product Owner explicitly approves it. Silence or a missing approval never promotes it.
- **REJECTED** — Considered and declined. Kept for history. (No entry currently has this status.)
- **SUPERSEDED** — Fully replaced by a later entry. Kept for history.
- **PARTLY SUPERSEDED** — Part replaced by a later entry. The supersession note states the part replaced and the status of the remaining part ("Remaining part: …"). The remaining part is never promoted by this note.

**Qualifications (examples):** VALIDATION REQUIRED, MECHANISM CONSTRAINED, POLICY DETAILS OPEN, COMMERCIAL DETAILS OPEN, HISTORICAL ONLY.

Matters with no decision yet are tracked in `OPEN_ISSUES.md`, not here.

Decision IDs D-023 to D-038 are cited with their **v0.2 (15 Nov 2026) meanings**. The 27 Nov root decisions were renumbered D-039 to D-046 (A-03). See Appendix A.

---

## 2. Decisions

| ID | Date | Decision / direction (verbatim) | Decision Status | Qualification | Recorded as (verbatim) | Rationale and impact (verbatim) | Supersession and links |
|---|---|---|---|---|---|---|---|
| D-001 | 03 Nov 2026 | Project name is **FCP Procurement Governance**. | SUPERSEDED | — | CONFIRMED | Use it in the repository and all documents. Older documents say "Procurement Governance Platform"; same product. | **SUPERSEDED by D-039** (27 Nov 2026). Full supersession. Wording restored from v0.2 (A-05). |
| D-002 | 03–06 Nov 2026 | The product is a Procurement Governance & Tender Management Platform, not only a tender advertising site. | CONFIRMED | — | CONFIRMED | Scope runs from planning to delivery, complaints and audit. | — |
| D-003 | 03–06 Nov 2026 | Initial reference context is Compassion International Rwanda FCP practices. Proposed pilot: 11 FCPs, subject to authorization. | CONFIRMED | VALIDATION REQUIRED | CONFIRMED / VALIDATION REQUIRED | Do not present the pilot as approved (`OI-004`). | — |
| D-004 | 03–06 Nov 2026 | Build a multi-tenant, configurable policy platform. Compassion settings are not universal defaults. | CONFIRMED | — | CONFIRMED | Lets other organizations use the platform without rewriting the core. | — |
| D-005 | 05 Nov 2026 | The PD controls when the procurement plan is published. An unpublished plan stays private. | CONFIRMED | — | CONFIRMED | `BR-PLAN-02`. | — |
| D-006 | 05 Nov 2026 | Tender DAO payment goes directly to the FCP bank. The Accountant verifies. The PD separately authorizes access. | CONFIRMED | — | CONFIRMED | `BR-FEE-03` to `BR-FEE-07`. | — |
| D-007 | 05 Nov 2026 | The Accountant does delivery Quality Verification. The PD records a separate Final Acceptance. | CONFIRMED | — | CONFIRMED | `BR-DEL-03` to `BR-DEL-05`. Wording "together with PD" is clarified in D-030. | — |
| D-008 | 05 Nov 2026 | FCP-paid transport must not be added to a supplier's price. Tender conditions must say so. | CONFIRMED | — | CONFIRMED | `BR-PUB-02`, `BR-PUB-03`. | — |
| D-009 | 05 Nov 2026 | If 3 or more bids are on time but fewer than 3 pass document eligibility, the PF decides to continue or go to Cancellation Review. | CONFIRMED | — | CONFIRMED | `BR-MIN-03`, `BR-MIN-04`. No automatic outcome. | — |
| D-010 | 06 Nov 2026 | Every award needs PF approval under the initial FCP profile. | CONFIRMED | — | CONFIRMED | `BR-PF-02`, `BR-PF-03`. | — |
| D-011 | 06 Nov 2026 | Open tenders can be viewed publicly. Access to activated tenders needs registration and a monthly subscription. | CONFIRMED | COMMERCIAL DETAILS OPEN | CONFIRMED PRODUCT DIRECTION; COMMERCIAL DETAILS OPEN | `BR-FEE-09`. Build only after subscription, access and legal terms are specified (`OI-015`, `OI-031`). | Recorded-as wording set by A-24. The v0.2 wording "CONFIRMED DIRECTION; COMMERCIAL DETAILS OPEN" is kept in Appendix B. |
| D-012 | 06 Nov 2026 | Pause coding and final architecture decisions until a study of P2P-Tugure, e-Bid Rwanda, Irembo Procure and UMUCYO is done. | SUPERSEDED | — | CONFIRMED PROCESS CONSTRAINT | Gate before Phase 5 (`OI-016`). *Note (2 Dec 2026): this former Phase 5 research gate is superseded by D-050 and no longer applies; the wording above is kept for traceability.* | The Technical Validation Report (evidence only) cannot supersede this gate (A-16). Superseded in full by D-050 (2 Dec 2026). |
| D-013 | 08 Nov 2026 | Hybrid development across a Home PC and an Office PC. | SUPERSEDED | — | CONFIRMED | The Product Owner can switch PCs without a laptop. Conditions in D-033. | **SUPERSEDED by D-040** (27 Nov 2026). Full supersession (A-06). |
| D-014 | 08 Nov 2026 | Both PCs run Windows 11 with 8 GB RAM. Home PC is an HP EliteBook 820 G4. | PARTLY SUPERSEDED | HISTORICAL ONLY (hardware details) | CONFIRMED | Keep tooling light. Measure memory (`OI-026`). | **PARTLY SUPERSEDED by D-040** (27 Nov 2026). Scope superseded: the assumption of two development PCs. Remaining part: **CONFIRMED**. The hardware details are kept as history only; they are not verified details of the current PC (OI-026, Blueprint v1.0) (A-06, A-07 clarification). |
| D-015 | 08 Nov 2026 | A private GitHub repository is the central source repository. | CONFIRMED | — | CONFIRMED DIRECTION | Git syncs source and approved documents across the PCs. Ownership and access still to set up. Branch protection point corrected in D-027. | — |
| D-016 | 08 Nov 2026 | Graphify graph is generated locally on each PC. Evaluate a local MCP for agents. | PARTLY SUPERSEDED | — | CONFIRMED DIRECTION | No mandatory Graphify Cloud. Refresh graph after code changes or a pull. Source check in D-032. | **PARTLY SUPERSEDED by D-040 and D-042** (27 Nov 2026). Scope superseded: generating Graphify separately on two PCs. Remaining part: **CONFIRMED** — the local MCP evaluation context is kept. D-042 records Graphify as optional (A-06, A-07 clarification). |
| D-017 | 08 Nov 2026 | No Obsidian in the first toolchain. | CONFIRMED | — | CONFIRMED | Constitution and Git documents are the knowledge base. | — |
| D-018 | 08 Nov 2026 | No local AI model in the first toolchain. | CONFIRMED | — | CONFIRMED | Use hosted coding assistants. Avoid local-model RAM needs. | — |
| D-019 | 08 Nov 2026 | Claude Code is primary developer. Codex does independent review. | CONFIRMED | — | CONFIRMED | Reduces conflicting parallel edits. | See D-042. |
| D-020 | 08 Nov 2026 | Claude Max 5x (USD 100/month) is the intended plan. | NOT MAPPED — see §4 | — | USER SELECTED; VERIFY CURRENT TERMS | Not unlimited. Check current terms before buying or renewing (`OI-044`). | — |
| D-021 | 08 Nov 2026 | Prepare foundation documents and the Development Environment Blueprint before installing Graphify or coding. | CONFIRMED | — | CONFIRMED | Keeps decisions outside long chats. | — |
| D-022 | 08 Nov 2026 | Core engineering Markdown documents are in English. | PROPOSED | — | PROPOSED PRACTICAL FORMAT | A Kinyarwanda explanatory companion can be produced on request. | — |
| D-023 | 15 Nov 2026 | **Technical Validation Decision Record 01.** GitHub Free with a private repository. Claude Code implements on feature branches only. Codex CLI is an independent local reviewer. The Product Owner approves before any merge to `main`. `AGENTS.md` is the primary shared instruction file; `CODEX.md` is only a reference. No upgrade, installation, repository creation or account action is authorized by this decision. | CONFIRMED | — | CONFIRMED | Was missing from the pack. Full text is summarized in `PROJECT_CONSTITUTION.md` §9. The "WSL2" part is questioned in D-028. | Not changed by A-21. Any partial supersession of its "WSL2" wording would need a separate approval. |
| D-024 | 15 Nov 2026 | Document hierarchy and the "one rule, one home" rule (`PROJECT_CONSTITUTION.md` §4). | PROPOSED | — | PROPOSED | Stops copies of a rule drifting apart. In 0.1 the same rules were written in three places and one copy had a different wording. | — |
| D-025 | 15 Nov 2026 | Roadmap phase numbers (`IMPLEMENTATION_ROADMAP.md`) are authoritative. "Phase 0" in Decision Record 01 and in the Master Document v1.1/v1.2 meant "start of implementation". That is **Phase 5**. | PROPOSED | — | PROPOSED | Two documents used "Phase 0" for different things. | — |
| D-026 | 15 Nov 2026 | One status vocabulary for all documents, mapped to the Master Document tags A/B/C. | PROPOSED | — | PROPOSED | `PROJECT_CONSTITUTION.md` §3. | — |
| D-027 | 15 Nov 2026 | Correction: the Blueprint and Roadmap said "protect the main branch". GitHub Free does not offer branch protection or rulesets on private repositories (GitHub documentation, checked 15 Nov 2026). Protection is therefore a human rule plus local safeguards (a local pre-push hook and a checklist). | CONFIRMED | — | CONFIRMED (follows D-023) | An upgrade (GitHub Pro or Team) is a separate decision (`OI-040`). | — |
| D-028 | 15 Nov 2026 | Use **native Windows 11 (PowerShell)** as the default for Claude Code, Codex CLI and Graphify. Use WSL2 only if a tool cannot run natively. | PROPOSED | — | PROPOSED | Decision Record 01 said Windows 11 + WSL2. OpenAI's current Windows documentation recommends native Windows 11 for Codex and treats WSL2 as an alternative. WSL2 also takes a share of the 8 GB RAM. If accepted, this replaces only the WSL2 wording of D-023 (`OI-041`). | Not promoted (A-21). Blueprint v1.0 §5.1 states a similar direction; that does not change this status. |
| D-029 | 15 Nov 2026 | Each FCP is its own tenant. A PF works through a recorded Oversight Agreement. A supplier has one platform account with tenant-scoped data. | PARTLY SUPERSEDED | — | PROPOSED | `BR-ORG-05` to `BR-ORG-07`. Needed before the data model is frozen (`OI-030`). | **PARTLY SUPERSEDED by D-049** (2 Dec 2026; status recorded 12 Dec 2026, §2.10). Scope superseded: the first sentence only. Remaining part: **PROPOSED** — the PF Oversight Agreement and the supplier platform account. Not promoted. |
| D-030 | 15 Nov 2026 | "Accountant together with PD" for delivery means they may inspect together, but each makes and records a separate decision. | PROPOSED | VALIDATION REQUIRED | PROPOSED / VALIDATION REQUIRED | `BR-DEL-06` (`OI-039`). | — |
| D-031 | 15 Nov 2026 | Method bands must be complete (no gaps, no overlaps, boundaries stated). The earlier direct-purchase notes have a gap (RWF 100,001–100,999) and an overlap (RWF 1,000,000). | PROPOSED | — | PROPOSED | `BR-ORG-08`, `BR-METH-02` (`OI-001`). | — |
| D-032 | 15 Nov 2026 | Before installing Graphify: check the package and its publisher from the project's own page, pin the version, and review every file the install changes. | PROPOSED | — | PROPOSED | The pack's links use different domain spellings. Many look-alike packages exist. The install can edit `CLAUDE.md` and agent settings (`OI-043`). | This is **v0.2 D-032** (Graphify install checks). It is not D-041 (former root D-032). Not promoted (A-21). |
| D-033 | 15 Nov 2026 | Conditions for the Office PC: written permission to use it, a separate Windows user profile, disk encryption, no saved sign-ins, and nothing from the employer's systems on it. | SUPERSEDED | — | PROPOSED | `OI-042`. | This is **v0.2 D-033** (Office PC conditions). It is not D-042 (former root D-033). **SUPERSEDED by D-040** (27 Nov 2026). Full supersession (A-06). |
| D-034 | 15 Nov 2026 | Publication channels, minimum announcements and minimum days are policy settings. No value is enforced until validated. | PROPOSED | — | PROPOSED | `BR-PUB-05` (`OI-003`). | — |
| D-035 | 15 Nov 2026 | Every business rule has an ID (`BR-…`). Acceptance criteria refer to those IDs. | PROPOSED | — | PROPOSED | `ACCEPTANCE_CRITERIA.md`. | — |
| D-036 | 15 Nov 2026 | No emergency access to sealed bids by default. | PROPOSED | — | PROPOSED | `BR-BID-12` (`OI-018`). | — |
| D-037 | 15 Nov 2026 | The Master Document v1.3 uses the name FCP Procurement Governance and follows these repository documents when they differ. | PARTLY SUPERSEDED | — | PROPOSED | Keeps one story across all files. | **PARTLY SUPERSEDED by D-039** (27 Nov 2026). Scope superseded: the FCP product-name portion only. Remaining part: **PROPOSED** — the proposal that the Master Document follows the repository documents. Not promoted (A-06, A-07 clarification). |
| D-038 | 15 Nov 2026 | Documentation and prompt formatting standard: Markdown first; XML-style tags only where useful (approved tag list); HTML, CSS and SVG for application screens; structured data formats for policy data; Word or PDF copies are never the source. | PROPOSED | — | PROPOSED (direction from the Product Owner; corrected text awaits acceptance) | `DOCUMENTATION_STANDARD.md`. Corrects an earlier draft: wrong approver title in the example, wrong example rule, tags read as a security barrier, missing files. | — |

### 2.1 Decisions recorded 27 November 2026 (renumbered under A-03)

| ID | Date | Decision / direction (verbatim) | Decision Status | Qualification | Recorded as (verbatim) | Rationale and impact (verbatim) | Supersession and links |
|---|---|---|---|---|---|---|---|
| D-039 | 27 Nov 2026 | Official product name is **Partnership Procurement Governance (PPG)**. | CONFIRMED | — | CONFIRMED | Replaces earlier product-name references to “FCP Procurement Governance”; FCP remains the partner/programme context. | Former root ID D-030. **Supersedes D-001** (full) and the naming part of v0.2 D-037 (partial). |
| D-040 | 27 Nov 2026 | Use one development PC; the former home/office two-PC synchronization plan is superseded. | CONFIRMED | — | CONFIRMED | Simplifies operations; exact PC hardware/OS must be re-verified before installation. | Former root ID D-031. **Supersedes D-013 and v0.2 D-033** (full); **D-014 and D-016** (partial). |
| D-041 | 27 Nov 2026 | Final Development Environment Blueprint v1.0 governs the initial engineering setup. | CONFIRMED | — | CONFIRMED | Adds beginner-friendly interaction, single-PC backup/recovery, controlled model selection and security gates. | Former root ID D-032. Not the same as v0.2 D-032. |
| D-042 | 27 Nov 2026 | Claude Code is primary implementer; Codex is independent review-only by default; Graphify is optional local derived context. | CONFIRMED | — | CONFIRMED | Prevents simultaneous conflicting edits and preserves Constitution as source of truth. | Former root ID D-033. Not the same as v0.2 D-033. **Partly supersedes D-016** (with D-040). |
| D-043 | 27 Nov 2026 | DAO should be published online as a protected tender document; after Accountant payment verification and separate PD authorization, the supplier should be able to download it immediately. | CONFIRMED | MECHANISM CONSTRAINED | CONFIRMED PRODUCT REQUIREMENT; mechanism constrained | DAO fee remains paid directly to FCP; PPG does not collect it. Manual proof is not payment confirmation. | Former root ID D-034. Requirements Addendum v1.1 item 1. |
| D-044 | 27 Nov 2026 | PF must have role-scoped access to assigned procurement process information even though PF does not attend the physical opening room. | CONFIRMED | — | CONFIRMED | Pre-opening access is limited to process metadata; sealed bids, prices and sensitive identities remain protected. Post-opening access is limited to assigned oversight needs. | Former root ID D-035. Requirements Addendum v1.1 item 2. |
| D-045 | 27 Nov 2026 | At opening, suppliers present required physical originals to FCP; FCP checks them against the online submission and records match/mismatch evidence without replacing the digital submission. | CONFIRMED | POLICY DETAILS OPEN | CONFIRMED PRODUCT REQUIREMENT; policy details open | Preserves online submission integrity and provides transparent physical verification. | Former root ID D-036. Requirements Addendum v1.1 item 3. |
| D-046 | 27 Nov 2026 | Platform must compare supplier price with approved budget and show variance to authorized users; PF advises and works with FCP to document an above-budget decision. | CONFIRMED | — | CONFIRMED PRODUCT REQUIREMENT; authority matrix open | No automatic award/rejection/negotiation/budget increase; sealed-tender comparison only after authorized opening. | Former root ID D-037. Requirements Addendum v1.1 item 4. Known conflict with BR-PRO-02 (see BUSINESS_RULES.md, known conflicts). |

These decisions do not override organizational procurement policy. Where authority, eligibility consequences or payment verification mechanics remain unresolved, keep the affected workflow configurable or blocked until approval. *(Carried word for word from the root 27 Nov edition.)*

### 2.2 Decisions recorded 30 November 2026

Both entries were explicitly approved by the Product Owner on 30 Nov 2026 (planning references PD-04 and PD-15).

| ID | Date | Decision / direction (verbatim) | Decision Status | Qualification | Recorded as (verbatim) | Rationale and impact (verbatim) | Supersession and links |
|---|---|---|---|---|---|---|---|
| D-047 | 30 Nov 2026 | **Interim documentation merge policy (temporary).** Documentation-only work is permitted within these boundaries. Permitted: recording explicitly approved Product Owner decisions, verified facts, evidence, cross-references, factual corrections, document-register updates and backup-record entries. Not permitted under this general authorization: modifying the Constitution, Security Governance, Business Rules, Architecture, agent settings, agent instructions, repository security controls, application code, scripts, production configuration or data. Do not weaken, reinterpret, narrow, delete or relax existing requirements or controls. Do not change reserved issue IDs or statuses without explicit approval. Work on one documentation workstream at a time. Run appropriate checks and present the complete raw diff to the Product Owner. Never merge automatically; every merge requires explicit Product Owner approval. Codex review remains deferred under this temporary rule; do not claim it has occurred. | CONFIRMED | — | APPROVED (Product Owner, 30 Nov 2026) | Codex is not yet installed (Gate 0, `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` §2), so no documentation could otherwise reach `main`. **Duration:** at most 30 days, ending no later than 30 Dec 2026; it ends earlier when the deferred Codex review is completed (planning reference VS-2) or when the Product Owner revokes it. The deferred review covers every commit merged to `main`, including those merged under this rule; findings are corrected in new commits, never by rewriting history. | Temporary exception to the Codex-review step in `MERGE_CHECKLIST.md`, `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` §6 and `00_READ_FIRST/FINAL_DOCUMENT_HANDOFF_PROCESS.md` Stage 7; those files are not changed. D-023 (Product Owner approval before any merge to `main`), D-027 (local pre-push hook and checklist) and D-042 are unchanged. Each merge under this rule states "Codex review deferred under D-047" in its merge commit message. |
| D-048 | 30 Nov 2026 | PPG must never collect, receive, hold, store, escrow, route, disburse or otherwise process DAO funds. This is a universal PPG rule for every tenant. DAO payments go directly to the relevant FCP or through an organization-approved payment channel. PPG may collect and retain payment evidence, verify the evidence, and authorize access to or continuation of the relevant procurement workflow. | CONFIRMED | — | CONFIRMED (Product Owner, 30 Nov 2026: existing working principle approved as a universal PPG rule) | Confirmation of an existing working principle, not a new payment-processing feature. Decides the scope question recorded as conflict **K8** (`BUSINESS_RULES.md` §18; Audit AUD-007): the prohibition applies to all tenants, not only the Compassion/FCP profile. | Extends D-006 and D-043 to every tenant; supersedes neither. **Follow-up documentation action (not yet done):** align `BR-FEE-04`, `BR-NR-02` and K8 in `BUSINESS_RULES.md` through a separately approved change. Until then, `PROJECT_CONSTITUTION.md` §1 applies: a CONFIRMED Decision Log entry ranks above `BUSINESS_RULES.md`. Not changed by this entry: who verifies payment evidence and how (`BR-FEE-05` to `BR-FEE-07`; `BR-FEE-14` OPEN; `OI-101`). |

### 2.3 Decisions recorded 2 December 2026

Explicitly confirmed by the Product Owner on 2 Dec 2026 (Feature 01 review finding M2).

| ID | Date | Decision / direction (verbatim) | Decision Status | Qualification | Recorded as (verbatim) | Rationale and impact (verbatim) | Supersession and links |
|---|---|---|---|---|---|---|---|
| D-049 | 2 Dec 2026 | "Organization is the tenant in PPG. Multiple FCPs may belong to one Organization." | CONFIRMED | — | CONFIRMED (Product Owner, 2 Dec 2026) | The tenant boundary is the Organization. FCPs within one Organization share that Organization's tenant boundary: they are units inside the Organization, not separate tenants, and tenant isolation (`BR-ORG-01`, `BR-ROLE-01`, `SECURITY_GOVERNANCE.md` §5) applies between Organizations. Confirms the model already built in Feature 01 (branch `feature/01-organization-fcp-management`), where every FCP record carries its Organization's ID and all access is scoped by Organization membership. Not decided by this entry: separation of data, roles or permissions between FCPs inside the same Organization. | Conflicts with the first sentence of D-029 (PROPOSED: "Each FCP is its own tenant") and with `BR-ORG-05` (PROPOSED). Under `PROJECT_CONSTITUTION.md` §1 this CONFIRMED entry ranks above both. **Follow-up documentation actions (not yet done; each needs separate Product Owner approval):** mark D-029 PARTLY SUPERSEDED under §6; align `BR-ORG-05` in `BUSINESS_RULES.md`; update or close `OI-030` in `OPEN_ISSUES.md`. D-029's other parts (PF Oversight Agreement, supplier platform account) are unaffected. |

### 2.4 Decisions recorded 2 December 2026 (strategic direction)

Explicitly confirmed by the Product Owner on 2 Dec 2026.

| ID | Date | Decision / direction (verbatim) | Decision Status | Qualification | Recorded as (verbatim) | Rationale and impact (verbatim) | Supersession and links |
|---|---|---|---|---|---|---|---|
| D-050 | 2 Dec 2026 | "PPG will first be developed and validated through a pilot with FCPs operating in partnership with Compassion International Rwanda. The immediate priority is to solve the actual procurement governance needs of this pilot. Competitor research involving P2P-Tugure, e-Bid Rwanda, Irembo Procure and UMUCYO must not remain a prerequisite that delays development. Only after the Compassion Rwanda FCP pilot demonstrates success will PPG progressively expand its configurable capabilities to serve other organizations." | CONFIRMED | — | CONFIRMED (Product Owner, 2 Dec 2026: strategic direction) | **Effect:** the competitor-research gate on coding and on final architecture decisions is removed. Architecture decisions (for example `OI-017`) still need their own evidence and Product Owner approval (`DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` Gate 7). **Clarification (Product Owner, 2 Dec 2026):** D-050 removes the competitor-research prerequisite but does not itself authorize Feature 01 development or retroactively approve the code already written. **Research status (not completed):** the 30 Nov 2026 study (`04_RESEARCH_AND_AUDITS/PPG_PHASE1_COMPETITOR_STUDY_2026-11-30.md`) remains evidence only. It is sufficient for UMUCYO, partial for e-Bid Rwanda (bid.rw, identification unconfirmed) and Irembo Procure, and P2P-Tugure was not identified. Phase 1 is not declared complete. **Three separate authorizations; this entry grants none of them:** (1) *Pilot development:* each feature still needs explicit Product Owner approval of its feature gate, with the P0 issues affecting it resolved or deliberately kept out of scope (`00_READ_FIRST/FINAL_DOCUMENT_HANDOFF_PROCESS.md` Stage 6). Synthetic data only. Every merge follows `MERGE_CHECKLIST.md`. (2) *Pilot deployment* (real users or real procurement data): requires formal written authorization from authorized Compassion/FCP stakeholders (`PROJECT_CONSTITUTION.md` §4), the Phase 6 and Phase 7 exit criteria (`IMPLEMENTATION_ROADMAP.md`), an independent security review before real supplier data, and P0/P1 issues resolved per the `OPEN_ISSUES.md` priority key. That includes `OI-017` (stack and hosting), data protection (`OI-034`) and database-level tenant isolation (`SECURITY_GOVERNANCE.md` §5, `BR-ROLE-01`). (3) *Production use and expansion to other organizations:* only after pilot success is demonstrated, evaluated (`IMPLEMENTATION_ROADMAP.md` Phase 8) and recorded in a later Product Owner decision. **Unchanged:** the Constitution §3 principles, including tenant isolation, security by design at the server, database and file-storage layers, evidence and traceability, and human accountability; `SECURITY_GOVERNANCE.md`; `BUSINESS_RULES.md`; and the rule that Compassion/FCP rules are one tenant profile, never universal defaults (`PROJECT_CONSTITUTION.md` §1 and §2). | Supersedes D-012 in full (§3). `OI-016` stays OPEN, downgraded to P3; see its dated note in `OPEN_ISSUES.md`. **Follow-up documentation actions (not yet done; each needs separate Product Owner approval):** align `IMPLEMENTATION_ROADMAP.md` (Guiding rule, Phase 1), `SYSTEM_ARCHITECTURE.md` §10 and the v0.3 note at line 184, `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` Gate 7, and `SECURITY_GOVERNANCE.md` line 129. |

### 2.5 Decisions recorded 2 December 2026 (Feature 01 gate)

Explicitly confirmed by the Product Owner on 2 Dec 2026.

| ID | Date | Decision / direction (verbatim) | Decision Status | Qualification | Recorded as (verbatim) | Rationale and impact (verbatim) | Supersession and links |
|---|---|---|---|---|---|---|---|
| D-051 | 2 Dec 2026 | Feature 01 (Organization and FCP management) is authorized as a pilot-development feature under D-050, within the scope and limits below. The existing Feature 01 code is accepted as the candidate implementation for this development gate. | CONFIRMED | — | CONFIRMED (Product Owner, 2 Dec 2026: Feature 01 development gate) | **Acknowledgement:** the Feature 01 code (branch `feature/01-organization-fcp-management`, commits `7ffc8bb` to `2b0cf23`, 30 Nov to 2 Dec 2026) was written **before** any formal feature-gate approval and while D-012 was in force. No earlier recorded authorization exists. This entry approves the development gate from 2 Dec 2026 only. It is **not** a retroactive authorization of the code when it was written, and it does **not** approve a merge. **Permitted scope:** (a) a platform administrator creates Organizations and names each one's first Organization administrator, who must be an existing non-platform user; (b) the Organization administrator adds FCPs/branches, and members view them; (c) the Organization is the tenant boundary (D-049), with access scoped by membership and checked on the server; (d) a platform administrator sees Organization provisioning data (name, ID, creation date) but no Organization records and gets no Organization role (`SECURITY_GOVERNANCE.md` §2); (e) sign-in with hashed passwords and expiring sessions stored only as hashes; (f) an append-only audit trail for creations and denied cross-Organization access, recording the actor's role; (g) input validation; (h) the local quality gate (`node --run check`). **Out of scope:** user registration; membership and role management through the application; roles other than Organization administrator and member; separation between FCPs within one Organization; policy profiles; every procurement workflow. Each needs its own feature gate. **P0 scope confirmation (Product Owner):** based on the scope defined above, no currently identified P0 issue appears to affect Feature 01 (`00_READ_FIRST/FINAL_DOCUMENT_HANDOFF_PROCESS.md` Stage 6). This is a confirmation about this feature's scope only. It does not state that all project P0 issues are resolved. **Independent review:** an existing independent read-only Codex review of the Feature 01 branch is reused for this gate, not repeated. The local Codex session record (Codex CLI 0.173.0, read-only sandbox, 2 Dec 2026, started 19:08 UTC) shows the review listed `main..feature/01-organization-fcp-management` with HEAD at `2b0cf23` and inspected each of the six commits `7ffc8bb`, `ef6834b`, `13d9fc9`, `60e9123`, `bbb02dc` and `2b0cf23` and the branch diff. The review report itself is not yet saved in the repository. Its findings, as reported by the Product Owner, are carried forward as follows: (1) **database-level tenant isolation** (`SECURITY_GOVERNANCE.md` §5, `BR-ROLE-01`) is not met, because SQLite cannot enforce it and isolation is enforced in application code. It is accepted for development only and is a **blocker before pilot deployment with real data**. (2) The **implementation-gate** finding is addressed by this entry, without retroactive effect. (3) **Platform-administrator visibility** wording: the README and a test title describe it as names only, while Organization IDs and creation dates are also shown. No approved requirement prohibits them, so this is a wording correction (see follow-up actions). **Known development limitations, retained for resolution before real pilot deployment (not discarded):** L2, invisible and direction-reversing characters accepted in Organization and FCP names; L3, refusals within the user's own Organization (`403`) and sign-ins not audited. **Other limitations accepted for development only:** synthetic data only; local machine only (listens on 127.0.0.1); provisional toolchain (Node.js built-ins and SQLite), which is not the `OI-017` decision; no TypeScript type checking, lint or CI; no MFA, password policy, rate limiting or lockout (`OI-021`). **Not authorized by this entry:** merging to `main`; pilot deployment, real users or real procurement data; production use; any other feature. **Merge conditions:** every item in `MERGE_CHECKLIST.md`, including the Codex review findings recorded and accepted fixes made, and explicit Product Owner merge approval (D-023). **Unchanged:** the Constitution §3 principles; `SECURITY_GOVERNANCE.md`; `BUSINESS_RULES.md`; D-050's separate requirements for pilot deployment and production; and the rule that Compassion/FCP rules are one tenant profile, never universal defaults. | Follows D-050 and D-049. **Follow-up actions (not yet done; each needs separate approval):** (i) save the Codex review report in the repository (for example under `04_RESEARCH_AND_AUDITS/`), with the reviewed range `main..feature/01-organization-fcp-management` at `2b0cf23`, so the merge checklist's "findings recorded" can be shown; (ii) correct `app/README.md` (it should not claim isolation is enforced "in the database", and it should describe platform-administrator visibility accurately), with the matching test title in `app/test/tenant-isolation.test.ts`; (iii) carry the database-isolation blocker, L2 and L3 into the pilot-deployment conditions so they are resolved before real data is used. |

### 2.6 Principles agreed by the Product Owner on `OI-017` database-draft items (6 December 2026; corrected 10 December 2026)

Source: the Product Owner's instruction of 6 Dec 2026 ("Consolidated Product Owner decision alignment"), which states these decisions and directions were agreed in project discussions. They concern decision items D1–D18 of the draft ADR `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev10_DRAFT.md` (§2a, §19). Those are ADR-local labels, **not** Decision Log IDs: "ADR D1" is not D-001.

Each row separates three things:

- **CONFIRMED: the agreed principle only.** Decision Status CONFIRMED (`PROJECT_CONSTITUTION.md` §11.1) applies only to the principle the Product Owner agreed on 6 Dec 2026, as stated in the row. "Recorded as" gives the basis of that agreement.
- **OPEN: unresolved details.** Implementation and technical details that a row lists as OPEN, or as still needing definition or review, are not approved. An agreed principle is not final approval of any complete design or mechanism. The qualifications (VALIDATION REQUIRED, POLICY DETAILS OPEN) mark this.
- **NOT APPROVED by this section.** The draft ADR is DRAFT / NOT APPROVED. No row approves PostgreSQL, row-level security or any part of the draft ADR beyond the principle the row states. The Product Owner approved the draft's §2 list labelled "APPROVED DIRECTION" on 2 Dec 2026, as a direction for further documentation and review only. Since 12 Dec 2026, PostgreSQL with one shared schema and row-level security is the preferred design basis for continued technical design; this is not final architecture adoption (D-060, §2.9). *(Corrected 12 Dec 2026: this bullet wrongly said the list had no traceable Product Owner approval.)*

Also:

- **Decision Log IDs D-052 to D-059 (assigned 11 Dec 2026).** The Product Owner approved assigning them on 11 Dec 2026 (§2.8). Until then the ID cells read "Pending", because the Product Owner's 6 Dec instruction said not to invent decision IDs. An ID does not widen what is CONFIRMED: each ID covers only the principle in its row. The "ADR Dx" label in each ID cell is kept for traceability.
- `OI-017` stays OPEN. Nothing in the draft ADR is implemented or tested.

| ID | Date | Decision / direction | Decision Status | Qualification | Recorded as | Rationale and impact | Supersession and links |
|---|---|---|---|---|---|---|---|
| D-052 (ADR D1) | 6 Dec 2026 | Organization display names are globally unique across PPG; uniqueness is case-insensitive; names are normalized by trimming leading and trailing spaces and collapsing repeated internal spaces; the immutable `organization_id` UUID is the organization's identity. | CONFIRMED | POLICY DETAILS OPEN | PO AGREED (6 Dec 2026) | **CONFIRMED:** the uniqueness, case-insensitivity, normalization and identity rules stated here. **Still OPEN:** whether a name can be reused after an organization is disabled or soft-deleted. Not implemented or tested. | ADR §2a, §12 step 3, §19 D1 |
| D-053 (ADR D2) | 6 Dec 2026 | Password hashing and verification take place in the application layer, not inside PostgreSQL (the draft ADR's candidate database, which is not approved). Database-side `pgcrypto`/`crypt`, bcrypt or SHA-crypt verification is not part of this principle. Argon2id is a candidate, not a selected algorithm. | CONFIRMED | VALIDATION REQUIRED | PO AGREED IN PRINCIPLE (6 Dec 2026) | **CONFIRMED for the principle only:** password hashing and verification in the application layer, not in the database. This is **NOT final approval** of the complete password-verification architecture. **NOT APPROVED:** PostgreSQL; database-side password verification. **Still OPEN, for the independent security review:** the algorithm, work factor, configuration, password-length/input policy, upgrade strategy and related operational controls, and the resulting login redesign (ADR §6.2). Not implemented or tested. | Differs from item 4 of the draft ADR's §2 list ("password verification inside PostgreSQL"). The Product Owner approved that list on 2 Dec 2026 as a direction for further documentation and review only, with item 4 "subject to security review"; this later principle replaces item 4 (corrected 12 Dec 2026, §2.9). ADR §2, §2a, §6, T5, T26, §19 D2 |
| D-054 (ADR D3) | 6 Dec 2026 | When the normal audit write fails during logout (option B): revoke the server-side session anyway; make a separate attempt to record the operational/security logging failure through an appropriate secure mechanism; monitor and investigate the failure; inform the user that the session was terminated but the normal logout audit record could not be saved; never falsely report that the normal audit record was written. | CONFIRMED | VALIDATION REQUIRED | PO AGREED: OPTION B (6 Dec 2026) | **CONFIRMED:** option B, as stated here. Not final approval of the failure-logging mechanism. **Still needs technical definition and review:** the failure-logging mechanism's reliability, access controls, integrity, retention and monitoring. Not implemented or tested. | ADR §7.5, T14, T16, T23, §12, §16, §19 D3 |
| D-055 (ADR D4) | 6 Dec 2026 | Record relevant authorization denials with appropriate fields, including actor, action, resource reference, timestamp and a standardized denial reason where available. Never record raw caller-supplied text, passwords, tokens, secrets or unnecessary sensitive information. Protect denial records through appropriate access controls. | CONFIRMED | POLICY DETAILS OPEN | PO AGREED PRINCIPLE (6 Dec 2026) | **CONFIRMED for the principle only:** the denial-recording principle stated here. Not final approval of its implementation. **Still OPEN:** retention details, monitoring arrangements, flood controls and thresholds (ADR D5), and other undecided implementation details. Not implemented or tested. | ADR §8.1, T15, T23, §12, §16, §19 D4. Retention relates to `OI-011` |
| D-056 (ADR D12) | 6 Dec 2026 | When the approved database schema or protected structure deviates from its approved state, the drift check fails closed: stop affected operations, do not report the system as healthy, and require the approved resolution process before affected operations resume. A temporary internet or network outage is not automatically schema drift; offline operation and synchronization are separate product requirements. | CONFIRMED | — | PO AGREED (6 Dec 2026) | **CONFIRMED:** the fail-closed behaviour stated here. The drift check's design remains PROPOSED in the ADR. Not implemented or tested. | ADR §8.4, T22, §19 D12 |
| D-057 (ADR D15) | 6 Dec 2026 | Only authorized roles with legitimate responsibilities may read `audit_events`. Ordinary PFs, suppliers, accountants and other users must not automatically receive broad access to all audit logs. Reading audit events must itself be auditable. Apply least privilege and role-based authorization. | CONFIRMED | POLICY DETAILS OPEN | PO AGREED PRINCIPLE (6 Dec 2026) | **CONFIRMED for the principle only:** the audit-access principle stated here. Not final approval of a role-to-permission matrix. **Still OPEN:** the exact role-to-permission matrix and any detailed policy not yet approved. `BR-ROLE-05` remains PROPOSED. Not implemented or tested. | ADR §8.2, §19 D15; `SECURITY_GOVERNANCE.md` §7 (audit trail) |
| D-058 (ADR D16) | 6 Dec 2026 | Remove the broad `--reset-passwords` command (agreed outcome only; the code change is not authorized by this entry and needs separate approval). Use a controlled reseed process for base/reference data. Reseeding must never reset or delete existing users' passwords. Individual user password resets must use a separate controlled and auditable process. | CONFIRMED | POLICY DETAILS OPEN | PO AGREED (6 Dec 2026) | **CONFIRMED:** the reseed and password-reset principles stated here. Not final approval of the reseed or reset process design. **Still OPEN:** user provisioning beyond the reseed principle. **Follow-up implementation action (not authorized by this entry):** the Feature 01 seed script (`app/scripts/seed-dev.ts`) and `app/README.md` still offer `--reset-passwords`; removing it is a code change that needs its own approval. Not implemented or tested. | ADR §6.2, §12 step 7, T17, §19 D16 |
| D-059 (ADR D17) | 6 Dec 2026 | Adopt truncate guards as deterrence and detection, not as an absolute security boundary. Sufficiently privileged owners or migrators may remove them. Maintain appropriate permissions, logging, backups, monitoring and drift detection. Do not claim the guards prevent all privileged truncation. | CONFIRMED | — | PO AGREED (6 Dec 2026) | **CONFIRMED:** the principle stated here. Not implemented or tested. | ADR §8.3, T21(b)–(c), §19 D17 |

**Not decided by this section; they stay OPEN in the ADR:** ADR D5, D6, D7, D8, D9, D10, D11, D13, D14 and D18. Also every other open technical question, including the revocation guarantee, `CONNECTION LIMIT`, the test arrangement, evidence storage and retention, Tier C deletion, and the schema-owner layout.

### 2.7 Product Owner instructions communicated 10 December 2026 (no new decision entry)

This section records the substance of Product Owner instructions communicated on 10 Dec 2026 through the review process. The entries restate those instructions. They are not quotations of a separate signed or dated Product Owner record. They concern existing entries. This section adds no decision entry of its own, and the wording of D-047 to D-051 is not changed. It does not record final approval of the IDs D-052 to D-059; that was given on 11 Dec 2026 and is recorded in §2.8.

| Concerns | Product Owner instruction (substance; communicated 10 Dec 2026 through the review process) |
|---|---|
| D-047 | The Product Owner approved a temporary documentation-only merge policy. The Codex deferral applied to documentation only, not to application code. Explicit Product Owner approval is still required before merging. No other branch is to be created, and no governance documents are to be committed, without separate Product Owner approval. |
| D-050 | The wording explicitly approved by the Product Owner is retained. |
| D-051: authority of its wording | The Product Owner's actual authorization is to be distinguished from agent-written interpretation. Interpretive wording does not carry the authority of a Product Owner decision unless the Product Owner explicitly approves it. |
| D-051: follow-up (ii) | The Product Owner approved the agreed limited updates to `app/README.md` and the title-only change in `app/test/tenant-isolation.test.ts`. |
| D-051: scope (f) | The sign-in, logout and `403` audit work in commit `64bb570` was within the approved Feature 01 scope. |
| D-051: L2 and L3 | Codex must independently review application commits `c5472b2` and `64bb570`. Until that review, L2 and L3 are described as addressed in those commits, with independent Codex review still pending, and not as independently resolved. |
| D-051: merge | Feature 01 stays on `feature/01-organization-fcp-management`. It is not to be merged into `main` until database-level tenant isolation is resolved. |
| §2.6 | Use the existing `PROJECT_CONSTITUTION.md` §11.1 status vocabulary; no new Decision Status. Each of the eight rows is CONFIRMED only for the principle the Product Owner agreed on 6 Dec 2026. Unresolved implementation and technical details stay OPEN, and an agreed principle is not final approval of a complete design. PostgreSQL and row-level security remain unapproved proposals. No D-052 or other new Decision IDs (replaced later the same day by "§2.6: Decision IDs", below). *(An earlier instruction the same day, to record all eight items as requiring review without CONFIRMED status, was replaced by this one before any change was applied to the repository.)* |
| §2.6, ADR D2 | CONFIRMED for the agreed principle only, on the recorded basis "PO AGREED IN PRINCIPLE (6 Dec 2026)". NOT final approval of the complete password-verification architecture. PostgreSQL and database-side password verification remain NOT APPROVED. All outstanding technical details stay OPEN. |
| §2.6: Decision IDs | Assign D-052 to D-059 to the eight §2.6 rows, subject to verification that the IDs are unused and unreserved, and show the final mapping for review before the change is applied. Verified on 10 Dec 2026 before assignment: D-051 was the highest ID in use; none of D-052 to D-059 appears in any commit on any branch; no Decision ID is reserved. |
| `OI-016` | The Product Owner explicitly approved keeping it OPEN and changing its priority from P1 to P3 on 2 Dec 2026. |

**Still open (D-051 wording):** the Product Owner has not yet identified which parts of D-051's text record the Product Owner's own authorization and which are agent-written interpretation. Until they are identified, this log does not attribute any interpretive part of D-051 to the Product Owner. This needs Product Owner review.

### 2.8 Product Owner's final approval of D-052 to D-059 (11 December 2026)

On 11 Dec 2026 the Product Owner gave final approval to the assignment of Decision Log IDs D-052 through D-059 to the eight §2.6 rows. The approved mapping is:

- D-052 → ADR D1
- D-053 → ADR D2
- D-054 → ADR D3
- D-055 → ADR D4
- D-056 → ADR D12
- D-057 → ADR D15
- D-058 → ADR D16
- D-059 → ADR D17

**Scope: ID assignment only.** This approval does not approve the ADR rev10 draft, PostgreSQL, row-level security (RLS), any implementation change, or any unresolved technical detail. The wording, Decision Status, qualifications and approval basis of the eight decisions are unchanged (§2.6).

**Events of 10 Dec 2026 keep their date.** The instruction to assign the IDs subject to verification and review, the check that the IDs were unused and unreserved, and the clarification of §2.6 took place on 10 Dec 2026 (§2.7 and the change log at the end of this document).

### 2.9 `OI-017` preferred design basis for continued technical design, and planning approvals (12 December 2026)

| ID | Date | Decision / direction | Decision Status | Qualification | Recorded as | Rationale and impact | Supersession and links |
|---|---|---|---|---|---|---|---|
| D-060 | 12 Dec 2026 | PostgreSQL with one shared schema, and row-level security enabled and forced on every tenant-owned table, is the preferred design basis for continued technical design of database-enforced tenant isolation under `OI-017`. The Organization is the tenant (D-049). This is not final architecture adoption. It does not approve the draft ADR, installation, a version or driver, implementation, code changes, merge or deployment. `OI-017` stays OPEN. | CONFIRMED | VALIDATION REQUIRED | CONFIRMED (Product Owner, 12 Dec 2026: preferred design basis for continued technical design) | `SECURITY_GOVERNANCE.md` §5 and `BR-ROLE-01` require the database itself to enforce isolation, which SQLite cannot do (Codex High finding). No isolation behaviour has been tested on a running PostgreSQL server. | Follows the 2 Dec 2026 direction below. Draft ADR §2, §4. Impacts `SYSTEM_ARCHITECTURE.md` §4 (database candidate) |

**Planning approvals given the same day (substance; no Decision ID):**

| Subject | Product Owner approval |
|---|---|
| Local trial before final ADR approval | Approved in principle: a small local trial with synthetic data only, to produce the evidence that some open decisions need (ADR D8 and D18). The exact version, installation method and tests are to be presented first. Installation needs a separate approval. |
| Security review (ADR D14) | Two stages: Codex reviews the design for development; an outside specialist reviews before the pilot. No reviewer is engaged and no spending is approved. |
| Decision package recommendations for ADR D2 and D5 to D11 | Used as planning assumptions only. These items stay OPEN until tested and decided. |

**Correction: the 2 December 2026 direction.** Records written on 10 Dec 2026 said that the draft ADR's "APPROVED DIRECTION" list had no traceable Product Owner approval. That was wrong: the earlier session records had not been searched. The local Claude Code session record of 2 Dec 2026 shows that the Product Owner:

- accepted PostgreSQL with one shared schema and row-level security "as the preferred architecture direction", as "approval to continue technical design only" and not approval to install or implement (22:28 local time);
- approved the 11 points "for further documentation and review" (22:33 local time).

It was an approval of a design direction, not of adoption, installation or the draft ADR. The 10 and 11 Dec 2026 statements in §2.7 and §2.8 that PostgreSQL and row-level security were unapproved are kept as the record of those dates; D-060 now states the position.

### 2.10 Records added in the documentation consolidation (12 December 2026; includes D-061)

The Product Owner's assignment of 12 Dec 2026 ("Final documentation consolidation, governance alignment & execution readiness") authorizes documentation corrections. It does not authorize implementation, installation, architecture approval, commits or deployment. This section approves nothing new. Its one entry, D-061, records an existing requirement.

**A. Offline work: an established requirement that was never recorded here.** In the local session record of 30 Nov 2026, the Product Owner stated:

> "PPG must support appropriate work during intermittent network outages, with safe synchronization when connectivity returns."

The Product Owner called it an existing product requirement, not a new optional feature, and asked that its existence not be put to them for approval again.

- **Established:** the requirement itself.
- **Not decided:** which workflows work offline, data integrity, conflict resolution, security and synchronization boundaries, which confidential records may be on devices, and whether opening records captured offline count as evidence. See candidate 19 in `OPEN_ISSUES.md` §5.1.
- **Now recorded in:** `PRODUCT_VISION.md` §5.3, `SYSTEM_ARCHITECTURE.md` §9, `SECURITY_GOVERNANCE.md` §10, `IMPLEMENTATION_ROADMAP.md` Phase 3.

| ID | Date | Decision | Decision Status | Qualification |
|---|---|---|---|---|
| D-061 | 30 Nov 2026 | PPG must support appropriate work during intermittent network outages, with safe synchronization when connectivity returns. | CONFIRMED | The requirement only. Scope and design are open |

The ID was assigned on 12 Dec 2026 with the approval recorded in §2.11.

**B. Follow-up actions now done.** D-048, D-049 and D-050 list documentation follow-ups marked "not yet done". Their approved text is unchanged.

| Entry | Follow-up | Done on 12 Dec 2026 in |
|---|---|---|
| D-048 | Align `BR-FEE-04`, `BR-NR-02` and K8 | `BUSINESS_RULES.md` (K8 closed); note in `PROJECT_CONSTITUTION.md` §5 |
| D-049 | Mark D-029 PARTLY SUPERSEDED; align `BR-ORG-05`; update `OI-030` | §2 and §3 of this log; `BUSINESS_RULES.md`; `OPEN_ISSUES.md` (`OI-030` not closed) |
| D-050 | Align the Roadmap, Architecture §10, Blueprint Gate 7 and Security §9 | Dated notes in all four files |

The D-049 and D-050 follow-ups ask for separate Product Owner approval. These edits rely on the 12 Dec 2026 assignment and wait for the Product Owner's review.

**C. Discrepancy in D-051, for the Product Owner.** D-051 says: "No earlier recorded authorization exists." The local session record of 30 Nov 2026 (22:58 local time) contains this Product Owner instruction: "You are authorized by the Product Owner to begin implementation of the first working PPG feature." It also says to proceed "despite the previous D-012 pause".

- D-051's approved text is **not changed**.
- The instruction came before the first Feature 01 commit (`7ffc8bb`, 23:11 local time the same day).
- Whether D-051 should be corrected, or its sentence means only "no recorded feature-gate approval", is for the Product Owner to say. This joins the open D-051 wording question in §2.7.

### 2.11 Separation between FCPs inside one Organization (Product Owner, 12 December 2026)

**Question put to the Product Owner:** "Should each FCP be a protected boundary inside its Organization, enforced in the database, as I recommend?"
**Answer:** "Yes, separate FCPs"

| ID | Date | Decision | Decision Status | Qualification |
|---|---|---|---|---|
| D-062 | 12 Dec 2026 | Each FCP is a protected boundary inside its Organization, and the database enforces that boundary. | CONFIRMED | Principle only. Design and access details are open |

**IDs (D-061 to D-064):** on 12 Dec 2026 the Product Owner was asked "Should I assign D-061 to D-064 to these four records?" and answered "Yes, assign the IDs". The approval covers ID assignment only; no decision wording, status or scope changed. The next unused ID is D-065.

**Effect**
- Settles the point that D-049 left undecided. D-049 is unchanged: the Organization is still the tenant, and FCPs are not separate tenants.
- Belonging to an Organization does not, by itself, give access to the data of every FCP in it.
- The `OI-017` draft must add this boundary to its keys, row policies and tests.

**Follow-up decision, same day**

**Question:** "Should Organization administrators be blocked from FCP procurement data by default?"
**Answer:** "Yes, block by default"

| ID | Date | Decision | Decision Status | Qualification |
|---|---|---|---|---|
| D-063 | 12 Dec 2026 | Organization administrators are blocked from FCP procurement data by default. | CONFIRMED | Principle only. Whether and how an exception may be granted is open |

The recommendation shown with the question was that an Organization administrator manages accounts and FCP records, but sees no FCP's prices, bids or plans without a separate, recorded role. The Product Owner's answer covers the default block. The exception role is not designed or approved.

**Second follow-up decision, same day**

**Question:** "Should the PF approve every FCP staff assignment before it takes effect?" It was asked for the Compassion/FCP profile.
**Answer:** "Yes, PF approves"

| ID | Date | Decision | Decision Status | Qualification |
|---|---|---|---|---|
| D-064 | 12 Dec 2026 | In the Compassion/FCP profile, the PF approves every FCP staff assignment before it takes effect. | CONFIRMED | Compassion/FCP profile only; not a universal rule |

- It confirms the Product Owner's earlier comment in the Supplier Anonymity note §6, which no rule had recorded.
- **Not decided:** who approves when the PF is absent (candidate 21), who approves the PF's own access, whether removing a person also needs approval, and how the first users of a new FCP are set up.
- No Business Rule ID was added. Adding one needs Product Owner approval.

**Not decided**
1. Which other Organization-level roles may see several FCPs, and who may grant an exception to the administrator block, for what reason and for how long.
2. How a PF gets access to an assigned cluster (`BR-ORG-06`, `OI-029`, `OI-103`).
3. Whether users of one FCP may see the names of the other FCPs. Feature 01 shows the whole FCP list to every member of the Organization.
4. Which data belongs to the Organization and which to one FCP (for example suppliers and policy profiles).
5. Which body is "the Organization" in the pilot.

**Not authorized by this decision:** installation, code changes, merge, deployment, or final approval of the ADR.

### 2.12 Documentation Phase closed; working baseline accepted (Product Owner, 12 December 2026)

**Question:** "Do you approve A1 to A3: the local commit, the working baseline, and preparing the trial plan?" (`06_EXECUTION_READINESS/CONSOLIDATION_REPORT_2026-12-12.md` §6)
**Answer:** "Yes, accept baseline"

| Action | Effect |
|---|---|
| A1 | One local commit of the consolidated documentation. No push or merge. A new encrypted backup follows; the Product Owner enters the password |
| A2 | The documents are the **working baseline for execution**. This is not the formal v0.3 sign-off: the Codex review (A-19) comes first, early in execution |
| A3 | Claude prepares the `OI-017` local trial plan. The plan installs nothing |

**Not authorized:** PostgreSQL download or installation, running the trial, final ADR approval, code changes, new packages, Feature 02, push, merge, deployment, real data.

No Decision ID is assigned to this record. The next unused ID is D-065.

---

## 3. Supersession record

| Earlier entry | Replaced by | Scope | Status of the earlier entry | Approval |
|---|---|---|---|---|
| D-001 | D-039 | Full — the product name | SUPERSEDED | A-05 |
| D-013 | D-040 | Full — two-PC development | SUPERSEDED | A-06 |
| v0.2 D-033 (Office PC conditions) | D-040 | Full | SUPERSEDED | A-06 |
| D-014 | D-040 | Partial — only the assumption of two PCs. Hardware details kept as history only. | PARTLY SUPERSEDED; remaining part CONFIRMED; qualification HISTORICAL ONLY | A-06, A-07 clarification |
| D-016 | D-040, D-042 | Partial — only generating Graphify separately on two PCs. Local MCP evaluation context kept. | PARTLY SUPERSEDED; remaining part CONFIRMED | A-06, A-07 clarification |
| v0.2 D-037 | D-039 | Partial — only the FCP product-name portion. The Master Document proposal is kept. | PARTLY SUPERSEDED; remaining part PROPOSED | A-06, A-07 clarification |
| D-012 | D-050 | Full — research gate before coding and final architecture decisions | SUPERSEDED | Product Owner, 2 Dec 2026 (D-050) |
| D-029 | D-049 | Partial — only the first sentence ("Each FCP is its own tenant"). The PF Oversight Agreement and the supplier platform account are kept. | PARTLY SUPERSEDED; remaining part PROPOSED | Product Owner, 2 Dec 2026 (D-049); recorded 12 Dec 2026 (§2.10) |

The root 27 Nov edition recorded: "Any prior decision requiring synchronization across two development PCs is SUPERSEDED by D-031" and "Earlier product identity “FCP Procurement Governance” is SUPERSEDED by D-030". Under A-03 those references read **D-040** and **D-039**. Historical versions remain in the archive for traceability and must not be treated as current instructions.

---

## 4. Label parts with no approved match (pending Product Owner decision)

The approved vocabulary (A-07) has no exact match for the words below. They stay word for word in "Recorded as". None of them has been turned into a Decision Status or a Qualification.

| Decision | Recorded as | Part with no approved match |
|---|---|---|
| D-011 | CONFIRMED PRODUCT DIRECTION; COMMERCIAL DETAILS OPEN | PRODUCT DIRECTION |
| D-012 | CONFIRMED PROCESS CONSTRAINT | PROCESS CONSTRAINT |
| D-015 | CONFIRMED DIRECTION | DIRECTION |
| D-016 | CONFIRMED DIRECTION | DIRECTION |
| D-020 | USER SELECTED; VERIFY CURRENT TERMS | USER SELECTED; VERIFY CURRENT TERMS (the whole label; "USER SELECTED" is not one of the five statuses) |
| D-022 | PROPOSED PRACTICAL FORMAT | PRACTICAL FORMAT |
| D-027 | CONFIRMED (follows D-023) | (follows D-023) — a link to another decision, not a qualification |
| D-038 | PROPOSED (direction from the Product Owner; corrected text awaits acceptance) | the note in brackets |
| D-043 | CONFIRMED PRODUCT REQUIREMENT; mechanism constrained | PRODUCT REQUIREMENT |
| D-045 | CONFIRMED PRODUCT REQUIREMENT; policy details open | PRODUCT REQUIREMENT |
| D-046 | CONFIRMED PRODUCT REQUIREMENT; authority matrix open | PRODUCT REQUIREMENT; authority matrix open (no exact match; not forced into POLICY DETAILS OPEN) |

---

## 5. Decisions needing formal organizational validation

- Procurement thresholds and the direct-purchase conflict (`OI-001`).
- Tender publication and radio announcement requirements (`OI-003`).
- Fee amounts, payment channels and refunds (`OI-005`, `OI-006`).
- Complaint and appeal authority and deadlines (`OI-009`).
- Disclosure scope and redaction (`OI-010`).
- Retention and legal requirements (`OI-011`).
- Pilot approval and approval of the online procurement procedure (`OI-004`).
- Supplier subscription terms (`OI-015`).
- Data hosting and data-protection compliance (`OI-034`).

*(Carried word for word from v0.2. Issue IDs have their v0.2 meanings.)*

---

## 6. Change protocol

Each new entry has: a unique ID, a date, the decision wording, a Decision Status, any Qualifications, the reason, the impacted documents, and whether it supersedes an earlier entry. Never delete an old entry. Never reuse an ID. When a decision is replaced, mark the old one SUPERSEDED or PARTLY SUPERSEDED and point to the new one. Never promote a PROPOSED entry without the Product Owner's explicit approval.

---

## Appendix A — ID mapping (A-04)

Every decision ID that has existed is listed. No ID is deleted or reused.

| v0.3 ID | v0.1 ID (08 Nov) | v0.2 ID (15 Nov) | Root ID (27 Nov) | Subject | Note |
|---|---|---|---|---|---|
| D-001 | D-001 | D-001 | D-001 | Project name is FCP Procurement Governance. | Root wording overwritten in place on 27 Nov; v0.2 wording restored (A-05). |
| D-002 | D-002 | D-002 | D-002 | The product is a Procurement Governance & Tender Management Platform,… | — |
| D-003 | D-003 | D-003 | D-003 | Initial reference context is Compassion International Rwanda FCP pract… | — |
| D-004 | D-004 | D-004 | D-004 | Build a multi-tenant, configurable policy platform. Compassion setting… | — |
| D-005 | D-005 | D-005 | D-005 | The PD controls when the procurement plan is published. An unpublished… | — |
| D-006 | D-006 | D-006 | D-006 | Tender DAO payment goes directly to the FCP bank. The Accountant verif… | — |
| D-007 | D-007 | D-007 | D-007 | The Accountant does delivery Quality Verification. The PD records a se… | — |
| D-008 | D-008 | D-008 | D-008 | FCP-paid transport must not be added to a supplier's price. Tender con… | — |
| D-009 | D-009 | D-009 | D-009 | If 3 or more bids are on time but fewer than 3 pass document eligibili… | — |
| D-010 | D-010 | D-010 | D-010 | Every award needs PF approval under the initial FCP profile. | — |
| D-011 | D-011 | D-011 | D-011 | Open tenders can be viewed publicly. Access to activated tenders needs… | — |
| D-012 | D-012 | D-012 | D-012 | Pause coding and final architecture decisions until a study of P2P-Tug… | — |
| D-013 | D-013 | D-013 | D-013 | Hybrid development across a Home PC and an Office PC. | — |
| D-014 | D-014 | D-014 | D-014 | Both PCs run Windows 11 with 8 GB RAM. Home PC is an HP EliteBook 820… | — |
| D-015 | D-015 | D-015 | D-015 | A private GitHub repository is the central source repository. | — |
| D-016 | D-016 | D-016 | D-016 | Graphify graph is generated locally on each PC. Evaluate a local MCP f… | — |
| D-017 | D-017 | D-017 | D-017 | No Obsidian in the first toolchain. | — |
| D-018 | D-018 | D-018 | D-018 | No local AI model in the first toolchain. | — |
| D-019 | D-019 | D-019 | D-019 | Claude Code is primary developer. Codex does independent review. | — |
| D-020 | D-020 | D-020 | D-020 | Claude Max 5x (USD 100/month) is the intended plan. | — |
| D-021 | D-021 | D-021 | D-021 | Prepare foundation documents and the Development Environment Blueprint… | — |
| D-022 | D-022 | D-022 | D-022 | Core engineering Markdown documents are in English. | — |
| D-023 | — | D-023 | not used | Technical Validation Decision Record 01. GitHub Free with a private re… | v0.2 meaning kept |
| D-024 | — | D-024 | not used | Document hierarchy and the "one rule, one home" rule (PROJECT_CONSTITU… | v0.2 meaning kept |
| D-025 | — | D-025 | not used | Roadmap phase numbers (IMPLEMENTATION_ROADMAP.md) are authoritative. "… | v0.2 meaning kept |
| D-026 | — | D-026 | not used | One status vocabulary for all documents, mapped to the Master Document… | v0.2 meaning kept |
| D-027 | — | D-027 | not used | Correction: the Blueprint and Roadmap said "protect the main branch".… | v0.2 meaning kept |
| D-028 | — | D-028 | not used | Use native Windows 11 (PowerShell) as the default for Claude Code, Cod… | v0.2 meaning kept |
| D-029 | — | D-029 | not used | Each FCP is its own tenant. A PF works through a recorded Oversight Ag… | v0.2 meaning kept |
| D-030 | — | D-030 | reused for "Official name PPG" → now D-039 | "Accountant together with PD" for delivery means they may inspect toge… | v0.2 meaning kept |
| D-031 | — | D-031 | reused for "One PC" → now D-040 | Method bands must be complete (no gaps, no overlaps, boundaries stated… | v0.2 meaning kept |
| D-032 | — | D-032 | reused for "Blueprint v1.0 governs" → now D-041 | Before installing Graphify: check the package and its publisher from t… | v0.2 meaning kept |
| D-033 | — | D-033 | reused for "Claude/Codex roles" → now D-042 | Conditions for the Office PC: written permission to use it, a separate… | v0.2 meaning kept |
| D-034 | — | D-034 | reused for "Protected DAO download" → now D-043 | Publication channels, minimum announcements and minimum days are polic… | v0.2 meaning kept |
| D-035 | — | D-035 | reused for "PF process access" → now D-044 | Every business rule has an ID (BR-…). Acceptance criteria refer to tho… | v0.2 meaning kept |
| D-036 | — | D-036 | reused for "Physical originals" → now D-045 | No emergency access to sealed bids by default. | v0.2 meaning kept |
| D-037 | — | D-037 | reused for "Price against budget" → now D-046 | The Master Document v1.3 uses the name FCP Procurement Governance and… | v0.2 meaning kept |
| D-038 | — | D-038 | not used | Documentation and prompt formatting standard: Markdown first; XML-styl… | v0.2 meaning kept |
| D-039 | — | — | D-030 | Official product name is Partnership Procurement Governance (PPG). | Renumbered (A-03) |
| D-040 | — | — | D-031 | Use one development PC; the former home/office two-PC synchronization… | Renumbered (A-03) |
| D-041 | — | — | D-032 | Final Development Environment Blueprint v1.0 governs the initial engin… | Renumbered (A-03) |
| D-042 | — | — | D-033 | Claude Code is primary implementer; Codex is independent review-only b… | Renumbered (A-03) |
| D-043 | — | — | D-034 | DAO should be published online as a protected tender document; after A… | Renumbered (A-03) |
| D-044 | — | — | D-035 | PF must have role-scoped access to assigned procurement process inform… | Renumbered (A-03) |
| D-045 | — | — | D-036 | At opening, suppliers present required physical originals to FCP; FCP… | Renumbered (A-03) |
| D-046 | — | — | D-037 | Platform must compare supplier price with approved budget and show var… | Renumbered (A-03) |
| D-047 | — | — | — | Interim documentation merge policy (temporary, at most 30 days). | Added 30 Nov 2026 (§2.2) |
| D-048 | — | — | — | PPG never collects or processes DAO funds; universal rule for every tenant. | Added 30 Nov 2026 (§2.2) |
| D-049 | — | — | — | Organization is the tenant; multiple FCPs may belong to one Organization. | Added 2 Dec 2026 (§2.3) |
| D-050 | — | — | — | Compassion Rwanda FCP pilot first; competitor research no longer a prerequisite (replaces D-012). | Added 2 Dec 2026 (§2.4) |
| D-051 | — | — | — | Feature 01 development gate approved from 2 Dec 2026; existing code accepted as candidate; not retroactive; no merge, pilot or production approval. | Added 2 Dec 2026 (§2.5) |
| D-052 | — | — | — | Organization display names are globally unique, case-insensitive and normalized; the `organization_id` UUID is the identity (principle). | Added 6 Dec 2026 (§2.6, ADR D1); ID assigned 11 Dec 2026 |
| D-053 | — | — | — | Password hashing and verification in the application layer, not in the database (principle only; not final architecture approval). | Added 6 Dec 2026 (§2.6, ADR D2); ID assigned 11 Dec 2026 |
| D-054 | — | — | — | Logout audit-write failure: option B (revoke the session, record the failure separately, never report false success); mechanism OPEN. | Added 6 Dec 2026 (§2.6, ADR D3); ID assigned 11 Dec 2026 |
| D-055 | — | — | — | Record relevant authorization denials without raw caller text or secrets; access-controlled (principle). | Added 6 Dec 2026 (§2.6, ADR D4); ID assigned 11 Dec 2026 |
| D-056 | — | — | — | Schema drift check fails closed; a network outage is not automatically drift (design PROPOSED). | Added 6 Dec 2026 (§2.6, ADR D12); ID assigned 11 Dec 2026 |
| D-057 | — | — | — | Only authorized roles read audit events; reading is auditable; least privilege (principle; matrix OPEN). | Added 6 Dec 2026 (§2.6, ADR D15); ID assigned 11 Dec 2026 |
| D-058 | — | — | — | Reseeding base/reference data is a controlled process that never resets or deletes existing users' passwords; individual password resets use a separate controlled, auditable process (principle; no implementation change authorized). | Added 6 Dec 2026 (§2.6, ADR D16); ID assigned 11 Dec 2026 |
| D-059 | — | — | — | Truncate guards are deterrence and detection, not an absolute security boundary. | Added 6 Dec 2026 (§2.6, ADR D17); ID assigned 11 Dec 2026 |
| D-060 | — | — | — | PostgreSQL with one shared schema and forced row-level security is the preferred design basis for continued technical design of tenant isolation under `OI-017`; not final architecture adoption, and no ADR, installation, implementation, merge or deployment approval. | Added 12 Dec 2026 (§2.9) |
| D-061 | — | — | — | PPG supports appropriate work during network outages, with safe synchronization (requirement only; scope and design OPEN). | Stated 30 Nov 2026; added 12 Dec 2026 (§2.10) |
| D-062 | — | — | — | Each FCP is a protected boundary inside its Organization, enforced in the database (principle only). | Added 12 Dec 2026 (§2.11) |
| D-063 | — | — | — | Organization administrators are blocked from FCP procurement data by default (principle only). | Added 12 Dec 2026 (§2.11) |
| D-064 | — | — | — | The PF approves every FCP staff assignment before it takes effect (Compassion/FCP profile only). | Added 12 Dec 2026 (§2.11) |

**Historical references to the former root IDs.** These original files cite the 27 Nov numbers and are not edited (A-23). Read them through this table:

- `PPG_REQUIREMENTS_ADDENDUM_v1.1.md` (top-level folder), line 3: "D-034 to D-037" → D-043 to D-046.
- Root `DECISION_LOG.md` (original, 27 Nov), lines 54–57, 60–61 and 69–72: D-030 to D-037 → D-039 to D-046.
- `README.md`, `DOCUMENT_REGISTER.md`, `00_READ_FIRST/FINAL_DOCUMENT_HANDOFF_PROCESS.md` and `00_READ_FIRST/README_FIRST.md` are living files; their working copies are updated to the new numbers.
- Business Rules v0.2 and the Business Rules Audit cite D-011 and OI numbers with their v0.2 meanings; these remain valid.

## Appendix B — Historical wording (kept word for word)

**B.1 D-001 — the three recorded versions**

- v0.1 (08 Nov 2026): | D-001 | 03 Nov 2026 | Project name is **FCP Procurement Governance**. | CONFIRMED | Use consistently in repository and project documents. |
- v0.2 (15 Nov 2026): | D-001 | 03 Nov 2026 | Project name is **FCP Procurement Governance**. | CONFIRMED | Use it in the repository and all documents. Older documents say "Procurement Governance Platform"; same product. |
- Root 27 Nov edition (overwritten in place): | D-001 | 03 Nov 2026 | Project name is **Partnership Procurement Governance (PPG)**. | CONFIRMED | Use consistently in repository and project documents. |

**B.2 D-011 status wording**

- v0.1 and root 27 Nov: `CONFIRMED PRODUCT DIRECTION; COMMERCIAL DETAILS OPEN` (used in this version, A-24).
- v0.2 (15 Nov 2026): `CONFIRMED DIRECTION; COMMERCIAL DETAILS OPEN`

**B.3 D-001 to D-022 as worded in v0.1 / root 27 Nov** (v0.2 reworded these in plain language; the v0.1 and root rows are identical except D-001)

| ID | Date | Decision / direction | Status | Rationale / consequence |
|---|---|---|---|---|
| D-001 | 03 Nov 2026 | Project name is **FCP Procurement Governance**. | CONFIRMED | Use consistently in repository and project documents. |
| D-002 | 03–06 Nov 2026 | Product is a Procurement Governance & Tender Management Platform, not only a tender advertising site. | CONFIRMED | Scope spans planning through delivery, complaints and audit. |
| D-003 | 03–06 Nov 2026 | Initial reference context is Compassion International Rwanda FCP practices; proposed pilot covers 11 FCPs subject to authorization. | CONFIRMED / VALIDATION REQUIRED | Do not represent pilot as formally approved. |
| D-004 | 03–06 Nov 2026 | Build a multi-tenant, configurable policy platform; Compassion settings are not universal defaults. | CONFIRMED | Supports other organizations without rewriting core logic. |
| D-005 | 05 Nov 2026 | PD controls when procurement plan is published; unpublished plan remains private. | CONFIRMED | Protects internal planning information. |
| D-006 | 05 Nov 2026 | Tender DAO payment goes directly to FCP bank; Accountant verifies; PD separately authorizes access. | CONFIRMED | Platform does not collect DAO funds; separation of duties. |
| D-007 | 05 Nov 2026 | Accountant performs delivery quality verification; PD records separate final acceptance. | CONFIRMED | Two-stage acceptance and separate evidence. |
| D-008 | 05 Nov 2026 | FCP-paid transport must not be added to supplier quotation; tender conditions must say so clearly. | CONFIRMED | Equal treatment and comparable quotations. |
| D-009 | 05 Nov 2026 | If 3+ bids are timely but fewer than 3 pass document eligibility, PF decides continue vs Cancellation Review. | CONFIRMED | Must not hard-code automatic outcome. |
| D-010 | 06 Nov 2026 | Every award requires PF approval under the initial FCP profile. | CONFIRMED | Approval, reason and timestamp recorded. |
| D-011 | 06 Nov 2026 | Public open-tender viewing; access to activated tenders requires registration/monthly subscription. | CONFIRMED PRODUCT DIRECTION; COMMERCIAL DETAILS OPEN | Implement only after subscription, access and legal terms are specified. |
| D-012 | 06 Nov 2026 | Pause coding/final architecture decisions pending deep competitor investigation of P2P-Tugure, e-Bid Rwanda, Irembo Procure and UMUCYO. | CONFIRMED PROCESS CONSTRAINT | Research findings should inform product gap and architecture. |
| D-013 | 08 Nov 2026 | Hybrid development environment across Home PC and Office PC. | CONFIRMED | User may switch PCs without carrying a laptop. |
| D-014 | 08 Nov 2026 | Both PCs run Windows 11 and have 8 GB RAM; Home PC is HP EliteBook 820 G4. | CONFIRMED | Keep tooling lightweight and test Graphify performance. |
| D-015 | 08 Nov 2026 | Private GitHub repository is the central source repository. | CONFIRMED DIRECTION | Git syncs source and approved docs across PCs; repository ownership/access still to configure. |
| D-016 | 08 Nov 2026 | Graphify local graph generation on each PC; evaluate local MCP for agents. | CONFIRMED DIRECTION | Avoid mandatory Graphify Cloud at the start; refresh graph after code changes/pulls. |
| D-017 | 08 Nov 2026 | No Obsidian in initial toolchain. | CONFIRMED | Project Constitution and version-controlled documentation are the primary knowledge base. |
| D-018 | 08 Nov 2026 | No local AI model in initial toolchain. | CONFIRMED | Use hosted coding assistants; avoid local-model RAM requirements. |
| D-019 | 08 Nov 2026 | Claude Code is primary developer; Codex performs independent review. | CONFIRMED | User is familiar with this coding workflow; reduces conflicting parallel edits. |
| D-020 | 08 Nov 2026 | Claude Max 5x ($100/month) is the intended subscription for faster intensive development. | USER SELECTED; VERIFY CURRENT TERMS | Selected to reduce interruptions from Pro usage limits; not unlimited. |
| D-021 | 08 Nov 2026 | Prepare foundation documents and Development Environment Blueprint before Graphify installation or coding. | CONFIRMED | Preserve project decisions outside long chat history. |
| D-022 | 08 Nov 2026 | Use English for core engineering Markdown documents. | PROPOSED PRACTICAL FORMAT | Supports technical handoff; can provide Kinyarwanda explanatory companion if requested. |

---
## Revision notes (0.2 → 0.3, 28 Nov 2026)

- Merged v0.2 (D-001 to D-038) with the root 27 Nov decisions (A-02).
- Renumbered root D-030 to D-037 as D-039 to D-046, each with its former ID (A-03). Mapping in Appendix A (A-04).
- Restored D-001 to its v0.2 wording and marked it SUPERSEDED by D-039 (A-05).
- Recorded full and partial supersessions (A-06) and the remaining-part statuses (A-07 clarification).
- Separated Decision Status from Qualification; kept every original label word for word in "Recorded as" (A-07). Label parts with no approved match are listed in §4 for a Product Owner decision.
- Set the D-011 recorded wording to "CONFIRMED PRODUCT DIRECTION; COMMERCIAL DETAILS OPEN" and kept the v0.2 wording in Appendix B (A-24).
- Did not promote D-028 or v0.2 D-032; distinguished v0.2 D-032 from D-041 (A-21).
- Recorded that the Technical Validation Report cannot supersede D-012 (A-16).
- Changed the PROPOSED definition. v0.2 said a PROPOSED entry "becomes accepted when the Product Owner accepts the baseline or the entry". Under the Product Owner's 27 Nov instruction, accepting v0.2 as the baseline did not approve its content, so v0.3 requires explicit approval of each entry.
- No decision was promoted to CONFIRMED.

## Additions after v0.3 (30 Nov 2026)

- Added §2.2 with D-047 and D-048, both explicitly approved by the Product Owner on 30 Nov 2026, and their Appendix A rows. The version label stays 0.3 (working copy). No existing entry was changed.
- 2 Dec 2026: added §2.3 with D-049, explicitly confirmed by the Product Owner on 2 Dec 2026, and its Appendix A row. No existing entry was changed; D-029, `BR-ORG-05` and `OI-030` keep their current status pending the follow-up actions listed in D-049.
- 2 Dec 2026: added §2.4 with D-050, explicitly confirmed by the Product Owner on 2 Dec 2026, and its Appendix A row; marked D-012 SUPERSEDED (§2 and §3). D-012's wording is unchanged.
- 2 Dec 2026: added §2.5 with D-051, explicitly confirmed by the Product Owner on 2 Dec 2026, and its Appendix A row. No existing entry was changed.
- 6 Dec 2026: added §2.6, recording Product Owner agreements on `OI-017` ADR items D1, D2, D3, D4, D12, D15, D16 and D17.
  - No Decision Log ID was assigned (the Product Owner's instruction said not to invent IDs), so there are no Appendix A rows.
  - Assigning IDs needs Product Owner approval.
  - No existing entry was changed.
- 10 Dec 2026: corrected §2.6 on Product Owner instructions communicated on 10 Dec 2026 (§2.7).
  - **Unchanged:** all eight rows keep Decision Status CONFIRMED, their qualifications, their ID "Pending" and their item wording (except ADR D2, below). Every "Recorded as" value keeps its 6 Dec 2026 wording except ADR D2's.
  - **Title and introduction rewritten.** They now separate what is CONFIRMED (only the principle in each row, agreed by the Product Owner on 6 Dec 2026), what stays OPEN (the unresolved implementation and technical details), and what is NOT APPROVED (PostgreSQL, row-level security, the draft ADR and its "APPROVED DIRECTION" list). The previous title, "Product Owner agreements on the `OI-017` database ADR", could be read as approving the ADR.
  - **Each rationale now begins with what is CONFIRMED.** Where details are open, it adds that this is not final approval of the design or mechanism. These additions restate what each row already recorded as agreed or OPEN; no approval was added or widened.
  - **ADR D2 wording changes:**
    - After "not inside PostgreSQL", added "(the draft ADR's candidate database, which is not approved)".
    - "is not the adopted architecture" → "is not part of this principle". **Substantive:** it removes the claim that an architecture has been adopted.
    - "Replaces the ADR's approved direction 4 …" → "Differs from item 4 of the draft ADR's §2 list …". **Substantive:** it removes the claim that the draft's direction 4 was approved.
    - "Recorded as" changed from "PO AGREED PRINCIPLE (6 Dec 2026)" to "PO AGREED IN PRINCIPLE (6 Dec 2026)", as the Product Owner instructed; the meaning is the same.
    - The rationale states: CONFIRMED for the principle only; NOT final approval of the complete password-verification architecture; PostgreSQL and database-side password verification NOT APPROVED.
    - Unchanged: the agreed principle (application-layer hashing and verification, no database-side verification, Argon2id only a candidate), the VALIDATION REQUIRED qualification, and the OPEN technical details.
  - No other wording was changed. The earlier §2.6 text was never committed, so it is not in Git history.
- 10 Dec 2026: added §2.7, recording the substance of Product Owner instructions communicated on 10 Dec 2026 through the review process. No new ID. No existing entry was changed.
- 11 Dec 2026: assigned Decision Log IDs D-052 to D-059 to the eight §2.6 rows, on the Product Owner's approval of 11 Dec 2026 (§2.8), and added their Appendix A rows.
  - Mapping: D-052 = ADR D1, D-053 = ADR D2, D-054 = ADR D3, D-055 = ADR D4, D-056 = ADR D12, D-057 = ADR D15, D-058 = ADR D16, D-059 = ADR D17.
  - Verified on 10 Dec 2026 before assignment: D-051 was the highest ID in use; none of D-052 to D-059 appears in any commit on any branch; no Decision ID is reserved.
  - The rows' wording, Decision Status, qualifications and "Recorded as" values are unchanged. An ID does not widen what is CONFIRMED.
  - §2.6's ID bullet, §2.7's title and introduction, and §2.7's §2.6 row were updated to match; §2.7 gained the row "§2.6: Decision IDs".
  - The 6 Dec 2026 bullet and the earlier 10 Dec 2026 bullet above describe the IDs as "Pending". They are kept as history.
- 11 Dec 2026: added §2.8, recording the Product Owner's final approval of the D-052 to D-059 assignment. One sentence in §2.7's introduction, which implied that the approval was given on 10 Dec 2026, now points to §2.8, as do the two references to the approval (§2.6 and the entry above). No decision wording or status was changed.
- 11 Dec 2026: clarified D-058 after the Product Owner confirmed that removing `--reset-passwords` is still the agreed outcome and that the code change needs separate approval. The decision's meaning, status and approval basis are unchanged. Also corrected the 10 Dec 2026 statement that the earlier §2.6 text remains in Git history.
- 12 Dec 2026: added §2.9 with D-060 (preferred design basis for continued technical design, not final architecture adoption; wording approved by the Product Owner), its Appendix A row, and three planning approvals without IDs. Corrected the statement that the draft ADR's "APPROVED DIRECTION" list had no traceable Product Owner approval, in the §2.6 introduction, the links cell of D-053 and the status notes of the six `OI-017` draft files. No decision wording or status of D-052 to D-059 was changed.
- 12 Dec 2026: added §2.10 (offline requirement, completed follow-ups, D-051 discrepancy). Recorded D-029 as PARTLY SUPERSEDED by D-049 in §2 and §3, as D-049 itself calls for. No new Decision ID. The wording of every decision is unchanged.
- 12 Dec 2026: added §2.11, the Product Owner's decisions to separate FCPs inside one Organization and to block Organization administrators from FCP procurement data by default, and that the PF approves FCP staff assignments in the Compassion/FCP profile.
- 12 Dec 2026: assigned D-061 (§2.10) and D-062 to D-064 (§2.11) with Product Owner approval. ID assignment only.
- 12 Dec 2026: added §2.12 (Documentation Phase closed, working baseline accepted). D-049 is unchanged.
- 10 Dec 2026, factual notes (no entry changed):
  - D-047's rationale says Codex "is not yet installed". Codex CLI 0.173.0 was used for the Feature 01 review on 2 Dec 2026. D-047's wording and its end date (no later than 30 Dec 2026) are unchanged.
  - The planning references PD-04, PD-15 (§2.2) and VS-2 (D-047) are not defined in any file in this repository.
  - D-051 says the Codex review report "is not yet saved in the repository". It is now saved as `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_FEATURE01_2026-12-02.md`. On 10 Dec 2026 the SHA-256 of its review text was verified against the final message in the local Codex session record.
  - D-051 follow-ups (i) and (ii) are prepared in the working tree. Follow-up (iii) is reflected in `app/README.md` ("Known limitations").
