# M1 implementation report, 30 December 2026 (third issue)

**ACCEPTED by the Product Owner on 30 December 2026: "I accept M1 as complete within its explicitly authorized implementation scope."** What the acceptance doesn't cover is in section 10. Sections 1 to 9 are unchanged since the acceptance.

**On the evidence below, every M1 criterion is met.** PPG's Organizations and FCPs work on PostgreSQL, in disposable test installations. The SQLite check passes again, 400 of 400, since PPG reaches PostgreSQL through `app/src/pg.ts`.

Nothing here accepts B6, closes `OI-017` or D-056, or approves anything. No independent person or program has reviewed this work. Nothing is committed.

**The words used:** PASS = ran and passed. FAIL = ran and failed. NOT TESTED = nothing was run that shows it. BLOCKED = can't be run or solved without a decision or work outside M1.

**What changed since the second issue of today** (the Product Owner allowed PPG to use `pg.ts` unchanged):

| Point | Now |
|---|---|
| SQLite check | **PASS,** 400 of 400. It was 399 |
| The driver | Only `src/pg.ts` imports it, and only `src/postgres.ts` uses `pg.ts` |
| A defect in PPG, found by this change | Corrected. PPG asked the database a question that answers ordinary users with an error, and `pg.ts` drops a connection after any error. So every time an ordinary user listed Organizations, a connection was lost. A member no longer needs that question |
| The type checker | Kept outside the repository, with permission. M1's files: 0 errors |

## 1. Part A: the test runner

| File | New or changed | What it does |
|---|---|---|
| `app/scripts/pg-groups.ts` | New | The runner. Its table `PLAN` names every test file, its groups, and every test that can't run, with the reason |
| `app/scripts/pg-groups-test.ts` | New | Proves the runner itself (T23.1 to T23.3), with small made-up test files that skip, stop, hang or hide, and with a whole run that is killed |
| `app/scripts/pg-lifecycle.ts` | 6 lines added | The mark "used", and who used a database |
| `app/test/pg-test-database.ts` | New | Lets a test prepare and read rows in its PostgreSQL test database |

**What it does.** For each run it builds a new disposable installation, applies migrations `0001` to `0005` by their approved SHA-256, and runs the 127 existing checks. Then, for each group: a new database, the declared starting records, a comparison of name, number, mark and records, the mark "used", and only then the tests. Groups run one after another, as SD8.7 says.

**The count.** 27 files hold 377 tests: 324 in the 109 groups, 23 that use no database, 30 for SQLite only. This equals the inventory in SD8.7. Any other number makes the result "not passed".

## 2. Part B: PPG on PostgreSQL

**What works through PostgreSQL:** list and create Organizations; set a missing country and code format once; list, open and add FCPs; correct the name of an FCP; and the audit events of all of these, refusals included.

| File | New or changed | What it does |
|---|---|---|
| `app/src/pg.ts` | **Unchanged** (commit `ee97471`) | The one path to PostgreSQL. One account (`ppg_app`), one transaction per request, settings that end with the transaction |
| `app/src/postgres.ts` | New | The only user of `pg.ts`. It refuses every database that isn't disposable, sets a limit on waiting for a connection, and decides what a failure means for the user |
| `app/src/organization-data-pg.ts` | New | Reads and saves Organizations and FCPs on PostgreSQL |
| `app/src/organization-data.ts` | New | The same for SQLite, unchanged in behaviour |
| `app/src/app.ts` | Changed | The rules and answers exist once, for both databases |
| `app/src/config.ts`, `errors.ts`, `server.ts`, `store.ts`, `app/public/app.js` | Changed | Settings, errors, start, and "—" where PostgreSQL gives no creation date |
| `app/test/postgres/` (4 files) | New | Tests for PostgreSQL only |
| 15 existing test files and `helpers.ts`, `browser-page.ts` | Changed | They run on either database |

**Security boundaries.** PPG checks first, and PostgreSQL decides again for itself: row-level security for every row, and the database functions of migrations `0003` to `0005` for the actions of administrators. PPG has no new right, and no migration was added. A fault in the database is never shown as "not found". Only an error code is logged, never typed text. If the connection breaks while saving, PPG never says "saved".

## 3. Results

| What was run | Result |
|---|---|
| `node --run check` (SQLite) | **PASS: 400 of 400, exit 0** |
| The original tests, as they were before M1 (the last commit, plus the uncommitted `pg-watch.test.ts`), against M1's code (SQLite, in a copy outside the repository) | **PASS: 400 of 400.** So no expectation had to be changed to keep PPG working on SQLite |
| `node scripts/pg-groups.ts` (PostgreSQL) | **0 failures. 305 tests passed, 42 not run; exit 3, which means "not everything ran".** Of the 109 groups: 86 passed, 10 partly run without a failure, 13 not run. The 4 PostgreSQL-only groups passed (23 tests). 100 groups ran, in 100 different databases. 273 seconds |
| `node scripts/pg-groups-test.ts` (the runner itself) | **PASS:** 38 of 38 lines, exit 0 |
| Strict type check of all 74 TypeScript files | **M1's files: 0 errors.** 11 errors in 7 older files, none of them written by M1 (below) |
| Build | PPG has no build step. The real server program was started on PostgreSQL, served pages and records, and had them again after a restart |

