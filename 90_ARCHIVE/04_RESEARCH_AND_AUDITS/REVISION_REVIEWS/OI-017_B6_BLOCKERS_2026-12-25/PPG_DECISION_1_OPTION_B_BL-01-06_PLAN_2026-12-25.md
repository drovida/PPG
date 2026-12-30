# PPG: revised Decision 1 (Option B) and the plan for BL-01 to BL-06

| | |
|---|---|
| **Date** | 25 December 2026 |
| **Written by** | Claude. No independent person has checked it |
| **Status** | Proposal. **Nothing is approved, and nothing on the development installation was changed** |
| **Replaces** | Decision 1 and part 4 of `PPG_BL-01-06_IBYEMEZO_NA_GAHUNDA_2026-12-25.md`. Its Decisions 2 to 5 stay open, with the changes in part 5 here |
| **B6** | BLOCKED |

## In short

1. **Option B works on the throwaway installation.** A superuser connection stopped the service within 84 to 319 milliseconds, 12 times out of 12. It stayed stopped until a signed approval for that very stop was given.
2. **PPG itself can't do this yet.** I tested a small stand-in program that plays PPG's part, because PPG's own stop belongs to B6. The rule is proven for the stand-in, not for PPG.
3. **Maintenance has no exception.** PPG is off during all superuser work, planned or not. A signed maintenance window only helps to tell expected connections from unexpected ones.
4. **Option B alone has a gap:** very short connections and refused attempts. I recommend one extra control, called "the closed door" here. It was tested and needs its own decision.
5. **Nothing here protects fully** against a PostgreSQL superuser or a Windows administrator.

**How evidence is marked**

| Word | Meaning |
|---|---|
| **TESTED** | Run today on a throwaway installation. The test's name is in `code style`; the full output is in `OPTION_B_RUN_6.txt` and `WATCHER_RUN_7.txt` |
| **READ** | Read in the code or in a document, not tested |
| **MY INFERENCE** | My own conclusion; no test shows it |

---

# 1. Revised Decision 1

### The words to approve

> In development, D-056 covers the whole PostgreSQL server: every database, account, ownership, membership, right, setting, connection rule and connection. No database is ignored.
>
> 1. Any difference from the state I approved stops PPG. PPG also stops when the check gives no current answer. A change that was put back counts as a difference wherever it leaves a trace.
> 2. **Every detected superuser connection stops PPG, whoever opened it and whatever it was for.** Planned maintenance is no exception.
> 3. PPG stays stopped until the event was reviewed and I signed a decision for that stop. Recording the event, the end of the connection, a clean check or a restart never lets PPG continue.
> 4. A connection whose account can't be determined counts as a superuser connection.
> 5. What the check can't see stays OPEN. This decision doesn't accept R1, R2, R3 or R4 as risks, and it doesn't start B6.

### What counts as a superuser connection

A connection to the PostgreSQL server counts if one of these is true:

| | Case | Tested with |
|---|---|---|
| 1 | Its account is a superuser. The account's rights decide, not the name `postgres` | `postgres`, and another superuser account |
| 2 | Its account can become a superuser, because it is a member of a superuser role | An ordinary account that was given the role `postgres` |
| 3 | It signed in as a superuser and now acts as another account | A superuser acting as `ppg_app` |
| 4 | Its account can't be determined | An account deleted while it was connected; a connection that never finishes signing in |

All four were noticed: `OB.who_is_a_superuser`, `OB.undetermined_connection`. The database, the program and the address make no difference. A replication connection counts too.

**What doesn't count:** PostgreSQL's own background processes, and starting the database program directly without the server. In that case the server is off, the watcher gets no answer, and PPG stops for that reason.

### How the watcher finds one

1. Four times a second it asks the server for all open connections. It gets the account, the database, the address, the start time and whether the account is or can become a superuser. It never gets the text of anybody's commands.
2. The first time it sees a superuser, it writes this into its record and withdraws its clearance.
3. The finding stays after the connection closes. Restarting the watcher doesn't remove it either.
4. PPG asks for the clearance at every request and four times a second. Without it, PPG writes the stop into its own service record, closes its connections and ends.

### When PPG may start again

