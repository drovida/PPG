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

> **Note (14 Dec 2026), D-058: the separate approval was given on 12 December 2026.** The row above says that removing `--reset-passwords` needs its own approval. The Product Owner gave it in writing on 12 Dec 2026 ("Proceed with the approved D-058 implementation", item 1: remove the option from `app/scripts/seed-dev.ts`), and asked for the local commit the same day. The change is in commit `b10d55d`. This note records that approval late; it adds no decision and changes no wording. The controlled reseed process and the process for resetting one user's password stay open.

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

**Trial plan: preparation only, NOT approved (clarified by the Product Owner the same day).** Asked "Is the OI-017 trial plan itself approved, or only its preparation?", the Product Owner answered: "Only its preparation".
- `PPG_OI-017_LOCAL_TRIAL_PLAN_v1.0.md` is a draft. Its test arrangement (ADR blocker 7a) and evidence folder are not approved.
- Correction: an earlier, uncommitted version of this entry recorded the plan as approved, based on the answer "Yes, approve plan" to "Do you approve the trial plan, so I can write the test scripts?". The clarification above replaces that reading.
- Download, installation and running the trial are not approved.

No Decision ID is assigned to this record. The next unused ID is D-065.

### 2.13 FCP codes and FCP name correction (Product Owner, 13 December 2026)

The Product Owner gave both decisions in writing on 13 Dec 2026, after testing Feature 01 in a browser. They asked for D-065 for the first and for "the next available appropriate ID" for the second.

| ID | Date | Decision | Decision Status | Qualification |
|---|---|---|---|---|
| D-065 | 13 Dec 2026 | Every FCP code is mandatory. PPG never generates or invents FCP codes; the responsible organization assigns the code. FCP codes are globally unique across the entire PPG platform, not merely within an organization. A code stays permanently reserved after its FCP is phased out and is never reused, including across different organizations. Existing security, audit and tenant-isolation controls are preserved. | CONFIRMED | — |
| D-066 | 13 Dec 2026 | Feature 01 is extended, narrowly: users with the appropriate existing authorization can correct an FCP's name when it was entered incorrectly. The FCP code cannot be changed, and an FCP is never permanently deleted. The FCP's identity, creation history and procurement records are preserved. The audit trail records each correction with the responsible user and the time. No new role or permission is introduced. The capability does not extend to Organization names or other fields. | CONFIRMED | Feature 01 scope extension, for the FCP name only |

**Reason:** FCP codes are official identifiers given by the organization, so a code must always point to one FCP. A typing mistake in a name must be correctable without losing history.

**Links:** both add to D-051 (b). D-051's wording is unchanged, and everything it lists as out of scope stays out of scope. Neither supersedes an earlier entry. D-049 is unchanged.

**How Feature 01 applies them (implementation notes, not decision wording)**
- "Appropriate existing authorization" is read as the Organization administrator, the only role that can add FCPs under D-051 (b).
- Letter case is ignored when codes are compared, as before.
- A name correction needs a reason, because `BR-AUD-02` (CONFIRMED) lists the reason as part of an audit event.
- The rule also covers branches, because Feature 01 does not tell FCPs and branches apart.
- If an existing database holds one code twice, PPG does not open it and changes no record. A person must decide.

**Effect on tenant isolation:** a code can now be refused because another Organization uses it. An Organization administrator can therefore learn that a code exists somewhere in PPG. This follows from the decision and cannot be avoided. The message never says which Organization or FCP has the code.

**Not decided**
1. How a code that was entered wrongly is corrected. Today it cannot be, and the wrong code stays reserved.
2. How an FCP is phased out: who decides, what is recorded and what users then see. PPG has no such function.
3. Whether repeated attempts to find used codes need a limit or an audit event (related: `OI-021`).

**Not authorized by these decisions:** merge, deployment, real data, or any other editing. No Business Rule ID was added; that needs Product Owner approval. The next unused Decision ID is D-067.

### 2.14 FCP code and child code in Rwanda (Product Owner, 13 December 2026)

The Product Owner stated the rule with one example on 13 Dec 2026. The general format was then put to them as a question, because no project document defined it. They answered: "Yes, apply as D-067".

| ID | Date | Decision | Decision Status | Qualification |
|---|---|---|---|---|
| D-067 | 13 Dec 2026 | PPG identifies FCPs by their official FCP code, never by a child code. An official Rwanda FCP code is exactly `RW` plus four digits, for example `RW0259`. A child code is the FCP code followed by a child identifier, for example `RW025900006`, and must not be accepted as an FCP code. The rule applies to every code that starts with `RW`. PPG keeps the exact official code, including its zeros: it never trims, removes or rewrites them. PPG never generates or invents FCP codes. | PARTLY SUPERSEDED | **PARTLY SUPERSEDED by D-068** (13 Dec 2026). Scope superseded: only the sentence "The rule applies to every code that starts with `RW`." Remaining part: **CONFIRMED**. Rwanda format only; no other country's format is assumed |

**Reason:** PPG governs the procurement of FCPs, not records about children. A code can never be changed and an FCP can never be deleted (D-065), so a child code accepted by mistake would stay in PPG permanently.

**Links:** adds to D-065 and D-051 (b). It supersedes no earlier entry, and their wording is unchanged.

**Known limit, accepted with the decision:** PPG does not record an Organization's country, so the rule looks only at the code. It therefore also binds any other Organization whose codes start with `RW`. If such an Organization uses another format, the rule must move into that Organization's policy settings (`PROJECT_CONSTITUTION.md` §2 and §3 principle 9).

**How Feature 01 applies it (implementation notes, not decision wording)**
- Small letters (`rw0259`) are refused with a message. They are not rewritten.
- Codes that do not start with `RW` follow the general rule: 1 to 50 letters, digits, dots, dashes or underscores.
- The check applies when an FCP is added. Existing records are not changed or re-checked.
- The refusal message never repeats the code, because it may identify a child. The refused code is not saved.

**Not decided**
1. The FCP code format of any other country. Until then, a child code from another country, or one typed without `RW`, is not recognized.
2. What to do if an existing database already holds a child code as an FCP code.

**Not authorized by this decision:** changing existing records, merge, deployment or real data. No Business Rule ID was added; that needs Product Owner approval. The next unused Decision ID is D-068.

> **Note (13 Dec 2026):** D-068 (§2.15) now decides where the Rwanda format applies. The "Known limit" above no longer exists, and codes that do not start with `RW` no longer follow a general rule. The text of this section is kept as history.

### 2.15 Country, FCP code format and pilot hierarchy (Product Owner, 13 December 2026)

The Product Owner clarified that `RW` is Rwanda's prefix, not a PPG prefix, reviewed three versions of a design proposal, and approved this step ("Step A") in writing on 13 Dec 2026. They asked for two new decisions and for the partial supersession of D-067.

| ID | Date | Decision | Decision Status | Qualification |
|---|---|---|---|---|
| D-068 | 13 Dec 2026 | Every Organization has one country, chosen from an approved country list. Its FCP code format is chosen from approved, versioned country and profile rules, never typed by an administrator. FCP codes are checked only against the format of their own Organization. Where no format is approved, no FCP can be added. The country does not select a format automatically. A platform administrator sets both values when creating an Organization, or once where a value is missing on an existing Organization. Once set, a value cannot be changed. The one-time assignment needs a reason and a confirmation and is audited. Existing FCP records and codes are never re-checked, changed or used to guess a country. | CONFIRMED | Approved format today: Compassion Rwanda, version 1 (`RW` plus four digits, D-067). Uganda and Kenya: pending authoritative confirmation |
| D-069 | 13 Dec 2026 | The pilot hierarchy is Compassion Rwanda → PFs → FCPs. Compassion Rwanda is one Organization in PPG, and all 462 Rwanda FCPs belong to it through their respective PFs. A PF is a Partner Facilitator: a person, not an area, cluster or organizational unit. Compassion Uganda and Compassion Kenya may each have their own Organization later. Higher Compassion levels may receive reports when authorized, but do not automatically get procurement management access. | CONFIRMED | Hierarchy only. PF functionality needs its own approved feature scope |

**Reason:** a code format belongs to the organization that issues the codes. Choosing it from the first letters of a code applied Compassion Rwanda's format to others, and accepted any other code inside Rwanda.

**Links**
- **D-067:** partly superseded by D-068 (§3). The Rwanda format, the ban on child codes and the exact preservation of codes stay CONFIRMED.
- **D-051:** its wording is unchanged. D-068 extends its scope narrowly: (a) and (d), the platform administrator sets and sees the country and code format; members of the Organization can see them; (f), the assignment is audited. Membership, roles and full policy profiles stay out of scope.
- **D-065 and D-066:** unchanged. FCP codes stay unique across PPG, and D-066 still covers FCP names only.
- **D-049:** unchanged. D-069 answers the open question "Which body is 'the Organization' in the pilot" (§2.11, "Not decided", item 5).
- **`BR-ORG-06` (PROPOSED)** says that a PF belongs to a separate oversight organization. That conflicts with D-069 and is to be resolved in the PF feature. The remaining part of D-029 (PROPOSED) is reviewed there too.

