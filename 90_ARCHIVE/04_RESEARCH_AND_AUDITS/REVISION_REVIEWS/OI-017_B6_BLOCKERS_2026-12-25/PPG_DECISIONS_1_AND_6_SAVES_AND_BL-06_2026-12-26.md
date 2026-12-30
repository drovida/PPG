# PPG: Decisions 1, 6 and 9, saves under way, and BL-06

| | |
|---|---|
| **Date** | 27 December 2026 (begun on 26 December) |
| **Written by** | Claude. No independent person has checked it |
| **Status** | Proposal. **Nothing is approved. Nothing on the development installation was changed** |
| **Belongs to** | `PPG_DECISION_1_OPTION_B_BL-01-06_PLAN_2026-12-25.md` ("the plan") and `PPG_DECISION_1_FAIL_SAFE_AND_CLOSED_DOOR_2026-12-26.md` ("the earlier report"). Both are unchanged |
| **Replaces** | The words of Decision 1 in part 1 of the plan, and "What remains: a few milliseconds" in part 2 of the earlier report |
| **B6** | BLOCKED |

**What was tested:** the watcher (`pg-watch.ts`), the new guard inside the database (`save_guard.sql`) and a small stand-in program that plays PPG's part (`pg-gate.ts`), on throwaway installations with made-up data. **PPG itself has none of this behaviour.**

## In short

1. **"Operation" and "save" now have exact meanings**, and part 2 lists all of them.
2. **You were right about the 35 ms: it was no limit.** A save that I slowed down on purpose was kept more than 2.5 seconds after PPG had stopped.
3. **A guard inside the database closes that gap, on the throwaway installation.** Once the check has written something down, no save is completed. The database fixes that order, not speed. One narrow exception is left: PostgreSQL's very last step.
4. **If the check ends or hangs, the last save ends at most one second after its last clean look.** PostgreSQL enforces that.
5. **A change isn't found in the same moment.** A superuser connection that stays is found within a fraction of a second; a very short one can stay unseen (BL-04). A new account, right or setting inside the database is found by the complete comparison, about every 5 seconds. Until then saves go on. Part 3.1 gives the limits.
6. **The false alarm with 109 databases didn't come back in 4 of 4 complete runs.** BL-06 stays OPEN, because its test on the development installation hasn't run.
7. **PPG itself can do none of this yet.** That belongs to B6, which stays BLOCKED.

---

# 1. Decision 1: the exact words

> **Decision 1. What D-056 watches, and when PPG stops (development only)**
>
> D-056 covers the whole PostgreSQL server of the development installation: every database, account, ownership, membership, right, setting, connection rule and connection. No database is ignored.
>
> 1. **Every difference stops PPG.** Any difference from the state I approved stops PPG. A change that was put back counts as a difference wherever it leaves a trace.
> 2. **No answer stops PPG.** PPG asks the check before every operation, and again before every save. Without a fresh and clean answer PPG accepts nothing, saves nothing, and stops. "Fresh" means three things. After this very question was asked, the check looked at the connections and at the server's settings files. Its answer arrived within one second. And its last complete comparison of the server is at most 15 seconds old.
> 3. **"Operation"** means everything PPG does for a person, another program or a timer that reads PPG's data, changes it or answers from it: every web request under `/api/`, every start, every command-line tool and every scheduled task, also those added later. A stopped PPG does none of this and doesn't touch the database. It may only write down why it stopped, tell whoever asks that it is stopped, and count refused sign-outs as I decided in PO-R4-03 and PO-R4-04.
> 4. **"Save"** means every COMMIT that adds, changes or deletes at least one row in PPG's tables, whatever program sent it. That includes sign-ins, failed sign-ins, sign-outs, refused requests and the deletion of expired sessions.
> 5. **The database refuses too.** PPG's own questions aren't enough. The database itself must refuse every save while the check isn't clean, when nobody checks, and when the check wasn't asked just before. This holds for every way of saving, also for one that was forgotten or is added later. Only maintenance with PPG ended may switch this off, and it must be on again before PPG starts.
> 6. **Every detected superuser connection stops PPG, whoever opened it and whatever it was for.** Planned maintenance is no exception. A connection whose account can't be determined counts as a superuser connection.
> 7. **When the last save can end.** Once the check has written down a difference or a superuser connection, no save is completed, and a save under way is undone. If the check ends or hangs, the last save ends at most one second after its last clean look at the connections. If only its complete comparison gets stuck, the last save ends at most 16 seconds after the last complete one. **One exception:** PostgreSQL can't be interrupted in its very last step, writing a save to the disk. If that step takes longer than a second, a save that had already reached it can still be completed. A running check must write this down, so that I see it when I review the stop.
> 8. **PPG stays stopped** until the event was reviewed and I signed a decision for that stop. Recording the event, the end of the connection, a clean check or a restart never lets PPG continue.
> 9. **What this decision doesn't do.** What the check can't see stays OPEN. This decision doesn't accept R1, R2, R3 or R4 as risks. It doesn't start B6. It doesn't approve Decision 6, Decision 9 (how rule 5 is built), the watcher on the development installation, a migration or a change of ADR-001.

