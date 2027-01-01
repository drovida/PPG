# M3 part 1 implementation report, 1 January 2027

**ACCEPTED by the Product Owner on 1 January 2027: "Accept M3 part 1",** in answer to the question "Do you accept M3 part 1 for disposable installations, including the second right of `ppg_app`?" The rest of this report is unchanged since the acceptance.

**The acceptance covers** M3 part 1 in disposable installations with made-up data, and there also the second right of `ppg_app` (section 4, point 1). **It doesn't change these points:**

- **Condition 3 for `ppg_watch` stays NOT MET,** a controlled limitation, until the Product Owner decides otherwise.
- What is NOT TESTED stays NOT TESTED, and a LIMIT stays a LIMIT (section 8). R1 to R4 stay open and unaccepted.
- B6 stays BLOCKED. D-056 and `OI-017` stay OPEN. Migration `0006` stays limited to disposable installations.
- M3 part 2, the guard, the development installation, Codex, commit and push each need their own decision.

**What M3 part 1 is:** PPG itself stops when something about the database isn't as approved, and it stays stopped. Built and tested in disposable installations with made-up data only.

**This report asks for nothing to be taken for granted.** It accepts nothing and closes nothing. B6 stays BLOCKED, D-056 stays OPEN, R1 to R4 stay open, and **condition 3 for `ppg_watch` stays not met until the Product Owner decides otherwise.** No independent person or program has reviewed this work. Nothing is committed.

**The words used:** PASS = ran and passed. FAIL = ran and failed. NOT TESTED = nothing was run that shows it. BLOCKED = can't be run without a decision or work outside today's permission. LIMIT = no program on this PC can guarantee it; a LIMIT is never a PASS.

## 1. The short answer

1. **PPG itself now stops and stays stopped.** All your 11 cases and all stop tests passed with PPG itself. In your 11 cases no request that began after the change was accepted, and nothing was saved. What stays unseen, or is seen only after seconds, stands in section 4 (point 4) and section 8.
2. **Everything of M1 and M2 still passes** with the stop built in: 404 of 405 tests on PostgreSQL. The missing one has no equivalent there, as before.
3. **Not everything ran cleanly.** One run broke off while the PC slept and passed when repeated. One sign-in test failed because of a fault in the test program, which is corrected. Two tests of the guard still fail; the guard isn't part of this work.
4. **PPG has no way back yet.** Once it has stopped, it stays so. Today that means a new disposable installation.
5. **Five things need your own look** (section 4). The first is a right that you didn't name.

## 2. What you authorized

"Authorize M3 part 1", 31 December 2026, with the words of question 3 in [the decision document](B6_DESIGN/B6_PO_DECISIONS_AND_M3_READINESS.md). In short: the question to the watcher, a service record, the stop, and the refusal to start. Not included: a way back, the guard inside the database, any migration, the development installation, real data, Codex, commit or push.

## 3. What PPG does now

1. **It asks before everything.** Before every request, every save and every answer, PPG asks the watcher whether all is as approved. The watcher looks anew for each question and signs its answer. If no valid answer comes within one second, PPG stops.
2. **It also looks for itself,** over a connection of its own: at the account `ppg_watch`, and at the log of structure changes. So a silent or lying watcher isn't enough to deceive it.
3. **A stop is complete.** PPG ends every connection to the database at once. Every request gets "service stopped". A sign-out is told truthfully that it wasn't carried out.
4. **A stop stays.** It is written into PPG's own service record, a file outside the database. A restart, a crash or a repaired database doesn't bring PPG back. **There is no way back yet,** and no setting switches the stop off.
5. **It refuses to start** when that record is missing, damaged, changed or can't be written, or after an end that wasn't orderly.