**Who maintains the formats:** the country office or another authoritative source supplies a format; the Product Owner approves it here; a developer adds it with tests (`app/src/code-formats.ts`); a platform administrator only selects it. An approved version is never edited. A new rule is a new version with its own decision, and moving an Organization to it needs separate approval.

**How Feature 01 applies D-068 (implementation notes, not decision wording)**
- The approved country list is Rwanda, Uganda and Kenya. *(Note of 14 Dec 2026: this was the list on 13 Dec 2026. Since D-070 only Rwanda is approved, and the database checks the country as well; see §2.16.)*
- The database itself refuses to change or clear a value once set, also when another program tries it (see "Never replaced" below). That a value is on the approved lists, and that a code fits the format, is checked by the server.
- The audit event for an existing Organization also records how many of its older codes do not fit the format. It records the number only, and the platform administrator does not see it.
- **A new Organization without a format** *(added 14 Dec 2026)*: D-068 says that the platform administrator sets both values at creation, and D-070 adds that a format is set "where one applies". The Product Owner confirmed on 14 Dec 2026 that such an Organization may be created, but only when the administrator chooses on purpose that no approved format applies yet. A format that was only left out is refused. The choice is kept in the audit event. The one-time assignment for existing Organizations is unchanged. Later the same day a Codex review proposed to require the Compassion format for every Organization in Rwanda. The Product Owner kept D-070 as it is: an Organization in Rwanda is not assumed to use that format. Only the wording of the choice was corrected, from "No approved format applies yet" to "This organization does not use an approved format".
- **Spaces around a code** *(added 14 Dec 2026)*: until that day PPG removed spaces around an entered FCP code, against D-067. It now refuses a code with anything before or after it.

**Separate safety change, approved the same day (no Decision ID):** PPG and its seed script refuse to start when `PPG_DB_PATH` does not name a database. Before, they silently opened `app/.data/ppg-dev.sqlite`.

**Never replaced: a correction approved by the Product Owner the same day (no Decision ID).** A check before the first use found that another program writing straight to the database file could still use SQLite's `REPLACE` to change a country, a format or an FCP code, or to remove an FCP and free its code. PPG itself could not. Two database rules now close this gap, and so enforce D-065 and D-068 as decided:
- **Rule A:** an Organization is never replaced (`organizations_no_replace`, `organizations_no_replace_update`).
- **Rule B:** an FCP is never replaced (`units_no_replace`, `units_no_replace_update`).

They are added when PPG opens a database. No record, table or index is changed. **Limit:** a person who can write to the database file can still remove these rules. They can also rename an Organization, change its id, or delete one without a country, after switching off SQLite's foreign key checks. Only restricted access to the file prevents that (`OI-017` covers the pilot and production database).

**Not decided**
1. The official FCP and child code formats of Uganda and Kenya. *(Note of 14 Dec 2026: since D-070 both countries also need operational approval first.)*
2. How a wrongly chosen country or format is corrected. Today it cannot be.
3. PF functionality: PF accounts, the assignment of FCPs to PFs, permissions, absence, and whether PFs run procurements themselves.
4. Which higher Compassion levels get which reports, and who authorizes them.

**Not authorized by these decisions:** PF functionality, membership or role management, real data, merge or deployment. No Business Rule ID was added; that needs Product Owner approval. The next unused Decision ID is D-070. *(Note of 14 Dec 2026: D-070 is now used, §2.16.)*

### 2.16 Country governance and Rwanda-only operation (Product Owner, 14 December 2026)

The Product Owner asked for a worldwide country model in which each country is approved separately, with only Rwanda approved now. They approved the wording of D-070 and "Stage A" in writing on 14 Dec 2026.

| ID | Date | Decision | Decision Status | Qualification |
|---|---|---|---|---|
| D-070 | 14 Dec 2026 | PPG keeps four matters separate. **(1) Global country catalogue:** the complete list of officially assigned ISO 3166-1 codes. A country in the catalogue is not thereby approved for PPG. **(2) Operational approval:** PPG may be used only in countries the Product Owner has approved in this log. Rwanda is the only approved country. New organizations in any other country are refused. **(3) FCP code formats:** each format belongs to one country and one programme, is versioned, and needs its own approval. Approving a country approves no format, and an organization in Rwanda is not assumed to use the Compassion format. **(4) Organization assignment:** a platform administrator gives an organization one approved country and, where one applies, one approved format. Each is set once, as D-068 states. Approving a further country requires a new Product Owner decision and an auditable administrative action. Existing records are never rewritten, deleted or revalidated because an approval changes. | CONFIRMED | Approves no pilot, production use, real data, Uganda, Kenya or new format |

**Reason:** the 13 Dec 2026 list mixed three questions: which countries exist, where PPG may operate, and which code format applies.

**Links**
- **D-068:** wording, status and history unchanged. Its "approved country list" is now the list of operationally approved countries. Nothing is superseded.
- **D-050, D-051, D-065, D-067 and D-069:** unchanged. A possible conflict between D-065 and later expansion is recorded as candidate 26 in `OPEN_ISSUES.md` §5.1.

**How Feature 01 applies D-070 (implementation notes, not decision wording)**
- **Catalogue** (`app/src/countries.ts`): 249 codes. The authority is ISO 3166-1. The list was copied from the IANA Language Subtag Registry of 30 Nov 2026 (free to use, CC0), without its 12 region codes that ISO has not officially assigned. The United Nations M49 list has the same codes except `TW`. The catalogue is updated by hand after a change by ISO, with a review, and a code in use is never removed.
- **ISO count confirmed:** on 14 Dec 2026 the Product Owner checked ISO's Online Browsing Platform. It shows 249 officially assigned alpha-2 codes, the same number as the catalogue.
- **Still outstanding:** a code-by-code comparison of the catalogue with ISO's own list. An equal count does not prove that every code is the same. ISO's website refused the automated visit. Date and result are to be recorded here.
- **Approval:** one entry in `app/src/countries.ts` that names the decision. No administrator can approve a country in PPG.
- **Enforcement:** the server and the database both refuse any other country, for a new Organization and for a missing value. Both use the same list; the two database rules are made anew each time PPG starts (`organizations_country_approved_insert`, `organizations_country_approved_update`). They look only at a country being entered, never at existing records.
- **Limits:** a person who can write to the database file can remove the rules. PPG puts them back at its next start but does not correct what was written meanwhile. An invented *format* is still checked by the server only.

**Stage A acceptance status (14 Dec 2026, updated the same day): 7 of 8 criteria met; criterion 1 is partially met**

| # | Criterion | Status |
|---|---|---|
| 1 | The catalogue has every officially assigned ISO 3166-1 code and no other, compared with ISO's own list | **Partially met** |
| 2 | Only Rwanda is approved, and every approved country exists in the catalogue | Met |
| 3 | The server refuses every other country, for a new Organization and for a missing value | Met |
| 4 | The database refuses the same through direct writes, including `REPLACE` | Met |
| 5 | Compassion Rwanda, version 1, is the only format and is never selected automatically | Met |
| 6 | Repeated upgrades leave every existing row identical | Met |
| 7 | The full test suite and the strict type-check pass, then the synthetic preview is upgraded | Met (again, for the exact files of commit `b6db5bd`) |
| 8 | The development database with real records is untouched, the implementation assigned no country, and nothing was committed | Met. The work was committed later, with the Product Owner's approval (below) |

- **Verified for criterion 1:** the count of 249 (above), and a code-by-code cross-check with two independent lists on 14 Dec 2026. All 249 codes are current in the EU Publications Office country table (9 Dec 2026). The UN M49 list has 248 of them; it leaves out `TW`. No other code is missing from either list. All 249 codes are also in the IANA registry (30 Nov 2026), but the catalogue was copied from it, so that is a check of the copying and not independent evidence. The IANA and EU lists also hold codes that PPG treats as reserved, not officially assigned (for example `EU` and `IC`).
- **Outstanding for criterion 1:** the direct code-by-code comparison with ISO's own official list, which could not be reliably extracted. It is recorded as candidate 27 in `OPEN_ISSUES.md` §5.1.
- **Verified for criterion 7:** on 14 Dec 2026 at 11:15 the strict type-check gave exit code 0 and no errors for all 39 TypeScript files (`src`, `scripts`, `test`), after 311 of 311 tests had passed. The preview was upgraded after that. The check was repeated at 12:20 with the same result. Each time the compiler (TypeScript 7.0.2, with the Node type definitions 26.6.12) was a temporary download outside the repository and was deleted afterwards.
- **Criterion 7, repeated:** at 15:06 the same strict check, with a new temporary download that the Product Owner approved, gave exit code 0 and no errors for all 39 files. Their fingerprints were the reviewed ones, and 345 of 345 tests pass on them. The checker first found an error that was planted on purpose. The preview has not been upgraded or restarted since the earlier upgrade.
- **Earlier on 14 Dec 2026 (kept as history):** 8 of those 39 files changed after 12:20: `src/app.ts`, `src/store.ts`, `src/validation.ts`, and `country-approval`, `fcp-code`, `input-encoding`, `organization-country` and `tenant-isolation` in `test/`. No compiler is installed, so the code was **not type-checked** at that moment. The full test suite passes on it, but a test run and a syntax check do not prove the types. The criterion would be met again when the same strict check gave exit code 0 for the exact files to be committed.
- **Meaning of criterion 1:** the outstanding check implies no known defect and no identified incorrect country code. Completeness of the global catalogue is separate from operational approval: Rwanda remains the only approved country, whatever the result.

