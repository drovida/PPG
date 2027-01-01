# M3 part 1 implementation report, 1 January 2027

**ACCEPTED by the Product Owner on 1 January 2027: "Accept M3 part 1",** in answer to the question "Do you accept M3 part 1 for disposable installations, including the second right of `ppg_app`?" The rest of this report is unchanged since the acceptance; section 11 was added after it.

**The acceptance covers** M3 part 1 in disposable installations with made-up data, and there also the second right of `ppg_app` (section 4, point 1). **It doesn't change these points:**

- **Condition 3 for `ppg_watch` stayed NOT MET,** a controlled limitation, until the Product Owner decided otherwise. **Later the same day the Product Owner declared it met,** for disposable installations with made-up data only, after the work in section 13. Where sections 1 to 12 say that it isn't met, they describe the state before that.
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

## 11. Added after the acceptance, 1 January 2027: the last failures are fixed

- **"Saves under way": PASS, 19 of 19.** The two failures of section 8 are gone because the missing things are now really tested. `pg-inflight-test.ts` tried 8 ways of saving and only the account `ppg_app`. Now it tries all 15 ways of both accounts, `ppg_login` included: refused without asking the watcher, saved after asking. What PostgreSQL holds afterwards is counted. `save_guard.sql` is unchanged, and PPG itself still works without the guard.
- **Changed expectations:** 9 tables with the guard instead of 8 (`audit_failures` came with M2), and the counts after the saves. The test that looks for untested ways now looks at both accounts.
- **A first run broke off** (1 FAIL): the database refused my preparation, because only a signed-in person may add an FCP. I changed the test, not the rule.
- **Type check: no errors.** The 7 older ones are corrected in `pg-front.ts`, `pg-inflight-test.ts`, `pg-lifecycle.ts`, `pg-limits-test.ts` and `pg-watch-test.ts`.
- **Run again:** the complete watcher run 93 of 93, behaviour while stopped 14 of 14, `check.ts` 453 of 453. The groups of M1 and M2 weren't run again: of their programs only a type in `pg-lifecycle.ts` changed, which has no effect when it runs.
- Outputs: `C:\Users\HP\PPG_TierC\guard-…`. Not committed.

## 12. The guard with PPG itself, 1 January 2027

**Authorized** by the Product Owner on 1 January 2027: "I authorize connecting the database guard to PPG and testing it, strictly within disposable installations using synthetic data."

**Accepted** by the Product Owner on 1 January 2027, in these words: "I accept the Database Guard integration for disposable test installations using synthetic data only. I also explicitly approve the additional `ppg_watch` permission to read the guard's gap list, strictly within those disposable test installations. This approval does not extend to development or production databases, real data, or real FCP environments." And: "Do not describe the guard as complete protection. Do not expand its approved scope."

The acceptance closes nothing else: B6 stays BLOCKED, D-056 stays OPEN, condition 3 stays NOT MET, and RVD-01 to RVD-12 stay as they were. What was built after it is in section 13.

**What was built.** At the end of every save PostgreSQL itself now refuses it, unless PPG asked the watcher within the last half second, PPG serves, and the watcher is clear. PPG tells the database when it asked (`app/src/postgres.ts`). If the guard refuses, nothing was saved, and PPG does the whole step once more with a new question. If it is refused again, the person reads that the system is busy. The watcher accepts no state in which the guard is missing, so PPG doesn't start without it. `save_guard.sql`, all migrations and the files of `ee97471` are unchanged.

| With PPG itself and the guard on | Result |
|---|---|
| The guard: every way PPG saves over the web, both accounts, watcher ended or hanging, superuser, PPG ended, saves under way, damaged guard, after a stop or crash | **PASS: all 42 requirements with the final code.** No single run was without a failure after the correction in PPG: two more runs had 1 FAIL each, both mistakes in my tests (see below). The corrected group then ran again: no failure |
| All stop tests | **PASS: 70 of 70,** twice; the second time with the final code |
| The 11 cases of `ppg_watch`, and the rights | **PASS: 48 of 48** |
| Speed, without and with the guard | **PASS: 20 of 20,** numbers below |

| With the stand-in or the watcher alone | Result |
|---|---|
| Complete watcher run; PPG's own look; superuser connection; damaged guard; while stopped; saves under way | **PASS:** 93, 26, 53, 19, 14 and 19. No failure |
| Watcher ends or hangs | **First run: 6 PASS, 1 FAIL.** While saving for a minute, the guard refused 18 good saves, 17 of them with 8 people (3,668 went through). They came in four short moments when this PC stalled. The stand-in doesn't try again, PPG does. **Repeated unchanged: PASS, 7 of 7,** 4,185 saves, none refused. The first result stays a FAIL: on this PC it can happen again |
| Closed door; slow disk | **PASS:** 25 and 5. No failure |