| Situation | What is needed |
|---|---|
| PPG was stopped, crashed, or was ended by force | Your signed **recovery approval** |
| PPG was ended in an orderly way for planned maintenance | Your signed **maintenance approval**, after the work |
| PPG was ended in an orderly way, and the same watcher saw nothing at all since | No approval. This is an ordinary restart |
| PPG's very first start | Your signed **first-start approval** (Decision 8) |

An approval names the stop it answers, the approved state of the database, and the last line of the watcher's record. It works once. If anything happens after your review, it no longer fits.

**An important limit:** the watcher clears its findings when you approve a new state. That alone doesn't start PPG (`OB.a_clear_watcher_is_not_an_approval`).

---

# 2. Maintenance and recovery procedure

**The basic rule: PPG and a superuser are never at work at the same time.**

### 2.1 Planned maintenance

This covers migrations, password changes, new test databases, restores, and running `pg-dev.ts verify`, which signs in as `postgres`.

| | Step | Who | Proof it worked |
|---|---|---|---|
| **M0** | Sign a maintenance window: number, reason, start, end, and the fingerprint of a random code word (the "badge") | You | The watcher shows the window |
| **M1** | End PPG in an orderly way | Operator | The service record says `closed` |
| **M2** | Open the door for the superuser, if Decision 6 is approved | Operator | The watcher reports the changed rules |
| **M3** | Do the work. Every tool carries the badge | Operator | The connections are listed as expected |
| **M4** | End all superuser connections, close the door, end the window | Operator | No superuser is connected |
| **M5** | Make a proposed new state and the list of all differences from the old one | Watcher | The list |
| **M6** | Compare the list with the reason for the window, and read the server's log for that time. Then approve the new state and sign the maintenance approval | You | The approval stands in the service record |
| **M7** | Start PPG by hand | Operator | PPG checks everything again, then serves |

**TESTED** from start to end with PPG's own change window, three test databases and one change (`OB.maintenance_completed`), and again with the door (`OB.maintenance_with_the_door`).

**What the window does not do:**
- It never lets PPG run. PPG refuses to start while a window is open. If PPG was left running by mistake, the first superuser connection stops it, even with the right badge.
- The badge is not a password. A superuser can read it and copy it. It catches mistakes and strangers who don't know it, not a determined superuser.

### 2.2 Emergency maintenance

| | Step |
|---|---|
| **E1** | End PPG, or leave it stopped. Protecting data doesn't have to wait for a signature |
| **E2** | If you can be reached, sign a window and follow 2.1. This is always the better way |
| **E3** | If you can't be reached, the operator may repair the database **while PPG stays off**. Every connection then counts as unexpected |
| **E4** | Afterwards you review the watcher's record, the server's log for that time and the list of differences |
| **E5** | You sign a **recovery approval**. A maintenance approval is refused |

**TESTED:** PPG ended by force, a repair without a window, six refused starts, a refused maintenance approval, then a recovery approval (`OB.killed_ppg_does_not_come_back`, `OB.emergency_is_not_planned_maintenance`, `OB.emergency_completed`).

There is no way to bring PPG back without you. You already decided on 19 December that only you approve this during development (PO-R4-15). If you can't be reached, PPG stays off. A deputy is a question for the pilot.

### 2.3 Database administration and recovery

| Work | Superuser? | What to do |
|---|---|---|
| Daily use by PPG (`ppg_app`) | No | Nothing |
| Backup of `ppg` with `ppg_backup` | No | Nothing. A connection of this account raised no finding; a complete backup wasn't tested with Option B |
| Migration, password change, test databases, settings, `verify` | Yes | 2.1 |
| Restart of PostgreSQL | Nobody can look while it is off | Recovery approval, even inside a window (`OB.server_restart_in_a_window`) |
| PostgreSQL stops by itself or crashes | Same | PPG stops; recovery approval. A stop was tested (`OB.database_stopped`); a crash wasn't tested with Option B |
| Restore of a backup | Yes | 2.1 or 2.2, and always a recovery approval if PostgreSQL was restarted. A restore wasn't tested with Option B |
| Update of PostgreSQL | Yes, with a restart | Recovery approval. The program files change, so they are on your list of differences |

**What this costs:** every run of database tests on the same server needs PPG to be off, a window, and your approval afterwards. Today this costs nothing, because PPG doesn't use PostgreSQL yet. It starts when PPG moves to PostgreSQL.