**Deferred until a second country is approved ("Stage B"):** a country activation table, an activation screen and its audit event. Penpot and UI/UX design are deferred too.

**Not authorized by this decision:** assigning a country to Test Organization A (the Product Owner does that), use of the development database that holds real records, commit, merge or deployment. No Business Rule ID was added. The next unused Decision ID is D-071.

### 2.17 Five work approvals (Product Owner, 14 December 2026)

**Question:** "Do you accept all five recommended answers, including the temporary download and the two local commits?"
**Answer:** "Yes, accept all five"

These approve work. They are not new decisions and get no Decision ID.

| # | Approved | Not approved | State |
|---|---|---|---|
| 1 | One temporary download of three type-check packages, outside the repository | Adding a compiler to PPG | Done, passed (§2.16, criterion 7) |
| 2 | Two local commits | Push, merge | Done: `b6db5bd` (34 files) and `4e05aee` (7 files) |
| 3 | Building the separate record of D-054 into PPG, for made-up data only, and a Codex review of it | Use with real data. Any policy value | Built, with the start check. 369 of 369 tests and the strict type-check pass. Codex: fit for development with made-up data, **with conditions**; no Critical or High finding. Two Medium findings were fixed; three small limits stay (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_D-054_2026-12-14.md`). Not committed at the time of writing |
| 4 | Trial approvals 1 and 2: the `OI-017` trial plan is the reference, and the scripts may be corrected | Codex review of the scripts, their commit, download, installation, run (trial approvals 3 to 7) | Corrected. Never run. Second to fourth Codex reviews, 15 Dec 2026: NOT READY. Fifth: READY WITH CONDITIONS, no open Critical or High finding |
| 5 | Writing the detailed scope of PF slice 1, without code | Building it | Written: `06_EXECUTION_READINESS/PF_SLICE_1_SCOPE_2026-12-14.md`. PROPOSED |

**D-054 stays VALIDATION REQUIRED.** Not decided: who investigates a failure, who may read the record, how long it is kept, how it is deleted and who is alerted. D-051 still blocks any merge until `OI-017` is closed.

---

### 2.18 `OI-017`: decisions after the local trial (Product Owner, 15 December 2026)

**Question:** "Do you approve P-1 to P-6 as recommended, or do you want to change any of them first?" (`06_EXECUTION_READINESS/OI-017_RESOLUTION_AND_CLOSURE_PLAN_2026-12-15.md` §6)
**Answer:** "Yes, approve all"

**Evidence:** the local trial of 15 Dec 2026, run `20261215T094621Z-22e858df`, PostgreSQL 18.7, synthetic data (`04_RESEARCH_AND_AUDITS/OI-017_TRIAL_RESULTS_2026-12-15.md`).

**Decision IDs: D-071 to D-074**, assigned on 15 Dec 2026 with Product Owner approval (question: "Shall I assign D-071 to D-074 to the four decisions, and OI-124 to the new hosting issue?"; answer: "Yes, assign them"). Verified before assignment: D-070 was the highest ID in use, and none of D-071 to D-074 had been used in any commit on any branch (D-071 appeared only as "the next unused Decision ID"). ID assignment only: no decision wording, status or scope changed. The new issue named in D-074 is `OI-124`, assigned the same day with the same approval.

| ID | Date | Decision | Decision Status | Qualification |
|---|---|---|---|---|
| D-071 | 15 Dec 2026 | **ADR D8.** The schema-change logging function `log_ddl` is owned by a separate role, `ppg_ddl_logger` (design L): no login, no special attributes, no memberships, and only the rights the trial showed are needed (use of the `ppg_privileged` schema and column `INSERT` on `ddl_log`). The event triggers stay owned by the superuser. The three function-owner roles `ppg_security`, `ppg_provisioner` and `ppg_audit_writer` are kept. | CONFIRMED | An ADR decision item only. The ADR is not approved, and nothing is implemented |
| D-072 | 15 Dec 2026 | **ADR D18, option (c).** (1) For a named list of free-text columns that can reveal procurement secrets, statistics are switched off **and** the existing statistics are cleared. The list is drawn up with each feature's tables; Feature 01 has none. (2) Money is stored in `numeric`, never in an integer type. (3) What option (c) cannot hide is accepted and documented as remaining risk: Organization and FCP IDs, table sizes and activity counters. **Condition:** the slowdown is measured on realistic data volumes when each feature is built (ADR T19(iv) and T26). If a column becomes too slow, it falls back to option (a) by a recorded decision. | CONFIRMED | The column list is OPEN for each feature |
| D-073 | 15 Dec 2026 | **ADR D11, part 1.** PostgreSQL 18 or later is the minimum and the development target. It is installed from EDB's Windows zip binaries, checked by size and SHA-256. For development it is started by hand, not as a Windows service. | CONFIRMED | Still OPEN: the driver, the branch strategy (D-047 needs approval for any new branch), and the pilot host's version and start mode. **No new installation is authorized** |
| D-074 | 15 Dec 2026 | **`OI-017` is split (part of ADR D13).** The hosting, storage and authentication providers move to a new open issue. `OI-017` keeps the database and tenant-isolation part. It may close once the ADR is approved and database-level isolation is proven and accepted (gate G), with a Decision Log entry. | CONFIRMED | The new issue is `OI-124` (ID approved 15 Dec 2026). The ADR's identifier and location (the rest of D13) stay OPEN |

**Work approvals (no Decision ID), as in §2.17:**

| # | Approved | Not approved | State |
|---|---|---|---|
| P-1 | The trial evidence of run `20261215T094621Z-22e858df` counts as the D8 and D18 evidence, although it was saved under the trial plan's procedure, not the ADR's evidence export (ADR §14.1) | Approving the ADR's evidence export or test arrangement (blocker 7a) | Recorded in ADR revision 11 |
| P-6 | Claude writes ADR revision 11 as documentation: these decisions, the corrections from the trial, FCP separation, and the kinds of access not yet covered | Approving revision 11; any installation, code or commit | Written: `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev11_DRAFT.md`. DRAFT, NOT APPROVED. Codex review of 15 Dec 2026, run with the Product Owner's approval: READY WITH CONDITIONS, one Medium finding (R11-01; `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev11_2026-12-15.md`). Fixed the same day with the Product Owner's approval ("Yes, fix R11-01"); Codex's check of the fix, also approved ("Yes, run the check"), found it RESOLVED, with no new findings |

**`OI-017` stays OPEN.** Not authorized by these decisions: approving the ADR, a new installation, a driver or any npm package, a new branch, implementation, merge or deployment. The next unused Decision ID is D-075.

### 2.19 `OI-017`: answers to the remaining ADR items (Product Owner, 15 December 2026)

**Question:** "Do you approve the recommendations on the answer sheet for P-7 to P-11 as written?" (`06_EXECUTION_READINESS/OI-017_RESOLUTION_AND_CLOSURE_PLAN_2026-12-15.md` §8)
**Answer:** "Yes, approve all"

**Decision IDs: D-075 to D-096**, one for each line of the answer sheet, in its order. The sheet said that approved answers go into the Decision Log under the next free IDs, from D-075; they were assigned under the same approval. Verified before assignment: D-074 was the highest ID in use, and none of D-075 to D-096 had been used in any commit on any branch (D-075 appeared only as "the next unused Decision ID"). The wording below follows the sheet; nothing was added to it.

| ID | Date | Decision | Decision Status | Qualification |
|---|---|---|---|---|
| D-075 | 15 Dec 2026 | **ADR D11, part 2: driver (P-7a).** The PostgreSQL driver is node-postgres (`pg`), PPG's first npm package. Its exact version is pinned with its checksum, and it is assessed and reviewed before use. A hand-written client is not used. | CONFIRMED | The version and the assessment are OPEN. Adding it is part of implementation (closure plan P-13), which is not authorized |
| D-076 | 15 Dec 2026 | **ADR D11, part 2: branch (P-7b).** The move to PostgreSQL is built on one new branch from `feature/01-organization-fcp-management`, created only at gate G (closure plan step 6). The SQLite version stays intact until the PostgreSQL version passes the tests. This is the approval D-047 requires, for that one branch. | CONFIRMED | The branch is not created now. Any other branch still needs separate approval (D-047) |
| D-077 | 15 Dec 2026 | **ADR D1, the rest (P-8a).** A disabled or deleted Organization's display name may not be reused by another Organization. | CONFIRMED | Completes D-052 (ADR §12 step 3) |
| D-078 | 15 Dec 2026 | **ADR D3, the rest (P-8b).** Option (b) stays as agreed (D-054). The failure record's database version is designed during the move to PostgreSQL and checked by the outside reviewer (D-095). D-054 is not complete until it is independently verified. | CONFIRMED | D-054's open details stay OPEN: who investigates a failure, who may read the record, retention, deletion and alerting |
| D-079 | 15 Dec 2026 | **ADR D4, the rest, and D5 (P-8c).** No flood-limit numbers are set now. Real traffic is measured first; engineering then proposes per-user, per-session and network limits with alert thresholds, for Product Owner approval. Retention of denial records follows `OI-011`. | CONFIRMED | The limits and the monitoring stay OPEN until that proposal is approved. The ADR tests that depend on them (T23(b)) do not count until then |
| D-080 | 15 Dec 2026 | **ADR D6 (P-8d).** Privileged operations follow a strict allow-list. Revoking other users' sessions is on it only where a documented business and security need exists. Each entry names who may do it, to what, with which checks and which audit record. | CONFIRMED | The entries are OPEN |
| D-081 | 15 Dec 2026 | **ADR D7 (P-8e).** `unit.created` is not written by a trigger for now. A trigger is first compared with writing the record inside the function. | CONFIRMED | The comparison is OPEN |
| D-082 | 15 Dec 2026 | **ADR D9, option M2 (P-8f).** The migrator role stays, but its memberships are removed between change windows. Each window is planned downtime, because the drift check fails closed (D-056). | CONFIRMED, subject to testing and the outside review | The control of `ppg_backup` and `postgres` (the rest of D9) stays OPEN |
| D-083 | 15 Dec 2026 | **ADR D10, option (c) (P-8g).** The backup role cannot read session data. Every new table then needs its own backup grant. | CONFIRMED | Backup tooling and key custody (the rest of D10) stay OPEN |
| D-084 | 15 Dec 2026 | **ADR D15, the rest (P-8h).** The agreed principle (D-057) stays. A role-to-permission matrix is approved before any read path for audit events is built. | CONFIRMED | The matrix is OPEN (`BR-ROLE-05` is PROPOSED) |
| D-085 | 15 Dec 2026 | **ADR D16, the rest (P-8i).** The agreed principle (D-058) stays. Creating accounts beyond the reseed, and resetting one user's password, are designed as controlled, audited processes in the accounts and roles feature, not before. | CONFIRMED | Their design is OPEN; that feature needs its own gate |
| D-086 | 15 Dec 2026 | **Revocation guarantee, approved direction 9 (P-9a).** R1 with R3 (the isolation check in the context functions, ADR §5.1) and a monitoring bound for long transactions (D-087). R3 is adopted. | CONFIRMED | Nothing gives instant revocation (ADR §5.1) |
| D-087 | 15 Dec 2026 | **Long-transaction monitoring (P-9b).** In development, the operator watches long `ppg_app` transactions, alert only; the threshold is measured in the T26 benchmark. For the pilot, it is decided with the host (`OI-124`). | CONFIRMED | The threshold value is OPEN until measured |
| D-088 | 15 Dec 2026 | **Connection limit (P-9c).** `ppg_app` gets no `CONNECTION LIMIT` in development: under D-053 it no longer limits password hashing. Login rate limiting is decided with `OI-021` before the pilot. | CONFIRMED for development | `OI-021` stays OPEN |
| D-089 | 15 Dec 2026 | **Test arrangement, ADR blocker 7a (P-9d).** Tier P, the identity rule, the larger Tier C, its provisioning path, the evidence export and the deletion safeguards are approved as written in ADR revision 11 §14.1. Tier C automatic deletion stays off until §18 item 63 is shown. | CONFIRMED | Approves the arrangement only. Building the test harness is part of implementation (P-13) |
| D-090 | 15 Dec 2026 | **Run evidence, development (P-9e).** Kept as in the trial: outside Git, read-only, with a SHA-256 list, until the final ADR decision. | CONFIRMED for development only | `OI-011` stays OPEN for the pilot |
| D-091 | 15 Dec 2026 | **Test database (P-9f).** One database per run (Tier P), not one pre-created database, which has no safe reset procedure. | CONFIRMED | — |
| D-092 | 15 Dec 2026 | **Lifecycle library (P-9g).** One shared library for Tier P and Tier C, with tests for both paths. | CONFIRMED | — |
| D-093 | 15 Dec 2026 | **Schema-owner reach (P-9h).** Accepted for development as detection only: `ppg_owner` can damage the security schemas (ADR §8.5.5). The outside reviewer is asked about it before the pilot. | CONFIRMED for development only | Remaining risk, recorded in the ADR |
| D-094 | 15 Dec 2026 | **FCP separation questions, ADR revision 11 §4.6.8 (P-10).** (1) When the PF is absent, an FCP assignment is approved by a deputy PF named in advance, with a time limit and an audit record, never by the Organization administrator. (2) By default, one person may not be both Organization administrator and FCP staff. (3) No exception to the administrator block in the first release. (4) Members may see the names and codes of the other FCPs in their Organization, nothing more. (5) The Organization owns the policy profile, the FCP list and the user accounts; each FCP owns everything about its plans, money, bids and deliveries; supplier data is decided with `OI-023`. | CONFIRMED | (1) applies to the Compassion/FCP profile only, not as a universal default. Who names the deputy and the time limit are OPEN. No Business Rule ID was added |
| D-095 | 15 Dec 2026 | **ADR D14 (P-11a).** The outside security review is done by an independent PostgreSQL and application-security specialist who did not design the controls. | CONFIRMED | Who it is stays OPEN. Engaging one is a paid service and needs separate Product Owner approval |
| D-096 | 15 Dec 2026 | **ADR D2, the rest (P-11b).** Argon2id is the candidate for the outside reviewer to assess, with explicit settings, a byte limit and no silent truncation, an upgrade rule, and measurements on this PC and on the pilot host. | CONFIRMED as the candidate only | The algorithm and its settings are final only after the outside review (D-095) |

**Work approval (no Decision ID):**

| # | Approved | Not approved | State |
|---|---|---|---|
| After §8 | Claude writes ADR revision 12 with these answers, as the answer sheet said | Approving revision 12; its Codex review; any installation, code or commit | Written: `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md`. DRAFT, NOT APPROVED. Its Codex review (15 Dec 2026, approved by the Product Owner's request of the same day): NOT READY, corrected the same day, third follow-up check RESOLVED (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev12_2026-12-15.md`) |

