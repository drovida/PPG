# OPEN_ISSUES.md
# Partnership Procurement Governance (PPG) — Open Issues Register

**Version:** 0.3  
**Date:** 28 November 2026  
**Purpose:** Prevent unresolved policy or technical questions from being silently turned into software behavior.  
**Consolidated working copy** — prepared in `PPG_Working` under approvals A-01 to A-26. Not yet signed off (independent review A-19 and Product Owner sign-off pending).

**Built from (A-02 clause 5):**
- Root `OPEN_ISSUES.md` — labelled version 0.2, 27 Nov 2026. SHA-256 `d73d533e6d6b97daa589a19adbd5714ae04ad9dbf36103ef7fa47081054b43a4`.
- History only: Open Issues v0.1, 08 Nov 2026, inside `05_ARCHIVE_SUPERSEDED/Foundation_Pack_v0.1_original.zip` (SHA-256 `dd149d82a83ff9c3ff732785458f7fd06dbe4549e5234259505917b9ddb82657`).
- Citations only: Business Rules v0.2 (SHA-256 `6df8f9f566233f5b18fb292b36245767a206a488d02a09c3fba3166de19559a4`), Decision Log v0.2 (SHA-256 `df0cfe1b40ea6d6ff4e8fe5085af272b60a9b0a9133d00a2d99b02ea4d6080ef`), Business Rules Audit copy A (SHA-256 `2449aaba137144ca8b0d7780d21e66973a739877d2120e012624a2f48e1b1d90`).

**Known gap:** the 15 Nov 2026 v0.2 Open Issues register is **missing** (not in the pack, not in the Library). Its exact wording, priorities and owners for OI-001 to OI-044 are unknown. Nothing below reconstructs them (A-15, A-25).

---

## Priority key
- **P0 — Blocking:** must be resolved before implementing the affected workflow or configuring the pilot.
- **P1 — High:** resolve before release/pilot.
- **P2 — Medium:** resolve before the affected feature is enabled.
- **P3 — Later:** can be scheduled after the first validated release.

A priority may be limited to one module when an approval says so. Example: OI-018 is P0 for the sealed-bid module only (A-12, A-22).

---

## 1. Issues OI-001 to OI-026

Wording is taken from v0.1 (08 Nov) and the root register (27 Nov). For OI-001 to OI-023 both are identical. **The 15 Nov wording and priorities are unknown** (A-25).

