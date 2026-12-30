# M2 implementation report, 30 December 2026

**ACCEPTED by the Product Owner on 30 December 2026: "Accept M2",** in answer to the question "Do you accept M2 as complete within its authorized scope, with the limits above?" The rest of this report is unchanged since the acceptance.

**The acceptance covers** M2 in disposable test installations with synthetic data. **It doesn't change these points:**

- What is NOT TESTED stays NOT TESTED (section 8).
- `0006` stays limited to disposable installations. Any other use needs its separate review and the Product Owner's approval of its SHA-256 (PO-R4-07).
- The sign-in design stays unapproved (PO-R4-26), with the details in section 6 that rest on it.
- B6 stays BLOCKED. D-056 and `OI-017` stay OPEN. The acceptance of the risk F-02 still has no effect.

**What M2 is:** people can sign in and out on PostgreSQL in disposable test installations, made-up accounts can be created, and every group of tests runs with migration `0006`. This replaces the interim report of the same day.

Nothing here approves the sign-in design, accepts B6 or closes D-056 or `OI-017`. No independent person or program has reviewed this work. Nothing is committed.

**The words used:** PASS = ran and passed. FAIL = ran and failed. NOT TESTED = nothing was run that shows it. BLOCKED = can't be run without a decision or work outside today's permission.

## 1. The Product Owner's decisions of 30 December 2026

| | Decision | Done |
|---|---|---|
| A | Sign-out whose undo is lost: end the session, record the failure separately, answer `logout_audit_failed` | Yes (section 5) |
| B | Session that couldn't be ended: keep `internal_error`, two events with one number, "may still be open", the error code, and whether the failure was recorded | Yes (section 5) |
| C | PO-R4-07 no longer blocks M2. `0006` may be applied in disposable installations with synthetic data only. **Not** in development or production, and not with real user data | Yes, and the scripts enforce the limit (section 6) |
| D | Remove the access of `CodexSandboxUsers` from `C:\Users\HP\PPG_Dev_Evidence` only | Yes (section 7) |

They aren't entered in `DECISION_LOG.md` yet. That is a protected record and needs the Product Owner's word.

## 2. What is built

| Part | Where |
|---|---|
| Migration `0006`: signing in, signing out, accounts, the table for failed records, no event without its person | `app/db/migrations/0006_sign_in.sql` |
| The second account `ppg_login`, with a password file of its own | `app/db/install/`, `app/scripts/pg-dev.ts` |
| Sign-in, "who am I?" and sign-out on PostgreSQL | `app/src/sign-in-pg.ts` (new), `app.ts`, `postgres.ts`, `auth.ts`, `errors.ts`, `failure-record.ts`, `server.ts`, `config.ts`, `organization-data-pg.ts`; the page `app/public/app.js` |
| The script for made-up accounts | `app/scripts/seed-dev.ts`. On PostgreSQL only while a change window is open |
| The limit "disposable installations only" | `app/scripts/approved-list.ts` (new), `app/db/migrations/approved.sha256`, `pg-dev.ts`, `pg-lifecycle.ts` |
| Tests | `app/test/postgres/` (5 new files), `app/test/sign-in-pg.test.ts`, `app/scripts/pg-signin-test.ts`; the tests of M1 that were waiting |

The temporary answer `501 not_available` and the prepared "who am I?" of M1 are gone: PPG on PostgreSQL now always uses the real sign-in.

`app/src/pg.ts` and the other two files of `ee97471` are unchanged (fingerprints compared at the end). `ppg_login` is a second pool made by the same `pg.ts`, and the database is asked at the start which account it is.

## 3. Defects found and corrected while building

| Defect | Now |
|---|---|
| Somebody signs out, or loses the role, exactly while their correction of an FCP name waits for the database: PPG answered "internal error" (500). Nothing was saved | "Sign in required" (401), or the answer a stranger gets (404) |
| The same while an Organization or an FCP is added, or a country is set: PPG answered with other errors, or wrote a false security warning | The same true answers, without the false warning |
| Many people sign in at once: the clean-up of old sessions could take the connections that signing in needs | One clean-up after the other |
| 4 of the 11 older type errors: 3 around `pg.ts`, 1 in `pg-access-test.ts` | Corrected, those of `pg.ts` without touching that file. The other 7 are in the D-056 prototypes (M3) |
| The test of the six other denials (D-102) couldn't be repeated once `0006` was there | It has an `--again` form, and passes with `0006` |

