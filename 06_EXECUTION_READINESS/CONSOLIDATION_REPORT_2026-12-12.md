# Documentation Consolidation Report — 12 December 2026

**Project:** Partnership Procurement Governance (PPG)
**Status:** Evidence, waiting for Product Owner review. It approves nothing.
**Base:** branch `feature/01-organization-fcp-management`, HEAD `a8f9c473f0e0fd5ed2ffa8b80d31362caf2ae47b`
**Authority:** the Product Owner's assignment of 12 December 2026 (documentation only)

This report describes one day. Later changes go into the live documents, not here.

## 1. Result

- **PPG is not execution-ready.** None of the nine readiness gates is complete (`EXECUTION_READINESS_GATES.md`).
- **The documents now agree** on every point where evidence decides the answer. Where evidence does not decide it, both versions are recorded and no winner was chosen.
- **The baseline is not signed off.** Independent review (A-19) and Product Owner sign-off are still needed.

**Where each deliverable is**

| # | Deliverable | Location |
|---|---|---|
| 1 | Documentation inventory | §2 |
| 2 | Cross-document consistency report | §3 |
| 3 | Requirements completeness matrix | `REQUIREMENTS_COMPLETENESS_MATRIX.md` Parts A and C |
| 4 | Decision and open issues reconciliation | §4 |
| 5 | Security and architecture completeness | `REQUIREMENTS_COMPLETENESS_MATRIX.md` Part B |
| 6 | Execution readiness matrix | `EXECUTION_READINESS_GATES.md` |
| 7 | Updated document register | `DOCUMENT_REGISTER.csv`, `DOCUMENT_REGISTER.md` |
| 8 | Final consolidation report | This file |

## 2. Documentation inventory

`DOCUMENT_REGISTER.csv` holds the row for each file. This table sorts them by the classes in the assignment.

| Class | Documents |
|---|---|
| **Approved and authoritative** | No core document is fully signed off. The closest: `AGENTS.md`, `CODEX.md` and the committed `CLAUDE.md` (canonical, A-18); `MERGE_CHECKLIST.md` and `BACKUP_PROCEDURE.md` (active procedures) |
| **Authoritative working copies, sign-off pending** | `PROJECT_CONSTITUTION.md`, `DECISION_LOG.md`, `BUSINESS_RULES.md`, `SECURITY_GOVERNANCE.md`, `SYSTEM_ARCHITECTURE.md`, `IMPLEMENTATION_ROADMAP.md`, `OPEN_ISSUES.md` (v0.3); `PRODUCT_VISION.md` (0.1); `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` (1.0) |
| **Confirmed Product Owner decisions** | CONFIRMED entries in `DECISION_LOG.md`, up to D-060 (D-061 to D-064 added later the same day) |
| **Approved principles, details open** | D-052 to D-059; D-060; D-043, D-045, D-046 |
| **Proposed or draft** | `OI-017` draft ADR revision 10, its decision package, open items, change log and consistency report; the two working files beside this report; rules labelled PROPOSED |
| **Superseded** | Draft ADR revision 9; Foundation Packs v0.1 and v0.2 (archive); D-001, D-012, D-013, v0.2 D-033; D-014, D-016, D-029 and D-037 in part |
| **Historical evidence** | `00_READ_FIRST/`; `DEVELOPMENT_ENVIRONMENT_BLUEPRINT_v1.0.docx`; Business Rules Audit; Codex review of 2 Dec 2026; competitor study; Technical Validation Report; the local archive of 10 Dec 2026 |
| **Local only or excluded** | `.claude/`, `REV10_DECISION_REVIEW_INPUT.txt`, `PPG_REPOSITORY_CLEANING_REPORT.md` |
| **Waiting for separate review** | Uncommitted changes in `CLAUDE.md`, `app/README.md`, `app/test/tenant-isolation.test.ts` |
| **Unverified or conflicting** | Kinyarwanda procedures (translation not verified, A-20); `Tender.docx` (status unknown); Supplier Anonymity note (discussion, not rules) |
| **Missing** | The 15 Nov 2026 v0.2 Constitution and Open Issues; Graphify archive v0.2. `ACCEPTANCE_CRITERIA.md` (D-035) and `DOCUMENTATION_STANDARD.md` (D-038) were never written; both decisions are still PROPOSED |
| **Not PPG material** | Two pasted texts in the archive (A-17) |