**The 11 older type errors, not corrected:** 7 in five scripts of the D-056 prototypes and their part of `pg-lifecycle.ts` (`pg-front.ts` 1, `pg-inflight-test.ts` 2, `pg-lifecycle.ts` line 200 1, `pg-limits-test.ts` 2, `pg-watch-test.ts` 1), 1 in `pg-access-test.ts` (committed), and 3 in the protected `src/pg.ts`. Those 3 come from the type definitions of `pg`, which don't know its setting `queryMode`; the installed driver has it. Nothing repeats this check automatically. The command is in `app/README.md`.

**The type checker:** TypeScript 7.0.2 with its Windows program, `@types/node` 26.6.12, `undici-types` 8.9.0 and `@types/pg` 8.23.1, from registry.npmjs.org, each with an equal fingerprint, in `C:\Users\HP\.tools\ppg-typecheck`. A deliberately wrong file was reported earlier today, so the check does notice errors. The project's packages didn't change.

## 4. The one path to PostgreSQL

**The decision (Product Owner, 30 December 2026):** PPG may use `app/src/pg.ts`, unchanged, as its single driver access path. All three files of `ee97471` stay exactly as they are. Their fingerprints equal the commit.

**The test that failed before,** "PostgreSQL connection layer › is the only file in src that uses the PostgreSQL driver" (`app/test/pg-one-path.test.ts`, line 35), now passes, and so do the other 7 in that file. The test wasn't changed.

**What changed in M1's own tests because of the new path** (`app/test/postgres/one-path.ts`, group P2; no older test changed):

| Before | Now | Why |
|---|---|---|
| Only `postgres.ts` imports the driver | Only `pg.ts` does, and only `postgres.ts` uses `pg.ts` | The decision above |
| After a database error the same connection is used again, and is clean | After a database error the connection is destroyed, and the next one is clean | ADR-001 §10: "destroy connections in an error or uncertain state". My earlier expectation was looser than that |
| A connection is recognized by its process number | By its process number and start time | Windows can give a new connection an old number |

**One script wasn't opened or run:** `app/scripts/pg-pool-test.ts`, the commit's own test of `pg.ts` on a real PostgreSQL (T20). The permission names only `pg.ts`. M1's group P2 tests `pg.ts` on a real PostgreSQL through PPG itself, but I can't say that it covers everything in that script.

**One stale comment:** the first lines of `pg.ts` still say that nothing uses it. That file may not be changed.

## 5. FCP isolation on Feature 01's own records

PPG's own checks were taken out on purpose, in memory only, and the records were made through PPG itself. Test file: `app/test/postgres/own-check-removed.ts`, 9 tests.

| What was tried | Result |
|---|---|
| Read, add or correct an FCP of another **Organization** | **PASS:** refused or not shown. With row-level security switched off, the same test does see the foreign FCP, so it would notice a failure |
| As staff of one FCP: read another FCP's creation time, creator, audit events or staff assignments | **PASS:** refused |
| The same person: change its name, delete it, add an FCP, or ask for, approve or remove an assignment there | **PASS:** refused, and nothing changed |
| The same person names the other FCP as "my FCP" | **PASS:** the database doesn't accept it |
| Names and codes of the other FCPs of the same Organization | Visible, as decided (D-094 (4)) |
| Records that belong to **one FCP alone** (plans, money, bids, deliveries) | **NOT TESTED on real records:** PPG has no such table yet. PASS on a made-up table with the rules of ADR-001. A new test fails as soon as the first such table exists, so that it must be tested then |

**What this doesn't show:** the refused rights are closed to every ordinary member for every FCP. That is stricter than a rule per FCP, but it isn't proof that such a rule works on future tables. The staff assignments were prepared by the test, because no FCP role exists yet (`OI-103`).

## 6. The 42 tests not run on PostgreSQL

41 are **BLOCKED:** they sign in, sign out, ask "who am I?" or make accounts. PostgreSQL can do that only after migration `0006`, which the authorization excludes from M1. 1 is **NOT TESTED,** because it has no equivalent on PostgreSQL. All 42 pass on SQLite.

| Test file | Not run | What they need |
|---|---|---|
| `audit-auth-events.test.ts` | 12 | Signing in and out, and their audit events |
| `logout-failure-record.test.ts` | 8 | Signing out, and the record of a failed sign-out |
| `browser-logout.test.ts` | 4 | Signing out |
| `seed-dev.test.ts` | 4 | Making accounts |
| `startup-safeguard.test.ts` | 4 | 3 test the script that makes accounts. 1 has no equivalent: a PostgreSQL database isn't a file that could be named twice |
| `auth.test.ts` | 3 | Signing in and out |
| `database-lock.test.ts` | 2 | Signing in and out. "Busy" itself is tested on PostgreSQL for adding FCPs |
| `admin-email-rules.test.ts`, `input-encoding.test.ts` | 1 each | A sign-in request |
| `browser-navigation.test.ts` | 1 | Signing out |
| `malformed-address.test.ts` | 1 | "Who am I?". Unusual addresses of Organizations and FCPs are compared on both databases |
| `validation-and-safety.test.ts` | 1 | A password saved by PPG itself |

