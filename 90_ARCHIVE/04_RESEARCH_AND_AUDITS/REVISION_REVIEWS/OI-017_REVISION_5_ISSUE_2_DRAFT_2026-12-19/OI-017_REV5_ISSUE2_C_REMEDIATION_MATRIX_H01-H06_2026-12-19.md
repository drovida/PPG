# `OI-017` Revision 5, second issue: remediation matrix for H-01 to H-06

| | |
|---|---|
| **Label** | **PROPOSED — NOT APPROVED** |
| Date | 19 Dec 2026 |
| Source of the findings | `PPG_OI-017_Revision_3_Independent_Design_Review_2026-12-19.docx`, SHA-256 `C50CB3BFA91D27D6DCA078C1ECAC929C3A2E22F032E185F9E1C03EBC2911226D` |
| Section numbers | Proposed revision 5, second issue. `PO-R4-…`, `PO-R5-…`: the Decision Pack |
| Earlier state | The matrices of revision 4 and of the first issue of revision 5, both unchanged. The first holds the full investigation of each finding and the file-by-file table for H-04 |

**What the states mean:** RESOLVED IN PROPOSED DESIGN: the text now answers the finding. **It doesn't mean built, tested, independently reviewed or approved.** PARTLY RESOLVED: part of the answer needs evidence that doesn't exist. DECIDED: you have decided the point; the decision isn't in `DECISION_LOG.md` yet.

## Overview

| Finding | State in the first issue | State now | What is missing |
|---|---|---|---|
| H-01 D-054 and logouts without a record | Decided, except PO-R5-01 | **DECIDED for development. RESOLVED IN PROPOSED DESIGN** | Building; tests; the independent check of D-078. **For a pilot: a record outside PPG's computer, not designed** |
| H-02 F-02 and D-053 | Accepted for development only, without effect yet | **Unchanged. The account itself is now decided (PO-R4-08, PO-R4-09)** | The five safeguards, built and tested. `OI-021` for real users |
| H-03 SD4.6, case 2 | Decided | **Unchanged: RESOLVED IN PROPOSED DESIGN** | The SQL of `0006`, its own review, its tests, your approval of its SHA-256 |
| H-04 Test databases and scripts | Two decisions open | **DECIDED (PO-R4-12, PO-R4-14). RESOLVED IN PROPOSED DESIGN** | The scripts must be changed and run; PO-R4-13 and PO-R4-25 later; where the seed's four tests are moved |
| H-05 Drift stop, recovery, witness | Partly resolved | **PARTLY RESOLVED. The rules for development are decided (PO-R4-10, 15, 17, 18, PO-R5-01). What this PC can't do is a temporary exception, not a solution (PO-R4-19)** | T22.6; PO-R4-16 and 20 to 23 before a pilot; the specialist. **The source for the start of Windows is UNRESOLVED. H1 to H4 are NOT MET. D-056 isn't satisfied on this PC** |
| H-06 The Codex package | Resolved in proposed design | **RESOLVED IN PROPOSED DESIGN. Made anew, not sent** | `0006` doesn't exist; PO-R4-27 |

## H-01: D-054 and logouts without a record

| | |
|---|---|
| **Original finding** | Failed logouts without any record, while the text said that D-054 is unchanged |
| **Decided** | PO-R4-01: an honest attempt is enough for development; an outside record before any pilot. PO-R4-02: no answer from the database is outside D-054. PO-R4-03: counting, with two accepted losses. PO-R4-04: D-056 first; all sessions end after every drift stop. **PO-R5-01: after every recovery. PO-R4-11: three records that fit together** |
| **Correction in revision 5** | The rulings replace my reading. The two accepted losses are named as yours. **New: SD7.10, how all sessions end, confirmed twice,** by the recovery command and by PPG itself. The browser says that a logout during a stop **wasn't carried out**. **In the second issue:** the same for every recovery, and one reference in the service record, the approval record and the server's log |
| **Revised sections** | A1, A3, A7, SD4.3, SD4.5, SD4.7, SD6, SD7.1, SD7.4, SD7.6, SD7.7, SD7.10, SD8.1 to SD8.5, EV1.2, EV1.7, EV3, EV5, EV6 |
| **Tests** | T14.L1 to T14.L16, above all L12a and L16, which expect `401` after the recovery from a drift stop; T22.20; T22.23 to T22.28; T22.30 |
| **Still open** | N1 to N4 can't be removed on one computer. Who investigates, reads and keeps the record (`OI-011`). **D-054 isn't complete until it is built and independently verified (D-078)** |

## H-02: F-02 and D-053

