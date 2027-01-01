# Document Register — Partnership Procurement Governance (PPG)

**Rebuilt on 30 December 2026.** This is the only register. It lists every active document once, with its role. A new document gets a line here, or it isn't part of the active set. The register approves nothing.

- **Authoritative** documents govern. If two of them differ, the order in `PROJECT_CONSTITUTION.md` §1 decides. The agent files come last in that order. `OPEN_ISSUES.md` and the Blueprint aren't named in it and govern only their own area.
- **Supporting** documents explain, plan or prove. They never override an authoritative document.
- Everything in `90_ARCHIVE/` is history. Its list, with old path, new path, reason and fingerprint, is `90_ARCHIVE/ARCHIVE_INDEX.csv`.

## 1. Authoritative

| Document | Governs | Version and status |
|---|---|---|
| `PROJECT_CONSTITUTION.md` | Everything in the project | v0.3 working copy, not signed off (A-19) |
| `DECISION_LOG.md` | Decisions of the Product Owner | v0.3, D-001 to D-104. Only CONFIRMED entries bind |
| `BUSINESS_RULES.md` | Procurement rules | v0.3. Each rule has its own status; conflicts K1 to K8 in §18 |
| `SECURITY_GOVERNANCE.md` | Security requirements | v0.3 |
| `SYSTEM_ARCHITECTURE.md` | Architecture principles and components | v0.3 |
| `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md` | Database and tenant isolation | **The current version of the OI-017 ADR** (D-099). Approved 16 Dec 2026 (A-6). Partly built |
| `OPEN_ISSUES.md` | What is not decided | v0.3. The next unused ID is OI-126 |
| `PRODUCT_VISION.md` | Product purpose and scope | v0.1 |
| `IMPLEMENTATION_ROADMAP.md` | Phases, exit criteria, next milestone | v0.3 |
| `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` | PC, tools, environment gates 0 to 7 | v1.0 with dated notes |
| `AGENTS.md`, `CLAUDE.md`, `CODEX.md` | How agents work | The root copies are the only copies (A-18) |

## 2. Supporting