No file was deleted, moved or renamed.

## 3. Cross-document consistency

### 3.1 Contradictions corrected, because evidence decides them

| # | Contradiction | Correction |
|---|---|---|
| 1 | Blueprint §4 gave a different authority order from the Constitution | Constitution §1 governs (A-13). Note added |
| 2 | DAO money ban: "every tenant" (D-048) against "current FCP profile" | K8 closed in the rules; note in the Constitution |
| 3 | Tenant: "each FCP" (D-029, `BR-ORG-05`) against "the Organization" (D-049) | Aligned to D-049; D-029 marked PARTLY SUPERSEDED |
| 4 | Roadmap, Architecture §10 and Blueprint Gate 7 still used the D-012 research gate | Aligned to D-050 |
| 5 | Roadmap said implementation had not started, but Feature 01 exists (D-051) | Current status table added |
| 6 | Architecture and registers called PostgreSQL only an unapproved proposal | Aligned to D-060: preferred design basis, not adopted |
| 7 | `OI-017` sequence needed test results before tests were allowed | One order of steps, in the gates file §4 |
| 8 | Decision package refused a Codex review as independent review | Replaced by the two-stage review of 12 Dec 2026 |
| 9 | Draft documents said they were uncommitted or had no decision IDs | Notes added |
| 10 | Blueprint checklist showed no backup or restore test, but both are on record | Two lines ticked with evidence |

### 3.2 Contradictions recorded, not decided

| # | Contradiction | Where recorded |
|---|---|---|
| 1 | K1 to K7 in the procurement rules | `BUSINESS_RULES.md` §18 |
| 2 | A third threshold version in the Kinyarwanda text | K1, `OI-001` |
| 3 | Two or three tender announcements | `BR-PUB-04`, `OI-003` |
| 4 | D-051 says no earlier authorization exists, but an instruction of 30 Nov 2026 does | `DECISION_LOG.md` §2.10 C |
| 5 | D-010 limits mandatory PF approval to the FCP profile; `BR-PF-02` states no limit | Here |
| 6 | Fee rules carry different status labels in the Constitution §5 and the Business Rules | Here |
| 7 | "Project Director" means the FCP role in PPG, but the person who approves merges in the archived record of 15 Nov 2026. D-023 already uses "Product Owner" | Here |
| 8 | `app/README.md` names a "Gate 6b" that no document defines | Here; the file is excluded from edits |
| 9 | The uncommitted `CLAUDE.md` text about "APPROVED DIRECTION" is older than the D-060 correction | Here; the file is excluded from edits |

### 3.3 Missing information, duplicates and traceability

- **Missing requirements:** eight topics had no tracked question. They are now candidates 18 to 25 in `OPEN_ISSUES.md` §5.1.
- **Lost requirement recovered:** offline work, stated by the Product Owner on 30 Nov 2026 and never recorded (`DECISION_LOG.md` §2.10).
- **No tracked issue yet:** encryption keys outside sealed bids (matrix Part B, row 10).
- **Undefined references:** PD-04, PD-15 and VS-2 are cited, but no repository file defines them.
- **Duplicates:** gate status now has one home, with the Blueprint keeping workstation setup. Agent files in `02_ENGINEERING_GOVERNANCE/` are already pointers. No requirement was removed.
- **Traceability:** complete to evidence for Feature 01 only, except database isolation. No other feature has design, tasks, tests or evidence.

## 4. Decision and open issues reconciliation

**Decisions**