| | |
|---|---|
| **Original finding** | Whoever controls the application server can open a session as anyone. Naming it isn't accepting it |
| **Decided** | PO-R4-05: accepted for synthetic local development only, until B9 is finished or 31 March 2027. Invalid if a safeguard is absent, fails or is bypassed. PO-R4-08: the account, with exactly the rights of SD2.4. PO-R4-09: its time limits |
| **Correction in revision 5** | The state is written as accepted **without effect until all five safeguards are built and tested.** A record of their tests is its beginning. Safeguard (5) had no test; T17.4 now covers it. **In the second issue:** PPG itself ends the acceptance, together with the exception of PO-R4-19 (SD7.11) |
| **Revised sections** | A2, A3, A7, SD2.8, SD8.4, SD9, EV3 no. 1, EV6 |
| **Tests** | T17.2, which now compares the account's rights and time limits as a whole; T17.4; T22.29 |
| **Still open** | The risk itself: it can't be removed under D-053. `OI-021` in full |

## H-03: the removal of an FCP assignment

| | |
|---|---|
| **Original finding** | What happens when neither record can be saved wasn't decided |
| **Decided** | PO-R4-06: the removal doesn't take effect, and the administrator is told so. D-098 (5) unchanged for the other case. PO-R4-07: one migration |
| **Correction in revision 5** | The open options became one rule. T35.2 has its expected result. The description of a split is gone. SD8.2 lists what the separate review of `0006` must cover: the complete SQL, all-or-nothing, rollback, privileges, audit, tests |
| **Revised sections** | A3, SD4.6, SD6, SD8.2, SD8.4, SD9, EV1.6, EV3 no. 6, EV5, EV6 |
| **Tests** | T35.1 to T35.4 |
| **One reading of mine** | If the answer to the save is lost, PPG says "couldn't confirm" instead of "still has access", because that could be untrue |
| **Still open** | `0006` itself |

## H-04: test databases and scripts

| | |
|---|---|
| **Original finding** | No settled way to make, separate and remove test databases; the gaps of the scripts were named only in part |
| **Decided** | PO-R4-12: each test file is a run of its own, with its own fresh database; the runner enforces it; no expectation is weakened. PO-R4-14: B7 moves the existing tests, and B6 isn't accepted before they have passed |
| **Correction in the second issue** | A definition of "test run"; how the runner refuses; four files with two servers are split, with every test unchanged; a state "built, not accepted" for B6; T23.1 to T23.4 |
| **Revised sections** | SD8.4 to SD8.8, SD9, SD11 |
| **Still open** | PO-R4-13 and PO-R4-25, on purpose. **The four cases of `seed-dev.test.ts`:** B6 can't be accepted before they pass, and the plan changes the seed only in B8 |

The file-by-file table is SD8.8. **No script was changed or run.**

## H-05: drift stop, recovery and the witness

| | |
|---|---|
| **Original finding** | Development and pilot needs were mixed; recovery could lose a stop; the witness had no full protocol; nobody was named |
| **Decided since** | The end of all sessions (PO-R4-04, PO-R5-01); the stop on every new number (PO-R4-10); only you approve (PO-R4-15); the approval after every end that wasn't orderly and every reliably reported start of Windows (PO-R4-17, PO-R4-18); the temporary exception (PO-R4-19). **All for development only** |
| **Correction in revision 5** | One more step in the start order, one more reason for a stop (`sessions_remain`), and one more condition before `closed` may be written. **A gap that this change would have opened was closed:** an orderly end before the session check could have skipped it at the next start (SD7.10 point 4) |
| **Correction in the second issue** | The evidence of your approval is fixed by a fingerprint (SD7.4). The exception ends by itself (SD7.11) |
| **New limits found** | PPG can't know that B9 is finished; only the date is fully automatic. After that end, PPG doesn't run here for the specialist either. A changed and restored account setting isn't named in your exception (SD11) |
| **Tests** | In B6: T22.1 to T22.20 and T22.23 to T22.30. On the pilot host: T22.6 again, T22.21, T22.22, and SD7.8 |
| **Still open** | Everything in the overview. W1 or W2 for window approvals (PO-R4-23) stays **OPEN** |
| **State** | **PARTLY RESOLVED. H1 to H4 are NOT MET** |

## H-06: the package for Codex

The manifest was made anew from the final files, with all fingerprints. The first issue of revision 5 and its pack were added, so that Codex can see what your eleven answers changed. **Nothing has been sent.**

## The Medium findings

