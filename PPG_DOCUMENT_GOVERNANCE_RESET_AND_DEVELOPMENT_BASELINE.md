# PPG: document governance reset and development baseline

**Date:** 30 December 2026 | **Written by:** Claude, under the Product Owner's authorization "PPG Document Governance Reset" of the same day | **Checked by an independent person:** no

This report records what was changed. It approves no design, decision, risk or gate. Sections 12 to 14 are the starting point for development.

## 1. Executive Summary

- **The document set is reorganized.** 185 files moved, each checked by its SHA-256 before and after. 181 of them are now in one archive, and 4 current design documents sit next to the build plan. 20 active documents were corrected. 6 files are new, this report included. Nothing was deleted.
- **There is one place for each question.** `README.md` is the only start page, `DOCUMENT_REGISTER.md` the only register, `EXECUTION_READINESS_GATES.md` the only status of the gates and `OI-017`, and `B6_DESIGN/README.md` the only list of what blocks build step B6.
- **PPG today is Feature 01 on SQLite.** The PostgreSQL database that separates Organizations and FCPs is built and tested, but PPG isn't connected to it. The stop, watcher and recovery of D-056 exist only as proposals and in tests with a stand-in. PPG has none of them.
- **Next milestone, M1:** Feature 01's Organizations and FCPs run on PostgreSQL in disposable test installations. A test runner can be built under existing approvals. Connecting PPG's own code needs two answers from you (section 14).
- **No status was changed.** `OI-017` and D-056 are OPEN, B6 is BLOCKED, and Test 7c is FAIL.

## 2. Review Scope

| Reviewed | How |
|---|---|
| All 305 files of the repository known to Git or waiting to be added (89 of them in `app/`), plus 4 log files that Git ignores | Listed with size and SHA-256 before anything moved |
| Governing documents, requirements, plans, procedures, registers | Read |
| Very large files: ADR drafts, ADR-001, the sign-in designs, the engineering report, run outputs | Their status, structure and the parts other documents rely on. **Not every line** |
| `app/` | Read only, to establish what exists. Only `app/README.md` was changed |

**Not opened:** `oi125_step3`; `app/.data` (real records); the local archive of original sources and everything in it; the `OI-125` evidence folder; folders with secrets; `.claude/settings.local.json`; the Preview database.

No build, test, database, Codex run, commit or push was made.

## 3. Constitution and Document Authority Hierarchy

`PROJECT_CONSTITUTION.md` §1 sets the order. It is unchanged:

1. Applicable law and the organization's approved rules
2. `PROJECT_CONSTITUTION.md`
3. `DECISION_LOG.md`, CONFIRMED entries only
4. `BUSINESS_RULES.md`
5. `SECURITY_GOVERNANCE.md` and `SYSTEM_ARCHITECTURE.md`
6. `PRODUCT_VISION.md` and `IMPLEMENTATION_ROADMAP.md`
7. Operational references: agent files, README files, registers, research and audits

How the rest fits in:
- **`OPEN_ISSUES.md` and the Blueprint** aren't named in the order. They govern only their own area: what is open, and the development PC. about the database (`DECISION_LOG.md` §2.27). It governs database work and can't override documents 1 to 3.
- **Supporting documents** explain, plan or prove. They never decide.
- **`90_ARCHIVE/`** is history, never an instruction.
- **Your decisions of 19 Dec 2026** are your words, but they aren't in `DECISION_LOG.md` yet, because you asked on 24 Dec to hold that back. They are kept word for word in one file.

## 4. Master Document Inventory

| Group | Files | Disposition |
|---|---|---|
| Core and governing documents, agent instructions (section 6) | 13 | ACTIVE — AUTHORITATIVE; 10 of them REVISED |
| Supporting documents that were there before (section 7) | 20 | ACTIVE — SUPPORTING; 10 of them REVISED, 4 others moved |
| Supporting documents created today | 4 | ACTIVE — SUPPORTING (this report included) |
| Replaced or finished documents, reviews, evidence | 174 | ARCHIVED |
| Documents whose open content moved elsewhere | 7 | CONSOLIDATED |
| The archive's own index and note | 2 | New |
| Local files not to be used | 2 | REMOVED FROM ACTIVE SET, left in place (section 16) |
| Settings: `.gitignore`, `.gitattributes`, `.env.example`, `.githooks/pre-push`, `.claude/settings.json` | 5 | Unchanged |
| `app/` without its README | 88 | Code, unchanged |
| **Total** | **315** | 305 at the start, 4 ignored log files, 6 new |

Every active document is listed by name in `DOCUMENT_REGISTER.md`. Every moved file is listed in Appendix A and, with its fingerprint, in `90_ARCHIVE/ARCHIVE_INDEX.csv`.

## 5. Corrections and Reconciliation Executed