No test found a defect in `0006` itself. Six mistakes were in my tests, and were corrected without lowering what they ask for:

- Two compared one value too many.
- One still expected the text from before decision B.
- One changed the wrong line of the approval list.
- One looked for a line of PPG's code that had become simpler.
- One, working as superuser, wrote password hashes of made-up accounts into the log of the test installation. The log test found them. PPG's own way doesn't do this: it passes a hash as a separate value, the server never logs such values, and none of the lines from `ppg_app`, `ppg_login` or `ppg_migrator` held a hash.

## 4. Results

All runs on 30 December 2026, on this PC. Nothing that a run uses was changed after it, except for the one test named in the table.

| What was run | Result |
|---|---|
| `scripts/check.ts`: the SQLite tests, syntax and module loading | **PASS: 427 of 427** (the 400 of M1 and 27 new) |
| The test files exactly as before M2, against today's code (SQLite, in a copy outside the project) | **PASS: 400 of 400** |
| `scripts/pg-groups.ts`: all groups of tests on PostgreSQL | **No failure. 403 of 404 tests passed,** 119 of 120 groups whole. The one test that didn't run has no equivalent on PostgreSQL (section 8, point 1), so the runner says "not passed" and ends with exit code 3. After this run I added one more test (outcome L13) and ran its group again: **PASS, 23 of 23** |
| `scripts/pg-groups-test.ts`: the runner itself | **PASS: 40 of 40** |
| `scripts/pg-cluster.ts`: tests that change a whole installation, with the two evidence checks | **PASS: 109 of 109;** 10 more lines only record a measurement |
| `scripts/pg-signin-test.ts`: `0006` itself | **PASS: 6 of 6.** An error after each of its 41 statements leaves nothing behind |
| The older database scripts, before and after `0006`, on one new installation | **PASS,** nothing failed. Before `0006`: 72, 31 and 22 checks. After it: 69, 28 and 19. The state of the finished installation: 143 of 143. Each script also names what it leaves to other tests |
| Strict type check | M2's files: 0 errors. 7 older ones remain, all in the D-056 prototypes |

**Not run:** `scripts/pg-pool-test.ts` (not allowed), and the tests of the D-056 prototypes (outside M2).

### The M2 criteria

| | Criterion | Status |
|---|---|---|
| 1 | The 41 tests that M1 couldn't run | **PASS.** All 41 run and pass. Where the expected result is not the one of SQLite, section 5 lists it |
| 2 | Sign-in: the same answer for a wrong password and an unknown address, no session without its event, other requests keep answering | **PASS.** Twenty people signing in at once stay signed in, and other requests keep their answers |
| 3 | `ppg_login` has exactly its approved rights, and `ppg_app` none of them | **PASS.** Compared as a whole, and really refused on tables, other functions and other roles |
| 4 | Every outcome of a sign-out (L1 to L11, L13 to L16) | **PASS.** Every outcome ran on PostgreSQL at least once, with cut connections and with PPG killed. More combinations of faults (343) ran only with a stand-in for the database |
| 5 | A sign-out in the middle of another action never leaves an event without a person | **PASS** |
| 6 | No FCP assignment removed without a record (T35.1 to T35.4) | **PASS in the database.** Telling the administrator: NOT TESTED, there is no screen yet (section 8, point 2) |
| 7 | `0006` completely or not at all, no extra right left | **PASS.** An error after each of 41 statements leaves nothing. Exactly the planned rights remain |
| 8 | No password, token or hash in a log; nothing left on a connection, for both accounts | **PASS.** The whole log of the test installation was searched |
| 9 | Unmarked database, other address, accounts outside `@example.test`, separate password files | **PASS** |
| 10 | Everything of M1 still passes, also with `0006` | **PASS,** with the same one test left out as in M1 |
| 11 | No expectation weakened, every change listed | **PASS by my own comparison only.** Every change is in section 5 |

