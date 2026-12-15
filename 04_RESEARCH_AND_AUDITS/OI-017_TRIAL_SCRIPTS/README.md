# `OI-017` local trial scripts

**Status (15 December 2026): REVIEWED, NEVER RUN.** The fifth Codex review said READY WITH CONDITIONS, with no open Critical or High finding (`../CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-15d.md`). Four earlier reviews said NOT READY, each for an older version. If a reviewed file changes, the changed part must be reviewed again (plan §9). PostgreSQL is not downloaded or installed. A new review, the commit and the run each need a separate Product Owner approval (plan §10). Plan: `../OI-017_ADR_DRAFTS/PPG_OI-017_LOCAL_TRIAL_PLAN_v1.0.md`.

These are trial scripts, not PPG application code. They use synthetic data only and need no packages.

## Files

| File | Purpose |
|---|---|
| `trial.mjs` | Runs the stages `check`, `download`, `create`, `test` and `stop`. Every stage except `check` refuses to start without `--installation-approved`. It never deletes anything |
| `lib.mjs` | The parts that can be tested without PostgreSQL: watching memory, running programs, judging the results, saving the evidence |
| `lib.test.mjs` | Tests of `lib.mjs` with made-up results: `node --test lib.test.mjs`. They do not run the trial |
| `SHA256SUMS.txt` | Fingerprints of the runner, `lib.mjs`, all SQL files and the plan. The runner refuses to work if a file differs. Remake it only after a review |
| `sql/00`, `sql/10` | Roles, databases and a minimal copy of the ADR revision 10 design |
| `sql/20` to `sql/23` | T25: the change log and who may own it |
| `sql/30` to `sql/39` | T19: what the application can learn from statistics. `sql/39` is the matched comparison (plan §6.2) |

Every check prints one line: `RESULT` (pass or fail) or `RECORD` (an observation that the Product Owner judges). `lib.mjs` holds the full list of expected lines. A missing line is reported as **NOT RUN**, never as passed. From these lines each test gets one result, by the rules in plan §6. A run with any problem is **INCOMPLETE** and supports no decision.

## Where the scripts differ from ADR revision 10

The PostgreSQL 18 source was read on 12 December 2026. It shows three places where the ADR's test instructions would not work as written.

| # | ADR revision 10 says | Problem | What the scripts do |
|---|---|---|---|
| 1 | T19: insert many units named `'Zq-B'` into Organization B | Unit names are unique inside an Organization, so the second insert would fail | 300 other Organizations have one such unit each. A test table, `ppg.trial_item`, covers later data that may repeat, such as item names and prices |
| 2 | T19(iii): after `SET STATISTICS 0` and `ANALYZE`, the old statistics are gone | `ANALYZE` only skips the column (`analyze.c`, `examine_attribute`), so old values appear to stay | The scripts record what is left, then clear it with `pg_clear_attribute_stats()` (version 18 or later) and measure again |
| 3 | T25(3): calling `pg_event_trigger_ddl_commands()` during `sql_drop` raises an error | The function only checks that some event trigger is running (`event_trigger.c`) | The result is recorded, not judged |

Point 2 matters for decision D18: switching statistics off on a table that already has data may not be enough.

**Simplifications for the trial:**
- One disposable instance replaces the ADR's test tiers (plan §4).
- `ppg_backup` has no login here, because the tests reach it with `SET ROLE`.
- Automatic statistics collection is off, so that only the scripts decide when statistics change.
- Policies that T19 and T25 do not use are left out.
- The FCP boundary (D-062) is not part of this trial.
- `ppg.units.code` is unique inside an Organization, as in ADR revision 10. D-065 later made FCP codes unique across PPG. No test uses the column.

## The nine differences from the plan, corrected on 14 December 2026

| Plan §11 | Correction |
|---|---|
| 1. Memory | Three readings of at least 2 GB before each stage. Then a reading every 5 seconds from unpacking until the server has stopped, saved as evidence. Programs no longer block the runner. Server limit of 2 minutes for each command |
| 2. Folder rights | Read through Windows and checked before use. Nothing is changed |
| 3. Passwords | None. Windows sign-in for one user and two roles; everything else is refused. No secret file. The session token exists only in memory and in the environment of the three scripts that need it |
| 4. Commit | No stage except `stop` starts unless the plan and all scripts are in the current commit, unchanged |
| 5. What runs | The SQL files are copied, the copies are compared with the reviewed list, and the copies run. The runner itself is compared before it starts its work |
| 6. Results | One result for each test. T25(6) is INCONCLUSIVE without T25(1) to (4); T19(iii) follows only from a valid T19(ii) |
| 7. NOT REQUIRED | A result with its reason |
| 8. Evidence list | `REPORT.md` names the fingerprint of the list. The plan's fingerprint and all end codes are saved |
| 9. Unexpected error | The server is stopped and the evidence is saved in that case too |

**Checked on 14 December 2026:** the 14 tests of `lib.mjs` pass. `trial.mjs` was checked for syntax only. Its stages, the Windows sign-in and the SQL have not been run in this form, because running them is not approved. `stop` does not check the fingerprints, so that the server can always be stopped.

## Response to the first Codex review

The review is in `../CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-12.md`. This is Claude's own judgement, for the reviewer to challenge.