### 2.4 Restarts

| Event | What happens | Tested |
|---|---|---|
| PPG restarts after an orderly end | Starts if the same watcher saw nothing since | `OB.ordinary_restart` |
| PPG restarts after any other end | Refused, however often it is tried | `OB.no_automatic_restart`, 10 of 10 refused |
| The watcher restarts while PPG serves | PPG stops, even if the watcher is back at once | `OB.watcher_restarted_quickly` |
| The watcher restarts while PPG is off | Recovery approval, because nobody looked for a while | `OB.watcher_restarted_while_ppg_is_off` |
| Windows restarts | Both programs end, so the rules above apply | **Not tested** with a real restart of Windows |

### 2.5 A superuser connection that nobody expected

| | While PPG serves | During maintenance |
|---|---|---|
| **1** | PPG stops and stays stopped | PPG is already off; the window no longer counts |
| **2** | Don't close the connection first if it is still open: note the account, address and time | Same |
| **3** | You review what it did: the watcher's record, the server's log, the list of differences | Same |
| **4** | If the cause isn't known, PPG stays stopped | Same |
| **5** | Recovery approval | Recovery approval; the maintenance approval is refused |

**TESTED:** `OB.superuser_stops_ppg` (3 databases), `OB.stranger_during_maintenance`, `OB.the_window_no_longer_counts`.

### 2.6 When the watcher can't tell whether a connection is authorized

It always decides against PPG. These cases were reported as unexpected (`OB.what_counts_as_a_stranger`):

- no badge, or a wrong badge;
- the right badge, but before the window begins or after it ends;
- a window that isn't signed, or is signed with another key;
- a replication connection, even with the right badge.

A connection that hasn't finished signing in gets 5 seconds, because every normal connection passes through that moment. It has no rights during that time. After 5 seconds it is reported.

---

# 3. Test evidence

**Where:** throwaway installations only, on port 55433, with made-up data. **Code:** `pg-watch.ts` (watcher), `pg-gate.ts` (stop, approval and stand-in), `pg-optionb-test.ts` (tests).

### 3.1 The seven behaviours you asked for

| You asked | Result | Tests |
|---|---|---|
| 1. A superuser connection is detected and PPG stops | **PASS.** 12 of 12 in the four complete runs, after 84 to 319 ms | `OB.superuser_stops_ppg.ppg`, `.postgres`, `.template1` |
| 2. PPG stays stopped after the connection closes | **PASS.** Checked every second for 12 seconds | `OB.stays_stopped_after_the_connection_closed` |
| 3. PPG doesn't restart automatically | **PASS.** 10 of 10 starts refused | `OB.no_automatic_restart` |
| 4. Authorized maintenance can be completed safely | **PASS** | `OB.maintenance_completed`, `OB.maintenance_with_the_door` |
| 5. PPG resumes only after the required approval | **PASS.** 11 wrong approvals refused, and signing without the passphrase fails | `OB.wrong_approvals_are_refused`, `OB.an_approval_counts_once`, `OB.resumes_after_the_approval` |
| 6. An unexpected superuser during maintenance causes the required stop | **PASS.** The window is void; only a recovery approval helps | `OB.stranger_during_maintenance`, `OB.the_window_no_longer_counts` |
| 7. Watcher failure, timeout or loss of monitoring stops PPG | **PASS**, see 3.2 | 3.2 |

### 3.2 When nobody looks

| What went wrong | PPG stopped after | Result |
|---|---|---|
| Watcher ended by force | 4.8 to 5.0 seconds | PASS |
| Watcher hangs for 8 seconds | 5.2 seconds in the final run | PASS |
| Watcher hangs for 4 seconds, then goes on | When it went on, 4.6 seconds; it reports the pause itself | PASS |
| Watcher ended and started again at once | Not timed | PASS |
| Its answer is damaged | 0.2 to 0.3 seconds | PASS |
| Somebody replaces the approved state while PPG serves | Not timed | PASS |
| PostgreSQL stopped | Not timed | PASS |
| PPG can't write the stop into its record | It ends anyway, and the next start is refused | PASS |
| PPG's own record was changed | The start is refused | PASS |

**The weakest point here:** after the watcher ends, PPG goes on for about 5 seconds.