**On this evidence every M2 criterion is met, with the limits in section 8.** That is my own finding, not an acceptance. A PASS covers what the test shows, on this PC and with made-up data. It isn't a guarantee for real use.

## 5. Changed expectations

On SQLite no expectation changed. On PostgreSQL:

| Test | Before | Now | Why |
|---|---|---|---|
| **Decision A:** `logout-failure-record.test.ts`, "never says "signed out" when the failed change could not be undone" | `internal_error`, the session stays open, no line | `logout_audit_failed`: "You are signed out, but the security record of this sign-out could not be saved." The session is over (401), no sign-out event, one row in the failure table, and one line in the failure file that names that row | Decision A. PostgreSQL undoes the failed step by itself |
| **Decision B:** the same file, "never records a session as ended when it could not be ended…" | "Internal server error"; no line; the warning says the session "is still open" | `internal_error`: "Your session may still be open on the server until it expires. The failed sign-out was recorded." Two lines with one number: about to try, not ended. The warning says "may still be open" | Decision B |
| **Decision B, a third test in the same situation:** `audit-auth-events.test.ts`, "does not say the user is signed out, and records no logout, when the session could not be ended" | "Internal server error" | `internal_error`: "Your session may still be open on the server until it expires. The failed sign-out was NOT recorded, so please tell your administrator." (this test starts PPG without a failure file) | Decision B, applied to the same case. My earlier question named only two tests |
| `logout-failure-record.test.ts`, "changes nothing while the database is busy…" | No line in the file | Exactly one line without a person | PO-R4-02, PO-R4-03 |
| `postgres/one-path.ts`, connections of the running PPG | Only `ppg_app`, 1 to 5 | `ppg_app` (1 to 5), and at most 2 of `ppg_login` | PO-R4-08 |
| `postgres/same-answers.ts`, sign-in, sign-out, "who am I?" | `501` | The same answers as SQLite | M2 itself |
| `pg-api-test.ts`, removing an FCP assignment, with `0006` | Removed, although its event failed | Not removed | PO-R4-06 |

Three more tests cause the same fault in another way on PostgreSQL (a full disk, a failing last step, a busy sign-out). What they expect is the same.

**On the page,** a user whose session couldn't be ended reads: "You are signed out on this device, but the server did not confirm it.", then the message above, then "Error code: internal_error."

**Nothing personal is added:** the failure file holds the internal number of the person, never a name, email, token or typed text. No retention period was decided or built.

## 6. Migration `0006`

| | |
|---|---|
| File | `app/db/migrations/0006_sign_in.sql` (331 lines) |
| **SHA-256** | **`9e8a3d58cf9af174b14e775c211e5b2e89e6dd24ba2600a8ad7bba6e8ccd1009`** |
| Changed since it was presented? | **No.** It was only moved from `pending/`; the fingerprint is the same |
| Applied? | **Yes, only in disposable installations** on port 55433, with made-up data. Not in the development installation, which wasn't started. There is no production installation |
| What stops it elsewhere? | Its line in `approved.sha256` says `disposable-only`. The scripts ignore such a line for every other installation. Tested in `pg-groups-test.ts` |
| Before any other use | The separate review and the Product Owner's approval of the exact fingerprint (PO-R4-07). **Only my own check took place** |

**What it adds**

| | Content | Approved basis |
|---|---|---|
| 1 | A table for failed audit writes. Rows can only be added. No typed text, token or email | D-054, D-078, D-098 (5) |
| 2 | Six functions that only `ppg_login` may call: find an account, record a right or a wrong sign-in, remove expired sessions, end a session, and "is any session left?" | PO-R4-08, PO-R4-11 |
| 3 | Three for signed-in people (`ppg_app`): who am I, sign out, sign out when the event can't be saved | D-054, PO-R4-01, PO-R4-11 |
| 4 | Removing an FCP assignment: with its event, or with a failure record, or not at all | PO-R4-06 |
| 5 | An audit event without its person or role is refused, with the exceptions below | ADR-001 §8.2 asks for person and role in every event. The refusal is from the design |
| 6 | Making made-up accounts, only at `@example.test`, only in an open change window | D-058, D-082, D-085, PO-R4-11 |