| Finding | Answer | State now |
|---|---|---|
| M-01 The 10 minutes | Counted; an alert never takes one line for one failure (SD4.5) | DECIDED (PO-R4-03) |
| M-02 The number of `ddl_log` | SD7.2. Whoever misuses it can also sign everyone out, again and again (EV3 no. 11, T22.14) | DECIDED for development (PO-R4-10); open for the pilot |
| M-03 Five log reviews | Do them now or record why not; a register from B6 on (SD11) | PO-R4-24 open |
| M-04 Numbers of tests | One dated inventory: 377 (SD8.7) | PO-R4-25 open, needed in B7 |
| M-05 `ppg_backup` | Five things kept apart (SD10.2) | UNRESOLVED: before the pilot, D-083 |
| M-06 Messages for approvals | Every case in a table (SD7.9 point 6) | PARTLY RESOLVED: W1 or W2 open |

## Agreement with decisions, issues and the build order

| Source | Status there | Fit | What follows |
|---|---|---|---|
| Constitution §3, §7 | Highest authority | Removals fit (PO-R4-06). **The end of all sessions is traceable outside the database only** | Accepted for development (PO-R4-11); asked again before a pilot |
| ADR-001 §6.2 | Approved | "Application code can't create sessions" can't be fully met under D-053 | Accepted for development (PO-R4-05) |
| ADR-001 §7.5 | Approved | Its order "delete, then record" doesn't work with `write_event` | SD4.1, SD9 |
| ADR-001 §8.4, T22 and D-056 | Approved, CONFIRMED | **Not fully met on this PC** | A temporary exception (PO-R4-19, SD7.11). **It doesn't satisfy D-056** |
| ADR-001 T35, note R13-01 | Approved | One sentence replaced by T35.1 | SD9 |
| D-051 | CONFIRMED | Fits: made-up data, this PC. Database isolation stays a blocker before a pilot | — |
| D-053 | CONFIRMED (principle) | Fits. Brings F-02 | PO-R4-05 |
| D-054 | CONFIRMED / VALIDATION REQUIRED | **Fits for development on paper,** through PO-R4-01 to 04 | Building, tests, D-078; the outside record for a pilot |
| D-054 against D-056 | Both CONFIRMED | **Decided:** D-056 first during a stop (PO-R4-04) | SD7.10 |
| D-080 | CONFIRMED, entries open | The entries are decided for Feature 01 in development (PO-R4-11). The audit record of ending all sessions lies outside the audit trail | Recording; asked again before a pilot |
| D-082 | CONFIRMED | Fits. The right on `create_user` follows the window. Sessions stay during a planned window | — |
| D-083 | CONFIRMED, not built | `ppg_backup` still reads everything | SD10.2, before the pilot |
| D-085 | CONFIRMED | Fits. `create_user` for the reseed only | — |
| D-091 | CONFIRMED | "Run" is read more widely: one test file is one run (PO-R4-12) | Recording; a line in the addendum |
| D-097 | CONFIRMED | Codex reviews the design before it is built, and hasn't yet. The specialist's review comes after B9, when the exception has ended | PO-R4-27; a new decision before that review (SD7.11) |
| D-098 (5) | CONFIRMED | Fits for case 1, unchanged. Case 2: PO-R4-06 | — |
| D-101 | CONFIRMED | `OI-017` stays OPEN | — |
| D-102 | CONFIRMED, implemented in `0005` | Fits. Needs a test after `0006` | SD8.8 |
| D-103 | CONFIRMED, for `ppg_app` | The same values for `ppg_login` (PO-R4-09) | Recording |
| `OI-021` | OPEN | Nothing here closes it | SD10 |
| `OI-011`, `OI-124`, `OI-004` | OPEN | Nothing here closes them | SD11 |
| Build order B6, B7, B8 | Working plan; ADR-001 §12 approved | Kept (PO-R4-14). T23 counts for B6 and runs in B7. The seed's tests don't fit the order | The build plan needs your permission to be changed |

**Where the work stands:**

| | Confirmed | Implemented | Tested | Independently reviewed |
|---|---|---|---|---|
| `0001` to `0005` | Approved by you | Yes | Yes, as recorded in the test history and build plan | Not checked again for this task |
| Feature 01 on SQLite | Yes | Yes | Yes, 377 at the last recorded run | — |
| Design, revision 2 | No | No | No | Yes, by Codex: REJECT |
| Design, revision 3 | No | No | No | Yes, on 19 Dec 2026, not by Codex: NOT FIT |
| Design, revision 4 | No | No | No | No. Kept as a record |
| Design, revision 5, first issue | No | No | No | No. Kept as a record |
| Your eighteen decisions | Decided, **not yet in `DECISION_LOG.md`** | No | No | — |
| **Design, revision 5, second issue** | **No** | **No** | **No** | **No** |
| `0006` | No | **Doesn't exist** | No | No |