| ID | Priority | Issue | Why it matters | Required owner / next action | Notes |
|---|---|---|---|---|---|
| OI-001 | P0 | Procurement thresholds conflict. Earlier notes say direct purchase RWF 1–100,000; Proforma RWF 101,000–1,000,000; Tender at/above RWF 1,000,000. Consolidated baseline says all values below RWF 1,000,000 use Proforma and >= RWF 1,000,000 use Tender. | Determines procurement route and creates overlap at exactly RWF 1,000,000. | Product Owner to obtain authorized policy confirmation; record exact inclusive/exclusive boundaries. | 12 Dec 2026: the Kinyarwanda procedures text §4.6 gives a third version, with RWF 1,000,000 under Proforma and Tender from 1,000,001 (`BUSINESS_RULES.md` §18, K1). Translation not verified (A-20). |
| OI-002 | P0 | Exact minimum-bid rule when fewer than three bids are submitted on time. | Existing baseline sends case to Cancellation Review but final authority/outcome must be clear. | Confirm policy decision-maker and allowed outcomes. | — |
| OI-003 | P0 | Radio announcement and minimum tender period. Earlier clarification states radio announcement at least twice and opening after two weeks. | Impacts publication evidence, deadlines and equal access. | Confirm exact counting, start date, minimum calendar/business days, proof and addenda effects. | 12 Dec 2026: the Kinyarwanda procedures text §4.6 says at least **three** announcements on different days and at least 14 days (`BR-PUB-04`). Translation not verified (A-20). |
| OI-004 | P0 | Whether the 11-FCP pilot and online procurement process are formally authorized. | Product readiness is not the same as organizational approval. | Obtain written authorization and pilot prerequisites. | — |
| OI-005 | P1 | Exact fee amounts and payment operations for publication fee, Proforma submission fee and DAO. | Needed for finance workflows and supplier guidance. | Approve amounts, payer, recipient, channel, receipt, reconciliation, refunds and failed-payment process. | — |
| OI-006 | P1 | Tender publication fee workflow and platform settlement. | FCP pays platform; exact evidence and commercial arrangement are not set. | Define payment provider, receipt, settlement and accounting evidence. | — |
| OI-007 | P1 | Proforma approvals when price is within planned amount and when above plan. | Existing baseline says one proforma may be sufficient and above-plan case goes to PF decision; further approval details unconfirmed. | Confirm approval matrix and thresholds. | — |
| OI-008 | P1 | Tender addenda and deadline-extension authority. | Changes must be approved and communicated equally. | Define authorized roles, approval, publication, notification and deadline rules. | — |
| OI-009 | P1 | Complaint/appeal deadline, reviewer, escalation and effect on award/contract. | Avoids inconsistent complaint handling. | Obtain approved procedure and configure timers/authority. | — |
| OI-010 | P1 | Post-tender disclosure scope. | Must balance transparency with privacy and confidential business information. | Approve which minutes, prices, evaluation summaries, scores and documents are disclosed and when. | — |
| OI-011 | P1 | Retention periods, legal holds and disposal. | Procurement evidence may need long retention and controlled deletion. | Obtain organizational/legal guidance by record type. | — |
| OI-012 | P1 | Inspection remedies when goods/services fail quality verification. | PD needs policy-authorized options after Accountant findings. | Define replacement, correction, partial acceptance, rejection and escalation. | — |
| OI-013 | P1 | Exact opening committee composition, quorum and sign-off. | Needed for valid opening evidence. | Confirm chair, members, attendance, signatures, supplier absence and objections. | — |
| OI-014 | P1 | Procurement plan publication visibility. | PD controls publication, but whether full plan or selected fields are public is not confirmed. | Define public/private fields and supplier visibility. | — |
| OI-015 | P1 | Supplier monthly subscription model for activated tenders. | Product direction recorded, but pricing, access duration, exemptions, refunds and legal terms are open. | Define commercial model and ensure equal supplier treatment. | — |
| OI-016 | P3 | Competitor investigation results. | Coding and final architecture decisions were paused pending research into P2P-Tugure, e-Bid Rwanda, Irembo Procure and UMUCYO. | Remains OPEN; not a prerequisite for implementation (D-050). Revisit before PPG expands beyond the Compassion Rwanda FCP pilot (`IMPLEMENTATION_ROADMAP.md` Phase 8). | 2 Dec 2026 (D-050): priority changed from P1 to P3, explicitly approved by the Product Owner on 2 Dec 2026 (confirmed 10 Dec 2026, `DECISION_LOG.md` §2.7). No longer a prerequisite for coding or architecture decisions. **Not resolved; remains OPEN.** Previous next action (until 2 Dec 2026, kept as history): "Complete comparative study and update product gaps/roadmap before implementation." The 30 Nov 2026 study (`04_RESEARCH_AND_AUDITS/PPG_PHASE1_COMPETITOR_STUDY_2026-11-30.md`) is evidence only: sufficient for UMUCYO, partial for e-Bid Rwanda (bid.rw, unconfirmed) and Irembo Procure; P2P-Tugure not identified. Revisit before PPG is offered to organizations beyond the Compassion Rwanda FCP pilot (`IMPLEMENTATION_ROADMAP.md` Phase 8). |
| OI-017 | P1 | Final technology stack and hosting providers. *(15 Dec 2026: the hosting, storage and authentication providers moved to `OI-124` (D-074); this issue keeps the database and tenant-isolation architecture.)* | Candidate stack is not a binding decision. | Compare security, cost, operational complexity and maintainability. | **OPEN.** 12 Dec 2026: PostgreSQL with one shared schema and forced row-level security is the preferred design basis for continued technical design only (D-060). No ADR, version, driver, installation or hosting provider is approved. This issue blocks merge of Feature 01, pilot deployment and the final stack choice. Steps to close it: `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md` §4. Hosting, storage and authentication providers have no draft yet. Priority unchanged (P1); P0 is suggested in §5.2. **15 Dec 2026:** the local trial ran COMPLETE. The Product Owner decided ADR D8, D18 and D11 part 1, and split this issue: the hosting, storage and authentication providers move to `OI-124` (D-074; `DECISION_LOG.md` §2.18). D8, D18 and D11 part 1 are D-071 to D-073. This issue then covers the database and tenant-isolation part. Closure plan: `06_EXECUTION_READINESS/OI-017_RESOLUTION_AND_CLOSURE_PLAN_2026-12-15.md`. Later the same day the Product Owner answered the remaining ADR items (D-075 to D-096, `DECISION_LOG.md` §2.19); the ADR's identifier and location stay open, and ADR revision 12 is a draft. **16 Dec 2026:** ADR revision 13's FCP separation design approved (A-2, `DECISION_LOG.md` §2.21, D-098); the identifier and location decided (`DECISION_LOG.md` §2.22, M-3); the ADR as a whole is still a draft, not approved. Still OPEN. |
| OI-018 | P0 for the sealed-bid module only; P1 otherwise | Sealed bid threat model, encryption and exceptional access. | Critical confidentiality control. | Produce threat model and independent security review. | Recorded priority P1 (v0.1 and root). Scoped P0 set by A-12 / A-22. |
| OI-019 | P2 | Maximum file sizes and large-file exception process. | Must avoid supplier disadvantage and missed deadlines. | Define per-role limits, resumable upload and equal alternative. | — |
| OI-020 | P2 | Time zone and deadline source of truth. | Prevents ambiguity around bid freeze and deadline calculations. | Choose authoritative time source, display local time and record UTC timestamps. | — |
| OI-021 | P2 | MFA requirements and privileged account controls. | Protects approvals and sensitive data. | Define mandatory roles, recovery and session policies. | 12 Dec 2026: also covers sign-in attempt limits and lockout (D-051) and Audit AUD-016 (authentication and session rules). Principles D-053, D-054 and D-058 are agreed; their details are open. Priority unchanged (P2); P1 is suggested in §5.2. |
| OI-022 | P2 | Backup frequency, restore objectives and disaster recovery. | Needed for operational readiness. | Define RPO/RTO, backup encryption, restore tests and ownership. | — |
| OI-023 | P2 | Exact supplier identity and verification requirements. | Affects onboarding, fraud prevention and eligibility. | Confirm documents, verification authority and renewal. | — |
| OI-024 | P2 | Graphify graph synchronization strategy for two PCs. | Need avoid stale or conflicting graph files. | Test local rebuild after Git pull; decide whether graphify-out is committed or regenerated. | v0.1 wording restored (A-25). **27 Nov root text:** Priority P2 / Issue: Graphify graph synchronization across two PCs. / Why: The two-PC plan has been superseded. / Action: CLOSED by single-PC decision; retain local graph rebuild/backup requirements in the engineering plan. — **CLOSED:** recorded as closed in the root register on 27 Nov 2026; basis D-040 (formerly root D-031) (A-15). |
| OI-025 | P2 | MCP arrangement for Claude Code and Codex on one PC. | Need a reliable shared local graph without unnecessary complexity. | Test stdio or local HTTP MCP and confirm both agents can query the same graph. | v0.1 wording restored (A-25). **27 Nov root text:** Priority P2 / Issue: MCP arrangement for Claude Code and Codex on one PC. / Why: Need a reliable shared local graph without unnecessary complexity. / Action: Test local MCP only if Graphify proves useful; do not make MCP a prerequisite for coding. |
| OI-026 | P2 | 8 GB RAM performance on the single development PC. | Graph generation and coding agents may compete for memory. | Measure memory during Graphify indexing and coding; keep tools lightweight. | v0.1 wording restored (A-25). **27 Nov root text:** Priority P2 / Issue: Hardware performance on the single development PC. / Why: Actual remaining PC specifications have not yet been confirmed. / Action: Confirm CPU, RAM, storage, OS and available disk before installation; benchmark tools before adopting Graphify. **Gate 0 note (29 Nov 2026):** The single PC is verified as an HP EliteBook 840 G6 with an Intel Core i5-8365U (4 cores / 8 threads) and 8 GB RAM (7.82 GB usable), running Windows 11 Pro 26H2, build 26300.10075, 64-bit. Disk C: had 356.5 GB free. It is not the HP EliteBook 820 G4 recorded in D-014. Details: Blueprint §2. **Still open:** the 8 GB RAM limit. Only 0.77 GB was free in one snapshot with normal applications open. No memory benchmark has been run with Claude Code, Codex or Graphify, and none of those has been measured together. Native Windows vs WSL2 (`OI-041`) is not decided. Priority and status unchanged. |