| Finding | Judgement | Change |
|---|---|---|
| F1 | Confirmed | The evidence run folder must be new, and its parent must be a real folder |
| F2 | Confirmed | Every stage checks the trial folder for links, unexpected items and this trial's own marker |
| F3 | Partly right: the two application scripts could have put the session token in the server log | Statement logging is off for the whole server and checked before the first secret. Error messages are short. A log that holds a secret is not copied |
| F4 | Mostly wrong: the server starts and stops inside the protected block | Clearer warning if stopping fails |
| F5 | Mostly wrong: matched pairs exist, every comparison is repeated in each phase, and the leakproof list covers all operators used | Added a control: two absent values must get the same estimate |
| F6 | Possible | The main log is off while the probes run |
| F7 | Not a fault: a missing function raises an error, and a missing line is reported as NOT RUN | None |
| F8 | Not a fault: observations are reported as "recorded", never as passed | None |
| F9 | Not a fault: a missing role gives another error code than `42501` | None |
| F10 | Confirmed | Fingerprint list, checked before every stage that runs the scripts |
| F11 | Settled: the output format was tested on this PC on 12 December 2026 | None |
| F12 | Not a fault: only the helper's own code `TR001` counts as "succeeded"; any other code is shown | None |
| F13 | Not a fault: `T19.f2.statistics_exist` proves that the statistics exist before they are cleared | None |

**Checked after the fixes (12 December 2026, the version before this one):** the runner was run with fake programs in a temporary folder, in 21 situations such as a failed test, a missing result, a changed script, a linked folder and a server that does not stop. All behaved as intended. This does not test the SQL, which only a real run can do.

## Response to the second Codex review (15 December 2026)

Record: `../CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-15.md`. Fixes approved by the Product Owner on 15 December 2026.

| Finding | Judgement | Change |
|---|---|---|
| S2-01 | Not a fault. The PostgreSQL 18 manual (Table 9.105, "Database Object Statistics Manipulation Functions") gives `pg_clear_attribute_stats ( schemaname text, relname text, attname text, inherited boolean ) → void`, which is the form `sql/36` uses. The reviewer had no network | None |
| S2-02, F1 | Confirmed | The rights of the evidence root folder are checked too, before the run folder is made |
| S2-03, F3 | Confirmed | The token and its hash are removed from every text before it is written. If either appeared, the run is INCOMPLETE and says where |
| S2-04, F4 | Confirmed | If a stop command fails in any way, the screen and the evidence say "THE SERVER MAY STILL BE RUNNING" |
| S2-05, F2 | Confirmed | Every level of the program and data folders is checked for links before each use. Node's own recursive listing is not used, because it follows folder links |
| S2-06, F5 | Not a fault for this data: Organization A's amounts are 1 to 100, so only hidden rows lie above 500000, and nothing lies above 900000 | The control now covers every pair: each pair has a second search of the same kind that nobody matches, and the two must get the same estimate. Otherwise the phase is INCONCLUSIVE |

## Response to the third Codex review (15 December 2026)

Record: `../CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-15b.md`. Fixes and the change to plan §6.2 approved by the Product Owner on 15 December 2026.

| Finding | Judgement | Change |
|---|---|---|
| S3-01 (F3, S2-03) | Confirmed: psql writes its output straight into the evidence folder | Before the list of fingerprints is made, every file in the run folder is searched, and the token and its hash are removed. The run is then INCOMPLETE and names the file |
| S3-02 (F5, S2-06) | Confirmed as a gap in the method | New `sql/39_t19_hidden_change.sql`, in the phases "before" and "cleared": each search is estimated with the real data and again after only the hidden rows were changed so that nothing matches it, with the same number of rows and frequencies; all is then undone. A check proves that the change was made, that the new values were unused before, and that each is now exactly as frequent as the value it replaces (S4-01). Searches on Organization A's own rows are the control. Only this comparison decides T19(ii) and (iii) (plan §6.2). The rolled-back change leaves old row versions, so T19(v) sizes and counters include them |

## Response to the fourth Codex review (15 December 2026)

Record: `../CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-15c.md`. Check approved by the Product Owner on 15 December 2026.

| Finding | Judgement | Change |
|---|---|---|
| S4-01 | Not a fault: `sql/33` gives 777000 to rows 1 to 5000 (`CASE WHEN n <= 5000 THEN 777000 ELSE n END`), so row 3000 has 777000, and no row has 3000. The other amounts are 5001 to 9900 and Organization A's 1 to 100 | The check `hidden_changed` now also proves it while the trial runs: before the change, the old values have their counts from `sql/33` and the new values occur nowhere; after it, each new value is exactly as frequent as the value it replaced |

## What a reviewer should check

1. Can any stage change something outside the trial and evidence folders?
2. Can a password or session token reach the evidence, the server log or the screen?
3. Can a broken or skipped test be reported as passed?
4. Is each SQL file valid for PostgreSQL 18, and does each check prove what its name says?
5. Are the three differences from the ADR above correct?
6. Are the nine corrections complete, and does the Windows sign-in rule let in only the intended user?
7. Plan §9 also asks the reviewer to confirm that findings F1 to F6 of the first review, and the High findings of the second and third, are resolved.
8. Does `sql/39` change only the hidden rows, keep their numbers and frequencies, undo everything, and work in PostgreSQL 18 (`ANALYZE` and `SET LOCAL ROLE` inside one transaction)?