These two tables belong to the decision. They are unchanged from the plan.

**What counts as a superuser connection**

| | A connection to the PostgreSQL server counts if one of these is true |
|---|---|
| 1 | Its account is a superuser. The account's rights decide, not the name `postgres` |
| 2 | Its account can become a superuser, because it is a member of a superuser role |
| 3 | It signed in as a superuser and now acts as another account |
| 4 | Its account can't be determined |

**When PPG may start again**

| Situation | What is needed |
|---|---|
| PPG was stopped, crashed, or was ended by force | Your signed **recovery approval** |
| PPG was ended in an orderly way for planned maintenance | Your signed **maintenance approval**, after the work |
| PPG was ended in an orderly way, and the same watcher saw nothing at all since | No approval. This is an ordinary restart |
| PPG's very first start | Your signed **first-start approval** (Decision 8) |

An approval names the stop it answers, the approved state of the database, and the last line of the watcher's record. It works once.

---

# 2. Every operation and every way of saving

Read in the source, not tested. `app/src` is unchanged since this list was made.

### 2.1 Entry points: rule 2 applies before each of them

| Entry point | Where | Today |
|---|---|---|
| Sign in | `app.ts:67` | Saves (session and audit event); a failed sign-in saves an audit event |
| Sign out | `app.ts:74` | Saves |
| Who am I | `app.ts:109` | Reads |
| List of code formats | `app.ts:113` | Reads the session only |
| List, create organizations | `app.ts:117-121` | Reads; saves |
| Set country and code format | `app.ts:123` | Saves |
| List, create units | `app.ts:130-133` | Reads; saves |
| Read one unit, correct its name | `app.ts:135-137` | Reads; saves |
| The sign-in check of every request with a session | `app.ts:182` | Reads; deletes an expired session, which is a save |
| Start of the server | `server.ts:12` | Opens the database and saves changes to its structure |
| Command-line tool `seed-dev.ts` | `scripts/seed-dev.ts:30` | Opens the database and saves users |
| Scheduled tasks | | **None exist.** Rule 3 covers them if they are added |
| Fixed pages (`/`, `/app.js`, `/style.css`) | `app.ts:54` | No data, so no operation. A stopped PPG doesn't serve them either |
| Maintenance tools (`pg-dev.ts`, `pg-test-db.ts`, `pg-cluster.ts`) | `app/scripts` | They sign in as `postgres`. Rules 6 and 8 apply: PPG must be ended |

### 2.2 Ways of saving in today's program (SQLite)

| | Ways | Where |
|---|---|---|
| **Through the shared save step** | Sign-in; sign-out; create organization; set country and format; add membership; correct unit name; create unit; one step of the start | `app.ts:168`, `:78`; `store.ts:163`, `:204`, `:257`, `:317`, `:342`; `db.ts:122` |
| **Outside it: the 8 you asked about** | 1. Sign-out when its audit event couldn't be saved (D-054) | `app.ts:94` |
| | 2. Failed sign-in | `app.ts:155` |
| | 3. Refused access to an organization | `app.ts:196` |
| | 4. Refused creation of an organization | `app.ts:212` |
| | 5. Refused change of country and format | `app.ts:253` |
| | 6. Refused access to a unit | `app.ts:323` |
| | 7. Refused change of a unit | `app.ts:338` |
| | 8. Deletion of an expired session while it is read | `auth.ts:54` |
| **Also outside, found while making this list** | Changes to the structure at the start | `db.ts:115-245` |
| | New user, new password, end all sessions of a user. Only set-up tools and tests call them | `store.ts:83`, `:89`; `auth.ts:64` |
| **Not a database save** | The failure record of a sign-out, a file. It stays allowed while PPG is stopped (PO-R4-03) | `failure-record.ts:28`, `:96` |