| Everything of M1 and M2 again, without watcher and guard (RVD-07, open) | Result |
|---|---|
| `scripts/pg-groups.ts` on PostgreSQL | **First run: 1 of 120 groups failed** (`P3`, a fault in PPG; see below). **With the final code: no failure, 404 of 405 tests passed.** The missing one has no equivalent on PostgreSQL, as before |
| `scripts/pg-groups-test.ts`; `scripts/check.ts` | **PASS:** 40 of 40; 453 of 453 |
| The test files as accepted with M2 (SQLite, in a copy) | **PASS: 396 of 396.** `harness-interlocks.test.ts` couldn't load there without the driver, as before; it passes in the project |
| Type check | No errors |

**Speed, 8 people, middle value of one action**

| | Without the guard | With the guard |
|---|---|---|
| Daily work with pauses | 257 ms | 288 ms |
| Saving without a pause | 238 ms, 32 saves a second | 299 ms, 25 saves a second |
| One person alone | 171 ms | 155 ms |

That one person was faster with the guard is no real gain. In the half without the guard the watcher ran inside the test program, in the other half as a program of its own, so small differences mean little.

**Good saves refused by the guard:** 6 in the speed run and case 11 together, which saved about 3,300 times. PPG's second try carried out all 6, and nobody noticed. They happen when this PC stalls for more than half a second.

**What you should know** (as it was at the acceptance; section 13 changes points 2 and 4 and the list "NOT TESTED")

1. **LIMIT: a superuser can switch the guard off and save.** The watcher reports it and PPG stops, but the change is made.
2. **LIMIT: a program that has PPG's password and falsely claims that it asked can save,** while PPG serves and the watcher is clear. Without the claim all 10 ways were refused.
3. **`ppg_watch` got one more right** (approved with the acceptance, for disposable installations only): it may read the guard's list of gaps in PPG's test database, and nothing else there. Without it the watcher can't tell whether the guard is complete.
4. **Saves without an answer.** When PPG stops, a save that had just been finished stays, but the person got no "saved": 35 to 41 in 16 stops with 8 people. PPG says that it isn't known, never that it was saved.
5. **After the end of the watcher or of PPG, a save under way can still finish for up to a second,** as Decision 1 allows. Measured: at most 0.3 seconds. In that second a false claim (point 2) can still get through too: seen after 0.1 and 0.2 seconds.
6. **One expectation changed.** In `T14.L12b.c` a sign-out takes two seconds to finish while PPG stops. Before, it was carried out in the end. Now the guard breaks it off, and the session stays open. PPG still says that it isn't known.

**Not built, because it is undecided:** PPG's own stop after 20 refused saves in a row (RVD-04), the way back, and the guard as a migration. Made-up users are added before the guard (RVD-06).