**Still OPEN after these answers:** the ADR's identifier and location (the rest of D13), and the details named in the qualifications above. **`OI-017` stays OPEN.** Not authorized by these decisions: approving the ADR, a new installation, the driver or any npm package, creating the branch, implementation, merge, deployment or any paid service. The next unused Decision ID is D-097.

### 2.20 `OI-017`: when the outside security specialist reviews (Product Owner, 15 December 2026)

**Question (M-1 in `06_EXECUTION_READINESS/OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md`; Codex finding R12-12):** ADR revision 12 §16 says implementation is ready only after "the independent review of §6–§8 is done (including the D2 selection and the login redesign)". The §16 sequence note (12 Dec 2026) and the closure plan put the outside specialist before the pilot. Three options were put: (a) a design review before implementation and a second review after; (b) one review after implementation, with implementation of the password parts waiting for it; (c) Codex counts as the review before implementation, and the specialist comes before the pilot.

**Answer:** "I choose (b)".

| ID | Date | Decision | Status | Qualifications |
|---|---|---|---|---|
| D-097 (assigned 16 Dec 2026: the Product Owner accepted Claude's proposal to assign it, "Accept all proposals") | 15 Dec 2026 | **Review timing, option (b).** The outside specialist (D-095) reviews once, after implementation. Implementation of the password parts waits for that review. | CONFIRMED | **What "the password parts" means (Claude's reading, confirmed by the Product Owner on 16 Dec 2026, "Accept all proposals"):** the final password method under D2 and D-096: the algorithm, work factor, configuration, input policy and rehash rule. Until the review selects them, Feature 01 keeps its provisional application-layer scrypt scheme (ADR §6.2). The login redesign (§6.2) is designed in the ADR, reviewed by Codex, built with that provisional scheme, and reviewed by the specialist after implementation. Consequences: §16's "ready to implement" condition is reworded in ADR revision 13; the selected method is implemented and tested after the review; `OI-017` cannot close before the review, its fixes and their verification (the Product Owner's closure rule of 15 Dec 2026). Engaging the specialist and its cost still need separate approval (A-5) |

**Not authorized by this decision:** engaging or contacting anyone, any cost, installation, implementation or approving the ADR. D-097 is assigned to this decision (16 Dec 2026).

### 2.21 `OI-017`: the FCP design questions of ADR revision 13 (Product Owner, 16 December 2026)

**Question:** the questions W6-1 to W6-6 and P-C1 in ADR revision 13 §4.6.9 item 10, with Claude's proposals as listed in `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev13_2026-12-15.md` §4, after Codex's review of revision 13 ended RESOLVED. Asked in chat: "Do you accept my proposals for W6-1 to W6-6, P-C1 and D-097, or do you want to change any?"

**Answer:** "Accept all proposals".