**Number 1 is settled by your own decision PO-R4-04.** D-054 says that a session ends even when its audit event can't be saved. But while the check has stopped PPG, D-056 comes before D-054: no sign-out runs against the database, PPG tells the user truthfully that it wasn't done, and all sessions end at the recovery (also PO-R5-01).

### 2.3 Ways of saving in PostgreSQL (approved migrations 0002 to 0005)

`ppg_app` has eight: `create_organization`, `set_organization_country_and_format`, `INSERT` into `ppg.units`, `correct_unit_name`, `request_unit_assignment`, `approve_unit_assignment`, `remove_unit_assignment` and `record_denial`. They write into seven tables, and all seven get the guard. Sign-in, sign-out, new user and the failure record **don't exist in PostgreSQL yet**. They stay OPEN in OI-017.

### 2.4 How B6 makes sure that none gets past the check

| Layer | What it does | State |
|---|---|---|
| 1. **One path in PPG** | Every request, tool and timer goes through one place that asks before it begins and again before it saves. The 8 writes above become ordinary saves there, or are done by the database functions. The server no longer opens SQLite | **To be built in B6.** `app/src/pg.ts` has the one place, but nobody uses it yet, and its author isn't settled (part 8) |
| 2. **The guard in the database** | PostgreSQL itself runs a check at the end of every save in every table that PPG may write, whatever program or command wrote. A forgotten path in PPG is refused, not saved | **Built and tested on throwaway only** (part 3) |
| 3. **A check of the guard itself** | The view `ppg_guard.unguarded_tables` names every table without the guard, and which PPG account may write it. If an account stands there, a test in B6 must fail, and PPG must refuse to start. The accounts for maintenance (`ppg_owner`, `ppg_migrator`) and the one for PostgreSQL's log of changes aren't counted | The view is built and tested. **The refusal to start isn't built** |

Layer 2 is the one that answers your question. Layers 1 and 3 depend on nobody making a mistake; layer 2 refuses the save even if somebody does.

**Reading has no such guard.** PostgreSQL offers none. If a way of **reading** were forgotten in PPG, only the end of PPG as a whole would stop it. So PPG must also ask the check several times a second when nobody uses it, and end by itself. The stand-in does that.

---

# 3. Saves already under way

COMMIT is the command with which a program asks the database to save. The danger is a COMMIT that was sent while everything was clean and ends after that has changed.

### 3.1 Your four questions

| Your question | Until now, without the guard | With the guard |
|---|---|---|
| Can a save commit after a superuser connection is **detected**? | **Yes.** A COMMIT that I slowed down to 3 seconds was kept more than 2.5 seconds after PPG had stopped | **No.** One narrow exception, see 3.4 |
| Can a save commit after the **check is lost**? | **Yes.** The same COMMIT was kept more than 2.5 seconds after PPG had stopped | For at most **one second** after the check's last clean look. PostgreSQL enforces that; it isn't a measurement |
| Can a transaction go on after **PPG was told to stop**? | **Yes**, if its COMMIT had been sent | Without a sent COMMIT: no, it is undone. With a sent COMMIT: for at most **half a second**, and it is refused if the check found something |
| **What prevents it?** | Nothing. 35 ms was only the longest time I had measured | A guard inside the database, see 3.2 |