| Entries | Position on 12 December 2026 |
|---|---|
| D-047 | CONFIRMED. The Codex exception **ends by 30 December 2026** |
| D-048 to D-050 | CONFIRMED. Documentation follow-ups done, waiting for review |
| D-051 | CONFIRMED for Feature 01 only. Its merge condition is not met |
| D-052 to D-059 | CONFIRMED principles only. Details open |
| D-060 | CONFIRMED as the preferred design basis for continued technical design only |
| D-029 | PARTLY SUPERSEDED by D-049. The rest stays PROPOSED |
| New IDs | None when this report was written. **Later the same day:** D-061 to D-064 were assigned with Product Owner approval. D-065 is the next unused ID |

**Open issues: 47 recorded, none closed, none opened**

| Priority | Count | Issues |
|---|---|---|
| P0 | 7 | `OI-001` to `OI-004`, `OI-104`, `OI-105`; `OI-018` for sealed bids |
| P1 | 16 | `OI-005` to `OI-015`, `OI-017`, `OI-101` to `OI-103`, `OI-106` |
| P2 | 8 | `OI-019` to `OI-026` |
| P3 | 1 | `OI-016` |
| Unknown | 15 | `OI-027`, `OI-029` to `OI-034`, `OI-036`, `OI-038` to `OI-044` |

Also waiting: 14 rules pending confirmation (A-08), 17 candidate issues (A-12) and 8 new candidates.

**`OI-017`** stays OPEN. Still open in the ADR: D5 to D11, D13, D14 (answered in part), D18, and parts of D1 to D4, D15 and D16.

## 5. Decisions needed from the Product Owner

**Needed now, to continue `OI-017` design**
1. **FCP separation** (candidate 18). Recommendation: each FCP is a protected boundary inside its Organization, enforced in the database. **Decided the same day, after this report was presented: yes** (D-062, `DECISION_LOG.md` §2.11).

**Needed soon**

2. D-047 ends by 30 December 2026. Recommendation: let it end, and use normal Codex review again.
3. Codex review of commits `c5472b2` and `64bb570`. Recommendation: approve it as the next review.
4. New encrypted backup. No repository backup exists after 29 Nov 2026, so Feature 01 and later work exist on this PC only. The Product Owner enters the password.
5. The encrypted archive uploaded to Google Drive on 10 Dec contains Compassion procedures. On 30 Nov the Product Owner said not to upload confidential Compassion material until organizational permission is verified. Confirm the permission, or remove the upload.
6. D-051 wording (§2.10 C of the Decision Log).
7. Whether the offline requirement gets ID D-061 (**decided later the same day: yes**), and whether candidates 1 to 25 become Open Issues.

**Needed before the first release scope is approved**

8. The 14 pending rules (A-08).
9. K1 and the other policy conflicts, from an authorized Compassion/FCP officer.
10. Release stages: Proforma first is proposed in the Roadmap.
11. Suggested priority changes (`OPEN_ISSUES.md` §5.2).

**Later, each a separate approval:** trial plan, local installation, trial results, final ADR, implementation, security specialist and cost, pilot, deployment.

## 6. Documentation Phase exit review (same day)

**Conclusion: READY AFTER SPECIFIC ACTIONS.** Three actions remain (A1 to A3). All are the Product Owner's. No further general documentation review is needed.

**Update, same day:** the Product Owner approved A1 to A3 (`DECISION_LOG.md` §2.12). The Documentation Phase is closed. The backup in A1 is still to be made.

The transition is to **controlled execution**: the `OI-017` local trial first. It is not a transition to general feature building.

### 6.1 Remaining findings

Owners and deadlines are proposals, except where a decision sets them.

**A. Critical: before execution starts**

| # | Finding | Action | Product Owner approval |
|---|---|---|---|
| A1 | The consolidated documents are uncommitted, and no repository backup exists after 29 Nov 2026 | Local commit, then an encrypted backup | **Yes:** commit authorization and the backup password |
| A2 | The baseline has no acceptance. A-19 puts a Codex review before sign-off | Accept it as the working baseline for execution. Codex does the A-19 review early in execution, and formal sign-off follows | **Yes** |
| A3 | No execution activity is authorized | Authorize the first one (§6.2) | **Yes** |