### 3.3 All runs, including the failures

| Run | PASS | FAIL | Limits recorded | What happened |
|---|---|---|---|---|
| 1 | 1 | 2 | 0 | Two mistakes in my test script. It stopped early |
| 2 | 5 | 1 | 0 | **A defect in the watcher:** it could leave a connection open and use up its own limit. Corrected |
| 3 | 46 | 1 | 6 | I expected the watcher to list every maintenance connection. It listed one. This is a real limit, so it is now recorded as one (4.1). The run also showed that comments on accounts weren't checked, and that one of my tests was too easy. Both corrected |
| 4 | 52 | 0 | 7 | Hanging watcher, damaged answer and server restart added |
| 5 | 53 | 0 | 10 | Tests added in which a superuser tries to hold up the watcher |
| **6** | **53** | **0** | **10** | **The final code**, after the correction in 3.4 |

### 3.4 The earlier tests, repeated on the changed code

| What | Result |
|---|---|
| Earlier watcher tests with 109 databases, first repeat | 73 PASS, **2 FAIL**, 8 limits. One was a wrong file name in my test script, which ended the run early. The other was a **false alarm of the watcher**: while many databases were made, it lost Windows messages about new folders. Corrected |
| The same tests, second repeat, on the final code | **86 PASS, 0 FAIL, 13 limits** (`WATCHER_RUN_7.txt`) |
| The project's own check | **390 of 390 tests passed**, none skipped. TypeScript types aren't checked by it |
| `pg-cluster.ts` | **Not repeated**, because none of the code it uses changed for Option B. Its result from earlier today stands: 101 PASS and **2 FAIL**, both about the rights on the evidence folder (Decision 5) |

New among the 86: a replaced and an added PostgreSQL program file are noticed, and a new Windows right on a watched folder is noticed. The test that used to say "a superuser is only written down" now demands Option B. The test script works as a superuser itself, so it now runs inside a signed window. Because of that, some tests look at the list of findings instead of the overall clearance. One expectation was wrong and was changed: the one from run 3 above.

### 3.5 What is not proven

- **PPG itself.** The stand-in is not PPG. PPG's own stop is part of B6. So is signing everybody out after a recovery, as you decided in PO-R5-01; the stand-in doesn't do that.
- **Your signature.** The tests used a key made for the test. The commands with which you sign by typing your passphrase, and see the list of differences, aren't built yet.
- **Work in progress at the moment of the stop.** An open transaction should be undone. A single command that already runs may still finish and be saved (MY INFERENCE from how PostgreSQL works).
- **The development installation.** Nothing was run there.
- **A real change of the computer's clock, sleep, or a restart of Windows.** Only the calculation behind the clock check was tested.
- **Independent review.** I wrote the code, the tests and this document.

---

# 4. Detection limits and extra controls

### 4.1 What the watcher can't reliably see

| Limit | Measured | Effect |
|---|---|---|
| **Very short connections** | Open for 0 ms: 4 of 80 seen. 100 ms: 36 of 80. 250 ms: 71 of 80. 500 ms: 80 of 80. 1 second: 80 of 80 | A quick superuser command can go unnoticed |
| **Refused attempts** | 20 wrong passwords: none seen | They are only in the server's log |
| **Holding up the watcher** | A superuser locks the list of accounts for 0.5 seconds: seen 17 of 20. For 2 seconds: 20 of 20 | A superuser who knows this can hide a little longer |
| **The list of expected connections** | 1 or 2 of 6 maintenance connections listed | Your review must include the server's log |
| **Accounts, memberships and some settings made and removed between two full looks** | 0 of 10 seen for each of three kinds, with a full look about every 5 seconds | Still open, as before |
| **What a superuser read** | Not visible at all | The stop comes after the reading |
| **Another program that uses `ppg_app` and its password** | Not tested. It looks like PPG itself | Not covered by Option B |
| **Work with the server off** | The watcher sees that the server is off, not what was done | Files are compared afterwards; the data inside the tables isn't |
| **A copied badge** | Not tested | A superuser can pass as expected maintenance. PPG still stops |
| **Connections on a busy PC** | 500 ms with 4 busy connections: 20 of 20 seen | Heavier load wasn't measured |

### 4.2 Extra controls