| Was wrong or contradictory | Now | Where |
|---|---|---|
| Three start pages told a new reader to begin with a finished handoff task of 27 November | One start page | `README.md` |
| Two registers disagreed about which was the master | One register | `DOCUMENT_REGISTER.md` |
| Agent rules said "don't start software implementation", although Feature 01 and its move to PostgreSQL are approved | The approved work is named, and B6 is named as BLOCKED. Every other feature still needs its own gate | `AGENTS.md`, `CODEX.md` |
| Agent rules said new issue IDs start at OI-107, which has been reserved since 15 December | OI-126 | `AGENTS.md`, `CODEX.md` |
| The state of `OI-017` was kept in four places with different dates | One place | `EXECUTION_READINESS_GATES.md` §4 |
| Gate texts said "PostgreSQL is not downloaded" and "Draft revision 10" | State of 30 December | `EXECUTION_READINESS_GATES.md` |
| Security and architecture documents called the FCP separation a draft and the ADR not approved | Dated notes: approved, built in the database, **not in PPG** | `SECURITY_GOVERNANCE.md` §5, `SYSTEM_ARCHITECTURE.md` §4, §5 |
| The coverage matrix showed no database work, 108 tests and no packages | 15 corrections | `REQUIREMENTS_COMPLETENESS_MATRIX.md` |
| The Blueprint said the weekly backup was overdue and that no backup followed November | Dated update of gates 1, 3, 4, 6 and 7 | `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` |
| `app/README.md` said there are no packages and that the final database isn't decided | Corrected; it says plainly that the app still runs on SQLite | `app/README.md` |
| The backup procedure named the old GitHub account | New name, old name noted | `BACKUP_PROCEDURE.md` |
| Your twenty decisions of 19 December stood only in an annex of the engineering report | Their own file, copied by a program and checked to be identical | `B6_DESIGN/PRODUCT_OWNER_DECISIONS_2026-12-19.md` |
| The recovery design of 30 December existed only in the conversation | Saved, with working links | `B6_DESIGN/PPG_RECOVERY_DESIGN_ADDENDUM_2026-12-30.md` |

**Not treated as conflicts:** differences of wording without a different meaning, and older dated records that were right on their date.

**Real conflicts left open on purpose:** the rule conflicts in `BUSINESS_RULES.md` §18, and the conflict between a normal database outage and PO-R5-03. Only you can decide them.

## 6. Active Authoritative Documents

| Document | Governs |
|---|---|
| `PROJECT_CONSTITUTION.md` | The project |
| `DECISION_LOG.md` | Your decisions, D-001 to D-104 |
| `BUSINESS_RULES.md` | Procurement rules, each with its own status |
| `SECURITY_GOVERNANCE.md` | Security requirements |
| `SYSTEM_ARCHITECTURE.md` | Architecture |
| `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md` | Database and tenant isolation |
| `OPEN_ISSUES.md` | What isn't decided |
| `PRODUCT_VISION.md` | Purpose and scope |
| `IMPLEMENTATION_ROADMAP.md` | Phases and the next milestone |
| `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` | PC, tools, environment gates |
| `AGENTS.md`, `CLAUDE.md`, `CODEX.md` | How agents work |

`BUSINESS_RULES.md`, `PRODUCT_VISION.md` and ADR-001 were not changed. The Constitution received two dated notes and no change of any clause.

## 7. Active Supporting Documents

| Area | Documents |
|---|---|
| Orientation | `README.md`, `DOCUMENT_REGISTER.md`, this report |
| Procedures | `MERGE_CHECKLIST.md`, `BACKUP_PROCEDURE.md`, `app/README.md` |
| Status and requirements | `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md`, `REQUIREMENTS_COMPLETENESS_MATRIX.md` |
| Move to PostgreSQL | `OI-017_BUILD_PLAN_2026-12-16.md`, `OI-017_TEST_EXECUTION_HISTORY_B1-B5_2026-12-17.md`, `OI-017_OUTSIDE_SPECIALIST_BRIEF_2026-12-16.md` |
| Next feature | `PF_SLICE_1_SCOPE_2026-12-14.md` (proposed) |
| Build step B6, `06_EXECUTION_READINESS/B6_DESIGN/` | Index, your decisions of 19 December, sign-in design, consolidated Decision 1, recovery review, recovery addendum, engineering report |
| Research and audits, `04_RESEARCH_AND_AUDITS/` | Business Rules Audit copy A, competitor study, PostgreSQL driver assessment, the two `OI-125` records |

## 8. Revised and Consolidated Documents

**Revised in place.** Previous and new location are the same. The earlier version of each is in Git, commit `ee97471`.

| Document | Change |
|---|---|
| `PROJECT_CONSTITUTION.md` | Two dated notes: decisions now run to D-104. No clause changed |
| `DECISION_LOG.md` | Factual notes only. No entry added or changed |
| `SECURITY_GOVERNANCE.md` | Dated note on the real status of isolation and D-056. No requirement changed |
| `SYSTEM_ARCHITECTURE.md` | Dated notes: ADR-001 approved, what is built |
| `OPEN_ISSUES.md` | Dated notes: state of `OI-017`, next ID. No issue changed |
| `IMPLEMENTATION_ROADMAP.md` | Status update and milestone M1. No phase or exit criterion changed |
| `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` | Dated update of the environment gates |
| `AGENTS.md`, `CLAUDE.md`, `CODEX.md` | Outdated pointers and IDs corrected. Two rules added: the archive is no instruction, and settled matters stay settled. No safety rule removed |
| `README.md`, `DOCUMENT_REGISTER.md` | Rewritten |
| `BACKUP_PROCEDURE.md` | Repository address |
| `app/README.md` | Three statements about packages and the database |
| `EXECUTION_READINESS_GATES.md` | Rewritten to the state of 30 December; no exit criterion changed |
| `REQUIREMENTS_COMPLETENESS_MATRIX.md` | 15 corrections |
| `OI-017_BUILD_PLAN_2026-12-16.md`, `PF_SLICE_1_SCOPE_2026-12-14.md` | A dated state note each |
| `OI-017_OUTSIDE_SPECIALIST_BRIEF_2026-12-16.md`, `PPG_OI-017_POSTGRESQL_DRIVER_ASSESSMENT_2026-12-16.md` | One pointer each |