| Part | Where |
|---|---|
| The stop, the service record, PPG's own look | `app/src/stop.ts` (new) |
| Starting: first the network port, then the check, then the database | `app/src/start.ts` (new), `server.ts` |
| The question before each request, save and answer; the end of all connections | `app/src/app.ts`, `postgres.ts`, `organization-data-pg.ts`, `sign-in-pg.ts` |
| A sign-out during a stop | `app/src/sign-in-pg.ts`, `failure-record.ts`, `errors.ts`; one line of the page `app/public/app.js` |
| Two new settings: where the service record is, and where the watcher is | `app/src/config.ts`, `app/README.md` |
| The watcher: knows `ppg_login`, and looks into the one test database PPG uses | `app/scripts/pg-watch.ts` |
| The rights of `ppg_watch` | `app/db/install/watch_role.sql`, `watch_database.sql` (new) |
| New tests | `app/scripts/pg-rights-test.ts`, `pg-stop-test.ts`, `pg-self-test.ts`; `app/test/stop.test.ts`, `all-clear.ts`, `server-all-clear.ts` |
| Older programs that had to follow | `app/scripts/pg-gate.ts` (the stand-in), `pg-lifecycle.ts`, `pg-watch-test.ts`, `pg-optionb-test.ts`, `pg-failsafe-test.ts`, `pg-groups.ts`, `seed-dev.ts`; the tests in section 7 |

## 4. What you should look at yourself

1. **`ppg_app` got a second new right that your authorization doesn't name.** You allowed one: to see whether the account `ppg_watch` was written again. The second lets `ppg_app` read the numbers of the log of structure changes, and nothing else in it. Without it PPG can't do what you decided in PO-R4-10, "PPG must stop on any new `ddl_log` number". It exists in the disposable installations only. **If you don't want it, PPG has to rely on the watcher alone for this.** Tested: the other columns, writing and emptying are refused.
2. **PPG stopped once without a reason.** In a trial of case 11 the watcher took more than a second to answer, and PPG stopped. Windows was installing updates at that time. Every run since then passed: three before a correction in the watcher (section 6) and three after it. The cause is likely but not proven. **Your rule is the strict one: one second without an answer stops PPG.** So a PC that stalls for more than a second can stop PPG although nothing is wrong, and there is no way back yet.
3. **`ppg_app` and `ppg_login` lost one right that PostgreSQL gives to everybody:** making "large objects". It had to be taken from everybody so that `ppg_watch` can't write. PPG doesn't use it.
4. **A change outside PostgreSQL can take up to 15 seconds to be noticed.** Example: somebody removes a test database from the register file. Only the watcher's complete comparison sees that. It took 4.5 and 6.2 seconds in the two runs. Until then PPG went on and saved. Changes inside PostgreSQL were noticed at once.
5. **PPG now uses four connections for requests instead of five.** The fifth is for its own look, so the approved total stays.

## 5. Results

All runs are from 1 January 2027, with the final code, and each had a new installation. Only one line in a test helper was changed after they began (section 6), and the tests that use it ran again. The PC slept from 02:25 to 06:35, apart from a few seconds. One run was going on then; it is marked below. Another had just begun, and it passed.

"With PPG itself" means the real PPG with the real watcher. "With the stand-in" means the small test program that plays PPG's part.