The exception (PostgreSQL's very last step) applies to all three answers. And you were right about the 35 ms: it was no limit.

**A change isn't found in the same moment.** Between the change and the look that finds it, saves go on:

| What changes | Which look finds it | Measured | The last save ends at the latest |
|---|---|---|---|
| A superuser connects and stays | The quick look, several times a second and for every question | Last save at most 49 ms after the sign-in (`IN_FLIGHT_RUN_8` to `10`, `FAILSAFE_RUN_8` and `9`) | **One second** after the last clean quick look |
| The settings files or the connection rules | The quick look | Last save at most 16 ms after the change (`DOOR_RUN_4` and `5`) | **One second** after the last clean quick look |
| Everything else: an account, a right, a setting inside the database, a table, a program file | The complete comparison, about every 5 seconds | Found after 3.4 to 6.2 seconds (`IN_FLIGHT_RUN_8` and `10`) | **16 seconds** after the last complete comparison |

"At the latest" holds even if the check hangs or ends. It doesn't hold for what the check can't see at all, such as a superuser who has left before the next quick look.

### 3.2 How the guard works

1. PostgreSQL runs the guard by itself at the end of every save, whatever program sent it.
2. The guard refuses the save unless PPG says that it asked the check during the last half second, **and** the check itself is clean. For that, the check must have looked at the connections during the last half second, and its last complete comparison must be at most 15 seconds old.
3. While the check looks, no save can end. The saves wait. If the look finds something, all that waited are refused. **So the order is fixed by the database and doesn't depend on speed.**
4. From the start of the guard a save has half a second. Then PostgreSQL ends and undoes it. The program can't change that limit.
5. The sign "clean" disappears by itself when the check ends. When the check hangs, the sign grows too old.

Points 2 and 4 together give the one second: half a second since the last look, and half a second for the save. With the 15 seconds of the complete comparison they give the 16 seconds.

### 3.3 What was tested

From `IN_FLIGHT_RUN_10`; the last row is from `FAILSAFE_RUN_9`. Both ran on the final code.

| Test | Result |
|---|---|
| A COMMIT that takes 3 seconds is under way. Then a superuser signs in, the check is ended by force, or PPG is ended by force. 5 times each | 0 of 15 saved |
| COMMITs that take 0.7 seconds, and COMMITs that take 0.2 seconds. 5 each | 0 of 5 saved; 5 of 5 saved |
| PPG is ended by force while a COMMIT of 0.4 seconds is under way and everything is clean | Saved, 135 ms after PPG's end. This is the half second in the third row of 3.1 |
| A superuser signs in while 8 people save without a pause, 10 times | The last save ended 1.2 to 22.2 ms **before** the look that found the superuser. None ended after it |
| The same, and the check is ended by force 0 to 55 ms later, 12 times | 10 times it had written down the superuser, and the last save ended before that look. 2 times it hadn't, and the last save ended at most 10 ms after the sign-in |
| The check is ended by force while 8 people save, 10 times | Each time the last save ended before the check's end |
| The check hangs, and a program only claims that it asked, 35 tries | 7 saved, the last one begun 416 ms after the check began to hang. All later ones were refused |
| The same with 6 saves whose COMMIT takes 0.4 seconds | 5 saved. The last one ended **860 ms** after the check began to hang. The limit is 1,000 ms |
| The complete comparison comes only every 20 seconds, and a program only claims that it asked, 55 tries | 45 saved, the last one begun 14.9 seconds after the last comparison. All later ones were refused, and PPG stopped |
| 22 other ways of saving with PPG's own account | All refused, no row kept |
| All eight ways of saving in the approved migrations | Each refused without asking, and saved after asking |
| 8 people save for 60 seconds without a pause | 4,558 saved, 15 refused although everything was clean. PPG went on |

### 3.4 What the guard can't do

1. **PostgreSQL's very last step.** After the guard, PostgreSQL writes the save to the disk. Nothing can interrupt that. It normally takes milliseconds. I held it up on purpose: that save was completed 57 ms after the superuser had been reported. The check wrote down that it couldn't hold up the saves, PPG stopped, and no approval is possible while it lasts. This is the exception in rule 7. How long a faulty disk could hold up this step isn't known.
2. **The moment before the detection.** See the table in 3.1. The measured times are exact to about 20 ms. A superuser who has left before the next quick look isn't found at all. Only Decision 6 helps there.
3. **Who can switch it off:** a superuser and the owner of the tables. The check reports it afterwards.
4. **Maintenance that changes rows** is refused as well. The guard must be switched off for it and on again before PPG starts. Both are tested, and the check reports the switch. This also concerns the end of all sessions in a recovery (PO-R5-01), if an operator does it by hand.
5. **Large saves.** The half second counts for all rows of a save together. 1,000 rows went through in 3 of 4 runs and were refused in one, when the PC was slower. 4,000 rows were refused every time. The present ways of saving write only a few rows each. A later bulk import would have to save in small parts.
6. **What is no row in one of PPG's tables.** PPG's own account can change its own password, its own settings and its own default rights without the guard. The complete comparison found all three, and PPG stopped.
7. **What a program says about itself.** The guard can't see whether a program really asked, or whether you signed an approval. Nor can it tell PPG from another program that uses PPG's password. That's why it also needs the check's own state. That PPG stays stopped is the work of PPG's own start, not of the database.
8. **Refused good saves.** Under heavy use a few saves are refused although everything is clean, because half a second is over: 15 of 4,573 in `FAILSAFE_RUN_9`, 8 of 4,300 in `FAILSAFE_RUN_8`. The program is told, so nothing is lost silently, but it must try again or tell the person.
9. **It touches earlier decisions.** ADR-001 §5.1 and D-087 adopt no automatic ending of running work, and a program can change the time limits of D-103. The guard's half second ends a save, and no program can change it. So it needs its own approval.

### 3.5 Decision 9 (new), separately

> **Decision 9. The guard in the database (development only)**
>
> 1. B6 builds rule 5 of Decision 1 with a guard inside PostgreSQL. PostgreSQL runs it at the end of every save in every table that PPG may write.
> 2. If finishing a save takes longer than half a second, the guard ends and undoes that save automatically. This is an exception to ADR-001 §5.1 and D-087, for the end of a save only. Nothing else in them changes, and D-103 stays as it is.
> 3. PPG refuses to start while a table that it may write has no guard.
> 4. The guard comes as a migration of its own, with an addendum to ADR-001. I approve each of them by itself, the migration by its exact SHA-256.
> 5. This decision changes nothing on the development installation and doesn't start B6.

**How it depends on Decision 1:** Decision 1 says what must be reached, Decision 9 says how. I know of no other way to meet rules 5 and 7. If you refuse Decision 9, Decision 1 needs other words there.

**The half second is my proposal.** With a longer time fewer good saves are refused, but the last save can end later.

---

# 4. Decision 6, separately

> **Decision 6. The closed door (development only)**
>
> 1. While PPG may serve, PostgreSQL's connection rules hold no line that lets a superuser, or an account that can become one, sign in.
> 2. The check isn't clean while such a line exists, or while the running server doesn't refuse such an account.
> 3. The door is opened only while PPG is ended: in a maintenance window I signed, or in an emergency. It is closed again before PPG starts.
> 4. The two `postgres` lines in section 4 of ADR-001 §3.2c then apply to maintenance only. This needs an addendum to ADR-001 that I approve by itself. Until then ADR-001 stays as it is.
> 5. This decision doesn't replace Decision 1. A superuser connection that is detected in spite of the closed door still stops PPG.
> 6. Whoever may change the server's files, or controls this Windows account, can open the door. R4 stays OPEN.

### What it changes in ADR-001

| Place | Today | With Decision 6 |
|---|---|---|
| §3.2c, section 4 of the rules file | Two lines let `postgres` sign in from this PC, always | Two forms of the file: with the lines for maintenance, without them while PPG serves |
| §3.2c, all other lines | | Unchanged. The two lines for the watcher's account belong to Decision 2, not to this one |
| Test T3a, which compares the file with §3.2c | Passes with all 14 rules | Runs in maintenance only. It signs in as `postgres` |
| `pg-dev.ts` (`setup`, `verify`, change windows) and the test databases | Work at any time | Need PPG ended and the door open |

### How the two decisions depend on each other

| | |
|---|---|
| **Decision 1 without Decision 6** | Works by itself. PPG stops at every superuser connection that is **detected**. Short ones can stay unseen. In the last two runs, 1 of 40 was seen when it was open for 0 ms, 16 of 40 for 100 ms, 35 of 40 for 250 ms, and 40 of 40 for 500 ms. While the server was busy, 1 of 40 was missed even at 500 ms. That part of BL-04 stays OPEN |
| **Decision 6 without Decision 1** | Has little value. The rules would keep superusers out, but nothing would stop PPG when somebody opens the door |
| **Order** | Decision 1 first. Decision 6 can follow at any time, or be refused |
| **Approval** | Approving one doesn't approve the other. Decision 6 also needs its own ADR addendum |

---

# 5. BL-06: the helper program

### 5.1 Was this test allowed?

On 19 December you wrote "Do not run a third experiment." That stands in your review of the second experiment, which was about Mitigation 2 (change counters) and Mitigation 3 (the server's log). The helper uses neither. It listens for the names of folders, on throwaway installations only. So I took your condition as met. If you meant that sentence more broadly, please tell me.

### 5.2 The cause of the false alarm

Every PostgreSQL database has its own folder on the disk. The watcher listens to Windows, so that it also notices a folder that comes and goes between two looks. The listener that is built into Node.js asks Windows for every kind of message. That is a flood. When too many come at once, Windows drops some and says so, and the watcher rightly raised an alarm.

I measured both listeners side by side, with 30 folders like those of a database being made and dropped (`HELPER_MEASUREMENT_2026-12-27`). The old one got 5,487 messages and lost some 10 times. The helper got 60, two for each folder, and lost none.

### 5.3 The helper, and why it hides nothing

It is a small program in Windows PowerShell, which the watcher starts and ends. It asks for one kind of message only: a name that appears, disappears or changes. It sends a sign of life every second and ends together with the watcher. It has no right in the database and changes nothing in Windows. **No alarm was switched off.** Only the flood that caused the losses is gone.

| What could go wrong | What happens | Status |
|---|---|---|
| Windows drops messages all the same | Alarm. It stays until you approve a new state | Proven by a test: `BL06.a_dropped_message_is_an_alarm` |
| The helper ends or is ended | Alarm | Proven by a test: `BL06.the_helper_is_ended` |
| The helper runs but is silent for 15 seconds | Alarm | Code inspection only |
| A database that nobody registered is made and dropped beside the 109 | Alarm | Proven by a test: `BL06.made_and_dropped_beside_109` |
| The same in the middle of 6 registered ones | Alarm | Proven by a test: `BL06.made_and_dropped_among_new_ones` |
| Rights, members or settings really change while test databases are made | Alarm | Proven by a test, 4 kinds: `BL06.real_change_while_a_test_database_is_made` |

The watcher doesn't depend on the listener alone. In every full look, about every 5 seconds, it also compares all databases with the approved state.

### 5.4 The complete scenario with 109 databases, repeated

| Run | PASS | FAIL | The BL06 tests |
|---|---|---|---|
| `WATCHER_RUN_8`, old listener, 26 December | 84 | **2** | 8 of 10 |
| `WATCHER_RUN_9`, with the helper, 26 December | 90 | 0 | 14 of 14 |
| `WATCHER_RUN_10`, with the helper, 27 December | 90 | 0 | 14 of 14 |
| `WATCHER_RUN_11`, with the helper, 27 December | 90 | 0 | 14 of 14 |
| **`WATCHER_RUN_12`**, final code, 27 December | 90 | 0 | 14 of 14 |

The 14 are the 10 earlier ones, unchanged, and 4 new ones.

### 5.5 BL-06 stays OPEN

| Criterion in part 5.2 of the plan | State |
|---|---|
| All BL06 tests pass with 109 databases on the throwaway | **Met in 4 of 4 runs.** The alarm came and went before, so a few clean runs make the repair credible. They don't prove that Windows never drops a message again. If it does, the result is a false alarm, not a missed change |
| K4 on the development installation | **Not run.** You haven't allowed it |
| BL-02 passes as well: its 10 tests on the throwaway, and K5 on the development installation | Throwaway: 10 of 10. K5: **not run** |
| You decide what K4 means for test 7c | **Open** |

These criteria are my proposal. I found no record that you approved them. Test 7c stays FAIL, DP-10 stays PROPOSED, NOT APPROVED, and the 109-database arrangement is unchanged.

---

# 6. What is proven and what isn't

"Proven" always means: for the stand-in program, on a throwaway installation.

| Security claim | Status |
|---|---|
| After the check has found a superuser, no save commits. Exception: PostgreSQL's last step | **Proven by a test.** The order comes from the database, not from speed |
| If the check ends or hangs, the last save ends at most one second after its last clean look | **Proven by a test.** Saves that take 0.4 seconds each were sent while it hung; the last one ended 860 ms after it began to hang |
| If only the complete comparison gets stuck, the last save ends at most 16 seconds after the last one | **Proven by a test** for a comparison that came 5 seconds too late. That a stuck one acts the same is **code inspection** |
| Work without a sent COMMIT is undone when PPG stops | **Proven by a test**, 10 of 10 |
| The other ways of saving that I tried with PPG's own account are refused | **Proven by a test**, for these ways only |
| All eight ways of saving in the approved migrations are refused if nobody asked | **Proven by a test** |
| Every table that PPG may write has the guard | **Proven by a test**, on the throwaway |
| A dropped Windows message still raises an alarm | **Proven by a test** |
| The helper ends the false alarms | **Proven by a test**, 4 of 4 runs. That Windows never drops a message again is an **assumption** |
| The lists in part 2 are complete | **Code inspection only** |
| In PPG the two questions fit into one place, and the 8 writes can go through it | **Code inspection only** |
| PostgreSQL's last step can't be interrupted | **Proven by a test** with an artificial delay. A slow or faulty disk is **not yet tested** |
| **PPG itself asks, refuses and stops** | **Not yet tested. PPG can't do it** |
| PPG refuses to start while a table has no guard | **Not yet tested.** It isn't built |
| A stopped PPG still answers "stopped" and counts refused sign-outs (PO-R4-03, PO-R4-04) | **Not yet tested.** The stand-in ends its whole process instead |
| The development installation | **Not yet tested.** Nothing was run there |
| A restart of Windows, a change of the PC's clock, a crash of PostgreSQL, a restore | **Not yet tested** |
| More than 8 people at once, or more than 60 seconds of heavy use | **Not yet tested** |
| Nobody who controls this Windows account is hostile | **Assumption.** Nothing here protects against it (R4) |
| An approval really comes from you | **Assumption** until Decision 7. The tests used a made-up key |
| Review by an independent person | **Not done** |

---

# 7. All runs for this request

| Evidence file | PASS | FAIL | Recorded | What happened |
|---|---|---|---|---|
| `IN_FLIGHT_RUN_1` | 11 | 1 | 4 | My test compared the clocks of two programs. The watcher now also writes down PostgreSQL's own time |
| `IN_FLIGHT_RUN_2` | 12 | 0 | 4 | First version of the guard. **Afterwards I found three ways around it** and closed them: bringing the check forward, lifting its time limit, and saving a large object instead of a row |
| `IN_FLIGHT_RUN_3_STOPPED` | 4 | 0 | 3 | I stopped it, because it still tested the old guard |
| `IN_FLIGHT_RUN_4` | 12 | 1 | 4 | Two mistakes in a new test of mine |
| `IN_FLIGHT_RUN_5_PC_SLEPT` | 6 | 1 | 4 | The PC went to sleep in the middle. It doesn't count |
| `IN_FLIGHT_RUN_6` | 13 | 0 | 4 | First complete run after these corrections |
| `FAILSAFE_RUN_6_FROZE` | 3 | 0 | 0 | The test stopped moving. It doesn't count, see below |
| `WATCHER_RUN_9` | 90 | 0 | 13 | 109 databases, with the helper |
| `IN_FLIGHT_RUN_7` | 15 | 0 | 6 | After change A |
| `IN_FLIGHT_RUN_8` | 16 | 0 | 8 | The same code, with three more cases |
| `FAILSAFE_RUN_7`, `FAILSAFE_RUN_8` | 7, 7 | 0, 0 | 1, 1 | The same code. Run 8 also counts refused saves |
| `DOOR_RUN_4` | 24 | 0 | 2 | The same code |
| `OPTION_B_RUN_8` | 53 | 0 | 10 | The same code |
| `WATCHER_RUN_10`, `WATCHER_RUN_11` | 90, 90 | 0, 0 | 13, 13 | The same code, 109 databases |
| `IN_FLIGHT_RUN_9` | 17 | 1 | 7 | Final code, after change B. The failure was a mistake in my test, see below |
| **`IN_FLIGHT_RUN_10`** | 18 | 0 | 8 | **Final code**, with the corrected test |
| **`FAILSAFE_RUN_9`** | 7 | 0 | 1 | **Final code** |
| **`DOOR_RUN_5`** | 24 | 0 | 2 | **Final code** |
| **`OPTION_B_RUN_9`** | 53 | 0 | 10 | **Final code** |
| **`WATCHER_RUN_12`** | 90 | 0 | 13 | **Final code**, 109 databases |
| `EXISTING_SUITE_2026-12-27` | 399 | 0 | | The project's own check. It doesn't check TypeScript types |

**The frozen run.** In the test of a hanging watcher, my test ran that watcher as a second thread of its own process. On Windows, two threads that start programs at the same moment can block each other. A separate measurement showed this effect (`THREAD_MEASUREMENT_2026-12-27`): with a second thread, one of 5 short programs had to wait 6 seconds for a long one; with one thread, none of 180 did. That it also caused the freeze is **my inference**. The hanging watcher is now a process of its own, and the complete run passed. The real watcher has one thread only. If one of its looks never ended, PPG would stop, and since change B the database refuses as well.

**The failure in `IN_FLIGHT_RUN_9`.** My test let a superuser count some rows and then ended the stand-in by force. This time the superuser was so quick that the check didn't see them, so the stand-in was still running. It then rightly refused an approval until its forced end was on record. I corrected the order in the test, not what it expects. It is also one more example of a short superuser connection that stays unseen.

**Two gaps that I found myself on 27 December.** Both let a program save that only claimed to have asked. PPG itself would have stopped in both cases.

- **Change A:** while the watcher hung, its sign "clean" stayed. Now the sign carries the time of the look and grows too old after half a second.
- **Change B:** when only the complete comparison got stuck, the watcher still counted as clean. Now it isn't clean any more after 15 seconds.

---

# 8. Commit `ee97471`: where it comes from

Left untouched. This is what the records show, not an authorization.

| | |
|---|---|
| **What** | Adds three files: `app/src/pg.ts`, `app/scripts/pg-pool-test.ts`, `app/test/pg-one-path.test.ts`. Changes nothing else |
| **When, by whom** | 25 December 2026, 16:45 here. Author "Claude". It isn't signed. On GitHub and on this PC, only on `feature/01-postgresql-move` |
| **Made in** | One of your account's cloud sessions, not this one |
| **What that session's log shows** | A message "You may begin B6 Task 1 only…" and later "Approved: Commit and push only the three new Task 1 files…". It also says that Task 1 "remains pending Windows PostgreSQL 18 testing and Product Owner acceptance" |
| **What it can't show** | Who typed these messages |
| **What is missing** | `DECISION_LOG.md` has no entry that authorizes B6 or this task. Its test T20 ran on Linux only, not on this Windows PC |

---

# 9. What needs your decision

Each one stands alone. A "yes" to one is not a "yes" to another.

| | Question | My recommendation | When |
|---|---|---|---|
| **Decision 1** | Do you approve the words in part 1? | **Yes** | Now |
| **Decision 6** | Do you approve the words in part 4? They change ADR-001 | **Yes**, by itself | Any time after Decision 1 |
| **Decision 9** (new) | Do you approve the words in 3.5? The guard ends a save automatically after half a second | **Yes** | After Decision 1, before B6 |
| **BL-06** | Are the criteria in part 5.5 yours too, and what does K4 mean for test 7c? | Yes to the criteria. K4 gets its own result, and 7c stays FAIL | Before K4 |
| **Commit `ee97471`** | Did you give the two instructions that its session shows? | Only you can answer that | When you like |
| **Decision 2** (later) | It changes a little: the watcher's account may have 13 connections instead of 8, the watcher starts the helper program, and it used up to 13 % of one processor core instead of 10 % | | Together with Decision 2 |

**If you approve Decision 1:** I show you the exact entry for `DECISION_LOG.md` first and write it only when you agree. After that you can close BL-01, with table 4.1 of the plan attached. Nothing on the development installation changes, and B6 stays BLOCKED.

### What stays as it is

The 109 databases, test 7c (FAIL), DP-10 (PROPOSED, NOT APPROVED), and Mitigations 2 and 3 (not approved, not used). `app/src`, the migrations, `DECISION_LOG.md`, ADR-001, the development installation and `oi125_step3` were not touched. No Codex, no commit, no push. The stopped throwaway folders are still in `C:\Users\HP\PPG_TierC`.

**Fingerprints of the final code (SHA-256, first 16 characters):** `pg-watch.ts` 2ED5E0DAA1C90AC6, `pg-gate.ts` EF2C6A0F3E70225B, `save_guard.sql` 318E213401659747, `watch_role.sql` 426E1B55F13F88F1, `pg-inflight-test.ts` FD26F88B55C7A327, `pg-failsafe-test.ts` 07243758C5732274, `pg-optionb-test.ts` 98A65EDB3272A2CC, `pg-watch-test.ts` 0D6E3DFCEE37C97E. After the runs I corrected one comment in `save_guard.sql`; its code is the same.