**B. Important: during early execution**

| # | Finding | Owner | Deadline | Product Owner approval |
|---|---|---|---|---|
| B1 | Codex has not reviewed commits `c5472b2` and `64bb570`, the v0.3 documents (A-19) or the FCP separation draft | Codex | 30 Dec 2026, when D-047 ends | Yes, to start the review |
| B2 | **New.** The draft ADR has no access design for PFs, suppliers, public visitors or scheduled jobs, and no rule for records created offline | Claude | Before final ADR approval (step F) | With the ADR |
| B3 | Open questions in §8 of the FCP separation draft | Product Owner | Questions 4 and 5: before step F. Others: before the accounts feature | Yes |
| B4 | Oversight Agreement (`OI-029`): D-064 and PF access depend on it | Product Owner with Compassion | Before the accounts feature | Yes |
| B5 | Login redesign, MFA and lockout (`OI-021`), role matrix | Claude drafts | Login: step F. Rest: before the accounts feature | Yes |
| B6 | No Compassion/FCP officer is named to decide K1, K2, K4, `OI-001` and `OI-007` | Product Owner | Before the Proforma feature | Yes, name the officer |
| B7 | 14 rules await confirmation (A-08) | Product Owner | Before the first feature that uses each rule | Yes |
| B8 | Offline scope (candidate 19) | Claude proposes | Before final ADR approval | Yes |
| B9 | Encrypted archive with Compassion procedures on Google Drive; permission not confirmed | Product Owner | Now | Yes |
| B10 | Repository ownership and MFA, Claude Code permission scope, security plan for `.claude/settings.json` | Product Owner; Claude drafts the plan | Before the next push | Yes |
| B11 | Type checking, lint, CI and scanning | Claude | After the stack decision, before the next feature merge | Yes, for new packages |
| B12 | Written authorization (`OI-004`), data protection (`OI-034`), recovery (`OI-022`), targets, operator, outside specialist and **a cost estimate, which no document has** | Product Owner | Before the pilot. Start `OI-004` early, because it depends on others | Yes |
| B13 | K3, K5, K6, K7, `OI-002`, `OI-003`, `OI-018`, `OI-104`, `OI-105` | Product Owner with Compassion | Before the Tender features | Yes |

**C. Optional: later**

| # | Finding |
|---|---|
| C1 | `ACCEPTANCE_CRITERIA.md` and `DOCUMENTATION_STANDARD.md` (both decisions are PROPOSED) |
| C2 | Undefined references PD-04, PD-15, VS-2 and "Gate 6b" |
| C3 | D-051 wording, and outdated lines in `CLAUDE.md` and `app/README.md` |
| C4 | **New.** No rule for an Organization that leaves PPG: data export, closure and deletion. Needed before organizations beyond the pilot join |
| C5 | Screen designs, made with each feature |
| C6 | Competitor research (`OI-016`), Graphify |

### 6.2 Recommended first execution activity

**Prepare the `OI-017` local trial plan** (step B in `EXECUTION_READINESS_GATES.md` §4): PostgreSQL version, official source and checksum, installation method, tests T19 and T25(6), where evidence is saved, and how to remove everything. The plan installs nothing. Installation is a separate Product Owner decision after reading the plan.

### 6.3 Authorization status

| Authorized today | Not authorized |
|---|---|
| Continued technical design on the preferred basis (D-060) | PostgreSQL download or installation, and running the trial |
| The local trial **in principle only** | Final ADR approval |
| Feature 01 within its D-051 limits | Code or database changes, new packages, Feature 02 |
| | Commits, pushes, merges, deployment, real data, pilot |

## 7. Limits of this review

- No test was run. The result "108 of 108" is from 10 December 2026.
- Application code was read only to check statements in documents. It was not reviewed for security.
- The Kinyarwanda text was not translated by a qualified person.
- Claude both wrote and checked this consolidation. It is not an independent review.
- GitHub was checked read-only. It holds only `main`, at `da2dac4`.