| What was run | Result |
|---|---|
| **With PPG itself:** the rights of `ppg_watch` | **PASS: 17 of 17,** in each of the four runs with PPG |
| **With PPG itself:** your 11 cases, and the four I added | **PASS: 30 of 30** |
| **With PPG itself:** all stop tests (T22, T14.L12) | **PASS: 52 of 52** |
| **With PPG itself:** case 11 twice more | **PASS: 2 of 2** |
| With the stand-in: the complete watcher run | **PASS: 93 of 93** |
| With the stand-in: the 11 cases | **First run: 3 PASS, then 2 FAIL.** The PC fell asleep in the middle of case 4, and the run ended there. **Repeated without sleep: PASS, 26 of 26** |
| With the stand-in: superuser connection; watcher ends or hangs; damaged guard; behaviour while stopped; closed door; slow disk | **PASS:** 53, 7, 19, 14, 25 and 5. No failure |
| With the stand-in: saves under way | **17 PASS, 2 FAIL.** Both belong to the guard (section 8) |
| `scripts/check.ts`: the SQLite tests, syntax and module loading | **PASS: 453 of 453,** run twice |
| The test files exactly as you accepted them with M2, against today's code (SQLite, in a copy) | **PASS: 396 of 396.** One more file, `harness-interlocks.test.ts`, couldn't load there, because the copy has no PostgreSQL driver. The file is unchanged and passes in the project |
| `scripts/pg-groups.ts`: everything of M1 and M2 on PostgreSQL | **First run: 1 of 120 groups failed** (`P6`, signing in; a fault in the test helper, section 6). **After the correction all of it ran again: no failure. 404 of 405 tests passed,** 119 of 120 groups whole. The one that didn't run has no equivalent on PostgreSQL (section 8), so the runner says "not passed" and ends with exit code 3, as in M1 and M2 |
| `scripts/pg-groups-test.ts`: the runner itself | **PASS: 40 of 40,** run twice |
| `scripts/pg-cluster.ts`: tests that change a whole installation | **PASS: 109 of 109** |
| The older database scripts, before and after `0006` | **PASS,** nothing failed. Before: 72, 31 and 22 checks. `0006` itself: 6. After: 69, 28 and 19. Finished installation: 143 of 143 |
| Type check | 7 errors, all in the older prototypes, none in `app/src`. All 7 were there before M3 |

### The ten points of "done"

These are the ten points of section 6 of the decision document.

| | Point | Status |
|---|---|---|
| 1 | PPG stops at an unexpected database, an excess right, a foreign connection, a superuser connection and a change to each of the 24 settings | **PASS.** For one kind of unexpected database it takes seconds (section 4, point 4) |
| 2 | PPG stops at every new number in the log of structure changes, also when the change was undone | **PASS,** also when the watcher says "clear". A command that is taken back in the same transaction leaves no number, and PPG goes on: recorded, not counted |
| 3 | PPG stops when the watcher doesn't answer | **PASS:** ended, hanging, or locked out |
| 4 | A stopped PPG has no connection, says "service stopped", reads and saves nothing | **PASS.** 300 requests were all refused. After 131 stops PostgreSQL had no connection of PPG left |
| 5 | It stays stopped after ten restarts, after the repair and after a crash | **PASS** |
| 6 | It refuses to start when its record is missing, damaged or can't be written | **PASS,** with eight kinds of damage, before a start and while it runs |
| 7 | A sign-out during the stop tells the truth | **PASS,** in the answer and in the browser |
| 8 | Everything of M1 and M2 still passes | **PASS,** with the same one test left out as in M1 and M2. It needed one correction in a test helper (section 6) |
| 9 | Each LIMIT stands in its own list | **Done:** section 8 |
| 10 | `ppg_watch` has exactly its approved rights; what is forbidden is refused; what can't be refused stops PPG | **PASS for what was tested.** A very short visit that changes nothing stays unseen: LIMIT. **Whether condition 3 is met is your decision** |

### Your 11 cases for `ppg_watch`, with PPG itself

"Accepted afterwards" counts requests that began after the change and were still accepted. It had to be 0.

