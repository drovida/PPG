# `OI-017` Revision 4: remediation matrix for H-01 to H-06

| | |
|---|---|
| **Label** | **PROPOSED — NOT APPROVED** |
| Date | 19 Dec 2026 |
| Source of the findings | `PPG_OI-017_Revision_3_Independent_Design_Review_2026-12-19.docx`, SHA-256 `C50CB3BFA91D27D6DCA078C1ECAC929C3A2E22F032E185F9E1C03EBC2911226D` |
| Section numbers | Proposed Revision 4. `PO-R4-…`: the Decision Pack |

**What the states mean:** RESOLVED IN PROPOSED DESIGN: the text now answers the finding. **It doesn't mean built, tested, reviewed or approved.** PARTLY RESOLVED: part of the answer needs evidence that doesn't exist. AWAITING PRODUCT OWNER: only you can close it.

## Overview

| Finding | State | What is missing |
|---|---|---|
| H-01 D-054 and logouts without a record | **AWAITING PRODUCT OWNER** | PO-R4-01 to PO-R4-04 |
| H-02 F-02 and D-053 | **AWAITING PRODUCT OWNER** | PO-R4-05 |
| H-03 SD4.6, case 2 | **AWAITING PRODUCT OWNER** | PO-R4-06 (and PO-R4-07) |
| H-04 Test databases and scripts | **RESOLVED IN PROPOSED DESIGN,** with two decisions open | PO-R4-12, PO-R4-13; the scripts must be changed and run in B6 |
| H-05 Drift stop, recovery, witness | **PARTLY RESOLVED** | PO-R4-15 to PO-R4-23; the specialist; T22.6; H1 to H4 on the pilot host. **The source for the start of Windows is UNRESOLVED** |
| H-06 The Codex package | **RESOLVED IN PROPOSED DESIGN** | `0006` doesn't exist; PO-R4-27 |

## H-01: D-054 and logouts without a record

| | |
|---|---|
| **Original finding** | Revision 3 allows failed logouts without any record (L11 repeats, L12a, L13, L14) and at the same time says that D-054 is unchanged |
| **Investigation** | D-054 and D-078 read in full. Every row L1 to L16 sorted by what it leaves. `failure-record.ts`, `app.ts` lines 74 to 108 and the browser's messages read. Five ways compared |
| **Root cause** | 1. D-054 speaks of an audit write that fails. It doesn't say what applies if the second attempt fails, if the database never answers, or if PPG is stopped. 2. Revision 3 filled these gaps with my reading and called it compatible. 3. The 10-minute limit dropped failures that could have been counted |
| **Proposed correction** | Failures without a person are counted. A line is written before step 3. Failures during a drift stop are counted too. Four cases without a lasting record are named N1 to N4. **No exception is called approved** |
| **Revised sections** | A1, A3, SD4.3 (L11, L12a, L13, L14a, L14b), SD4.4, SD4.5, **SD4.7 (new)**, SD8.3, SD8.4, EV1.2, EV3 nos. 4, 5, 14, EV5, EV6 |
| **Tests and evidence** | T14.L1 to T14.L16, above all L11 (a) to (h), L12a, L13, L14a, L14b; the changed `failure-record.test.ts`; the outside review of D-078 |
| **Still open** | What D-054 covers. N1 to N4 can't be removed on one computer. Who investigates, reads and keeps the record (`OI-011`) |
| **State** | **AWAITING PRODUCT OWNER** |

**Which scenario can give what (task §3, H-01):**

| Result | Rows |
|---|---|
| 1. A lasting database record | L1, L3; L6 if step 2 was saved; L14b after step 1 or 2; probably L7, L8 |
| 2. A lasting record in the failure file | L3 to L10b, with the person; L11 and L12a as one line and a number; L14b after step 3 as an attempt without a result |
| 3. No lasting record | N1: L13 without a failure row. N2: L14a, or a count that was lost. N3: a disk that loses what it confirmed. N4: the request never arrived |
| 4. An uncertain session | L10b; L11 and L12a (whose, unknown); L14a and L14b for the person |

## H-02: F-02 and D-053