| | Control | What it closes | Tested? | Needs your approval |
|---|---|---|---|---|
| **1** | **The closed door:** while PPG serves, the connection rules have no line for `postgres`, so a superuser can't sign in to the running server. To get in, somebody must change the rules file | Very short superuser connections | **Yes.** 20 of 20 attempts with the right password refused. Rules opened and closed for one short connection: noticed 10 of 10 | Decision 6 |
| **2** | Reading the server's log for connection lines only | Refused attempts; a second trace of short connections | No. It is close to the rejected Mitigation 3, so I didn't test it | Decision 4 |
| **3** | You read the server's log at every approval | Maintenance connections that the watcher missed | No; it is a habit, not a program | Part of 2.1 and 2.2 |
| **4** | A second person or a second place for the watcher's record and the key | A dishonest administrator | No. R4 and DP-2 stay as they are | Later, before a pilot |

I considered a program inside the database that runs at every sign-in. I don't recommend it: a superuser can switch it off. I didn't test it.

### 4.3 What Option B does not protect against

- **A PostgreSQL superuser** can do anything between signing in and being seen, can hide for a moment, and can change the watcher's own function in the database. The earlier tests show that such a change is noticed (`BL14`), but not every possible trick was tried.
- **A Windows administrator of this PC** can stop or change the watcher, the stand-in, the records and the key's public part, and can read the database files directly. **No program on this PC can solve that.** R4 stays OPEN.
- **Your passphrase** helps to show that you approved, not I. It doesn't help if somebody records what you type on this PC.

---

# 5. Updated plan and closure criteria

### 5.1 The steps

| | Step | Where | Your decision? | Done when |
|---|---|---|---|---|
| **1** | Decision 1 with Option B | Document | **Yes** | You answered |
| **2** | Option B, program files, folder rights, clock check, and faster looks at connections and rules files | Throwaway | No | **Done today**, see part 3 |
| **3** | Decisions 6, 7 and 8 | Document | **Yes** | You answered each |
| **4** | The signing command for you, a command that shows the list of differences, and a rehearsal of the whole installation and its removal | Throwaway | Decision 7 | You signed one test window yourself; `verify` passes before and after |
| **5** | Decision 5 (folder rights), and settings S-01 to S-07 and S-15 to S-24 | Windows; document | **Yes** | Answered; rights read again |
| **6** | Decision 2 and the ADR-001 addendum | Document | **Yes** | You answered |
| **7** | Install the watcher; tests K1 and K2 | Development | Covered by Decision 2 | All pass |
| **8** | Settings S-08 to S-14, and the first approved state | Development | **Yes** | You approved each |
| **9** | Tests K3 to K9, then the final approved state | Development | **Yes**, for the state | All pass |
| **10** | Decision 4 and its test | Throwaway | **Yes** | See BL-04 |
| **11** | Close each blocker | Document | **Yes** | You say "BL-0x is closed" |

Steps 4, 5 and 10 don't wait for each other.

**What changes in Decision 2:** `ppg_watch` may have 8 connections instead of 6, its function returns 9 columns instead of 6, and the watcher asks for connections four times a second. On an idle server it used 7 to 10 % of one processor core and 65 to 90 MB of memory. It gets no new right.

**Tests on development, changed or new**

| | Test | Required |
|---|---|---|
| **K4** | Make and drop a test database twice, as in test 7c, inside a signed window | No unexpected finding |
| **K7** | Stop the watcher | The stand-in stops within 6 seconds |
| **K8** | Open one planned superuser connection while the stand-in serves | It stops, stays stopped, and needs a recovery approval |
| **K9** | One complete maintenance window, M0 to M7 | Works as written; you sign it yourself |

K1, K2, K3, K5 and K6 stay as they were.

### 5.2 When each blocker can be closed