| | Case | Stopped | Accepted afterwards | Result |
|---|---|---|---|---|
| 1 | New password, old connections stay open | 10 of 10 | 0 | **PASS** |
| 2 | New password, then the old one put back | 10 of 10 | 0 | **PASS** |
| 3 | Own default setting changed | 10 of 10 | 0 | **PASS** |
| 4 | The same, put back at once | 10 of 10 | 0 | **PASS** |
| 5 | Somebody else signs in as `ppg_watch` and stays | 10 of 10 | 0 | **PASS** |
| 6 | Somebody uses up all connections of `ppg_watch` | 5 of 5 | 0 | **PASS** |
| 7 | The watcher is locked out (3 ways) | 12 of 12 | 0 | **PASS** |
| 8 | The watcher is ended, or hangs | 10 of 10 | 0 | **PASS** |
| 9 | The watcher says "clear" although its account was changed (7 ways) | 37 of 37 | 0 | **PASS** |
| 10 | PPG's own look fails, or can't read something | 8 of 8, and 1 refused start | 0 | **PASS** |
| 11 | Nothing is wrong: PPG must go on | 0 stops in 3 runs | – | **PASS,** see section 4, point 2 |

- **How fast:** PPG stopped at most 0.1 seconds after the change, and after one second when the watcher hangs.
- **It stayed stopped.** 213 starts were tried after these stops, also after the repair. All were refused.
- **Four more changes that I added** (8 of 8 stopped): `ppg_watch` changes its defaults for new objects, with and without putting them back; a superuser gives a right and takes it back in one step; `ppg_watch` tries to give up its own rights.
- **Case 11, each time 60 seconds with 8 people saving:** 4,213, 2,195 and 2,154 saves, none refused. The last two runs were slower, probably because the PC had been unplugged. The longest save took 0.65 seconds.

## 6. Defects found and corrected while building

| Defect | Now |
|---|---|
| A changed last line of the service record went unnoticed | Every line holds its own fingerprint |
| The watcher read all program files in one go, and couldn't answer meanwhile | One after the other; it answers in between |
| The watcher didn't know `ppg_login`, so the first sign-in would have stopped PPG | It knows the account, its databases and its connection rules |
| `ppg_watch` could make temporary tables and large objects | These rights are taken away. Tried in every database it can open: refused |

**Mistakes in my tests, corrected without lowering what they ask for:**

- Four expected a wrong error code or text in the first run of the rights.
- Two named the wrong reason for a stop that did happen.
- One expected a stop at once where only the complete comparison can see the change (point 4 of section 4). It now asks for a stop within 15 seconds and says how long it took.
- One couldn't read an empty file, and one forgot to sign in first. Both broke a run off.
- Two assumed that `ppg_watch` can give up its own rights. PostgreSQL accepts that command but takes nothing away. The test now shows that the watcher notices the attempt, and that the account keeps its rights.
- One unit test was unstable, because an earlier test was still running.
- **One sign-in test on PostgreSQL (`P6`) failed on 1 January,** after it had passed in every full run before. Of twenty people who signed in at once, one request broke off. I measured it in a copy: the test before holds the whole program still, and its web server then closes connections that the next test still uses. At 5.7 seconds it passed; at 6.4 to 7.2 seconds it failed, five of five times. The web server's limit is six seconds. One line in `test/helpers.ts` ends that, and then eight of eight runs passed. PPG's own server isn't concerned.

## 7. Changed tests

**No check of M1 or M2 was removed or softened.** PPG can't serve without the watcher any more, and the tests of M1 and M2 work as superuser, which alone would stop PPG. So these tests hand PPG a check that always says "clear". **Only a program can do that. PPG has no setting for it.**

| Test | Change |
|---|---|
| `test/helpers.ts`, `postgres/one-path.ts`, `postgres/two-accounts.ts` | They hand over the check that is always clear. In `helpers.ts` also the one line about idle connections (section 6) |
| `postgres/one-path.ts`, `postgres/sign-out.ts`, `startup-safeguard.test.ts` | They start `test/server-all-clear.ts` instead of `src/server.ts`. The only difference is that check |
| `postgres/own-check-removed.ts` | It looks for a line of PPG's code that is written differently now |
| `postgres/busy-and-broken.ts` | One comment: four connections instead of five. The expected answers are the same |
| `test/pg-watch.test.ts` | New cases for `ppg_login`, for the watcher's own connections and for PPG's own look. The expected access list now holds `ppg_login` |
| `scripts/pg-failsafe-test.ts` (closed door) | The exception for `ppg_login` from the proof run is gone, because the watcher knows it now. What `ppg_watch` tries there is reported on lines of its own |
| `scripts/pg-groups.ts` | One line: `stop.test.ts` runs outside the groups |