| | |
|---|---|
| **Original finding** | Whoever controls the application server can open a session as anyone. Naming it in EV3 isn't an acceptance |
| **Investigation** | The five rights of `ppg_login`, the connection rules, `config.ts`, D-051, D-053 and `OI-021`. What an attacker gains on this PC and elsewhere |
| **Root cause** | D-053 puts the password check into the application. The database must believe it. The text mixed "named" with "accepted" |
| **Proposed correction** | The trust boundary is described. An acceptance text with scope, forbidden uses, five safeguards (three of them in the code), an end, conditions that make it invalid, and what real users need. **It accepts nothing by itself** |
| **Revised sections** | A2, A3, **SD2.8 (new)**, SD5, SD6, SD8.3, SD8.4, EV3 no. 1, EV5, EV6 |
| **Tests and evidence** | T17.2 (what each account can't do), T17.4 (the safeguards). Before real users: all of SD10 and the specialist's written answer |
| **Still open** | Your acceptance. `OI-021` stays OPEN in full. The risk itself can't be removed under D-053 |
| **State** | **AWAITING PRODUCT OWNER** |

## H-03: the removal of an FCP assignment (SD4.6, case 2)

| | |
|---|---|
| **Original finding** | What happens when neither record can be saved isn't decided, but `0006` and T35 depend on it |
| **Investigation** | `0004` lines 212 to 243, D-098 (5), T35 in ADR-001, how `migrate` runs a migration (one transaction each). Both options compared for security, accountability, availability, trying again, daily work and `0006` |
| **Root cause** | D-098 (5) assumes that the failure record can be saved |
| **Proposed correction** | Both options in full. Recommendation (a), not decided. T35.2 waits. A safe way to split `0006`, **with a danger that a careless split would bring:** the old handler would hide the new refusal |
| **Revised sections** | SD4.6, SD8.2, EV8. Unchanged: T35.1, T35.3, T35.4, which hold under option (a) |
| **Tests and evidence** | T35.1 to T35.4; a review of the exact SQL of `0006` |
| **Still open** | The choice. Until then the content of `0006` isn't final |
| **State** | **AWAITING PRODUCT OWNER** |

## H-04: test databases and scripts

| | |
|---|---|
| **Original finding** | No strategy for keeping tests apart; scripts that fit older states only |
| **Investigation** | All eleven scripts, the setup SQL, `package.json`, the README, `helpers.ts`; the 29 test files for their servers and databases; D-089 to D-092; ADR-001 §14.1. **Nothing was run** |
| **Root cause** | Each script was written for one build step. The application tests were written for a database in memory, one per server. D-091 speaks of a "run" without saying what that is |
| **Proposed correction** | One strategy: three places, one database for each test file, the life of a test database, the chain `0001` to `0006`, one rule for the target, protection of other databases, evidence. A row for every script |
| **Revised sections** | SD3.2, SD8.1, SD8.5, **SD8.7 (new), SD8.8 (new)**, SD9 |
| **Tests and evidence** | `harness-interlocks.test.ts` extended; the chain with three instances and equal fingerprints; the first full run in B6 with exported evidence |
| **Still open** | PO-R4-12, PO-R4-13. How long a full run takes |
| **State** | **RESOLVED IN PROPOSED DESIGN.** The scripts themselves are unchanged |

**File by file (the full table with all reasons is SD8.8):**

| File | What is wrong or missing | Change in |
|---|---|---|
| `pg-dev.ts` | Fixed accounts and 14 rules; no `ppg_login`; no `approve-state` | B6 |
| `pg-lifecycle.ts` | `ppg_login` couldn't connect to any test database (lines 154, 205); fixed text "revision 14" (line 289) | B6 |
| `pg-test-db.ts` | Out-of-date template; no lock against a second run | B6, PO-R4-12, PO-R4-13 |
| `pg-cluster.ts` | Asks only for `0004`; no `ppg_login`; T24's test data names no Organization | B6 |
| `pg-schema-test.ts` | Stops at `0002`; weak target check; only prints | B6 |
| `pg-access-test.ts` | Test data without an Organization; deletes audit rows; weak target check; only prints | B6 |
| `pg-api-test.ts` | As above; expects 8 functions and `removed_audit_failed` | B6 |
| `pg-denial-test.ts` | Can't run after `0006`; weak target check; only prints | B6 |
| `pg-window-test.ts` | Nothing on `create_user`; weak target check; only prints | B6 |
| A script for `0006` | Doesn't exist | B6 |
| `check.ts` | Makes no database, runs files at the same time, could report "passed" without a database | B6 |
| `helpers.ts` and 23 more test files | Need PostgreSQL (SD8.5) | B6 or B7, PO-R4-14 |
| `seed-dev.ts`, README | SQLite only; out of date | B8, README partly B6 |
| `package.json` | `test` without a database; names for the scripts missing | B6 |

## H-05: drift stop, recovery and the witness

| | |
|---|---|
| **Original finding** | Development and pilot needs are mixed; recovery can lose a stop on this PC; the witness has no full protocol; nobody is named |
| **Investigation** | SD7.1 to SD7.6 against each case that the task lists; D-056, ADR-001 §8.4 and T22; who can raise the number of `ddl_log`; every order of lost, late, doubled and mixed-up messages, for approvals too |
| **Root cause** | One PC can't prove its own past. That needs other storage, another computer and other people. Revision 3 said so, but not what B6 may claim, what evidence each gate needs, or how approvals travel |
| **Proposed correction** | **A.** What B6 builds, and what may be said about it. **B.** What the pilot needs. Evidence for each of H1 to H4. A full protocol proposal with states, messages and approvals. How a stop caused by an injected command is investigated |
| **Revised sections** | SD7, SD7.2, SD7.4, **SD7.7, SD7.8, SD7.9 (new)**, SD11 |
| **Tests and evidence** | In B6: T22.1 to T22.20. On the pilot host: T22.6 again, T22.21, T22.22, and SD7.8 |
| **Still open** | The source for the start of Windows: **no candidate verified, UNRESOLVED.** W1 or W2 for window approvals: **OPEN.** The keeper, the times, the keys, the host |
| **State** | **PARTLY RESOLVED. H1 to H4 are NOT MET** |

**A specialist is still required** because four things can't be settled at a desk: where the keys lie on an unknown host, which kind of keys, the times, and whether a finished product is better than this protocol.

## H-06: the package for Codex

| | |
|---|---|
| **Original finding** | The package lacks scripts, `config.ts`, `seed-dev.ts`, `package.json`, the README, `check.ts` and the changed tests |
| **Investigation** | SD12 of revision 3 compared with every file of SD8.1 to SD8.5 and with the files in Git |
| **Root cause** | The list was made for the changes since revision 2, not for what is needed to check the design |
| **Proposed correction** | A manifest with path, purpose, finding, mandatory or supplementary, gaps and SHA-256. The check stays read-only and permits no code change |
| **Revised sections** | SD12; the manifest |
| **Tests and evidence** | Before sending: the SHA-256 values are compared again, and local folder names are masked |
| **Still open** | `0006` doesn't exist and gets its own review. Your approval (PO-R4-27) |
| **State** | **RESOLVED IN PROPOSED DESIGN** |

## The Medium findings

| Finding | Answer | State |
|---|---|---|
| M-01 The 10 minutes | Counted; an alert never takes one line for one failure (SD4.5) | AWAITING PRODUCT OWNER (PO-R4-03) |
| M-02 The number of `ddl_log` | Who can raise it, how a stop is investigated, what it can't see (SD7.2) | PARTLY RESOLVED: open for the pilot |
| M-03 Five log reviews | Do them now or record why not; a register from B6 on (SD11) | AWAITING PRODUCT OWNER (PO-R4-24) |
| M-04 Numbers of tests | One dated inventory: 377 (SD8.7) | AWAITING PRODUCT OWNER (PO-R4-25) |
| M-05 `ppg_backup` | Five things kept apart (SD10.2) | UNRESOLVED: before the pilot, D-083 |
| M-06 Messages for approvals | Every case in a table (SD7.9 point 6) | PARTLY RESOLVED: W1 or W2 open |

## Agreement with decisions, issues and the build order

| Source | Status there | Fit | What follows |
|---|---|---|---|
| Constitution §3, §7 | Highest authority | Option (b) of SD4.6 would strain "traceability" | Named; recommendation (a) |
| ADR-001 §6.2 | Approved | "Application code can't create sessions" can't be fully met under D-053 | Named in A2; PO-R4-05 |
| ADR-001 §7.5 | Approved | Its order "delete, then record" doesn't work with `write_event` | SD4.1, SD9 |
| ADR-001 T22 and D-056 | Approved, CONFIRMED | **Not fully met on this PC** | PO-R4-19 |
| ADR-001 T35, note R13-01 | Approved | One sentence replaced by T35.1 | SD9 |
| D-051 | CONFIRMED | Fits: made-up data, this PC. Database isolation stays a blocker before a pilot | — |
| D-053 | CONFIRMED (principle) | Fits. Brings F-02 | PO-R4-05 |
| D-054 | CONFIRMED / VALIDATION REQUIRED | **Not shown to fit in N1 to N4, L11, L12a** | PO-R4-01 to PO-R4-04 |
| D-054 against D-056 | Both CONFIRMED | **They pull apart during a drift stop.** I don't choose | PO-R4-04 |
| D-082 | CONFIRMED | Fits. The right on `create_user` follows the window | — |
| D-083 | CONFIRMED, not built | `ppg_backup` still reads everything | SD10.2, before the pilot |
| D-085 | CONFIRMED | Fits. `create_user` for the reseed only | — |
| D-091 | CONFIRMED | "Run" must be read more widely for one database per file | PO-R4-12 |
| D-098 (5) | CONFIRMED | Fits for case 1; silent on case 2 | PO-R4-06 |
| D-101 | CONFIRMED | `OI-017` stays OPEN | — |
| D-102 | CONFIRMED, implemented in `0005` | Fits. Needs a test after `0006` | SD8.8 |
| D-103 | CONFIRMED, for `ppg_app` | Doesn't name `ppg_login` | PO-R4-09 |
| `OI-021` | OPEN | Nothing here closes it | SD10 |
| `OI-011`, `OI-124`, `OI-004` | OPEN | Nothing here closes them | SD11 |
| Build order B6, B7, B8 | Working plan; ADR-001 §12 approved | T23 is named in B6, its tests are moved in B7 | PO-R4-14 |

**Where the work stands, in the six words of the design:**

| | Confirmed | Implemented | Tested | Independently reviewed |
|---|---|---|---|---|
| `0001` to `0005` | Approved by you | Yes | Yes, as recorded in the test history and build plan | Not checked again for this task |
| Feature 01 on SQLite | Yes | Yes | Yes, 377 at the last recorded run | — |
| Design, revision 2 | No | No | No | Yes, by Codex: REJECT |
| Design, revision 3 | No | No | No | Yes, on 19 Dec 2026, not by Codex: NOT FIT |
| **Design, revision 4** | **No** | **No** | **No** | **No** |
| `0006` | No | **Doesn't exist** | No | No |