**Moved unchanged into `06_EXECUTION_READINESS/B6_DESIGN/`:** the consolidated Decision 1, the recovery review and the engineering report (from `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_B6_BLOCKERS_2026-12-25/`), and the sign-in design, third issue (from `…/OI-017_REVISION_5_ISSUE_3_DRAFT_2026-12-24/`).

**Consolidated.** The originals are in the archive, unchanged.

| Document | Its live content is now in |
|---|---|
| `DOCUMENT_REGISTER.csv` | `DOCUMENT_REGISTER.md` |
| `OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md`, `OI-017_RESOLUTION_AND_CLOSURE_PLAN_2026-12-15.md` | `EXECUTION_READINESS_GATES.md` §4 |
| `PPG_DECISIONS_1_AND_6_SAVES_AND_BL-06_2026-12-26.md` | Consolidated Decision 1; the words of Decision 6 in `B6_DESIGN/README.md` |
| Three earlier versions of Decision 1 (25 and 26 December) | Consolidated Decision 1 |

## 9. Archived and Removed Documents

**Rule:** each archived file keeps its old path below `90_ARCHIVE/`. The new location is always `90_ARCHIVE/` followed by the old path.

| Archived | Files | Why |
|---|---|---|
| `00_READ_FIRST/` | 3 | The handoff of 27 November is finished |
| `02_ENGINEERING_GOVERNANCE/` | 3 | Pointer notes to the root files |
| `DEVELOPMENT_ENVIRONMENT_BLUEPRINT_v1.0.docx` | 1 | The Markdown file is the maintained one |
| Codex reviews | 11 | Finished reviews |
| ADR drafts rev9 to rev14 and their working papers, trial plan | 12 | Replaced by ADR-001 |
| Trial scripts and results | 22 | One-off trial of 15 December, finished |
| Technical Validation Report; comparison of ADR D7 options | 2 | Evidence only; decided by D-100 |
| Earlier sign-in designs and review records | 18 | Replaced by the third issue of revision 5 |
| D-056 options, Codex package, two experiments | 27 | Finished. The package was never sent |
| Test run outputs of the B6 work | 73 | Evidence, failed runs included |
| Consolidation report of 12 December; remediation package of 14 December | 2 | Dated records. Their questions are answered |
| **Total** | **174** | |

Appendix A lists every file.

**Deleted:** nothing. Only folders that had become empty were removed.

**For your next commit:** 4 of the archived files are server logs that Git ignores (`*.log`). They exist only on this PC.

## 10. Final Document and Folder Structure

```
partnership-procurement-governance/
├─ README.md                      start page
├─ DOCUMENT_REGISTER.md           the only register
├─ PROJECT_CONSTITUTION.md        highest project authority
├─ DECISION_LOG.md  BUSINESS_RULES.md  SECURITY_GOVERNANCE.md
├─ SYSTEM_ARCHITECTURE.md  OPEN_ISSUES.md  PRODUCT_VISION.md
├─ IMPLEMENTATION_ROADMAP.md  DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md
├─ AGENTS.md  CLAUDE.md  CODEX.md
├─ MERGE_CHECKLIST.md  BACKUP_PROCEDURE.md
├─ PPG_DOCUMENT_GOVERNANCE_RESET_AND_DEVELOPMENT_BASELINE.md
├─ 03_ARCHITECTURE_DECISIONS/     ADR-001
├─ 04_RESEARCH_AND_AUDITS/        research and records still relied on
├─ 06_EXECUTION_READINESS/        gates, matrix, build plan, test history
│  └─ B6_DESIGN/                  open design and blockers of B6
├─ 90_ARCHIVE/                    history, same paths as before
└─ app/                           the code
```

## 11. Outstanding Product Owner Decisions

Each is separate. The first two decide how fast PPG moves.

