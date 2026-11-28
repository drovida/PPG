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
| D-012 | 06 Nov 2026 | Pause coding and final architecture decisions until a study of P2P-Tugure, e-Bid Rwanda, Irembo Procure and UMUCYO is done. | CONFIRMED | — | CONFIRMED PROCESS CONSTRAINT | Gate before Phase 5 (`OI-016`). | The Technical Validation Report (evidence only) cannot supersede this gate (A-16). |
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
| D-029 | 15 Nov 2026 | Each FCP is its own tenant. A PF works through a recorded Oversight Agreement. A supplier has one platform account with tenant-scoped data. | PROPOSED | — | PROPOSED | `BR-ORG-05` to `BR-ORG-07`. Needed before the data model is frozen (`OI-030`). | — |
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