**NOT TESTED:** one save with thousands of rows in PPG itself (stand-in: 1,000 rows went through, 4,000 didn't), more than 8 people, hours of use.

**A fault in PPG that this work had caused, corrected:** the M1 and M2 tests found it (group `P3`, 1 of 120 groups failed). If a part of PPG swallows a database error by mistake, PPG must say that the database did not save. With the new step before each save it gave a technical database error instead. Nothing was saved wrongly. Corrected in `app/src/postgres.ts`; the test is unchanged and passes. After that `pg-groups.ts`, `check.ts`, the guard tests and the stop tests ran again with the final code. The 11 cases, the speed run, `pg-groups-test.ts`, the test files as accepted with M2 and the runs with the stand-in are from before this correction.

**Mistakes in my tests, corrected:** the first run had 2 FAIL and the second 2 FAIL. One test expected the wrong error code for a refused command, one counted one line where PPG writes two, and one used the wrong person's session and measured within the allowed second. Then, with the final code:

- **Fourth run, 1 FAIL** (8 people save, the watcher hangs). The test also demands that saves are going on before that. In one of four rounds the PC stalled, and most likely no save had finished yet. The event now comes only after 8 saves, and the next run passed.
- **Fifth run, 1 FAIL.** A superuser who falsely claimed to have asked could save 0.1 seconds after PPG was ended by force. Decision 1 allows one second, and my test hadn't waited for it. It waits now. I had also counted this superuser case as a PASS, which you don't allow; it is a LIMIT now, so there are 42 requirements instead of 43.

The guard and PPG weren't changed for any of these.

**Files:** `app/src/postgres.ts`, `errors.ts`, `organization-data-pg.ts`; `app/scripts/pg-guard-test.ts` (new), `pg-stop-test.ts`, `pg-rights-test.ts`, `pg-watch-test.ts`, `pg-self-test.ts`, `pg-watch.ts`; one line in `app/test/sign-in-pg.test.ts`; `app/README.md`. Outputs: `C:\Users\HP\PPG_TierC\guard-ppg-…` and `guard-final-…`. Not committed.

## 13. The blockers of B6: what was built after the acceptance, 1 January 2027

**Asked for** by the Product Owner on 1 January 2027, together with the acceptance of the guard: technical solutions for condition 3 of `ppg_watch`, the limits of the guard, the hidden settings (SD7.15), Test 7c, DP-10 and D-056, in disposable installations with made-up data only. **Nothing of it closes a blocker.** B6 stays BLOCKED, D-056 stays OPEN, DP-10 stays PROPOSED, NOT APPROVED, and the recorded Test 7c stays a FAIL.

**Condition 3 is DECLARED MET by the Product Owner, 1 January 2027,** for disposable test installations with made-up data only. I asked: "Do you declare condition 3 for `ppg_watch` met, for disposable test installations with made-up data only?" The answer: "Declare it met". It rests on the results for condition 3 below. **Everything else in this section isn't accepted yet:** PPG's ticket, the list of saves without an answer, and the automatic end of the exception.

### What was built and fixed

| Problem | Solution | Where |
|---|---|---|
| **Condition 3.** Somebody with the watcher's password could sign in as `ppg_watch`, and a very short visit stayed unseen | The account may have six connections, and the watcher holds all six. PostgreSQL refuses a seventh. If the watcher loses one or doesn't get them all, it isn't clear, and PPG stops or doesn't start. PPG remembers the six from the first answer, so a lying watcher can't name a stranger's connection as its own later | `watch_role.sql`, `pg-watch.ts`, `stop.ts` |
| **A program with PPG's password could save by claiming that it asked** | Every save must show PPG's ticket, a random text that only the running PPG and the watcher know. PostgreSQL knows only its fingerprint | `save_guard.sql`, `postgres.ts`, `pg-watch.ts` |
| **Saves without an answer** when PPG stops | They still happen. Now PPG's record of the stop names the saves that may be among them, and PostgreSQL can say what became of each | `stop.ts`, `postgres.ts` |
| **Test 7c and DP-10** | The watcher already knew approved test databases by their line in the register. New is the proof with PPG itself, with the exact step of Test 7c and the runs K4 and K5 | `pg-testdb-test.ts` (new) |
| **SD7.15,** 24 settings that PPG can't read | The watcher can. Each of the 24 was changed once more, with the final code | No change needed |
| **The exception for this PC must end by itself** (your decision PO-R4-19 of 19 December; PPG didn't do it) | On 31 March 2027 at 00:00 UTC PPG on PostgreSQL stops and doesn't start any more. The date stands in the code. **From then on the tests that start PPG with the real watcher fail too** | `stop.ts` |

### Results

**With PPG itself, the real watcher and the guard.** Each run had a new installation.

| What | Result |
|---|---|
| **Condition 3:** somebody with the right password tries to sign in 200 times while PPG serves | **PASS, in two runs:** refused 200 of 200 each time. PPG went on |
| Each of the six connections is ended once, while somebody tries to sign in all the time | **PASS, in two runs:** they got the free place 6 of 6 times, PPG stopped 6 of 6 times, nothing was accepted afterwards |
| Somebody signs in before the watcher starts | **PASS, in two runs:** no approval and no start is possible |
| The watcher lies, and names a stranger's connection as its own later | **PASS:** stopped 5 of 5 |
| Your 11 cases and the four I added, with room made for a stranger on purpose (limit 10 instead of 6) | **PASS:** all. After 148 stops PostgreSQL had no connection of PPG left, and 248 starts were refused |
| **The ticket:** a program with PPG's passwords claims that it asked | **PASS:** refused, with both accounts, also in the first second after PPG was ended by force (19 tries) |
| Is the ticket readable anywhere? | **PASS:** not in the commands that PostgreSQL shows, its log, PPG's record, the watcher's files or PPG's messages |
| **Saves without an answer,** in 16 stops with 8 people | **PASS:** 42 were kept without an answer. In the 12 stops where PPG could still write, all 30 stand in its record. **LIMIT:** if PPG itself is ended by force, nobody writes them down (12) |
| **PPG's largest save:** 1,000 rows at once | **PASS, in two runs:** 10 of 10 each time. First 0.18 to 0.31 seconds each, none refused. In the evening, with the PC slower, 0.40 to 1.16 seconds, and one was refused and saved at the second try. **The margin is small on a slow PC** (point 7 below) |
| **24 people** at once: one minute of normal work, then 45 seconds without a pause | **PASS:** 3,471 saves, all kept, none refused by the guard. Normal work took 78 ms in the middle, at most 335 ms; without a pause 336 ms, at most 644 ms |
| **A long time:** 8 people work for 30 minutes | **PASS:** 6,880 actions, 3,427 of them saves, all kept, none refused by the guard. The middle value was 67 to 72 ms in every five minutes, the longest 747 ms. PPG and the watcher had as many connections at the end as at the beginning |
| **Test 7c again,** the same step, now with the watcher | **PASS: 0 false alarms of 2** |
| K4: registered test databases, made and dropped | **PASS:** no finding. PPG then served beside two of them |
| K5: a database that nobody registered, kept or dropped at once | **PASS:** found 4 of 4 times after 5.4 to 6.2 seconds (15 allowed), and it stays found |
| DP-10 (b): a real change at the same moment as a registered test database | **PASS:** 4 kinds, 4 of 4, and the test database was never named |
| DP-10 (a): PPG goes on while a test database is made | **Can't be met beside Decision 1.** PPG stops, because a superuser makes the database. The watcher names only the superuser |
| **SD7.15:** a change to each of the 24 hidden settings | **PASS: 24 of 24** stopped PPG, and it stayed stopped |
| All stop tests, the end of the exception included | **PASS: 71 of 71** |
| The guard: every way PPG saves, damaged guard, after a stop or crash, saves under way | **PASS,** every requirement. One FAIL came from my new test for the largest save (see below) |
| Speed, without and with the guard | **PASS, 20 of 20,** in the fourth run. Middle values without/with the guard: one person 151/160 ms, daily work 228/234 ms, without a pause 219/239 ms. None refused by the guard. **The three runs before it ended with 1, 1 and 2 FAIL** (see below) |

**The older tests of the watcher, repeated with the final code.** In most of them a stand-in plays PPG. They show what the watcher and the guard do; they don't prove anything about PPG itself. RECORD means measured only, neither passed nor failed.

| What | Result |
|---|---|
| The watcher tampered with, silent, locked out or lying | 29 PASS, **1 FAIL**, 5 RECORD. Corrected case repeated: PASS |
| Saves under way while something happens, and 26 ways around the guard | 17 PASS, **2 FAIL**, 8 RECORD. Corrected cases repeated: PASS |
| The guard, its rights or the server's accounts and settings changed in 15 ways while 8 people save | 19 PASS, 1 RECORD |
| A disk that doesn't answer | 5 PASS, 4 RECORD. **LIMIT, known before:** 18 saves that were already in PostgreSQL's last step became permanent about 2 seconds after the superuser was found. The watcher lists them |
| A stopped PPG: 500 requests, refused sign-outs, known ways around the guard | 14 PASS, 1 RECORD. None of the 500 reached the database |
| Superuser connections, and announced maintenance | First run 52 PASS, **1 FAIL**, 10 RECORD. Complete repeat after the correction: 53 PASS, 10 RECORD |
| The door closed for superusers | 25 PASS, 3 RECORD |
| The watcher ended or hanging, PostgreSQL stopped, one minute of full work | 7 PASS, 1 RECORD. 2,384 saves, none refused |
| The complete comparison, with 109 test databases at once | 93 PASS, 13 RECORD. Making 109 registered databases and dropping them: no false alarm. One that nobody registered, kept or dropped at once beside them: found every time |

**PPG's own tests.** On PostgreSQL (`pg-groups.ts`): 404 of 405 passed, none failed; one has no equivalent there, as before. `check.ts`: 457 of 457, the unit tests of the stop and the watcher included. Type check: no errors.

**The failures, and what became of them**

- **Speed, three runs, 4 FAIL.** PPG stopped, because the watcher gave no valid answer within a second. At those times Windows recorded that the charger came and went again and again (233 changes in 22 minutes), and the processor ran at a fraction of its speed. That is the likely cause, not a proven one. I changed neither PPG, nor the limit of one second, nor the test. With a steady charger the fourth run passed. **What it means for use: on a PC that is far too slow for a moment, PPG stops. That is what Decision 1 asks for.**
- **The largest save, 1 FAIL.** My test changed a table inside a transaction that still had work to do. It had not reached PPG yet. Corrected, repeated: PASS.
- **Nobody else gets in as `ppg_watch`, with the stand-in, 1 FAIL.** 199 of 200 attempts got PostgreSQL's refusal, one only a broken connection. PostgreSQL's own log shows that all 200 were refused. The test now counts in that log too, so it is stricter than before. Repeated: PASS.
- **The watcher hangs, with the stand-in, 2 FAIL.** In that run the watcher began to hang in the middle of a look. Then every save waits and PostgreSQL ends it: nothing at all was saved, which is the safe side, but my test expected a few saves and another message. The test now repeats until some saves did get through, accepts both refusals, and compares them with the rows in the database. Repeated: PASS.
- **Superuser connections, with the stand-in, 1 FAIL.** During announced maintenance the test read the watcher's status file in the moment between the watcher's record and that file. PPG never uses the file to ask, and the start right after it was refused, as it must be. The test now waits for both, within the same 3 seconds. Repeated: PASS.

**A change to the guard that I took back.** I tried a faster way to look up who holds the watcher's locks. It had a hole: for a lock that belongs to a prepared transaction it counted every connection, the watcher's too. I found that by reading, not with a test. PostgreSQL's standard setting doesn't allow prepared transactions, and PPG doesn't change it, but the guard mustn't depend on that. The guard has its tested text again: the watcher's fingerprint of it is the same in the stop tests of the afternoon and in the last run of the evening.

**Changed tests, and why.** Four older tests sign in as `ppg_watch` beside the watcher. As approved, that isn't possible any more, so they first give the account room for more connections. This makes them stricter than reality, not softer. The tests that save with the stand-in's password now show its ticket, and new ones without it must be refused. One count that used to sign in as `ppg_watch` is now made by the superuser who was there anyway. `G1.a_program_that_claims_it_asked` was a LIMIT and is a requirement now.

### What stays open or a LIMIT

1. **LIMIT: a superuser can switch the guard off,** and whoever controls this Windows account can change PPG, the watcher and their files together (R2, R4). The guard isn't complete protection.
2. **LIMIT: refused sign-ins and very short visits of other accounts, a superuser too,** can escape the watcher. Measured with a superuser: a visit of no length was noticed 0 of 20 times, 0.1 seconds 8 of 20, 0.25 seconds 17 of 20, half a second or longer 20 of 20. An account that is made and removed again at once was noticed 0 of 30 times. With the door closed for superusers, 664 attempts in 30 seconds were all refused. For `ppg_watch` such visits are impossible now. Which answer is enough is your decision (question 9).
3. **If PostgreSQL or the watcher restarts, somebody with the watcher's password could come first.** Then nothing starts. That is the safe side, but it can keep PPG from starting.
4. **PPG's own stop after 20 refused saves (RVD-04) isn't built,** because you haven't decided it. Only the stand-in has it.
5. **There is no way back after a stop.** It isn't authorized (M3 part 2).
6. **The start of Windows (PO-R4-18) isn't built.** The way to notice it must be tested with real restarts of this PC, and a stop after it has no way back yet.
7. **LIMIT: the guard has half a second for a whole save, and it looks at each row.** PPG's largest save is the clean-up of up to 1,000 expired sessions after a sign-in, and it fits. On a slower PC it may be refused; then the sessions stay until the next sign-in, and they are of no use to anybody, because they have expired. A feature that saves thousands of rows at once would be refused, so it must save in smaller parts.
8. **NOT TESTED:** more than 24 people, more than 30 minutes, a PC that sleeps while PPG serves, a power cut, and everything on the development installation.

### Fingerprints

| File | SHA-256 |
|---|---|
| `save_guard.sql`, **changed since the acceptance** (the ticket) | `C4404F903C70E8BB324C07DD1A7F16152A6B3D7B86E33164EE10A2B8E51651E8` |
| `watch_role.sql`, changed (six connections) | `4F428EAC10B581C9F360A1378C9B5A6CFE82929386A3224256E23613FB0815DF` |
| Migration `0006_sign_in.sql`, unchanged | `9e8a3d58cf9af174b14e775c211e5b2e89e6dd24ba2600a8ad7bba6e8ccd1009` |
| The three files of `ee97471`, all migrations, `DECISION_LOG.md` | Unchanged, by Git |

Outputs: `C:\Users\HP\PPG_TierC\close-…` and `run-2027-01-01T…`. Each folder holds PostgreSQL's log and the records of PPG and the watcher. The first two runs (the ticket; condition 3 with Test 7c) are from before the end of the exception was built in; all others have the final code. Nothing was committed or pushed, and neither the development installation nor `app/.data` was touched. Nobody independent has reviewed this work.