| | Decision | What it changes |
|---|---|---|
| 1 | **Allow a limited start of B6,** only in disposable test installations (section 14, part B) | PPG's own code meets the real database now. Without it, only the test runner can be built |
| 2 | **Commit `ee97471`:** may its content (`app/src/pg.ts` and two tests) be used? | If not, the connection layer must be written again |
| 3 | The B6 decisions: 1 to 9, RVD-01 to RVD-08 and RVD-10 to RVD-12, BL-06, R1 to R4, the meaning of D-104 | They decide the drift stop and recovery. Words and readiness: `B6_DESIGN/README.md`. **M1 doesn't need them** |
| 4 | Record your twenty decisions of 19 December in `DECISION_LOG.md` as D-105 to D-124 | They become part of the governing record. You put this on hold on 24 December |
| 5 | Procurement policy: `OI-001`, `OI-002`, `OI-003`, `OI-104`, `OI-105`, conflicts K1 to K7 | They block the procurement features, not Feature 01 |
| 6 | Pilot authorization (`OI-004`), hosting (`OI-124`), outside specialist (A-5), sign-off of the core documents (A-19) | They block the pilot, not development |
| 7 | How documentation reaches `main` after today | D-047 ends on 30 December 2026. Without a new decision, such merges need the Codex step again, and Codex isn't authorized |

## 12. Actual PPG Development Baseline

**Implemented in PPG** (SQLite, synthetic data, not merged into `main`):

| Function | State |
|---|---|
| Sign-in, sign-out, sessions of 8 hours | Works. No MFA, attempt limit or password reset |
| Organizations with country and code format | Works. Only Rwanda is approved |
| FCPs with unique codes, name correction | Works |
| Two Organization roles, platform administrator | Works |
| Separation of Organizations | **In application code only** |
| Audit trail, ten kinds of events | Works. No protection against somebody who controls the PC |
| Failed sign-out record (D-054) | Partly: nobody is alerted |

Last recorded run of the app's own tests: 400 of 400, 27 December 2026, with uncommitted files present. An earlier run that evening had one failure, caused by a new test file and corrected. Nothing was run for this report.

**Built in PostgreSQL, not connected to PPG:** installation scripts, migrations `0001` to `0005`, forced row-level security for Organizations and FCPs, functions for Organizations, FCP assignments and refusals, the test-database tools. B1 to B5 are accepted. Of 73 recorded runs, 60 passed. No independent review yet.

**In the code, used by nothing in PPG:** `app/src/pg.ts`, commit `ee97471`.

**Designed, not built:** sign-in and sign-out on PostgreSQL (migration `0006`, account `ppg_login`), the D-056 stop, the recovery, the first PF feature.

**Prototypes, tested only on throwaway installations with a stand-in for PPG:** the watcher, the guard in the database, the start and stop programs. They are uncommitted: 15 files changed or added under `app/`. **They don't show that PPG behaves that way.**

**Not started:** procurement plans, proforma, tender, bids, evaluation, award, delivery, payment evidence, files, reports, offline work, supplier accounts.

## 13. Implementation Readiness

| Work | Ready? | Genuine blocker |
|---|---|---|
| Test runner for PostgreSQL (M1, part A) | **Yes,** once you say coding may resume | None. Covered by A-8, PO-R4-12 and PO-R5-02 |
| PPG's Organizations and FCPs on PostgreSQL, disposable installations (M1, part B) | Technically yes | B6 is BLOCKED by your words of 24 and 25 December; `ee97471` |
| Sign-in and sign-out on PostgreSQL | No | Design not approved (PO-R4-26), independent check, approval of `0006` |
| D-056 stop and recovery | No | Decisions in section 11, no. 3 |
| PPG on the development installation; acceptance of B6 | No | All blockers in `B6_DESIGN/README.md` |
| Merge of Feature 01 | No | Database isolation, independent review |
| First PF feature | No | The four conditions of its scope, §9 |
| Procurement features | No | Section 11, no. 5 |
| Pilot | No | Gates RG-8 and RG-9 |

## 14. Next Development Milestone

### M1: Feature 01's Organizations and FCPs run on PostgreSQL, in disposable test installations

This is the step that moves PPG itself. For the first time PPG's own code would be held by the database rules built in B1 to B5.

**Part A, the test runner. Can start under existing approvals.** On its own it moves no feature; it makes the results of part B reliable.
- Each of the 109 test groups gets its own fresh database, with a declared starting state.
- First task: mark which groups need sign-in on PostgreSQL. This hasn't been counted. It decides how many groups part B can run.

**Part B, PPG's code. Needs your two answers.** Reading and saving of Organizations and FCPs goes through PostgreSQL instead of SQLite.
- **Not in part B:** sign-in and sign-out on PostgreSQL, the D-056 stop, recovery, `ppg_login`, a new migration, the development installation, real data. Tests get prepared sessions instead of signing in.

| | Acceptance criterion |
|---|---|
| A1 | Two groups with the same emails, names and codes both pass, in either order (T23.1) |
| A2 | The runner refuses a used database, a foreign one, `ppg` itself and a second run at the same time (T23.2) |
| A3 | A group that is missing, skipped or interrupted makes the result "not passed" (T23.3) |
| B1 | Every Organization and FCP address of PPG gives the same answers on PostgreSQL as on SQLite |
| B2 | PPG uses only the account `ppg_app` and only one path to the database (T19b, T20) |
| B3 | With PPG's own check removed on purpose, the database still refuses the data of another Organization and of another FCP |
| B4 | Every group that can run without PostgreSQL sign-in passes. The others are listed as **not run** |
| Both | No expectation is weakened. The SQLite version still passes `node --run check`. Only synthetic data. The development installation isn't touched |