**Rights.** Nobody gets a right on a table, except: the audit writer may add rows to the new table, and the backup account may read it. Rights lent during the migration are taken back at its end.

**If it fails while being applied,** PostgreSQL undoes all of it, its registry line included. There is no script that goes back after it is applied: a disposable installation is simply made new.

**What rests only on the unapproved sign-in design, or on my own choice.** These are details of how it is built. Applying `0006` in tests doesn't approve them:

1. The error codes `PPG01` (nobody is signed in) and `PPG02` (a role is missing), and `22023` for a malformed token or a wrong isolation level.
2. Which events may have no person (a failed sign-in, a new made-up account, each only from its own login account), and which five may have no role.
3. The columns of the failure table.
4. In a sign-out the event is written first, and then the session ends. ADR-001 §7.5 shows the other order, in a method it marks PROPOSED. Both are saved together or not at all.
5. The removal of an FCP assignment in two calls, and the answer "gone" when there is nothing left to remove.
6. A token of 43 characters and at most 8 hours for a session. The final session rules are open in `OI-021`.
7. At most 1,000 old sessions for each clean-up. The number of its lock is my own choice.
8. The accepted form of a stored password hash, and the text of the event for a new account.

## 7. Windows permissions (decision D)

| | |
|---|---|
| Change | The group's one entry was removed on `C:\Users\HP\PPG_Dev_Evidence` (`icacls … /remove:g`). Nothing else was changed |
| Before | The group could read all 67 items: the folder, its 9 evidence folders and their files |
| After | It can read none of them. Only this Windows user has access. Checked again after the new runs had added evidence: 83 items, none readable for the group |
| The evidence | Unchanged (fingerprints compared) |
| `tierc.evidence`, `restore.evidence` | **PASS, PASS.** Both had failed for this reason only |

**What this doesn't do:** the group can still read `C:\Users\HP\PPG_TierC`, `C:\Users\HP\PPG_Dev` and the project folder. So Codex's access to project data has **not** been eliminated. Whether Codex sets the right again by itself, who gave it, and whether anybody used it, wasn't examined.

## 8. Limits and outstanding work

1. **One test has no equivalent on PostgreSQL:** "the server refuses to start when the failure record is the database itself". NOT TESTED there, so the group run ends with exit code 3 and never with 0.
2. **The removal of an FCP assignment has no screen or address in PPG.** The database part of PO-R4-06 passes. Telling the administrator the truth can't be built or tested before that screen exists: NOT TESTED.
3. **`0006` hasn't had its separate review** (PO-R4-07). Needed before development, not for these tests.
4. **The sign-in design isn't approved** (PO-R4-26). Section 6 lists what rests on it.
5. **The safeguards of F-02 aren't all shown,** so its acceptance still has no effect. M2 doesn't rely on it.
6. **`ppg_login` and `0006` exist in new disposable installations only.** The development installation gets them in M4.
7. **The D-056 prototypes** hold fixed lists of accounts without `ppg_login`, so their tests would now report it. They weren't changed or run. That belongs to M3. `sessions_exist` is there and tested, but PPG doesn't use it yet.
8. **If two sign-outs of the same session meet and one sees only errors,** PPG may say "not ended" although the other ended it. That is the safe side.
9. **FCP-only isolation of real records** stays NOT TESTED until such records exist. Speed and a power cut weren't tested.

## 9. Safety

Only disposable installations on port 55433, with made-up people and codes. The development installation wasn't started, and `app/.data` wasn't opened. No commit, no push, no Codex. B6 stays BLOCKED, D-056 and `OI-017` stay OPEN. Evidence is on this PC only: `C:\Users\HP\PPG_TierC\ppg_tierc_7b4e3e9dfeb55de117e8849b4c66d647\evidence` (all groups), `…\ppg_tierc_09741ec760bf980b344fde2103109d2f\evidence` (the group with L13), and two new folders in `C:\Users\HP\PPG_Dev_Evidence` (`7debb03a…`, `4cb2a354…`).