| ID | Date | Decision | Status | Qualifications |
|---|---|---|---|---|
| D-098 (assigned 16 Dec 2026: "Approve with D-098") | 16 Dec 2026 | **FCP design questions, ADR revision 13 §4.6.9 (W6-1 to W6-6, P-C1).** (1) W6-1: how the responsible PF and the deputy PF are recognized, who names the deputy and the time limit wait for `OI-029` and the accounts and roles feature; until then no FCP assignment can be approved. (2) W6-2: the FCP role values are decided with the role matrix (`OI-103`). (3) W6-3: members may not see other FCPs' creation time: the application role may read only the ID, Organization, name and code of an FCP (option (b)). (4) W6-4: the Organization administrator may remove an FCP assignment, pending or approved, without a second approval, because removal only reduces access. (5) W6-5: a removal stands when its audit write fails, as for logout (D3 option (b), D-078); the failure goes to the failure record. (6) W6-6 (M-2): the FCP boundary must exist, with T29 to T36 passed, before the Feature 01 merge. (7) P-C1: when a duplicate FCP code is refused, the answer may reveal that the code is used somewhere in PPG, never where (a consequence of D-065). | CONFIRMED | (1) and (2) defer the questions; they don't answer them: `OI-029` and `OI-103` stay OPEN. (3) changes one field of Feature 01's FCP response (the creation time); that change is made when Feature 01 moves to PostgreSQL (A-8), before its merge; no code is changed now. (5) needs the D-078 failure-record mechanism, not designed yet; removal after a failed audit write isn't built until that mechanism is designed and reviewed. (6) confirms what the closure rule of 15 Dec 2026 and D-051 already require. Approving the FCP design (A-2) and the final ADR (P-12) are separate decisions |

**Not authorized by these decisions:** approving the FCP design or the ADR, implementation, PF functionality or PF permissions, changing Feature 01, installation, merge or deployment. No Business Rule ID was added. `OI-017` stays OPEN.

**Approval (no Decision ID), as in §2.17.** Asked: "Do you approve revision 13's FCP design (A-2), with D-098 as the Decision ID for your answers?" Answer: "Approve with D-098".

| # | Approved | Not approved | State |
|---|---|---|---|
| A-2 | The FCP separation design of ADR revision 13: §4.6 (§4.6.1 to §4.6.9), with the rows it adds to §3.4, §3.5, §4.2, §4.3, §7.2 and §7.4 and the tests it extends (T2, T29 to T31, T33 to T35), as reviewed by Codex (RESOLVED, `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev13_2026-12-15.md`) and with the answers in D-098 | The final ADR (A-6, P-12); §4.7 (later kinds of access, OPEN); anything left OPEN inside §4.6 (`OI-029`, `OI-103`, the D-078 mechanism, the D-084 matrix); implementation, moving Feature 01 (A-8); a PostgreSQL installation or the D-076 branch (A-7); any package; closing `OI-017` | VALIDATION REQUIRED: none of T29 to T36 has run. Revision 13 at approval: SHA-256 `f63cc40c372e1a34616927939a9e342a84055f19a2e915515bace2d8cc35c8c1` |

The next unused Decision ID is D-099.

### 2.22 `OI-017`: the ADR's identifier and location, the rest of ADR D13 (Product Owner, 16 December 2026)

**Question (M-3 in `06_EXECUTION_READINESS/OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md`):** the part of ADR D13 still open after D-074. Claude recommended the decision package's wording (`04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_PO_DECISION_PACKAGE_D1-D18_v1.0.md` §15): "Keep the authoritative ADR in the approved repository location and use the document register to identify its current version and status." Asked: "Shall the ADR stay in the repository, with the document register naming the current version (M-3)?"

**Answer:** "Keep it in the repo".

| ID | Date | Decision | Status | Qualifications |
|---|---|---|---|---|
| D-099 (assigned 16 Dec 2026: "Approve D-099") | 16 Dec 2026 | **The ADR's identifier and location (the rest of ADR D13).** The ADR stays in this repository. The document register (`DOCUMENT_REGISTER.md` and `DOCUMENT_REGISTER.csv`) names its current version and status. | CONFIRMED | Which folder holds the final, approved ADR isn't decided by this answer. The drafts are in `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/`, which `README.md` describes as evidence, not approved decisions; the final ADR's folder is proposed in workstream 2, for approval with the ADR (A-6). No file is moved now. ADR revision 13 isn't changed: the final ADR (workstream 2) carries this answer into §19 |

**Not authorized by this decision:** moving or renaming files, approving the ADR, commit. The next unused Decision ID is D-100.

### 2.23 `OI-017`: the PostgreSQL connector version, A-4: **PENDING, NOT APPROVED** (corrected 16 December 2026)

**Correction by the Product Owner (16 Dec 2026):** "A-4 (`pg` 8.23.1) was NOT approved by me. I reported a Kaspersky security alert; that was not approval. Change A-4 back to PENDING". **A-4 is PENDING.**

**What happened:** `04_RESEARCH_AND_AUDITS/PPG_OI-017_POSTGRESQL_DRIVER_ASSESSMENT_2026-12-16.md` recommends node-postgres (`pg`) 8.23.1, under the conditions in its §6. Claude asked: "Do you approve `pg` 8.23.1 under these conditions (A-4)?" The reply Claude received in this session read "Approve pg 8.23.1", and Claude recorded A-4 as approved. The Product Owner states that they reported a Kaspersky security alert and didn't approve. **Why the received text differs from what the Product Owner sent isn't known.** It is recorded with the security event: `04_RESEARCH_AND_AUDITS/PPG_SECURITY_EVENT_2026-12-16_GIT_BASH_KASPERSKY.md`. The earlier version of this entry, which recorded an approval, was recorded in error and is not in force.

| # | Proposed | State |
|---|---|---|
| A-4 | The connector `pg` 8.23.1 and its 13 supporting packages, under the conditions in the assessment's §6 | **PENDING.** Not approved. D-075 is unchanged: its version and assessment stay OPEN |

**Not authorized:** downloading or installing the package, any change to `app/`, commit, merge or deployment. No Decision ID was created; the next unused Decision ID is D-100.

### 2.24 `OI-017`: corrections C1 to C4 to ADR revision 14, including an addition to the approved FCP design rows (Product Owner, 16 December 2026)