---
## 2. Issues known only from citations: OI-027 to OI-044 (A-15)

These IDs carry their **15 Nov v0.2 meanings**. The register that defined them is missing, so each entry holds **only the exact text that cites it and where**. Status, priority and owner are **unknown**. A placeholder is treated as unresolved and is never closed without the original record or an explicit Product Owner decision.

| ID | Status / priority / owner | Exact citation text and location | Note |
|---|---|---|---|
| OI-027 | Unknown | Business Rules v0.2, line 142: - `BR-PF-07` **OPEN.** Official PF title and exact limits of authority. (`OI-027`)<br>Business Rules Audit (copy A), line 21: - **Recommended correction:** Identify the authoritative source for PF authority and state whether `BR-PF-02` is operationally dependent on `BR-ORG-06`. Keep `OI-027` and `OI-029` open. Do not convert the Oversight Agreement into a confirmed rule without policy evidence.<br>Business Rules Audit (copy A), line 572: - `OI-027` — PF official title and exact authority limits. | Dated note (13 Dec 2026): PF means Partner Facilitator, a person (D-069). Not closed: the exact limits of authority are open. |
| OI-028 | Reserved | — | **Reserved — original meaning unknown. Never reuse.** No citation exists in any available file. |
| OI-029 | Unknown | Business Rules v0.2, line 25: - `BR-ORG-06` **PROPOSED.** A PF belongs to an oversight organization, not to the FCP. A PF can act on an FCP's procurement only through a recorded **Oversight Agreement** that lists the PF users, the FCPs and the exact permissions. Every use is audited. Agreement form: `OI-029`.<br>Business Rules Audit (copy A), line 21: - **Recommended correction:** Identify the authoritative source for PF authority and state whether `BR-PF-02` is operationally dependent on `BR-ORG-06`. Keep `OI-027` and `OI-029` open. Do not convert the Oversight Agreement into a confirmed rule without policy evidence.<br>Business Rules Audit (copy A), line 429: - **Recommended correction:** Add revocation/expiry/review requirements or mark them OPEN under `OI-029`.<br>Business Rules Audit (copy A), line 573: - `OI-029`, `OI-030` — Oversight Agreement form; FCP tenant structure. | Dated note (13 Dec 2026): D-069 places PFs directly under the Organization (Compassion Rwanda). Whether an Oversight Agreement is still needed is to be settled in the PF feature. Not closed. |
| OI-030 | Unknown | Business Rules v0.2, line 24: - `BR-ORG-05` **PROPOSED.** Each FCP is its own tenant (own bank account, PD, Accountant, budget). A tenant may have organizational units. Confirm in `OI-030`.<br>Decision Log v0.2, line 49: D-029 … `BR-ORG-05` to `BR-ORG-07`. Needed before the data model is frozen (`OI-030`).<br>Business Rules Audit (copy A), line 465: - **Recommended correction:** State whether `BR-ORG-01` is enforceable without `BR-ORG-05`/`BR-ORG-07`. Keep `OI-030` open.<br>Business Rules Audit (copy A), line 573: - `OI-029`, `OI-030` — Oversight Agreement form; FCP tenant structure. | Dated note (12 Dec 2026): D-049 (CONFIRMED, 2 Dec 2026) settled the tenant question: the Organization is the tenant, and several FCPs may belong to one Organization. Not closed, because the original record is missing and the details of separation between FCPs inside one Organization are open. The principle was decided on 12 Dec 2026 (D-062, `DECISION_LOG.md` §2.11; candidate 18, §5.1). |
| OI-031 | Unknown | Business Rules v0.2, line 72: - `BR-FEE-09` **CONFIRMED DIRECTION; details OPEN.** Open tenders can be viewed publicly. Access to activated tenders needs registration and a monthly subscription (D-011). The meaning of "activated", price, duration, exemptions, refunds and legal terms are open (`OI-015`, `OI-031`). Equal treatment of suppliers must hold, and the public notice stays visible to everyone.<br>Business Rules v0.2, line 83: - `BR-PUB-07` **PROPOSED.** Two content levels exist: a **public notice** and the **DAO** (full dossier, available only after PD authorization). The notice has at least what a supplier needs to decide to buy the DAO. The split of other items is a setting (`OI-031`).<br>Decision Log v0.2, line 31: D-011 … `BR-FEE-09`. Build only after subscription, access and legal terms are specified (`OI-015`, `OI-031`).<br>Business Rules Audit (copy A), line 141: - **Recommended correction:** Define “open tender,” “activated tender,” and exactly what is publicly viewable. Reconcile with `BR-PUB-07` and `BR-NR-04`. Keep subscription price, duration, exemptions, refunds and legal terms open under `OI-015`/`OI-031`.<br>Business Rules Audit (copy A), line 489: - **Recommended correction:** Define the minimum public-notice fields, or state that the field list is a policy setting under `OI-031`.<br>Business Rules Audit (copy A), line 569: - `OI-015`, `OI-031` — subscription meaning/price/duration/exemptions/refunds/legal terms; public-notice vs DAO split. | — |
| OI-032 | Unknown | Business Rules v0.2, line 58: - `BR-METH-05` **PROPOSED / VALIDATION REQUIRED.** The method is chosen from the total estimated value of the procurement: the sum of the internal plan prices of all its items, in the tenant currency. Confirm in `OI-032`.<br>Business Rules v0.2, line 60: - `BR-METH-07` **PROPOSED.** The system flags (does not block) cases where several procurements for the same or similar items in a set period together pass a threshold. The flag goes to the PF and to oversight reports. Period: `OI-032`.<br>Business Rules Audit (copy A), line 153: - **Recommended correction:** Define the threshold currency, conversion source/date, rounding method and boundary inclusivity. Keep `OI-032` open.<br>Business Rules Audit (copy A), line 319: - **Problem identified:** `BR-METH-07` is PROPOSED that the system flags several procurements for “the same or similar items” in a set period. “Same or similar” and the period (`OI-032`) are undefined.<br>Business Rules Audit (copy A), line 321: - **Recommended correction:** Define matching criteria (item code, category, description similarity, supplier) or mark the matching method OPEN. Do not set the period without `OI-032`.<br>Business Rules Audit (copy A), line 574: - `OI-032` — method value basis; split-purchase period. | — |
| OI-033 | Unknown | Business Rules v0.2, line 123: - `BR-OPN-10` **OPEN.** In-person only, hybrid or remote attendance. (`OI-033`)<br>Business Rules Audit (copy A), line 575: - `OI-033` — opening attendance mode. | — |
| OI-034 | Unknown | Decision Log v0.2, line 70: - Data hosting and data-protection compliance (`OI-034`). | — |
| OI-035 | Reserved | — | **Reserved — original meaning unknown. Never reuse.** No citation exists in any available file. |
| OI-036 | Unknown | Business Rules v0.2, line 28: - `BR-ORG-09` **PROPOSED.** The profile can also hold: bid validity period, bid security, performance guarantee (all optional), tie-break rule, time zone, languages, notification channels, conflict-of-interest rules, split-purchase settings. Details are OPEN (`OI-036`, `OI-038`).<br>Business Rules v0.2, line 97: - `BR-BID-09` **PROPOSED.** A supplier may withdraw before the deadline if policy allows. A withdrawn bid is not an on-time bid. After freeze, withdrawal is not possible in the system. Consequences of a late withdrawal: `OI-036`.<br>Business Rules Audit (copy A), line 576: - `OI-036`, `OI-038` — withdrawal consequences; conflict-of-interest policy; evaluator appointment/scoring/clarification/delegation. | — |
| OI-037 | Reserved | — | **Reserved — original meaning unknown. Never reuse.** No citation exists in any available file. |
| OI-038 | Unknown | Business Rules v0.2, line 28: - `BR-ORG-09` **PROPOSED.** The profile can also hold: bid validity period, bid security, performance guarantee (all optional), tie-break rule, time zone, languages, notification channels, conflict-of-interest rules, split-purchase settings. Details are OPEN (`OI-036`, `OI-038`).<br>Business Rules v0.2, line 38: - `BR-ROLE-07` **PROPOSED.** Before opening or evaluation, each Opening Committee member, evaluator, PF reviewer, PD and Accountant on a procurement records a conflict-of-interest declaration. A declared conflict means recusal: access is removed and a replacement is recorded. No declaration, no action. Policy detail: `OI-038`.<br>Business Rules v0.2, line 132: - `BR-EVAL-06` **OPEN.** Evaluator appointment, scoring method, clarification powers and approval delegation. (`OI-038`)<br>Business Rules Audit (copy A), line 576: - `OI-036`, `OI-038` — withdrawal consequences; conflict-of-interest policy; evaluator appointment/scoring/clarification/delegation. | — |
| OI-039 | Unknown | Business Rules v0.2, line 169: - `BR-DEL-06` **PROPOSED / VALIDATION REQUIRED.** Earlier wording said the Accountant verifies "together with the PD". Reading: the two may inspect the goods together, but each records its own decision. The PD's presence never replaces the PD's own Final Acceptance record, and the Accountant's record is made by the Accountant. Confirm in `OI-039`.<br>Decision Log v0.2, line 50: D-030 … `BR-DEL-06` (`OI-039`).<br>Business Rules Audit (copy A), line 577: - `OI-039` — joint inspection vs separate delivery decisions. | — |
| OI-040 | Unknown | Decision Log v0.2, line 47: D-027 … An upgrade (GitHub Pro or Team) is a separate decision (`OI-040`). | — |
| OI-041 | Unknown | Decision Log v0.2, line 48: D-028 … Decision Record 01 said Windows 11 + WSL2. OpenAI's current Windows documentation recommends native Windows 11 for Codex and treats WSL2 as an alternative. WSL2 also takes a share of the 8 GB RAM. If accepted, this replaces only the WSL2 wording of D-023 (`OI-041`). | Dated note (28 Nov 2026): D-028 / v0.2 D-032 were not promoted (A-21). Not closed. |
| OI-042 | Unknown | Decision Log v0.2, line 53: D-033 … `OI-042`. | Dated note (28 Nov 2026): made obsolete by D-040 (single development PC). Status remains unknown; not closed (A-15). |
| OI-043 | Unknown | Decision Log v0.2, line 52: D-032 … The pack's links use different domain spellings. Many look-alike packages exist. The install can edit `CLAUDE.md` and agent settings (`OI-043`). | Dated note (28 Nov 2026): D-028 / v0.2 D-032 were not promoted (A-21). Not closed. |
| OI-044 | Unknown | Decision Log v0.2, line 40: D-020 … Not unlimited. Check current terms before buying or renewing (`OI-044`). | — |