**M1 doesn't accept B6,** and it closes no blocker. It gives real evidence about PPG instead of a stand-in.

**After M1:** sign-in and sign-out, then the stop and recovery, then the development installation.

**What can proceed now:** part A. The paused specification of the recovery account (RVM-02) isn't needed for M1.

## 15. Actions Executed

1. Listed 305 files with size and SHA-256.
2. Moved 185 files and checked each fingerprint: 185 of 185 equal.
3. Checked the 4 checksum lists inside the archive: all 40 entries still match.
4. Removed the folders that had become empty.
5. Revised 20 documents (section 8).
6. Created 6 files: this report, `90_ARCHIVE/README.md`, `90_ARCHIVE/ARCHIVE_INDEX.csv`, and in `B6_DESIGN/` the index, your decisions of 19 December and the recovery addendum.
7. Checked after the last edit: links, fingerprints, code and Git state (results in section 17).

## 16. Actions Not Executed and Reasons

| Not done | Reason |
|---|---|
| Your decisions of 19 December weren't entered in `DECISION_LOG.md` | Your hold of 24 December names that file. A general authorization doesn't clearly lift it |
| The two `OI-125` records weren't moved | Your rule: that evidence is neither moved nor deleted |
| `PPG_REPOSITORY_CLEANING_REPORT.md` and `REV10_DECISION_REVIEW_INPUT.txt` weren't touched | Your earlier instruction. Both are marked "not for use" in the register |
| ADR-001 and the build plan's steps table keep their words | They are approved or need your approval to change |
| The comment in `app/db/install/t25.sql` still names an old path | Code wasn't to be changed. The archive rule covers it |
| Rule conflicts and policy questions weren't decided | Your authority |
| RVM-02, the written specification of the recovery account, wasn't finished | This assignment replaced it. What was found is kept in the addendum |
| No commit, push, backup, build, test, database start or Codex run | Not authorized here |

**Risk:** all of today's work, and the uncommitted prototypes, exist only on this PC until you allow a commit and a backup. The last verified backup is of commit `5427cf0`, 24 December. The next weekly backup is due on 31 December.

## 17. Final Status

**Checks after the last edit, 30 December 2026:**

| Check | Result |
|---|---|
| Moved files equal to their original fingerprint | 185 of 185 |
| Files that weren't moved | 124 checked: 20 changed (section 8), 104 identical, none missing |
| Code in `app/` | Unchanged. Only `app/README.md` differs |
| Paths named in the active documents | Each leads to a live file or to the same path in the archive. The exceptions are file names that are only examples, backup and evidence files outside this repository, and documents that never existed |
| Git | HEAD still `ee97471`, nothing staged, nothing committed |
| PostgreSQL | Not running |
| Real FCP code in the new files | None found |

| Item | Status, unchanged by this assignment |
|---|---|
| `OI-017` | OPEN |
| D-056 | OPEN as a control. The rule is CONFIRMED, the design is proposed |
| B1 to B5 / B6 | ACCEPTED / BLOCKED |
| Test 7c / DP-10 / DP-2 | FAIL / PROPOSED, NOT APPROVED / DEFERRED |
| SD7.12, SD7.14, SD7.15 | Not approved / OPEN |
| R1 to R4 | OPEN, not accepted |
| Decisions 1 to 9 | Not approved |
| RVD-01 | First proposal REJECTED, question OPEN |
| RVD-02 to RVD-08, RVD-10 to RVD-12 | OPEN |
| Commit `ee97471` | Untouched |

**The document reset is complete.** No further document review is proposed. The next work is M1.

---

## Appendix A. Every moved file

"Same path" means `90_ARCHIVE/` followed by the previous location. Fingerprints and sizes: `90_ARCHIVE/ARCHIVE_INDEX.csv`.

**`00_READ_FIRST/`** to same path. ARCHIVED, 3 files. Handoff of 27 Nov 2026, completed. README.md is now the only start page.
- `CLAUDE_DOCUMENT_INGESTION_PROMPT.md`
- `FINAL_DOCUMENT_HANDOFF_PROCESS.md`
- `README_FIRST.md`

**`02_ENGINEERING_GOVERNANCE/`** to same path. ARCHIVED, 3 files. Pointer notes only (A-18). The root agent files are the only copies.
- `AGENTS.md`
- `CLAUDE.md`
- `CODEX.md`

**`04_RESEARCH_AND_AUDITS/`** to same path. ARCHIVED, 11 files. Finished Codex review. Evidence.
- `CODEX_REVIEW_D-054_2026-12-14.md`
- `CODEX_REVIEW_FEATURE01_2026-12-02.md`
- `CODEX_REVIEW_OI-017_ADR_rev11_2026-12-15.md`
- `CODEX_REVIEW_OI-017_ADR_rev12_2026-12-15.md`
- `CODEX_REVIEW_OI-017_ADR_rev13_2026-12-15.md`
- `CODEX_REVIEW_OI-017_ADR_rev14_2026-12-16.md`
- `CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-12.md`
- `CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-15.md`
- `CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-15b.md`
- `CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-15c.md`
- `CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-15d.md`