**Question:** Codex reviewed ADR revision 14 (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev14_2026-12-16.md`: NOT READY). Claude proposed corrections C1 to C4 and asked: "Shall I apply C1 (option a) and C2 to C4, then have Codex check them?"

**Answer:** "Apply C1 to C4".

**Approval (no Decision ID), as in §2.17.** C1 option (a) adds to the `units` rows of the FCP design approved under A-2 (§2.21). It adds a read for `ppg_provisioner` limited to platform-administrator sessions, with a column grant on `code`, used only by `set_organization_country_and_format` to count codes; that function records only the count. The rest of A-2 is unchanged.

| # | Approved | Not approved | State |
|---|---|---|---|
| C1 to C4 | The corrections as proposed, applied to `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev14_DRAFT.md` (its §28) | The ADR as a whole (A-6); §12a's other proposals, which stay PROPOSED for A-6; any other change to A-2 | Applied 16 Dec 2026; Codex checks them, read-only |

**Not authorized:** implementation, installation, commit, merge or deployment. No Decision ID was created; the next unused Decision ID is D-100.

### 2.25 `OI-017`: how the "FCP created" audit event is written, ADR D7 (Product Owner, 16 December 2026)

**Question:** D-081 left the trigger aside "for now" until a trigger was compared with writing the record inside a function. The comparison is `04_RESEARCH_AND_AUDITS/PPG_OI-017_D7_UNIT_CREATED_AUDIT_OPTIONS_2026-12-16.md`; it recommends option T. Asked: "Do you choose option T (the trigger) or option F (the function) for D7?"

**Answer:** "Option T, trigger".

| ID | Date | Decision | Status | Qualifications |
|---|---|---|---|---|
| D-100 (assigned 16 Dec 2026: "you have my all approval") | 16 Dec 2026 | **ADR D7.** The `unit.created` audit event is written by a database trigger on `ppg.units` (option T), in the same transaction as the new FCP. The application keeps its direct insert, as approved under A-2. | CONFIRMED | The trigger's design is PROPOSED and VALIDATION REQUIRED, under the five conditions in the comparison's §4: after each new row; a definer function owned by `ppg_audit_writer`; actor from the session, Organization from the row, name and code as details, no invented actor; a failed audit write undoes the new FCP; tests T2, T16 and T22, and a check of whether firing needs a grant. It ends D-081's "for now"; D-081's wording is unchanged (supersession record, §3) |

**Correction C5 (approved 16 Dec 2026).** Codex's check of this recording found one Medium issue, D7-01: the design said an FCP added with no logged-in user is recorded with an empty actor, "marked as such", without saying how (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev14_2026-12-16.md` §5). Claude proposed C5 option (a): the trigger refuses such an insert, so no FCP and no event are saved. Asked: "Do you approve correction C5 with option (a), refusing an FCP insert when nobody is logged in?" **Answer:** "I wish everything to be accomplished, finish everything and let move forward, you have my all approval". Condition 2 now reads: with no logged-in user the trigger refuses the insert with a generic error; it never invents an actor. A one-time data load (a restore, or moving Feature 01's existing FCPs) is expected to load its rows before the trigger is created; that is not yet verified (T24 and the move plan must confirm it). Applied to the comparison §3 and §4 and to ADR revision 14 §12a, T16(c) and T24.

**Not authorized by this decision:** implementation, installation, any change to `app/`, commit, merge or deployment. The ADR as a whole stays NOT APPROVED (A-6).

### 2.26 `OI-017`: the closure rule, M-4 (Product Owner, 15 and 16 December 2026)

**Source:** the Product Owner's request of 15 Dec 2026, which set the closure rule; it is in `06_EXECUTION_READINESS/OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md` (lines 5 to 12). M-4 in that plan asked for it to be recorded here with a Decision ID. **Approval of the ID:** "you have my all approval" (16 Dec 2026). M-4 was one of the items Claude had listed as waiting for the Product Owner (also in the D7 comparison, §5).

| ID | Date | Decision | Status | Qualifications |
|---|---|---|---|---|
| D-101 (assigned 16 Dec 2026: "you have my all approval") | 15 Dec 2026 | **`OI-017` closure rule.** `OI-017` is not marked GREEN or CLOSED until: all seven workstreams are complete; every Critical and High finding is resolved; every required test has passed; the independent security review is complete; the final ADR is approved; all closure evidence is recorded; and the Product Owner has reviewed that evidence and explicitly approved closure. | CONFIRMED | Stricter than D-074's closure condition (ADR approved, database-level isolation proven and accepted at gate G); D-074 isn't superseded, its condition is one part of this rule. The words are the plan's, which recorded the Product Owner's request; nothing was added |

**Not authorized by this decision:** closing `OI-017` or marking any workstream GREEN. The next unused Decision ID is D-102.

### 2.27 `OI-017`: approval of the final ADR, A-6 (Product Owner, 16 December 2026)

**Question:** "Do you approve revision 14 as the final ADR (A-6)?" The same message named A-6 as: "approve revision 14 as the final ADR, kept at `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md`". **Answer:** "Approve A-6".

**Approval (no Decision ID):**

| Item | Approved | Not approved by A-6 | Status |
|---|---|---|---|
| The final ADR | `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev14_DRAFT.md`, SHA-256 `46AE9FB5E0D3C1B0EFC1B0DB7EBC0C7416CB9F41EC97C3EA50A5DFFF4BAD8160`, as the architecture for database and tenant isolation, including §12a, which was proposed for approval with A-6 | Anything the ADR lists as OPEN or PENDING (§17, §19), each with its own approval: A-4 (connector), A-5 (outside specialist), A-7 (installation and branch), A-8 (implementation and the Feature 01 move), A-9 (closure) | APPROVED. Its designs labelled PROPOSED are the approved design. Each stays VALIDATION REQUIRED until its tests pass; nothing in it is implemented or proven yet |
| Its location and identifier (the rest of D13; D-099) | A new folder for approved architecture decisions; the approved copy is `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md`. The drafts and their reviews stay in `04_RESEARCH_AND_AUDITS/` as evidence | — | APPROVED |

Codex's reviews of revision 14 left no open Critical or High finding. Its last three findings (D7-02 to D7-04) were fixed but not rechecked (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev14_2026-12-16.md` §6).

**Not authorized by this approval:** installation, implementation, migration, creating a branch, commit, merge or deployment. `OI-017` stays OPEN until the closure rule D-101 is met. The next unused Decision ID is D-102.

### 2.28 `OI-017`: approvals A-4, A-7 and A-8, the build and test phase (Product Owner, 16 December 2026)

**Question:** "Do you approve A-4, A-7 and A-8 as described?" The same message described them as:
- A-4: "download and install the `pg` 8.23.1 database connector and its pinned dependencies from npm into `app/`";
- A-7: "a PostgreSQL development installation (synthetic data only), plus the one new branch D-076 allows";
- A-8: "implementation, including moving Feature 01 to PostgreSQL and running tests T1–T36".

**Answer:** "Approve all three".

**Approval (no Decision ID):**

| Item | Approved | Conditions (from the sources named) | Status |
|---|---|---|---|
| A-4 | `pg` 8.23.1 and its dependencies, downloaded from the npm registry into `app/` | As the connector assessment §6 sets them: exactly 8.23.1; every package pinned in `app/package-lock.json` with its sha512 integrity value, compared with the assessment's §3; no package scripts run; `pg-cloudflare` and `pg-native` not installed; advisories checked again on the day | APPROVED |
| A-7 | A PostgreSQL development installation, and the one new branch of D-076 | D-073: PostgreSQL 18 or later from EDB's Windows zip, checked by size and SHA-256, started by hand, not as a Windows service. ADR §13: localhost only. Synthetic data only. D-076: the branch comes from `feature/01-organization-fcp-management`; the SQLite version stays intact until the PostgreSQL version passes the tests | APPROVED |
| A-8 | Implementation as ADR-001 §12 sets out, including moving Feature 01 to PostgreSQL and running T1–T36 by tier (§14.1) | Synthetic data only. **Nothing from the development database `app/.data`, which holds real records, is opened, copied or moved.** Every open item keeps its own approval (ADR §17, §19) | APPROVED |

**Not authorized by these approvals:**
- commits, pushes and Codex reviews, which need approval each time (master plan §4);
- merging, a pilot or deployment, which need your separate merge decision (ADR §12 step 12);
- any other branch, and Feature 02;
- paid services, and the outside specialist (A-5);
- closing `OI-017` (A-9, D-101).

The next unused Decision ID is D-102.

### 2.29 `OI-017`: Feature 01's denials on PostgreSQL, choice 8 of B4 Part 2 (Product Owner, 17 December 2026)

**Question:** B4 Part 2 left choice 8 open. `record_denial` follows ADR-001 §8.1's denial table, so it refuses denials that Feature 01 records (`06_EXECUTION_READINESS/OI-017_BUILD_PLAN_2026-12-16.md`, choice 8).
- Claude's read-only analysis of 17 Dec 2026 found six such cases, not three, and recommended option C-1: extend `record_denial`.
- A privacy check the same day refined C-1, so that another Organization's FCP ID is never stored.
- Both reports were given in chat; they aren't saved as files.

Asked: "Do you approve C-1 with this refinement as your choice 8 decision?"

**Answer:** "Approve refined C-1".

| ID | Date | Decision | Status | Qualifications |
|---|---|---|---|---|
| D-102 (assigned 17 Dec 2026: "Approve D-102") | 17 Dec 2026 | **Choice 8 of B4 Part 2: option C-1, refined.** `record_denial` is extended so that the six Feature 01 denials that ADR-001 §8.1's table leaves out are recorded on PostgreSQL (list below). As in the existing cases: the actor and Organization come from the database; the database checks each denial before writing it; no typed text is stored | CONFIRMED | Extends §8.1's PROPOSED denial design; the D4 principle (D-055) is unchanged. It decides one open D-055 detail: in case 1 the resource reference is the route (FCP, Organization, operation), without the FCP ID. VALIDATION REQUIRED until T15 and the B6 parity tests pass. Nothing is written or applied yet |

**The six cases:**
1. **An FCP a member can't see** (`unitOr404`: reading an FCP, or correcting its name, with an ID that is malformed, unknown or another Organization's):
   - `access.denied`, target type `unit`, **target empty**, the caller's Organization.
   - Reason `malformed_id` when the app passes no ID (typed text never reaches the database), otherwise `not_found`. An unknown ID and another Organization's FCP are recorded identically. With no ID, the database confirms the actor and Organization, but can't confirm that the ID was malformed.
   - The FCP ID is passed only so the database can check that the FCP isn't visible in the caller's Organization. It is never stored.
   - A visible FCP is refused, and nothing is written.
2. **A member setting the country and code format** (any role, including the Organization admin; never the platform administrator): `permission.denied`, operation `organization.set_country_and_format`, target the Organization.
3. **A member who isn't the Organization admin correcting an FCP name:** `permission.denied`, operation `unit.correct_name`, as for `unit.create` today.
4. **A non-member on the country-and-format route:** `access.denied`, operation `organization.set_country_and_format`, as in §8.1's cases C1 to C3. Refused for the platform administrator, who is never refused there.
5. **A non-member correcting an FCP name:** `access.denied`, operation `units.correct_name`, as in C1 to C3.
6. **A non-member using an unsupported method on an FCP route:** `access.denied`, operation `units.unsupported_method` (a name Claude proposed), as in C1 to C3.

**What it needs:**
- A new migration, proposed `0005`; `0004` stays unchanged.
- One optional FCP ID parameter on `record_denial`.
- A read grant on FCP IDs in `ppg.units` to `ppg_audit_writer`, with a policy that shows only FCPs of the caller's own Organization, as is already done for Organizations.
- T15 extended:
  - each new case;
  - the refusals;
  - the cross-Organization checks: no record holds another Organization's FCP ID, name or code, and the writer can't see other Organizations' FCPs;
  - a failed write.
- In B6: the Feature 01 tests for these denials run on PostgreSQL. Case 1's empty target is an expected change, listed under T23.