---
## 3. Reserved IDs

- **OI-028, OI-035, OI-037:** reserved; original meanings unknown; never reuse.
- **OI-045 to OI-100:** reserved as a precaution only, because the complete 15 Nov register is missing. There is **no evidence** that these IDs were ever used. Never assign them (A-03).

---
## 4. Issues recorded 27 November 2026 (renumbered under A-03)

| ID | Former root ID | Priority | Issue | Why it matters | Required owner / next action |
|---|---|---|---|---|---|
| OI-101 | OI-027 | P1 | DAO immediate-download mechanism after payment proof. | Supplier experience requires immediate access, but uploaded proof cannot be treated as confirmed receipt. | Keep Accountant verification and PD authorization as baseline; assess a trusted payment confirmation integration separately. |
| OI-102 | OI-028 | P1 | Exact DAO download rules and version/addendum handling. | Suppliers must receive the correct DAO and equal updates without public file leakage. | Define DAO versioning, download receipt, re-acknowledgement and access revocation rules. |
| OI-103 | OI-029 | P1 | PF process-oversight permission matrix. | PF must monitor assigned processes without entering the opening room or bypassing sealed-bid controls. | Approve pre-opening metadata visibility and post-opening data access by field/record type. |
| OI-104 | OI-030 | P0 | Physical original-document checklist and mismatch consequences. | FCP must compare physical originals with online submissions at opening; inconsistent handling could undermine fairness. | Approve which documents need originals, acceptable copies, discrepancy categories, reviewers and policy consequences. |
| OI-105 | OI-031 | P0 | Above-budget decision authority and permitted outcomes. | Platform must show price-versus-budget and enable PF/FCP advice, but must not invent authority to negotiate, re-budget, reject or award. | Confirm authority matrix for Tender and Proforma, donor/organizational approvals, permitted actions and required evidence. |
| OI-106 | OI-032 | P1 | Budget variance visibility and disclosure timing. | Premature disclosure could reveal internal estimates or sealed prices. | Approve role-by-role visibility; baseline is authorized internal access only after opening for sealed bids. |

---
## 5. Candidate issues awaiting approval (A-12) — not yet Open Issues