**The three that run now:** the FCP page asks to sign in again when the session has ended; the page doesn't claim a sign-out when the server can't be reached; and the audit events of sign-ins can't be changed or deleted. On PostgreSQL the ended session and these events are prepared by the test. What is expected didn't change.

## 7. Database safety

- **How a disposable installation is enforced.** The runner makes a new folder with a random name under one fixed root, uses port 55433, and checks before every change: the port, the mark `disposable`, the folder and the start time. PPG itself refuses port 55432 and every database not named `ppg_test_…`, before it connects, and then asks the server for the same mark.
- **The development installation (port 55432)** isn't running, and its control file was last written on 17 December 2026.
- **The old SQLite database (`app/.data`)** was not opened. The tests on SQLite use memory or temporary files.
- **Only made-up data:** addresses at `example.test`, made-up names and codes. No real centre code is in any new file.

## 8. The M1 criteria

| | Criterion | Status | Evidence |
|---|---|---|---|
| A1 | Two groups with the same emails, names and codes both pass, in either order | **PASS** | `T23.1.same_data`, both orders |
| A2 | The runner refuses a used database, a foreign one, `ppg` itself and a second run | **PASS** | `T23.2`, 13 lines |
| A3 | Missing, skipped or interrupted makes the result "not passed" | **PASS** | `T23.3`, 19 lines, now also a whole run that is killed |
| B1 | Every Organization and FCP address gives the same answers on both databases | **PASS,** with the decided exception that an FCP has no creation date (D-098) | `test/postgres/same-answers.ts`: 1,152 requests sent to both, by 6 kinds of caller |
| B2 | Only the account `ppg_app`, only one path | **PASS** | `test/postgres/one-path.ts`, 8 tests, and `test/pg-one-path.test.ts`, 8 tests |
| B3 | PPG's own check removed: the database refuses another **Organization's** data | **PASS** | Section 5 |
| B3 | The same for another **FCP's** data | **PASS** for all that Feature 01 saves. **NOT TESTED** on real records of one FCP alone, because none exist | Section 5 |
| B4 | Every group that can run without signing in passes; the others are listed as not run | **PASS** | Sections 3 and 6 |
| Both | No expectation is weakened | **PASS** | On SQLite: the original tests, unchanged, all pass. On PostgreSQL: by my own comparison only (section 9, point 3) |
| Both | The SQLite version still passes `node --run check` | **PASS** | 400 of 400 |
| Both | Only synthetic data | **PASS** | Section 7 |
| Both | The development installation isn't touched | **PASS** | Section 7 |

## 9. Limits and open points

1. **Nobody can sign in to PPG on PostgreSQL yet.** The tests use prepared sessions. In 25 browser tests the page also gets a prepared answer to "who am I?"; the rest of each of those tests goes through PPG.
2. **A superuser can delete an FCP on PostgreSQL.** On SQLite a rule stops everybody. On PostgreSQL PPG's account simply has no right to delete, which was tested, but no rule stops a superuser. Whether that is enough isn't decided here.
3. **Where a test asks PostgreSQL something else:** the words of a refusal; forms of SQL and kinds of value that only SQLite has; the file check of SQLite; the deletion of point 2; three audit details that D-102 changed; and the prepared records of section 6.
4. **A user without any Organization costs a connection.** PPG can learn only from an error that such a user is no platform administrator. PostgreSQL then logs `not_platform_admin`, and `pg.ts` opens a new connection for the next request. It is harmless, and avoiding it needs a migration.
5. **NOT TESTED, and no M1 criterion asks for it:** many users at once, speed, a power cut, and a restart of PostgreSQL itself while PPG runs.
6. **The evidence** is on this PC only: `C:\Users\HP\PPG_TierC\ppg_tierc_91f41d9535aeeba80a01563c8f971419\evidence` (the full run: result per test, commit, SHA-256 of all 91 code files, `pg.ts` included). No installation was deleted.

## 10. What the acceptance doesn't change

The Product Owner's words: "acceptance must not turn untested or blocked items into PASS."

| Item | Status after the acceptance |
|---|---|
| 41 tests on PostgreSQL that need signing in, signing out or making accounts (section 6) | **BLOCKED** until sign-in exists on PostgreSQL |
| 1 test without an equivalent on PostgreSQL (section 6) | **NOT TESTED** |
| Isolation of records that belong to one FCP alone (section 5) | **NOT TESTED** until such records exist and the test has run on them |
| 11 type errors in 7 files that are older than M1 (section 3) | Open. They aren't errors of M1's implementation. 3 of them are in the protected `src/pg.ts` |
| B6, D-056, `OI-017` | Unchanged: BLOCKED, OPEN, OPEN |
| Independent review | Not done |