**`04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/`** to same path. ARCHIVED, 6 files. Draft of the ADR. Replaced by the approved ADR-001 (A-6).
- `PPG_OI-017_ADR_rev10_DRAFT.md`
- `PPG_OI-017_ADR_rev11_DRAFT.md`
- `PPG_OI-017_ADR_rev12_DRAFT.md`
- `PPG_OI-017_ADR_rev13_DRAFT.md`
- `PPG_OI-017_ADR_rev14_DRAFT.md`
- `PPG_OI-017_ADR_rev9_DRAFT.md`

**`04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/`** to same path. ARCHIVED, 5 files. Working paper of the ADR drafts. Its questions were answered by D-052 to D-101 and ADR-001.
- `PPG_OI-017_FCP_SEPARATION_rev11_INPUT_DRAFT.md`
- `PPG_OI-017_PO_DECISION_PACKAGE_D1-D18_v1.0.md`
- `REV10_CONSISTENCY_REPORT.md`
- `REV10_OPEN_ITEMS.md`
- `REV9_TO_REV10_CHANGELOG.md`

**`04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/`** to same path. ARCHIVED, 1 file. Plan of the local trial, run once on 15 Dec 2026.
- `PPG_OI-017_LOCAL_TRIAL_PLAN_v1.0.md`

**`04_RESEARCH_AND_AUDITS/`** to same path. ARCHIVED, 1 file. Local trial of 15 Dec 2026: scripts and results. Evidence for D-071 to D-073.
- `OI-017_TRIAL_RESULTS_2026-12-15.md`

**`04_RESEARCH_AND_AUDITS/OI-017_TRIAL_SCRIPTS/`** to same path. ARCHIVED, 5 files. Local trial of 15 Dec 2026: scripts and results. Evidence for D-071 to D-073.
- `lib.mjs`
- `lib.test.mjs`
- `README.md`
- `SHA256SUMS.txt`
- `trial.mjs`

**`04_RESEARCH_AND_AUDITS/OI-017_TRIAL_SCRIPTS/sql/`** to same path. ARCHIVED, 16 files. Local trial of 15 Dec 2026: scripts and results. Evidence for D-071 to D-073.
- `00_cluster.sql`
- `10_schema.sql`
- `20_t25_install.sql`
- `21_t25_1_to_4.sql`
- `22_t25_6.sql`
- `23_t25_restore_check.sql`
- `30_t19_base.sql`
- `31_setup_check.sql`
- `32_t19_i.sql`
- `33_t19_f2_setup.sql`
- `34_t19_estimates.sql`
- `35_t19_iii_zero.sql`
- `36_t19_iii_clear.sql`
- `37_t19_v.sql`
- `38_t19_cleanup.sql`
- `39_t19_hidden_change.sql`

**`04_RESEARCH_AND_AUDITS/`** to same path. ARCHIVED, 1 file. Evidence only (A-16). Its status line could be mistaken for an approval.
- `PPG_AI_TECHNICAL_VALIDATION_REPORT.md`

**`04_RESEARCH_AND_AUDITS/`** to same path. ARCHIVED, 1 file. Comparison finished. Decided by D-100.
- `PPG_OI-017_D7_UNIT_CREATED_AUDIT_OPTIONS_2026-12-16.md`