`scripts/seed-dev.ts`, which makes made-up accounts, isn't covered by the stop. It runs as `ppg_migrator` in a change window while PPG is ended. Whether that stays so is RVD-06, open.

## 8. Limits

**LIMIT: no program on this PC can prevent these.**

1. A superuser or a Windows administrator can deceive PPG and the watcher together (R2, R4). Shown in the tests: whoever may write PPG's files can add a false "orderly end" to the service record. The running PPG stops at once, but **the next start serves.**
2. A visit that is too short to be seen. Somebody signs in as `ppg_watch`, changes nothing and leaves within about a tenth of a second: noticed 0 of 10 times. A visit that changes the password or a default setting leaves a trace and is noticed.
3. A change can fall between the last look and the save. A save that PostgreSQL has already begun to finish can still become permanent after the stop. PPG then says that it isn't known, never that it was saved.
4. Whoever controls this Windows account can read the password file of `ppg_watch` (R4).
5. An older copy of the whole service record, one that ends in an orderly way, is put back while PPG is off. By its design PPG can't notice that. I didn't try it.

**NOT TESTED**

1. A new start of Windows, a power cut, sleep while PPG serves, hours of use, more than 8 people at once.
2. A real Ctrl+C in a console window. The tests raise the same signal inside the program.
3. A lying watcher that names the stranger's connection as its own.
4. Isolation of real records that belong to one FCP only: no such records exist.
5. One older test has no equivalent on PostgreSQL: "the server refuses to start when the failure record is the database itself".

**Not part of M3 part 1, so not there:** a way back, the refusal inside the database (rule 5 of Decision 1), an enforced time limit for a save under way (rule 7), and anything about the development installation.

**How the tests get a fresh PPG after a stop:** they put its service record aside and sign a made-up first start. Your authorization says that a stopped installation is left as it is and a new one is made. I did that for each run, but not for each of the many stops inside a run. PPG itself has no function for it.

**The two failures of "saves under way" belong to the guard.** Its tests don't know the functions and the table that came with M1 and M2, and they are there to notice exactly that. They failed in the same way before M3. The guard isn't part of M3 part 1 (question 5 of the decision document).

## 9. Migration `0006` and protected files

| | |
|---|---|
| SHA-256 of `0006_sign_in.sql` | **`9e8a3d58cf9af174b14e775c211e5b2e89e6dd24ba2600a8ad7bba6e8ccd1009`**, unchanged. Used in disposable installations only |
| Other migrations, `save_guard.sql`, `DECISION_LOG.md` | Unchanged |
| The three files of commit `ee97471`: `pg.ts`, `pg-pool-test.ts`, `pg-one-path.test.ts` | Unchanged (fingerprints compared at the end). `pg-pool-test.ts` wasn't run |

## 10. Safety

Only disposable installations on port 55433, with made-up people and codes. The development installation wasn't started, and `app/.data` wasn't opened. No commit, no push, no Codex.

**Not updated yet:** the root `README.md`, `IMPLEMENTATION_ROADMAP.md` and `DOCUMENT_REGISTER.md` still say that M3 isn't authorized, or don't list this report. As with M1 and M2, I change them when you have judged the work.

**Where the outputs are:** every run with PPG or the stand-in has its own folder `C:\Users\HP\PPG_TierC\m3-final-…` with `run-output.txt`, which also holds the fingerprints of the programs it used. The other outputs are in `C:\Users\HP\PPG_TierC\m3-final-outputs`. `pg-cluster.ts` added one new evidence folder to `PPG_Dev_Evidence`, as in M2; nothing that was there was changed.