A-12 reserved the range **OI-107 to OI-123** for these candidates. IDs are assigned **only after the Product Owner approves the deduplication result below**. Until then none of these is an Open Issue, and the suggested priorities are not approved. Existing P0 issues remain P0.

| # | Candidate | Source | Deduplication result (28 Nov 2026) | Suggested priority (not approved) |
|---|---|---|---|---|
| 1 | How far supplier anonymity goes (who must not know a supplier's identity, and until when) | Audit finding S-04; Supplier Anonymity note | No duplicate found | P0 |
| 2 | Committee, Committee President, Pastor and Church-leadership roles; quorum | Kinyarwanda excerpt §4.4, §4.8, §4.11 (unverified, A-20) | Partly overlaps OI-013 (opening committee composition, quorum, sign-off). The Committee's authority at other stages, and contract signing, are not covered. | P0 |
| 3 | Minimum number of proformas (one or three) | Final Project Document §7.1 against Kinyarwanda excerpt §4.6 | Partly overlaps OI-007 (Proforma approvals). The number of proformas is not covered. | P0 for Proforma |
| 4 | One bid per supplier per tender, and how duplicates are handled | Product Owner comment in the Supplier Anonymity note | No duplicate found | P1 |
| 5 | Time limits, refusal grounds and appeal for DAO payment verification and DAO access authorization | Audit finding P-04 | No duplicate found. Related to OI-101 (download mechanism), which does not cover time limits or refusal. | P1 |
| 6 | Definition of the "opening released" stage | Root Business Rules §15.4 | Partly overlaps OI-103 (PF permission matrix after opening) | P1 |
| 7 | When evaluation criteria are fixed (before publication or before opening) | Final Project Document §6.8 against root Business Rules §10.1 | No duplicate found. Related to OI-038 (evaluator appointment, scoring), which does not cover timing. | P1 |
| 8 | What the budget comparison uses (which figure, per item or total, taxes) | Audit finding P-09 | Partly overlaps OI-032 (method value basis) and OI-106 (visibility). The comparison basis is not covered. | P1 |
| 9 | PPG as a payee: legal entity, payment channel, invoices and tax, refunds | Audit finding P-05 | Partly overlaps OI-005 and OI-006 | P1 |
| 10 | Audit-log tamper evidence, including administrator paths | Audit finding S-03 | No duplicate found | P1 |
| 11 | Overall role and permission matrix, including one person holding two roles in a small FCP | Audit finding S-08 | Partly overlaps OI-103 (PF only) and OI-021 (privileged accounts) | P1 |
| 12 | The PF evaluating and also approving the award (separation of duties) | Tender.docx line 503; Security Governance §3 | Partly overlaps OI-027 (PF title and limits of authority) | P1 |
| 13 | Supplier exclusions and required documents | Kinyarwanda excerpt §4.5, §4.12 (unverified, A-20) | Partly overlaps OI-023 (supplier identity and verification) and OI-038 (conflict of interest) | P1 |
| 14 | Payment step after delivery (EBM invoice, delivery note, payment record) | Kinyarwanda excerpt §4.13 (unverified, A-20) | No duplicate found | P2 |
| 15 | Manufacturer or sole-dealer exception with PF approval | Kinyarwanda excerpt §4.6 note (unverified, A-20) | No duplicate found. Related to OI-001 (thresholds). | P2 |
| 16 | Whether suppliers see the number of bidders | Tender.docx line 189 | No duplicate found. OI-010 covers disclosure after the tender only. | P2 |
| 17 | Fee model consistency: the "$1 bid fee" idea, the subscription, the proforma fee, any share for the FCP | Tender.docx; D-011 | Partly overlaps OI-005 and OI-015 | P2 |

**Not candidates** (already covered): conflict of interest → OI-038; data protection → OI-034; tenant model → OI-030; approver for exceptional sealed-bid access → OI-018; post-tender disclosure and public opening minutes → OI-010; opening attendance → OI-033. The Product Owner's own statements on opening attendance differ (Tender.docx lines 503 and 759; root Business Rules §16.1); this is recorded, not resolved.

### 5.1 More candidates found on 12 December 2026 — not yet Open Issues

**No ID is assigned or proposed for these.** The range OI-107 to OI-123 stays reserved for candidates 1 to 17. An ID for any row below needs Product Owner approval, and so does a range after OI-123. The numbers 18 to 25 are only row labels. Rows 26 and 27 were added on 14 December 2026; their numbers are also only labels. The order shows suggested importance.

| # | Candidate | Why a decision is needed | Impact if undecided | Recommendation (not approved) | Needed before |
|---|---|---|---|---|---|
| 18 | **Separation between FCPs inside one Organization**, and which body is "the Organization" in the pilot (**decided 13 Dec 2026: Compassion Rwanda, D-069**). **Principles DECIDED 12 Dec 2026: FCPs are separated, enforced in the database, and Organization administrators are blocked from FCP procurement data by default (D-062, D-063; `DECISION_LOG.md` §2.11). The details listed there are still open. Draft design: `PPG_OI-017_FCP_SEPARATION_rev11_INPUT_DRAFT.md`** | D-049 makes the Organization the tenant and leaves this open. Each FCP has its own bank account, PD, Accountant and budget (`BR-ORG-05`) | **Security:** users of one FCP could see another FCP's plans, prices and bids. **Architecture:** changes keys and row policies in the `OI-017` draft. **Cost:** expensive to add after data exists. **Testing:** needs its own isolation tests | Treat each FCP as a protected boundary inside the Organization. A user sees only the FCPs they are assigned to, and a PF sees only the assigned cluster. Enforce it in the application and the database | Final ADR approval |
| 19 | **Offline work:** which workflows, which data may be on a device, conflict handling, and whether opening records captured offline are valid evidence | The requirement is established (D-061). Its scope is not | **Security:** confidential data on lost devices. **Architecture:** sync events, keys, local storage. **Testing:** conflict and replay tests | Needs a connection: bid submission, freeze, opening release, DAO access, approvals, permission changes, payment confirmation. May work offline: drafts, opening attendance notes, delivery evidence, notices already downloaded. No sealed bid or bank data on devices | Final architecture; any offline feature |
| 20 | **Account lifecycle:** who invites, approves, changes and deactivates users. **Partly DECIDED 12 Dec 2026: in the Compassion/FCP profile, the PF approves every FCP staff assignment before it takes effect (D-064). The rest is open** | PF approval is decided but is not yet a Business Rule. D-051 leaves registration and role management out of scope | **Security:** accounts of former staff stay active; unclear authority. Blocks the next accounts feature | The Organization Administrator creates the request, the PF approves the person and role, and the system records both. Deactivate on departure, and review access regularly | Accounts and roles feature |
| 21 | **Deadlines and stand-ins for decisions:** PF, PD or Accountant absent or late (Audit AUD-031, AUD-037) | `BR-ROLE-03` blocks one person from doing both steps, and small FCPs may have no other person | A tender can stop with no way forward | A named, time-limited deputy with a recorded reason. A reminder, then escalation. Never an automatic approval | Tender or Proforma workflow |
| 22 | **Bid currency** and its relation to plan currency (Audit AUD-033) | `BR-EVAL-07` says "procurement currency"; `BR-METH-05` says "tenant currency" | Wrong price comparison | One currency per procurement, set at publication | Evaluation feature |
| 23 | **Measurable targets:** response time, availability, accessibility standard, interface languages, number of FCPs, users and files | Architecture §9 lists goals without numbers. Accessibility has no named standard. Kinyarwanda, English and French are not decided | Quality cannot be tested. Hosting cost cannot be estimated | Set pilot targets for 11 FCPs first, and check that the design can reach 462. Use WCAG 2.2 AA. Start with Kinyarwanda and English | Architecture approval (scale); pilot (the rest) |
| 24 | **Operation and support:** who runs the platform, monitors it, answers users on a deadline day, and takes over if the operator is absent | No document names an operator. One person holds almost all access today | A failure on a bid deadline could void a tender | Name an operator and a deputy before the pilot. Define support hours and alerts | Pilot readiness |
| 25 | **Notifications and reports:** events, channels (email, SMS, WhatsApp), content limits, failed delivery, and who sees which report (Audit AUD-045) | Only lists exist (Final Project Document §12 and §17). No rule or acceptance criterion | Missed deadlines; leaks in messages or reports | Email plus in-app for the pilot. Messages carry no prices, identities or bank data. Reports follow the role matrix | Pilot release scope |
| 26 | **Scope of FCP code uniqueness in future expansion:** D-065 makes a code unique across all of PPG | Two unrelated organizations that both use a code such as `0001` would conflict | The second organization could not register its official code, and the refusal would show that the code exists elsewhere | Keep D-065 as it is. Review its scope before a second code system is approved | Approval of a second FCP code format |
| 27 | **Direct comparison of the country catalogue with ISO's own list:** the catalogue holds 249 ISO 3166-1 alpha-2 codes (D-070). The Product Owner confirmed the count on ISO's website on 14 December 2026. The codes, copied from the IANA registry, were cross-checked with the UN and EU lists. The only difference is `TW`, which the UN list leaves out | Verification only, no decision: the code-by-code comparison with ISO's own official list is **outstanding**, because that list could not be reliably extracted | Stage A acceptance criterion 1 stays **partially met** (`DECISION_LOG.md` §2.16). This implies no known defect and no identified incorrect country code. Operation is not affected: only Rwanda is approved, and a code in the catalogue approves no country | Compare all 249 codes with ISO's own list when it can be read, and record the date and result | Approval of a second country |

**Evidence added to existing candidates (12 Dec 2026).** Both come from the Product Owner's comments in the Supplier Anonymity note:
- **Candidate 1:** the FCP sees only a bidder code during competition. A supplier is not penalized when the system exposes their identity.
- **Candidate 4:** one supplier may not make two bids on one tender.
- **Candidate 2** (Kinyarwanda text §4.4, unverified): each stage needs at least three quarters of the committee.

**Not a candidate:** incident response. It is already a required pre-pilot deliverable (`SECURITY_GOVERNANCE.md` §10), and the Product Owner asked for no separate issue (30 Nov 2026).

### 5.2 Suggested priority changes (not approved, 12 December 2026)

| Issue | Now | Suggested | Reason |
|---|---|---|---|
| OI-017 | P1 | P0 for tenant-data features; P1 otherwise | It already blocks the Feature 01 merge and every later feature that stores tenant data |
| OI-021 | P2 | P1 | Sign-in protection must exist before real users. P1 ("resolve before release/pilot") states that plainly; P2 does not |
| OI-022 | P2 | P1 | Recovery goals and restore tests are a pilot condition |
| OI-029 | Unknown | P1 | The PF approval of FCP staff (D-064) and PF access to the cluster (`BR-PF-08`) both depend on the Oversight Agreement |
| OI-034 | Unknown | P0 for pilot deployment | Data protection and hosting location must be settled before real personal data |

## 6. Issues added 15 December 2026

| ID | Priority | Issue | Why it matters | Required owner / next action | Notes |
|---|---|---|---|---|---|
| OI-124 | P1 | Hosting, storage and authentication providers. | Split from `OI-017` (D-074). The pilot needs a host that supports the approved database design: forced row-level security, event triggers created by a superuser, the logging settings and TLS with certificate verification (ADR revision 11 §16). Where data is stored also matters for `OI-034` | Write the requirements from ADR §16; compare candidates for security, cost, operational complexity and maintainability; the Product Owner decides. Any paid service needs separate approval | **OPEN.** ID assigned 15 Dec 2026 with Product Owner approval. Priority carried over from `OI-017`; not set separately. No draft exists |

## 7. Issues added 16 December 2026

| ID | Priority | Issue | Why it matters | Required owner / next action | Notes |
|---|---|---|---|---|---|
| OI-125 | Not set (the Product Owner sets it) | Security event: on 16 Dec 2026 Kaspersky blocked Git Bash, `C:\Program Files\Git\usr\bin\bash.exe` (`PDM:Exploit.Win32.Generic`, threat level High, MD5 `3C9A4759891A5BC188C5B84B6925E889`). | Git Bash is part of the development PC's toolchain. Until the cause is known it isn't used, and nobody assumes the file is malicious or a false positive. Kept separate from `OI-017` | The verification plan in `04_RESEARCH_AND_AUDITS/PPG_SECURITY_EVENT_2026-12-16_GIT_BASH_KASPERSKY.md`. No file is executed, restored, whitelisted or excluded, and Kaspersky isn't disabled. System changes and downloads need the Product Owner's approval | **CLOSED 24 Dec 2026** by the Product Owner's explicit direction: **INVESTIGATION CONCLUDED — CAUSE PARTIALLY IDENTIFIED; COMPROMISE NOT CONFIRMED OR RULED OUT.** This is an administrative closure of the investigation, not a declaration that the PC is clean or that no compromise occurred. **Final position:** the available evidence strongly associates the Kaspersky events of 16 Dec 2026 with Claude Code's Git Bash activity. The exact detection and the reason for the alert remain unknown. The events don't prove that Kaspersky blocked or terminated the process ("blocked" in this entry is the wording of 16 Dec 2026). The command line shows attempted changes to PPG documents, not that every one succeeded. The independent scan wasn't performed. **Residual risk (documented, not removed):** this PC may have been compromised without it being detected; the evidence neither confirms this nor rules it out, and missing evidence isn't proof of safety. No risk acceptance is recorded. **Not changed by the closure:** the restriction on Git Bash in this entry, which the direction doesn't mention. Report: `04_RESEARCH_AND_AUDITS/PPG_OI-125_FINAL_CLOSURE_REPORT_2026-12-24.md`. **Earlier status, kept as history:** OPEN from 16 to 24 Dec 2026. ID assigned 16 Dec 2026 with Product Owner approval ("you have my all approval"). Not connected to the A-4 question: A-4 stays PENDING |
---
## Handling rules
- Do not close an issue because an AI proposes an answer.
- Close only when the authorized owner confirms the decision or the product owner explicitly accepts a project-level design choice.
- When closed, add a `DECISION_LOG.md` entry and update the relevant source document.
- If an issue blocks a feature, keep that feature behind a configuration gate or do not implement it.
- Never assign a reserved ID (OI-028, OI-035, OI-037, OI-045 to OI-100).
- Never fill a citation-only placeholder with invented wording.

---
## Appendix A — ID mapping (A-04)

| v0.3 ID | v0.1 (08 Nov) | v0.2 (15 Nov, register missing) | Root (27 Nov) | Subject |
|---|---|---|---|---|
| OI-001 | OI-001 | OI-001 (wording unknown) | OI-001 | Procurement thresholds conflict. Earlier notes say direct purchase RWF 1–100,000 |
| OI-002 | OI-002 | OI-002 (wording unknown) | OI-002 | Exact minimum-bid rule when fewer than three bids are submitted on time. |
| OI-003 | OI-003 | OI-003 (wording unknown) | OI-003 | Radio announcement and minimum tender period. Earlier clarification states radio |
| OI-004 | OI-004 | OI-004 (wording unknown) | OI-004 | Whether the 11-FCP pilot and online procurement process are formally authorized. |
| OI-005 | OI-005 | OI-005 (wording unknown) | OI-005 | Exact fee amounts and payment operations for publication fee, Proforma submissio |
| OI-006 | OI-006 | OI-006 (wording unknown) | OI-006 | Tender publication fee workflow and platform settlement. |
| OI-007 | OI-007 | OI-007 (wording unknown) | OI-007 | Proforma approvals when price is within planned amount and when above plan. |
| OI-008 | OI-008 | OI-008 (wording unknown) | OI-008 | Tender addenda and deadline-extension authority. |
| OI-009 | OI-009 | OI-009 (wording unknown) | OI-009 | Complaint/appeal deadline, reviewer, escalation and effect on award/contract. |
| OI-010 | OI-010 | OI-010 (wording unknown) | OI-010 | Post-tender disclosure scope. |
| OI-011 | OI-011 | OI-011 (wording unknown) | OI-011 | Retention periods, legal holds and disposal. |
| OI-012 | OI-012 | OI-012 (wording unknown) | OI-012 | Inspection remedies when goods/services fail quality verification. |
| OI-013 | OI-013 | OI-013 (wording unknown) | OI-013 | Exact opening committee composition, quorum and sign-off. |
| OI-014 | OI-014 | OI-014 (wording unknown) | OI-014 | Procurement plan publication visibility. |
| OI-015 | OI-015 | OI-015 (wording unknown) | OI-015 | Supplier monthly subscription model for activated tenders. |
| OI-016 | OI-016 | OI-016 (wording unknown) | OI-016 | Competitor investigation results. |
| OI-017 | OI-017 | OI-017 (wording unknown) | OI-017 | Final technology stack and hosting providers. |
| OI-018 | OI-018 | OI-018 (wording unknown) | OI-018 | Sealed bid threat model, encryption and exceptional access. |
| OI-019 | OI-019 | OI-019 (wording unknown) | OI-019 | Maximum file sizes and large-file exception process. |
| OI-020 | OI-020 | OI-020 (wording unknown) | OI-020 | Time zone and deadline source of truth. |
| OI-021 | OI-021 | OI-021 (wording unknown) | OI-021 | MFA requirements and privileged account controls. |
| OI-022 | OI-022 | OI-022 (wording unknown) | OI-022 | Backup frequency, restore objectives and disaster recovery. |
| OI-023 | OI-023 | OI-023 (wording unknown) | OI-023 | Exact supplier identity and verification requirements. |
| OI-024 | OI-024 | OI-024 (wording unknown) | OI-024 (text rewritten in place) | Graphify graph synchronization strategy for two PCs. |
| OI-025 | OI-025 | OI-025 (wording unknown) | OI-025 (text rewritten in place) | MCP arrangement for Claude Code and Codex on one PC. |
| OI-026 | OI-026 | OI-026 (wording unknown) | OI-026 (text rewritten in place) | 8 GB RAM performance on both Windows 11 PCs. |
| OI-027 | — | OI-027 | reused for a different subject → now OI-101 | Citation-only placeholder (§2) |
| OI-028 | — | OI-028 | reused for a different subject → now OI-102 | Reserved — meaning unknown |
| OI-029 | — | OI-029 | reused for a different subject → now OI-103 | Citation-only placeholder (§2) |
| OI-030 | — | OI-030 | reused for a different subject → now OI-104 | Citation-only placeholder (§2) |
| OI-031 | — | OI-031 | reused for a different subject → now OI-105 | Citation-only placeholder (§2) |
| OI-032 | — | OI-032 | reused for a different subject → now OI-106 | Citation-only placeholder (§2) |
| OI-033 | — | OI-033 | not used | Citation-only placeholder (§2) |
| OI-034 | — | OI-034 | not used | Citation-only placeholder (§2) |
| OI-035 | — | OI-035 | not used | Reserved — meaning unknown |
| OI-036 | — | OI-036 | not used | Citation-only placeholder (§2) |
| OI-037 | — | OI-037 | not used | Reserved — meaning unknown |
| OI-038 | — | OI-038 | not used | Citation-only placeholder (§2) |
| OI-039 | — | OI-039 | not used | Citation-only placeholder (§2) |
| OI-040 | — | OI-040 | not used | Citation-only placeholder (§2) |
| OI-041 | — | OI-041 | not used | Citation-only placeholder (§2) |
| OI-042 | — | OI-042 | not used | Citation-only placeholder (§2) |
| OI-043 | — | OI-043 | not used | Citation-only placeholder (§2) |
| OI-044 | — | OI-044 | not used | Citation-only placeholder (§2) |
| OI-045 to OI-100 | — | unknown | — | Reserved as a precaution (§3) |
| OI-101 | — | — | OI-027 | DAO immediate-download mechanism after payment proof. |
| OI-102 | — | — | OI-028 | Exact DAO download rules and version/addendum handling. |
| OI-103 | — | — | OI-029 | PF process-oversight permission matrix. |
| OI-104 | — | — | OI-030 | Physical original-document checklist and mismatch consequences. |
| OI-105 | — | — | OI-031 | Above-budget decision authority and permitted outcomes. |
| OI-106 | — | — | OI-032 | Budget variance visibility and disclosure timing. |
| OI-124 | — | — | — | Hosting, storage and authentication providers (split from OI-017 on 15 Dec 2026, D-074). |
| OI-125 | — | — | — | Security event: Kaspersky blocked Git Bash on the development PC (16 Dec 2026). |

**Historical references.** Business Rules v0.2, Decision Log v0.2 and both Business Rules Audit copies cite OI-027 to OI-044 with their v0.2 meanings; under this mapping those citations stay correct. The original root register (27 Nov), lines 42–47, uses OI-027 to OI-032 for the subjects now numbered OI-101 to OI-106. None of these originals is edited (A-23).

---
## Revision notes (root 0.2 of 27 Nov → 0.3, 28 Nov 2026)

- Restored the v0.1 wording of OI-024 to OI-026 and kept the 27 Nov rewritten text as dated notes (A-25). Recorded the OI-024 closure, basis D-040 (A-15).
- Noted that the 15 Nov wording of OI-001 to OI-026 is unknown (A-25).
- Created citation-only placeholders for OI-027 to OI-044 with exact citation text and locations; kept OI-028, OI-035 and OI-037 reserved (A-15).
- Reserved OI-045 to OI-100 as a precaution (A-03).
- Renumbered root OI-027 to OI-032 as OI-101 to OI-106, each with its former ID (A-03), and repaired the broken table formatting.
- Set OI-018 to P0 for the sealed-bid module only (A-12, A-22). No other priority was changed.
- Listed the 17 candidate issues with the deduplication result; no ID assigned yet (A-12).
- Added the mapping appendix (A-04).

## Notes added 12 December 2026

- Evidence or status notes on OI-001, OI-003, OI-017, OI-021 and OI-030. No issue was opened, closed or given a new priority.
- Added §5.1 (candidates 18 to 25, no IDs) and §5.2 (suggested priorities, not approved).

## Notes added 13 December 2026

- Status notes for D-069 on OI-027, OI-029 and candidate 18. No issue was opened, closed or given a new priority.

## Notes added 14 December 2026

- Added candidate 26 to §5.1 (no ID), on the Product Owner's instruction: the possible conflict between D-065 and a second FCP code system. D-065 is unchanged. No issue was opened, closed or given a new priority.
- Added candidate 27 to §5.1 (no ID), on the Product Owner's instruction: the outstanding code-by-code comparison of the country catalogue with ISO's own list. No issue was opened, closed or given a new priority.

## Notes added 15 December 2026

- Status note on OI-017: the local trial, decisions D-071 to D-073, and the split under D-074.
- Added §6 with `OI-124` (hosting, storage and authentication providers), split from OI-017. The Product Owner approved the ID on 15 Dec 2026. OI-017 stays OPEN. The range OI-107 to OI-123 stays reserved for candidates 1 to 17; candidates 18 to 27 in §5.1 still have no ID.
- Status note on OI-017: the remaining ADR items were answered (D-075 to D-096). D-079, D-088 and D-094 point to `OI-011`, `OI-021` and `OI-023`, which stay OPEN. No issue status or priority changed.

## Notes added 16 December 2026

- Added §7 with `OI-125`, the security event of 16 Dec 2026 (Kaspersky blocked Git Bash). The Product Owner approved the ID on 16 Dec 2026. OI-017 and OI-124 are unchanged. The range OI-107 to OI-123 stays reserved for candidates 1 to 17; candidates 18 to 27 in §5.1 still have no ID. The next unused Open Issue ID is OI-126.
- Status note on OI-017: the Product Owner approved the final ADR on 16 Dec 2026 (A-6, `DECISION_LOG.md` §2.27; `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md`). OI-017 stays OPEN until the closure rule D-101 is met: the tests T1–T36 and the outside review are still to come.

## Notes added 24 December 2026

- `OI-125` closed by the Product Owner's explicit direction: INVESTIGATION CONCLUDED — CAUSE PARTIALLY IDENTIFIED; COMPROMISE NOT CONFIRMED OR RULED OUT. The closure is administrative and doesn't declare the PC clean. The residual risk is recorded in the entry (§7) and in `04_RESEARCH_AND_AUDITS/PPG_OI-125_FINAL_CLOSURE_REPORT_2026-12-24.md`. The `DECISION_LOG.md` entry that the handling rules ask for isn't added yet, because the direction limits the changes to the `OI-125` record and the closure report. *(Added later the same day: D-104, `DECISION_LOG.md` §2.31.)* No other issue was opened, closed or given a new priority.

## Notes added 30 December 2026

- **`OI-017`, current state** (replaces the older status words in its row above): OPEN. ADR-001 is approved. The database half is built and accepted (B1 to B5). PPG itself still runs on SQLite, because build step B6 is BLOCKED. Live status: `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md` §4. What blocks B6: `06_EXECUTION_READINESS/B6_DESIGN/README.md`. The closure plan named in the row is archived.
- **D-056 (drift stop)** stays open as a control: its rule is CONFIRMED, its design is proposed, and PPG doesn't have it. The blockers BL-01 to BL-32 and the decisions RVD-… are labels of the B6 documents, not Open Issue IDs.
- **IDs:** the reserved numbers are OI-028, OI-035, OI-037, OI-045 to OI-100 and OI-107 to OI-123. The next unused Open Issue ID is still OI-126.
- Superseded documents moved into `90_ARCHIVE/`, each under its old path. No issue was opened, closed or given a new priority.