**`04_RESEARCH_AND_AUDITS/`** to same path. ARCHIVED, 1 file. Sign-in design, revision 3. Replaced by revision 5, third issue.
- `PPG_OI-017_SIGN_IN_DESIGN_2026-12-18.md`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_B6_BLOCKERS_2026-12-25/`** to same path. ARCHIVED, 73 files. Output of a test run on a throwaway installation. Evidence; failed runs are kept too.
- `BL06_EVIDENCE_2026-12-27.txt`
- `DISK_SAVING_METHOD.txt`
- `DOOR_RUN_1.txt`
- `DOOR_RUN_2.txt`
- `DOOR_RUN_3.txt`
- `DOOR_RUN_4.txt`
- `DOOR_RUN_5.txt`
- `DOOR_RUN_6.txt`
- `EXISTING_DATABASE_TESTS.txt`
- `EXISTING_SUITE.txt`
- `EXISTING_SUITE_2026-12-26.txt`
- `EXISTING_SUITE_2026-12-27.txt`
- `EXISTING_SUITE_2026-12-27B.txt`
- `FAILSAFE_RUN_1_OLD_RULE.txt`
- `FAILSAFE_RUN_10.txt`
- `FAILSAFE_RUN_2_NEW_RULE_FAILED.txt`
- `FAILSAFE_RUN_3_FALSE_STOP.txt`
- `FAILSAFE_RUN_4_NEW_RULE.txt`
- `FAILSAFE_RUN_5_FINAL_CODE.txt`
- `FAILSAFE_RUN_6_FROZE.txt`
- `FAILSAFE_RUN_7.txt`
- `FAILSAFE_RUN_8.txt`
- `FAILSAFE_RUN_9.txt`
- `GUARD_DAMAGE_RUN_1_TEST_MISTAKE.txt`
- `GUARD_DAMAGE_RUN_2_FAILED.txt`
- `GUARD_DAMAGE_RUN_3.txt`
- `GUARD_DAMAGE_RUN_4.txt`
- `GUARD_DAMAGE_RUN_5_TEST_MISTAKE.txt`
- `GUARD_DAMAGE_RUN_6.txt`
- `HELPER_MEASUREMENT_2026-12-27.txt`
- `IN_FLIGHT_RUN_1.txt`
- `IN_FLIGHT_RUN_10.txt`
- `IN_FLIGHT_RUN_11.txt`
- `IN_FLIGHT_RUN_2.txt`
- `IN_FLIGHT_RUN_3_STOPPED.txt`
- `IN_FLIGHT_RUN_4.txt`
- `IN_FLIGHT_RUN_5_PC_SLEPT.txt`
- `IN_FLIGHT_RUN_6.txt`
- `IN_FLIGHT_RUN_7.txt`
- `IN_FLIGHT_RUN_8.txt`
- `IN_FLIGHT_RUN_9.txt`
- `INVENTORY_2026-12-27.txt`
- `OPTION_B_RUN_1.txt`
- `OPTION_B_RUN_10.txt`
- `OPTION_B_RUN_2.txt`
- `OPTION_B_RUN_3.txt`
- `OPTION_B_RUN_4.txt`
- `OPTION_B_RUN_5.txt`
- `OPTION_B_RUN_6.txt`
- `OPTION_B_RUN_7.txt`
- `OPTION_B_RUN_8.txt`
- `OPTION_B_RUN_9.txt`
- `SLOW_DISK_RUN_1_TEST_MISTAKE.txt`
- `SLOW_DISK_RUN_2.txt`
- `SLOW_DISK_RUN_3.txt`
- `SLOW_DISK_TRYOUT_2026-12-27.txt`
- `STOPPED_RUN_1.txt`
- `STOPPED_RUN_2.txt`
- `THREAD_MEASUREMENT_2026-12-27.txt`
- `WATCHER_RUN_1.txt`
- `WATCHER_RUN_10.txt`
- `WATCHER_RUN_11.txt`
- `WATCHER_RUN_12.txt`
- `WATCHER_RUN_13.txt`
- `WATCHER_RUN_14.txt`
- `WATCHER_RUN_2.txt`
- `WATCHER_RUN_3.txt`
- `WATCHER_RUN_4.txt`
- `WATCHER_RUN_5.txt`
- `WATCHER_RUN_6.txt`
- `WATCHER_RUN_7.txt`
- `WATCHER_RUN_8.txt`
- `WATCHER_RUN_9.txt`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_B6_BLOCKERS_2026-12-25/`** to same path. CONSOLIDATED, 3 files. Earlier version of Decision 1. Replaced by the consolidated Decision 1.
- `PPG_BL-01-06_IBYEMEZO_NA_GAHUNDA_2026-12-25.md`
- `PPG_DECISION_1_FAIL_SAFE_AND_CLOSED_DOOR_2026-12-26.md`
- `PPG_DECISION_1_OPTION_B_BL-01-06_PLAN_2026-12-25.md`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_B6_BLOCKERS_2026-12-25/`** to `06_EXECUTION_READINESS/B6_DESIGN/`. ACTIVE, SUPPORTING, 3 files. Current B6 design document; moved next to the build plan. Bytes unchanged.
- `PPG_DECISION_1_CONSOLIDATED_2026-12-27.md`
- `PPG_OI-017_B6_BLOCKERS_ENGINEERING_REPORT_2026-12-25.md`
- `PPG_RECOVERY_DESIGN_REVIEW_AND_NEXT_MILESTONE.md`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_B6_BLOCKERS_2026-12-25/`** to same path. CONSOLIDATED, 1 file. Decisions 1 and 9 replaced by the consolidated Decision 1. The words of Decision 6 are copied into B6_DESIGN/README.md.
- `PPG_DECISIONS_1_AND_6_SAVES_AND_BL-06_2026-12-26.md`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_D-056_CODEX_INDEPENDENT_REVIEW_2026-12-20/`** to same path. ARCHIVED, 2 files. Package prepared for a Codex run that was never authorized. Nothing was sent.
- `AUTHORIZATION_MANIFEST.md`
- `PACKAGE_SHA256SUMS.txt`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_D-056_OPTIONS_CLARIFICATION_2026-12-19/`** to same path. ARCHIVED, 2 files. D-056 options, 19 Dec 2026. Followed by the third issue and the consolidated Decision 1.
- `D-056_OPTIONS_CLARIFICATION.md`
- `SHA256SUMS.txt`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_D-056_OPTIONS_REPORT_2026-12-19/`** to same path. ARCHIVED, 1 file. D-056 options, 19 Dec 2026. Followed by the third issue and the consolidated Decision 1.
- `D-056_OPTIONS_REPORT.md`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_2_PO-R5-04_2026-12-19/`** to same path. ARCHIVED, 9 files. Results of a finished experiment (PO-R5-04). Evidence.
- `command-output.txt`
- `detections.csv`
- `experiment2.mjs`
- `inventory.json`
- `inventory-files.csv`
- `process-inventory.txt`
- `RESULTS.md`
- `run-output.txt`
- `SHA256SUMS.txt`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_2_PO-R5-04_2026-12-19/evidence/`** to same path. ARCHIVED, 2 files. Server log of a finished experiment (PO-R5-04). Evidence; ignored by Git, so it exists only on this PC.
- `pg_ctl.log`
- `server.redacted.log`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_PO-R5-04_2026-12-19/evidence/`** to same path. ARCHIVED, 1 file. Results of a finished experiment (PO-R5-04). Evidence.
- `leftover-process.txt`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_PO-R5-04_2026-12-19/evidence/`** to same path. ARCHIVED, 2 files. Server log of a finished experiment (PO-R5-04). Evidence; ignored by Git, so it exists only on this PC.
- `pg_ctl.log`
- `server.redacted.log`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_PO-R5-04_2026-12-19/`** to same path. ARCHIVED, 8 files. Results of a finished experiment (PO-R5-04). Evidence.
- `experiment.mjs`
- `inventory.json`
- `inventory-files.csv`
- `inventory-files-final.csv`
- `repetitions.csv`
- `RESULTS.md`
- `run-output.txt`
- `SHA256SUMS.txt`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_4_REMEDIATION_DRAFT_2026-12-19/`** to same path. ARCHIVED, 5 files. Earlier issue of the sign-in design, or a companion file of one. Replaced by revision 5, third issue.
- `OI-017_REV4_B_PRODUCT_OWNER_DECISION_PACK_2026-12-19.md`
- `OI-017_REV4_C_REMEDIATION_MATRIX_H01-H06_2026-12-19.md`
- `OI-017_REV4_D_CODEX_PACKAGE_MANIFEST_2026-12-19.md`
- `OI-017_REV4_E_REMEDIATION_SUMMARY_2026-12-19.md`
- `PPG_OI-017_SIGN_IN_DESIGN_REVISION_4_PROPOSED_2026-12-19.md`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_ISSUE_2_DRAFT_2026-12-19/`** to same path. ARCHIVED, 5 files. Earlier issue of the sign-in design, or a companion file of one. Replaced by revision 5, third issue.
- `OI-017_REV5_ISSUE2_B_PRODUCT_OWNER_DECISION_PACK_2026-12-19.md`
- `OI-017_REV5_ISSUE2_C_REMEDIATION_MATRIX_H01-H06_2026-12-19.md`
- `OI-017_REV5_ISSUE2_D_CODEX_PACKAGE_MANIFEST_2026-12-19.md`
- `OI-017_REV5_ISSUE2_E_REMEDIATION_SUMMARY_2026-12-19.md`
- `PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_2_PROPOSED_2026-12-19.md`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_ISSUE_3_DRAFT_2026-12-24/`** to `06_EXECUTION_READINESS/B6_DESIGN/`. ACTIVE, SUPPORTING, 1 file. Current B6 design document; moved next to the build plan. Bytes unchanged.
- `PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_3_PROPOSED_2026-12-24.md`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_REMEDIATION_DRAFT_2026-12-19/`** to same path. ARCHIVED, 5 files. Earlier issue of the sign-in design, or a companion file of one. Replaced by revision 5, third issue.
- `OI-017_REV5_B_PRODUCT_OWNER_DECISION_PACK_2026-12-19.md`
- `OI-017_REV5_C_REMEDIATION_MATRIX_H01-H06_2026-12-19.md`
- `OI-017_REV5_D_CODEX_PACKAGE_MANIFEST_2026-12-19.md`
- `OI-017_REV5_E_REMEDIATION_SUMMARY_2026-12-19.md`
- `PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_PROPOSED_2026-12-19.md`