| Document | Use | Status |
|---|---|---|
| `README.md` | Start page and folder map | Current |
| `DOCUMENT_REGISTER.md` | This register | Current |
| `PPG_DOCUMENT_GOVERNANCE_RESET_AND_DEVELOPMENT_BASELINE.md` | What the reset of 30 Dec 2026 changed; the development baseline and milestone M1 | Dated record. Later status goes into the gates file |
| `MERGE_CHECKLIST.md` | Before every merge into `main` (D-027) | In use |
| `BACKUP_PROCEDURE.md` | Backup, restore and backup history | In use |
| `app/README.md` | What the app does, how to run and test it, its limits | In use |
| `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md` | The one home for gate status and the state of `OI-017` | Current |
| `06_EXECUTION_READINESS/REQUIREMENTS_COMPLETENESS_MATRIX.md` | Coverage of the 27 domains; acceptance criteria | Working draft |
| `06_EXECUTION_READINESS/OI-017_BUILD_PLAN_2026-12-16.md` | Build steps B1 to B9 | In use |
| `06_EXECUTION_READINESS/OI-017_TEST_EXECUTION_HISTORY_B1-B5_2026-12-17.md` | Every recorded run up to B5 | Evidence, append only |
| `06_EXECUTION_READINESS/M1_IMPLEMENTATION_REPORT_2026-12-30.md` | Milestone M1: what was built, the results criterion by criterion, limits | Dated record. M1 ACCEPTED by the Product Owner on 30 Dec 2026, within its authorized scope |
| `06_EXECUTION_READINESS/M2_IMPLEMENTATION_REPORT_2026-12-30.md` | Milestone M2: what is built, the results criterion by criterion, and migration `0006` with its fingerprint | Dated record. M2 ACCEPTED by the Product Owner on 30 Dec 2026, within its authorized scope. `0006` is allowed in disposable installations only; any other use needs the Product Owner's approval of its SHA-256 |
| `06_EXECUTION_READINESS/M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md` | Milestone M3 part 1: how PPG stops and stays stopped, the results point by point, limits | Dated record. M3 part 1 ACCEPTED by the Product Owner on 1 Jan 2027, within its authorized scope. Condition 3 for `ppg_watch` stays not met |
| `06_EXECUTION_READINESS/PF_SLICE_1_SCOPE_2026-12-14.md` | Scope of the next feature | PROPOSED, not approved |
| `06_EXECUTION_READINESS/OI-017_OUTSIDE_SPECIALIST_BRIEF_2026-12-16.md` | Brief for the outside review | PROPOSED, waits for A-5 |
| `06_EXECUTION_READINESS/B6_DESIGN/README.md` | Index of the B6 design, its blockers and open decisions | Current |
| `06_EXECUTION_READINESS/B6_DESIGN/B6_PO_DECISIONS_AND_M3_READINESS.md` | The ten questions for the Product Owner about B6 and M3, with the answers given so far word for word | Current. Questions 1 to 3 answered; the rest open. Not yet in `DECISION_LOG.md` |
| `06_EXECUTION_READINESS/B6_DESIGN/PRODUCT_OWNER_DECISIONS_2026-12-19.md` | Twenty decisions, word for word | Given by the Product Owner; not yet in `DECISION_LOG.md` |
| `06_EXECUTION_READINESS/B6_DESIGN/PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_3_PROPOSED_2026-12-24.md` | Sign-in, logout, drift stop, tests | PROPOSED, not approved |
| `06_EXECUTION_READINESS/B6_DESIGN/PPG_DECISION_1_CONSOLIDATED_2026-12-27.md` | The words of Decisions 1, 7 and 9, with throwaway tests | PROPOSED, not approved |
| `06_EXECUTION_READINESS/B6_DESIGN/PPG_RECOVERY_DESIGN_REVIEW_AND_NEXT_MILESTONE.md` | Recovery: gaps and RVD-01 to RVD-09 | PROPOSED, not approved |
| `06_EXECUTION_READINESS/B6_DESIGN/PPG_RECOVERY_DESIGN_ADDENDUM_2026-12-30.md` | Recovery with a separate account: RVD-10 to RVD-12 | PROPOSED, not approved |
| `06_EXECUTION_READINESS/B6_DESIGN/PPG_OI-017_B6_BLOCKERS_ENGINEERING_REPORT_2026-12-25.md` | Blockers BL-01 to BL-32 | Report |
| `04_RESEARCH_AND_AUDITS/Business_Rules_Audit_original_copy_A.md` | The AUD findings that other documents cite | Evidence. Complete |
| `04_RESEARCH_AND_AUDITS/PPG_PHASE1_COMPETITOR_STUDY_2026-11-30.md` | Input for `OI-016` | Research |
| `04_RESEARCH_AND_AUDITS/PPG_OI-017_POSTGRESQL_DRIVER_ASSESSMENT_2026-12-16.md` | The conditions of A-4 for the package `pg` | Recommendation approved (A-4) |
| `04_RESEARCH_AND_AUDITS/PPG_OI-125_FINAL_CLOSURE_REPORT_2026-12-24.md`, `04_RESEARCH_AND_AUDITS/PPG_SECURITY_EVENT_2026-12-16_GIT_BASH_KASPERSKY.md` | The record of `OI-125` and its handling rules | Closed 24 Dec 2026 (D-104). Must not be moved |

## 3. On this PC only, not for use

| File | Why it is still here |
|---|---|
| `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/REV10_DECISION_REVIEW_INPUT.txt` | Broken encoding, sections missing. Never committed. Not to be used |
| `04_RESEARCH_AND_AUDITS/PPG_REPOSITORY_CLEANING_REPORT.md` | Never committed, by Product Owner instruction |

## 4. Source material outside Git

- The original sources are in a local archive outside this repository, among them the Foundation Pack, the standalone Business Rules and Decision Log v0.2, the AI Development System Blueprint and the Technical Validation Report. `90_ARCHIVE/DOCUMENT_REGISTER.csv` describes each of them, row by row.
- **Missing since the start:** the 15 Nov 2026 v0.2 versions of `OPEN_ISSUES.md` and `PROJECT_CONSTITUTION.md`.
- **Named in decisions that are still PROPOSED, and don't exist:** `ACCEPTANCE_CRITERIA.md` (D-035) and `DOCUMENTATION_STANDARD.md` (D-038). Part C of the requirements matrix holds the acceptance criteria for now.
- The dated addenda of the earlier register (27 Nov to 24 Dec 2026) are in Git, commit `ee97471`.