**Still OPEN, not decided here:**
- flood limits (D5, D-079);
- retention (`OI-011`);
- who may read audit records (D-084);
- the similar question for §8.1's Organization-level cases (an Organization that doesn't exist; a non-member's record that names the caller).

**Not authorized by this decision:**
- applying the migration to the development instance before you approve its SHA-256 (ADR §8.5.4);
- starting B6;
- any change to Feature 01's SQLite code;
- commit, merge or deployment.

Writing and testing the migration is the next build step; it starts when you say so. The next unused Decision ID is D-103.

### 2.30 `OI-017`: `ppg_app`'s timeouts, B1 choice 1 (Product Owner, 17 December 2026)

**Question:** ADR-001 §10 names three timeouts for `ppg_app` without values, so none was set (build plan, B1 choice 1; test history G-11). They are needed before B6. Asked: "Do you approve 5, 10 and 15 seconds as the development timeouts (D-103), including applying them to the development instance?"

**Answer:** "Approve the timeouts".

| ID | Date | Decision | Status | Qualifications |
|---|---|---|---|---|
| D-103 | 17 Dec 2026 | **`ppg_app`'s development timeouts:** `statement_timeout` 5 s, `idle_in_transaction_session_timeout` 10 s, `transaction_timeout` 15 s, as role defaults set by the superuser part of the installation (`app/db/install/01_cluster.sql`), including on the development instance | CONFIRMED | Defaults for a well-behaved application, not limits: any `ppg_app` session can change them (ADR §5.1; T11 (i) records this). Development values: checked again against the T26 benchmark (B7); pilot values are decided with the host (`OI-124`), as for D-087 |

**Not authorized by this decision:** starting B6; applying `0005`; commit, merge or deployment.

The next unused Decision ID is D-104.

### 2.31 `OI-125`: closure of the Kaspersky and Git Bash investigation (Product Owner, 24 December 2026)

**Direction:** "Close OI-125 as: INVESTIGATION CONCLUDED — CAUSE PARTIALLY IDENTIFIED; COMPROMISE NOT CONFIRMED OR RULED OUT. This is an administrative closure of the investigation, not a declaration that the PC is clean or that no compromise occurred." And: "Record the remaining uncertainty as a documented residual risk. Do not present missing evidence as proof of safety."

**This entry:** asked "Do you want me to add the Decision Log entry (as D-104) and the Document Register row?"; answered "Add both entries".

| ID | Date | Decision | Status | Qualifications |
|---|---|---|---|---|
| D-104 | 24 Dec 2026 | **`OI-125` is closed** as: INVESTIGATION CONCLUDED — CAUSE PARTIALLY IDENTIFIED; COMPROMISE NOT CONFIRMED OR RULED OUT. The closure is administrative. The remaining uncertainty is recorded as a documented residual risk | CONFIRMED | CONFIRMED covers the closure only. It says nothing about whether the PC was compromised. The residual risk is documented, not removed; the direction doesn't say that it is accepted |

**Reason:** the Product Owner concluded `OI-125` "on the basis of the evidence already reviewed and the limitations documented above" (the limitations listed in the same direction). The final position, the unresolved questions and the residual risk are in the closure report, §2, §5 and §7.

**Impacted documents:** `OPEN_ISSUES.md` §7 (entry `OI-125`), `04_RESEARCH_AND_AUDITS/PPG_OI-125_FINAL_CLOSURE_REPORT_2026-12-24.md` and `DOCUMENT_REGISTER.csv` (a row for that report). The report was written before this entry, so its §10 says that this entry and the row weren't added yet. No earlier decision is superseded.