**`04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/`** to same path. ARCHIVED, 2 files. Review record of revision 3. Its corrections are in the later issues.
- `PPG_OI-017_Revision_3_Independent_Design_Review_2026-12-19.docx`
- `PPG_OI-017_Revision_3_Review_Record_2026-12-19.docx`

**`06_EXECUTION_READINESS/`** to same path. ARCHIVED, 1 file. Dated record of 12 Dec 2026.
- `CONSOLIDATION_REPORT_2026-12-12.md`

**`06_EXECUTION_READINESS/`** to same path. CONSOLIDATED, 2 files. What is still open moved into EXECUTION_READINESS_GATES.md section 4.
- `OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md`
- `OI-017_RESOLUTION_AND_CLOSURE_PLAN_2026-12-15.md`

**`06_EXECUTION_READINESS/`** to same path. ARCHIVED, 1 file. Its five questions were answered on 14 Dec 2026.
- `PPG_REMEDIATION_AND_PF_PILOT_READINESS_PACKAGE_2026-12-14.md`

**Root folder** to same path. ARCHIVED, 1 file. Original Word copy. The Markdown file is the maintained version.
- `DEVELOPMENT_ENVIRONMENT_BLUEPRINT_v1.0.docx`

**Root folder** to same path. CONSOLIDATED, 1 file. Two registers existed. DOCUMENT_REGISTER.md is now the only one; this file keeps the old handling notes.
- `DOCUMENT_REGISTER.csv`