| | On the throwaway | On development | Closed when |
|---|---|---|---|
| **BL-01** Scope | Every part of the scope has a test or a written limit | None | Decision 1 is recorded, and 4.1 is attached to it |
| **BL-02** Unregistered databases | `BL02` 10 of 10 | K5 | Both passed on the final code |
| **BL-03** Excess rights | `BL03` 17 of 17, now with folder rights | K6 | Both passed, and Decision 5 is carried out |
| **BL-04** Connections | Option B tests; short and refused connections as in Decisions 4 and 6 | K8 | Superuser connections: Decision 6 is in place and K8 passed. Refused attempts: the way you choose in Decision 4 works. A named person reviews the log |
| **BL-05** 24 hidden settings | `BL05` 7 of 7; program files 2 of 2 | K1, K2 | You approved each of the 24 values, and each was read on development |
| **BL-06** Test databases | `BL06` 10 of 10 with 109 databases | K4 | Both passed together with BL-02, and you decided what K4 means for test 7c |

**Closed for good means:** the tests stay in the project and run again when their code changes. A blocker opens again only if its test fails, if new evidence shows the protection doesn't work, or if you change the scope. A new problem gets its own number.

**What closing doesn't mean:** PPG still has no stop of its own. That is BL-19 and part of B6. R1 to R4 stay OPEN.

### 5.3 What stays as it is

- **The 109 databases** are unchanged. With Option B, making a test database is superuser work, so PPG is off while tests run on the same server.
- **Test 7c stays FAIL.** K4 does the same work in another way and gets its own result.
- **DP-10 stays PROPOSED, NOT APPROVED.** This plan doesn't need it.
- **Mitigations 2 and 3 aren't used.** Please know two similarities before Decision 2. The watcher checks whether a row or a file was written again, which has the same aim as Mitigation 2. It also reads the server's log, but only to see that the old part is unchanged; it doesn't look for commands as Mitigation 3 does.

---

# 6. Decisions that need your explicit approval

Each one stands alone. A "yes" to one is not a "yes" to another.

### Now

| | Question | My recommendation | If you say no |
|---|---|---|---|
| **Decision 1** | Do you approve the words in part 1? | **Yes** | BL-01 stays open, and nothing after it can be closed |
| **Decision 6** | May the rules have no line for `postgres` while PPG serves? This changes ADR-001 §3.2c | **Yes.** It is the only tested answer to very short superuser connections | That gap stays open in BL-04 |
| **Decision 7** | Are your approvals signed with a key that only opens with your passphrase, and may I build the signing command on the throwaway? | **Yes.** Without it, a file can't show whether you or I wrote the approval | BL-08 stays open |
| **Decision 8** | May a "first start" be approved only if there is no service record at all? | **Yes** | PPG could never start the first time (BL-07) |
| **Decision 5** | May I remove the read right of `CodexSandboxUsers` on the three PPG folders? | **Yes** | BL-03 can't be closed |
| **Decision 3** | S-01 to S-07 and S-15 to S-24, each by its own number | **Yes** to each, S-15 to S-24 for development only | That setting stays open in BL-05 |

### Later

| | Question | When |
|---|---|---|
| **Decision 2** | Install the watcher on development, with the changes in 5.1? | After steps 1 to 5 |
| **Decision 3** | S-08 to S-14, each by its own number | After K1 and K2 |
| **Approved states** | The first and the final state of development | Steps 8 and 9 |
| **Decision 4** | Test reading connection lines in the server's log, on the throwaway only? | Whenever you like |
| **Records** | Write Decision 1 into `DECISION_LOG.md`, and bring the sign-in design (Issue 3) and ADR-001 in line with it | After you decide; I will show the exact words first |
| **B6** | Build the stop into PPG itself | Only when you authorize B6 |
| **Deputy** | Who approves if you can't be reached? | Before a pilot. For development you already decided: only you |

---

# 7. What was and wasn't done today

- **Changed, not committed:** `app/scripts/pg-watch.ts`, `pg-watch-test.ts`, `app/db/install/watch_role.sql` and `app/test/pg-watch.test.ts`. **New:** `app/scripts/pg-gate.ts` and `pg-optionb-test.ts`. These are test tools that refuse every installation except a throwaway one. Four more files were already changed earlier today, as the engineering report says: `pg-lifecycle.ts`, `pg-cluster.ts`, `pg-test-db.ts` and `checks.sql`.
- **Not touched:** the development installation, `app/src`, migrations, the 109 databases, `DECISION_LOG.md`, ADR-001, `oi125_step3`. No Codex, no commit, no push.
- **Left on the PC:** the stopped throwaway folders of today's runs in `C:\Users\HP\PPG_TierC`. I deleted none.