**Not authorized by this decision:** using Git Bash again (the direction doesn't mention it); commit, merge or deployment.

The next unused Decision ID is D-105.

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
| D-067 | D-068 | Partial — only the sentence "The rule applies to every code that starts with `RW`." The Rwanda format, the ban on child codes and the exact preservation of codes are kept. | PARTLY SUPERSEDED; remaining part CONFIRMED | Product Owner, 13 Dec 2026 (D-068) |
| D-081 | D-100 | Full — D-081 set the `unit.created` trigger aside "for now", until it was compared with writing the record inside a function. The comparison was made, and the trigger was selected | SUPERSEDED (its condition was met) | Product Owner, 16 Dec 2026 (D-100) |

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
| D-065 | — | — | — | FCP codes are mandatory, assigned by the organization, globally unique across PPG and never reused. | Added 13 Dec 2026 (§2.13) |
| D-066 | — | — | — | Feature 01 extension: an FCP's name can be corrected, with an audit record; nothing else can be edited. | Added 13 Dec 2026 (§2.13) |
| D-067 | — | — | — | An official Rwanda FCP code is exactly `RW` plus four digits; a child code is never an FCP code. | Added 13 Dec 2026 (§2.14). Partly superseded by D-068 |
| D-068 | — | — | — | Each Organization has one country and one approved, versioned FCP code format, set once by a platform administrator. | Added 13 Dec 2026 (§2.15) |
| D-069 | — | — | — | Pilot hierarchy: Compassion Rwanda (one Organization) → PFs (people) → FCPs. | Added 13 Dec 2026 (§2.15) |
| D-070 | — | — | — | Country catalogue, operational approval (Rwanda only), FCP code formats and the assignment to an Organization are separate. | Added 14 Dec 2026 (§2.16) |
| D-071 | — | — | — | ADR D8: `log_ddl` is owned by `ppg_ddl_logger` (design L); the three function-owner roles are kept. | Added 15 Dec 2026 (§2.18) |
| D-072 | — | — | — | ADR D18, option (c): statistics off and cleared for named free-text columns; money in `numeric`; IDs, sizes and counters accepted. | Added 15 Dec 2026 (§2.18) |
| D-073 | — | — | — | ADR D11, part 1: PostgreSQL 18 or later, EDB zip checked by SHA-256, manual start for development. | Added 15 Dec 2026 (§2.18) |
| D-074 | — | — | — | `OI-017` is split: hosting, storage and authentication providers move to `OI-124`. | Added 15 Dec 2026 (§2.18) |
| D-075 | — | — | — | ADR D11 part 2: driver node-postgres (`pg`), pinned with its checksum, assessed before use. | Added 15 Dec 2026 (§2.19) |
| D-076 | — | — | — | ADR D11 part 2: one new branch for the PostgreSQL move, created only at gate G. | Added 15 Dec 2026 (§2.19) |
| D-077 | — | — | — | ADR D1: a disabled or deleted Organization's name is not reused. | Added 15 Dec 2026 (§2.19) |
| D-078 | — | — | — | ADR D3: option (b) kept; the failure record's database version designed in the move and checked by the outside reviewer. | Added 15 Dec 2026 (§2.19) |
| D-079 | — | — | — | ADR D4 and D5: no flood-limit numbers yet; measure traffic first; retention follows `OI-011`. | Added 15 Dec 2026 (§2.19) |
| D-080 | — | — | — | ADR D6: strict allow-list for privileged operations. | Added 15 Dec 2026 (§2.19) |
| D-081 | — | — | — | ADR D7: no `unit.created` trigger for now. | Added 15 Dec 2026 (§2.19) |
| D-082 | — | — | — | ADR D9: option M2 for the migrator. | Added 15 Dec 2026 (§2.19) |
| D-083 | — | — | — | ADR D10: option (c), the backup role cannot read session data. | Added 15 Dec 2026 (§2.19) |
| D-084 | — | — | — | ADR D15: role-to-permission matrix before any audit-event read path. | Added 15 Dec 2026 (§2.19) |
| D-085 | — | — | — | ADR D16: account creation and single password reset designed in the accounts and roles feature. | Added 15 Dec 2026 (§2.19) |
| D-086 | — | — | — | Revocation guarantee: R1 with R3 and a monitoring bound. | Added 15 Dec 2026 (§2.19) |
| D-087 | — | — | — | Long-transaction monitoring: operator, alert only, threshold from T26; pilot with `OI-124`. | Added 15 Dec 2026 (§2.19) |
| D-088 | — | — | — | No `CONNECTION LIMIT` for `ppg_app` in development; rate limiting with `OI-021`. | Added 15 Dec 2026 (§2.19) |
| D-089 | — | — | — | Test arrangement (blocker 7a) approved as in ADR revision 11 §14.1; Tier C automatic deletion off. | Added 15 Dec 2026 (§2.19) |
| D-090 | — | — | — | Run evidence for development kept as in the trial. | Added 15 Dec 2026 (§2.19) |
| D-091 | — | — | — | One test database per run (Tier P). | Added 15 Dec 2026 (§2.19) |
| D-092 | — | — | — | One shared lifecycle library for Tier P and Tier C. | Added 15 Dec 2026 (§2.19) |
| D-093 | — | — | — | Schema-owner reach accepted for development as detection only. | Added 15 Dec 2026 (§2.19) |
| D-094 | — | — | — | FCP separation: the five answers to ADR revision 11 §4.6.8. | Added 15 Dec 2026 (§2.19) |
| D-095 | — | — | — | ADR D14: an independent PostgreSQL and application-security specialist. | Added 15 Dec 2026 (§2.19) |
| D-096 | — | — | — | ADR D2: Argon2id as the candidate for the outside review. | Added 15 Dec 2026 (§2.19) |
| D-097 | — | — | — | Review timing for the outside specialist: option (b), one review after implementation. | Added 16 Dec 2026 (§2.20) |
| D-098 | — | — | — | FCP design questions of ADR revision 13 §4.6.9: the answers to W6-1 to W6-6 and P-C1. | Added 16 Dec 2026 (§2.21) |
| D-099 | — | — | — | ADR D13, the rest: the ADR stays in this repository; the document register names its current version and status. | Added 16 Dec 2026 (§2.22) |
| D-100 | — | — | — | ADR D7: `unit.created` written by a trigger on `ppg.units` (option T); supersedes D-081. | Added 16 Dec 2026 (§2.25) |
| D-101 | — | — | — | `OI-017` closure rule (M-4): seven conditions, ending with the Product Owner's explicit closure approval. | Added 16 Dec 2026 (§2.26) |
| D-102 | — | — | — | Choice 8 of B4 Part 2 (option C-1, refined): `record_denial` also records Feature 01's six other denials; another Organization's FCP ID is never stored. | Added 17 Dec 2026 (§2.29) |
| D-103 | — | — | — | `ppg_app`'s development timeouts: 5 s, 10 s and 15 s; defaults, not limits. | Added 17 Dec 2026 (§2.30) |
| D-104 | — | — | — | `OI-125` closed: cause partially identified; compromise not confirmed or ruled out. An administrative closure with a documented residual risk. | Added 24 Dec 2026 (§2.31) |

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
- 13 Dec 2026: added §2.13 with D-065 (FCP codes) and D-066 (FCP name correction, an extension of Feature 01), both given by the Product Owner, and their Appendix A rows. No earlier entry was changed.
- 13 Dec 2026: added §2.14 with D-067 (FCP code and child code in Rwanda) and its Appendix A row. No earlier entry was changed.
- 13 Dec 2026: added §2.15 with D-068 (country and FCP code format) and D-069 (pilot hierarchy), their Appendix A rows, and two approved changes without an ID: the startup safeguard and the database rules against replacing records. D-067 is marked PARTLY SUPERSEDED by D-068 in §2.14, §3 and Appendix A; its decision wording is unchanged.
- 14 Dec 2026: added §2.16 with D-070 (country governance, Rwanda only) and its Appendix A row, and three dated notes in §2.15. No earlier decision wording or status was changed. The same day, the Product Owner's confirmation of the ISO count (249) was recorded in §2.16. Later the same day, the Stage A acceptance status (7 of 8 criteria met, criterion 1 partially met) was added to §2.16.
- 14 Dec 2026, corrections after the independent Codex review of the same day, with Product Owner approval: a note after §2.6 records the approval of 12 Dec 2026 to remove `--reset-passwords` (D-058); two implementation notes in §2.15 (an Organization without a format; spaces around a code); and the country cross-check in §2.16 now separates the two independent lists from the IANA source. The Stage A status is unchanged (7 of 8). No decision wording, status or ID was changed.
- 14 Dec 2026, under the Product Owner's consolidated remediation assignment: the Stage A status in §2.16 was corrected to 6 of 8. Criterion 7 is now partially met, because code changed after the last strict type-check. The "7 of 8" in the two notes above is the earlier status. D-070 and every other decision are unchanged.
- 14 Dec 2026, after the Product Owner's answer "Yes, accept all five": added §2.17, and updated the Stage A status in §2.16 to 7 of 8, because the strict type-check passed on the exact committed files. The "6 of 8" above is the earlier status. No decision wording, status or ID was changed.
- 15 Dec 2026, after the Product Owner's answer "Yes, approve all": added §2.18, with four decisions whose IDs are pending (proposed D-071 to D-074) and two work approvals. No earlier entry was changed.
- 15 Dec 2026, after the Product Owner's answer "Yes, assign them": assigned D-071 to D-074 in §2.18 and added their Appendix A rows. ID assignment only; the D-074 qualification now names `OI-124` instead of "none is assigned". The next unused ID is D-075.
- 15 Dec 2026, after the Product Owner's answer "Yes, approve all" to the answer sheet in the closure plan §8: added §2.19 with D-075 to D-096 and their Appendix A rows, and one work approval (revision 12). No earlier entry was changed. The next unused ID is D-097.
- 15 Dec 2026, after the Product Owner's answer "I choose (b)": added §2.20 with one decision whose ID was pending. No earlier entry was changed.
- 16 Dec 2026, after the Product Owner's answer "Accept all proposals": assigned D-097 in §2.20, recorded that Claude's reading of "the password parts" is confirmed, and added its Appendix A row; added §2.21 with the answers to W6-1 to W6-6 and P-C1, ID pending (proposed D-098). No other entry was changed. The next unused ID is D-098.
- 16 Dec 2026, after the Product Owner's answer "Approve with D-098": assigned D-098 in §2.21 and added its Appendix A row; recorded approval A-2 of the FCP design in §2.21 (no Decision ID). No other entry was changed. The next unused ID is D-099.
- 16 Dec 2026, after the Product Owner's answer "Keep it in the repo" (M-3): added §2.22, ID pending (proposed D-099). No other entry was changed.
- 16 Dec 2026, after the Product Owner's answer "Approve D-099": assigned D-099 in §2.22 and added its Appendix A row. ID assignment only. The next unused ID is D-100.
- 16 Dec 2026, after a reply received as "Approve pg 8.23.1": added §2.23, approval A-4 (no Decision ID). No other entry was changed. **Recorded in error; corrected the same day (next line).**
- 16 Dec 2026, on the Product Owner's correction ("A-4 (`pg` 8.23.1) was NOT approved by me"): §2.23 rewritten. A-4 is PENDING, not approved. No other entry was changed.
- 16 Dec 2026, after the Product Owner's answer "Apply C1 to C4": added §2.24, approval of corrections C1 to C4 to ADR revision 14 (no Decision ID). No other entry was changed.
- 16 Dec 2026, after the Product Owner's answer "Option T, trigger": added §2.25 (ADR D7), ID pending (proposed D-100). No other entry was changed.
- 16 Dec 2026, after the Product Owner's answer "… you have my all approval": assigned D-100 in §2.25 and recorded correction C5 there; added §2.26 (the closure rule, M-4) as D-101; added the D-081 → D-100 supersession row and the Appendix A rows for D-100 and D-101. D-081's own wording wasn't changed. The next unused ID is D-102.
- 16 Dec 2026, after the Product Owner's answer "Approve A-6": added §2.27, approval of the final ADR and its location (no Decision ID). No other entry was changed.
- 16 Dec 2026, after the Product Owner's answer "Approve all three": added §2.28, approvals A-4, A-7 and A-8 (no Decision ID). No other entry was changed.
- 17 Dec 2026, after the Product Owner's answer "Approve refined C-1": added §2.29 (choice 8 of B4 Part 2), ID pending (proposed D-102). No other entry was changed.
- 17 Dec 2026, after the Product Owner's answer "Approve D-102": assigned D-102 in §2.29 and added its Appendix A row. ID assignment only. The next unused ID is D-103.
- 17 Dec 2026, after the Product Owner's answer "Approve the timeouts": added §2.30 (D-103) and its Appendix A row. No other entry was changed. The next unused ID is D-104.
- 24 Dec 2026, after the Product Owner's direction to close `OI-125` and the answer "Add both entries": added §2.31 (D-104) and its Appendix A row. No other entry was changed. The next unused ID is D-105.
- 30 Dec 2026, factual notes under the Product Owner's document governance reset (no entry added or changed; the next unused ID stays D-105):
  - Superseded documents moved into `90_ARCHIVE/`, each under its old path. If a path named in this log isn't found, look for the same path there. The list is `90_ARCHIVE/ARCHIVE_INDEX.csv`.
  - The Product Owner's twenty decisions of 19 Dec 2026 (PO-R4-…, PO-R5-…) aren't recorded here yet, on the Product Owner's instruction of 24 Dec 2026. Their exact words are in `06_EXECUTION_READINESS/B6_DESIGN/PRODUCT_OWNER_DECISIONS_2026-12-19.md`.
  - D-047 (interim documentation merges without the Codex step) ends on 30 Dec 2026 by its own words. Its entry is unchanged.
- 10 Dec 2026, factual notes (no entry changed):
  - D-047's rationale says Codex "is not yet installed". Codex CLI 0.173.0 was used for the Feature 01 review on 2 Dec 2026. D-047's wording and its end date (no later than 30 Dec 2026) are unchanged.
  - The planning references PD-04, PD-15 (§2.2) and VS-2 (D-047) are not defined in any file in this repository.
  - D-051 says the Codex review report "is not yet saved in the repository". It is now saved as `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_FEATURE01_2026-12-02.md`. On 10 Dec 2026 the SHA-256 of its review text was verified against the final message in the local Codex session record.
  - D-051 follow-ups (i) and (ii) are prepared in the working tree. Follow-up (iii) is reflected in `app/README.md` ("Known limitations").
