# PPG: Decision 1, the complete document for your decision

| | |
|---|---|
| **Date** | 27 December 2026 |
| **Written by** | Claude. No independent person has checked it |
| **Status** | Proposal. **Nothing is approved. Nothing on the development installation was changed** |
| **Replaces** | The words of Decision 1 and Decision 9 in `PPG_DECISIONS_1_AND_6_SAVES_AND_BL-06_2026-12-26.md` ("the report of 26 December"). That file itself is unchanged |
| **Unchanged** | B6 BLOCKED. BL-06 OPEN. Test 7c FAIL. DP-10 PROPOSED, NOT APPROVED. D-056 OPEN |

**What was tested:** the watcher, the guard inside the database, and a small stand-in that plays PPG's part. All on throwaway installations with made-up data. **PPG itself has none of this behaviour yet.**

| Word | Meaning |
|---|---|
| **The check** | The watcher, a separate program beside PPG |
| **Quick look** | Several times a second, and anew for every question of PPG. It sees who is connected, and **that** something was written |
| **Complete comparison** | Every few seconds. It says **what** was written, and reads everything else |
| **The guard** | A small check inside PostgreSQL. PostgreSQL runs it at the end of every save |
| **The last step** | PostgreSQL writes the save to the disk. From there on nothing can undo it |
| **Enforced** | PostgreSQL itself allows no more |
| **Measured** | What happened in a test on this PC. **Never a limit** |

## In short

| Your point | Answer |
|---|---|
| **1. The time limits** | Two are left instead of five: **1 second** after the last clean quick look, and **15 seconds** after the last complete comparison. Both count until a save enters PostgreSQL's last step |
| **2. Saves under way, slow disk** | **Yes, a save can become permanent after the detection and after PPG's stop.** Several can at once, and there is no time limit for it. In the test it happened to 18 of 18 saves, about two seconds later. The watcher lists them, unless it is gone at that very moment (3.4), and PPG can't come back before they are over |
| **3. The guard's weakness** | The guard can't protect itself. I tried 13 kinds of damage and bypass. The watcher noticed 12, and nothing more was saved after them. **The 13th it sees only by luck: an account that is made and removed at once** |
| **4. A stopped PPG** | It writes to **no** table. The reason of the stop and the refused sign-outs go into two files outside the database |
| **5. Coverage** | **Nothing in today's PPG is covered.** Part 6 lists every entry point, save, read and start step, and what B6 has to do for each. Scheduled tasks: none exist |
| **6. Dependencies** | Four decisions, each with its own words. Decision 1 can be approved as a rule before anything is built |
| **7. BL-06** | OPEN. With the helper, 6 of 6 runs with 109 databases had no false alarm. K4 and K5 on the development installation have **not** been run |

**What these tests found wrong in my own proposal, now corrected**

1. **The guard didn't know whether PPG serves.** After a crash of PPG, another program with PPG's password could have saved. Now the database refuses that, too (4.4).
2. **PPG's own second had no effect**, because another time limit was already running (4.4).
3. **Accounts, rights and settings were found only every 5 seconds.** Now the next quick look sees that something was written.
4. **A comparison that got stuck was counted from its end, not from its beginning.** That is where the 16 seconds came from.
5. **My report of 26 December was incomplete in two places** about BL-06: it named one of the two runs with the false alarm, and it left out your seven conditions (part 8).

---

# 1. Decision 1: the exact words

> **Decision 1. What D-056 watches, and when PPG stops (development only)**
>
> D-056 covers the whole PostgreSQL server of the development installation: every database, account, ownership, membership, right, setting, connection rule and connection. No database is ignored. A separate program, **the check**, compares all of it with the state I approved. PPG's own database, `postgres` and `template1` are also compared from the inside. The registered test databases, their template and `template0` are compared from the outside only: that they are the expected ones, who owns them, who may use them, and their settings.
>
> 1. **Every difference stops PPG.** Any difference from the state I approved stops PPG. A change that was put back counts as a difference wherever it leaves a trace.
> 2. **No answer stops PPG.** PPG asks the check before every operation, before every save, and before it gives out anything it read. Without a fresh and clean answer PPG accepts nothing, saves nothing, and stops. "Fresh" means: after this very question was asked, the check made a **quick look**. It saw who is connected, whether the server's settings files are as approved, and whether anything was written in the lists of accounts, rights, settings and databases or in the structure of PPG's database. What was written isn't clean until a **complete comparison** of the server has judged it.
> 3. **"Operation"** means everything PPG does for a person, another program or a timer that reads PPG's data, changes it or answers from it: every web request under `/api/`, every start, every command-line tool and every scheduled task, also those added later.
> 4. **"Save"** means every COMMIT that adds, changes or deletes at least one row in PPG's tables, whatever program sent it. That includes sign-ins, failed sign-ins, sign-outs, refused requests and the deletion of expired sessions.
> 5. **The database refuses too.** PPG's own questions aren't enough. The database itself must refuse every save while the check isn't clean, while nobody checks, while PPG doesn't serve, and when the check wasn't asked just before. Rule 7 says from which moment. This holds for every way of saving, also for one that was forgotten or is added later. This guard can't protect itself against a superuser or the owner of a table. So a guard that is missing, changed, switched off or can be bypassed counts as a difference: PPG stops, and it doesn't start while that is so. Only an operator may switch the guard off, only while PPG doesn't serve, and it must be on again before PPG starts.
> 6. **Every detected superuser connection stops PPG, whoever opened it and whatever it was for.** Planned maintenance is no exception. A connection whose account can't be determined counts as a superuser connection.
> 7. **Two time limits.** A save can be undone until it enters PostgreSQL's **last step**, which writes it to the disk. The database must let no save enter that step
>    - after the check has found something, or has seen that PPG doesn't serve,
>    - later than **1 second** after the beginning of the last clean quick look, or
>    - later than **15 seconds** after the beginning of the last complete comparison.
>
>    PostgreSQL enforces these limits with its own timer. They aren't absolute: a save can enter later if, at that very moment, Windows holds up PostgreSQL itself, the PC sleeps, its clock is changed, or somebody exchanges the guard. **For the last step itself there is no time limit.** Nothing can interrupt it, and several saves can be in it at once. If the disk is slow, such saves can become permanent after PPG has stopped. The check must list each one it sees by its number, so that I review it with the stop. A measured time is never a limit.
> 8. **A stopped PPG has no connection to the database.** It reads no table and writes no table. It may write only into its own files: why it stopped, and the refused sign-outs as I decided in PO-R4-03 and PO-R4-04. It may tell whoever asks that it is stopped. In a recovery all sessions are deleted (PO-R4-04, PO-R5-01). The operator does that, never PPG.
> 9. **PPG stays stopped** until the event was reviewed and I signed a decision for that stop. Recording the event, the end of the connection, a clean check or a restart never lets PPG continue. No approval is possible while a save from before the stop isn't over.
> 10. **What this decision doesn't do.** What the check can't see stays OPEN. This decision doesn't accept R1, R2, R3, R4 or the late saves of rule 7 as risks. It doesn't start B6. It doesn't approve Decision 6, Decision 7 or Decision 9, the watcher on the development installation, a migration or a change of ADR-001.

**What counts as a superuser connection** (part of the decision, unchanged)

| | A connection to the PostgreSQL server counts if one of these is true |
|---|---|
| 1 | Its account is a superuser. The account's rights decide, not the name `postgres` |
| 2 | Its account can become a superuser, because it is a member of a superuser role |
| 3 | It signed in as a superuser and now acts as another account |
| 4 | Its account can't be determined |

**When PPG may start again** (part of the decision, unchanged)

| Situation | What is needed |
|---|---|
| PPG was stopped, crashed, or was ended by force | Your signed **recovery approval** |
| PPG was ended in an orderly way for planned maintenance | Your signed **maintenance approval**, after the work |
| PPG was ended in an orderly way, and the same watcher saw nothing at all since | No approval. This is an ordinary restart |
| PPG's very first start | Your signed **first-start approval** (Decision 8) |

An approval names the stop it answers, the approved state of the database, and the last line of the watcher's record. It works once.

### What changed in these words since 26 December

| Was | Now | Why |
|---|---|---|
| Nothing about the inside of the databases | It says which ones are also compared from the inside | The inside of the test databases was never compared. My engineering report of 25 December says so, but the decision itself didn't |
| "Fresh" had three conditions with three numbers | One condition: a quick look that began after the question | The other numbers belong to how it is built (Decision 9) |
| The quick look saw connections and settings files | It also sees that an account, a right, a database, a table or the guard was written | Until now only the complete comparison found these |
| "The last save **ends** at most one second after" | "No save **enters PostgreSQL's last step** later than" | "Ends" was wrong. Nobody can promise when the last step ends |
| 15 seconds in one rule, 16 seconds in another | 15 seconds, counted from the beginning of the comparison | One limit, one meaning (2.2) |
| "**One exception**": a save in the last step | Several saves can be in it at once, without a time limit | Shown by a test (part 3) |
| The database refuses while the check isn't clean | Also while PPG doesn't serve | A stopped PPG with a clean check was a gap (4.4) |
| Nothing about the guard's own weakness | A damaged guard counts as a difference | Part 4 |
| A stopped PPG "may write down" and "count", without saying where | Only into its own files, never into a table | The contradiction between rules 3 and 5 is gone (part 5) |

---

# 2. The timing and stop-state model

### 2.1 There are two limits, not five

| Limit | Counted | What it means | Who enforces it |
|---|---|---|---|
| **1 second** | from the beginning of the last clean **quick look** | No save enters PostgreSQL's last step later than this | PostgreSQL, with the guard |
| **15 seconds** | from the beginning of the last **complete comparison** | The same, if only the comparison gets stuck | The check stops being clean after 14 seconds. Then the 1 second above runs |

```text
L = beginning of the last clean quick look

L                      L + 0.5 s                  L + 1 s
|                          |                          |
|  a save may still rely   |  a save that did so must |  no save enters the
|  on this look            |  enter the last step     |  last step any more
```

Neither limit says when the last step **ends** (part 3). And when the check **finds** something, no time counts at all, only the order: while a look is under way, no save can enter the last step, and if the look isn't clean, none can afterwards either.

### 2.2 What became of the numbers you listed

| Number | What it is now |
|---|---|
| A fresh answer within **1 second** | Not a limit for saves. It is PPG's patience: if no answer comes for one second, PPG stops. Belongs to Decision 9 |
| The comparison may be up to **15 seconds** old | Changed. It was counted from the end of the comparison, and one more second came on top. Now the check stops being clean **14 seconds** after the **beginning** of the last comparison |
| A save ends within **1 second** after the last clean check | Kept, and worded correctly: it **enters the last step** within that second |
| **16 seconds** if the comparison gets stuck | Gone. 14 + 1 = **15** |
| The guard checks freshness within **half a second** | Not a limit of its own. It is how the 1 second is made: a save may rely on a look for half a second, and has another half second to enter the last step. 0.5 + 0.5 = **1** |

Two more numbers are only a pace, not a limit: a quick look about every quarter of a second, and a new comparison five seconds after the last one ended.

**Why the sum can't grow.** A save with many rows restarts its half second with every row. But it can't get a newer look: as long as a save is past the guard, the check can't begin one. So the sum stays at one second.

### 2.3 The exact points

- **PPG stops accepting operations** when it reads the first answer that isn't clean or whose complete comparison is older than 14 seconds, or when its line to the check is cut. If no answer comes at all, nothing is served from the unanswered question on, because every operation waits for its own answer. PPG writes the reason into its own file and ends, in the last case one second after the question. What was begun is undone.
- **PostgreSQL refuses further saves** from the moment the look **begins** that finds the event. The check then holds a lock that every save needs. Saves that are already past the guard are finished first; the look waits for them, for at most one second.

### 2.4 The timelines

**L** = beginning of the last clean quick look. **N** = beginning of the next one. It comes with PPG's next question, about a quarter of a second later at most. That is a pace, not a limit.

**Timeline A: the check finds something** (a superuser, a new database or account, a changed right or setting, a damaged guard)

| Moment | What happens |
|---|---|
| The event | PPG serves and saves as before, until N |
| **N** | **PostgreSQL lets no save enter the last step any more.** Those that are past the guard are finished first |
| The look has read everything | The event is written into the record, before anybody gets an answer |
| The answer reaches PPG | **PPG serves nothing more.** It writes down why, and ends |
| From then on | Every save is refused until you have approved |

**Timeline B: no answer comes any more** (the watcher hangs or has ended, or the guard doesn't answer)

| Moment | What happens |
|---|---|
| **L** | The last clean quick look. PPG serves and saves |
| The watcher hangs or ends | **PPG serves nothing more**, because every operation waits for its own answer |
| **L + 0.5 s** | **The guard lets no new save through** |
| **L + 1 s** | **No save can enter the last step any more** |
| 1 second after PPG's unanswered question, or at once if the line is cut | PPG writes down why, and ends |

**Timeline C: only the complete comparison gets stuck**, counted from the beginning of the last one

| Moment | What happens |
|---|---|
| Up to 14 s | PPG serves and saves, because the quick looks go on |
| After 14 s | The next quick look isn't clean any more, and PPG itself refuses an answer whose comparison is older. Whichever comes first, it goes on as in timeline A |
| **15 s** | **No save can enter the last step any more**, even if the quick looks end at that very moment, too |

**Event by event.** The measured times count from the moment at which my test heard that the event had happened; minus means before it. PPG can notice an event a little earlier than my test, so its stop can have a minus, too. The times come from `FAILSAFE_RUN_10` and `GUARD_DAMAGE_RUN_6`.

| Event, and its timeline | PPG accepts nothing more from | PostgreSQL lets no save enter the last step from | Enforced, at the latest | Measured: last save entered / PPG stopped |
|---|---|---|---|---|
| **A superuser connects** (A) | the answer to N | N | L + 1 s | −36 to 23 ms / 66 to 87 ms, 10 times |
| **A new database is created** (A) | the answer to N | N | L + 1 s | −60 ms / 12 ms |
| **A new account is created** (A) | the answer to N | N | L + 1 s | 55 ms / 135 ms |
| **A right changes** (A) | the answer to N | N | L + 1 s | 39 ms / 92 ms |
| **A setting changes** for every account (A) | the answer to N | N | L + 1 s | 26 ms / 64 ms |
| **A setting changes** in the settings file (A) | the answer to N | N | L + 1 s | −4 ms / 67 ms |
| **The watcher hangs**: it runs, but answers nothing (B) | the hang itself, because nothing goes on without an answer. PPG ends 1 second after its unanswered question | L + 0.5 s for a save that only then reaches the guard | L + 1 s | −28 to 1 ms / 967 to 983 ms, 5 times |
| **The watcher stops responding** because it has ended, or its line to PPG is cut (B) | the cut line | PostgreSQL notices the closed connection; the sign "clean" disappears with it | L + 1 s | −107 to −26 ms / −14 to 14 ms, 10 times |
| **The complete comparison hangs** (C) | the first answer that comes later than 14 s after the last comparison began | the first quick look after these 14 s | 15 s after that beginning | 14,011 ms / 14,014 ms after that beginning |
| **The guard stops responding** (B) | its next question, because the check can't look either. PPG ends 1 second after it | at once: PostgreSQL undoes each save after half a second | L + 1 s | 0 ms / 960 ms |
| **The guard refuses every save** although the check is clean | the 20th refusal in a row | at once: nothing is saved | | Tested: 19 refusals go on, 20 stop |
| **PPG itself crashes or stops** | at once: the program has ended | N, for every other program too | L + 1 s | Tested: refused 0.6 s later |

**A few things only the complete comparison sees:** the inside of the database `template1`, comments and labels on accounts and databases, replication, the settings the server really uses, PostgreSQL's program files, the rights on the Windows folders, PPG's own program files, and the server's log. For these the 15 seconds count, not the 1 second.

**Never compared:** what is inside the registered test databases, their template and `template0`, and the data itself.

### 2.5 What the limits can't promise

- **They are enforced, but not absolute.** PostgreSQL ends a save when its own timer fires and it looks at that timer. If Windows holds up the whole program, or the PC sleeps, exactly between the end of the guard and the beginning of the last step, a save can enter it later. A changed clock can shift them, too. And if somebody exchanges the guard exactly between PPG's last clean answer and the COMMIT, that one save isn't checked by it (3.2). *(All read in the code, not tested.)*
- **They don't cover the last step itself.** It has no time limit at all.
- **What comes and goes between two quick looks isn't seen.** These limits don't help there. For superuser connections, Decision 6 does.

### 2.6 The states of PPG

| State | How PPG gets there | What PPG may do | What the database does |
|---|---|---|---|
| **Serving** | An approval or an ordinary restart, and a clean answer | Everything, after asking | Lets a save through only if PPG asked and the check is clean |
| **Stopped** | Any stop, a crash, a forced end | Nothing with the database. It says "stopped" and counts refused sign-outs | Refuses every save |
| **Ended** | An orderly end | Nothing. The program is off | Refuses every save |
| **Maintenance** | An orderly end, then the operator's own connection | Nothing | Refuses saves until the operator switches the guard off. The check sees that, and you have to approve it |

From **Stopped** there is only one way back: your review, a recovery with all sessions ended, and your signed approval.

---

# 3. Saves under way, and a slow disk

### 3.1 Where the last step begins

When a program sends COMMIT, PostgreSQL 18 does this, in this order (read in its source code, [function `CommitTransaction`](https://github.com/postgres/postgres/blob/REL_18_STABLE/src/backend/access/transam/xact.c)):

| | What happens | Can the save still be undone? |
|---|---|---|
| 1 | The checks that wait for the COMMIT run. **The guard is one of them** | **Yes**: by the guard, a time limit, a lost connection or an administrator |
| 2 | A few short preparations | Yes |
| 3 | PostgreSQL switches interruptions off. **Here the last step begins** | **No.** No time limit, no administrator and no lost connection can end it |
| 4 | It writes the end of the save to the disk and waits for the disk | No. Once that is on the disk, the save is permanent, also after a crash |
| 5 | Everybody can see the save. Then its locks are released | No |

Between 1 and 3 lies a very short moment. I haven't measured it, and it isn't a limit (2.5).

### 3.2 Your five questions

**When does a COMMIT enter the step that can't be interrupted?** At number 3: after the guard has said yes, and before the disk is written.

**Can a COMMIT become permanent after a superuser connection was detected?** **Yes**, if it had entered the last step before and the disk is slow. The check waits up to one second for such saves before it looks. If they aren't over by then, it looks all the same, reports the superuser, and lists these saves. In the test this happened to 18 of 18 saves: they became permanent 1.8 to 2.0 seconds **after** the look that had found the superuser.

**Can a COMMIT become permanent after the guard was disabled?** It depends on when the save wrote its row:

- *Before the guard was switched off:* it can't lose its guard. PostgreSQL doesn't let anybody switch the guard off on a table while such a save is open; the attempt has to wait. Tested with a superuser.
- *After it was switched off, by PPG:* no. PPG asks again before it saves. That look sees the change, and PPG stops without saving. Tested.
- *The guard's function is replaced exactly between PPG's last clean answer and its COMMIT:* **yes, possible.** This one save isn't checked by the guard. Only the second that PPG itself gives every save is left. It can happen to one save per connection at most, so to 8 in the stand-in. *(Read in the code, not tested.)*
- *By another program that has PPG's password and doesn't ask:* **yes, possible**, until the guard is on again. PPG has stopped by then, and the change is on record.

**Can several COMMITs be in this state at the same time?** **Yes**, as many as there are connections that save: 8 in the stand-in. In the test, 6 were in it at the same moment.

**Are the 1 second and the half second guarantees or observations?** They are limits that PostgreSQL **enforces** with its own timer, for the moment a save **enters** the last step. They aren't observations. They aren't absolute guarantees either (2.5). For the last step itself there is neither a limit nor a guarantee.

### 3.3 The tests with a slow disk

From `SLOW_DISK_RUN_3`. These are measurements. **With a slower disk every time in this table would be longer.**

| What I did | Result |
|---|---|
| **The disk doesn't answer for 3 seconds.** 6 saves are in the last step at once, and a superuser signs in. 3 times | **All 18 saves became permanent, 1.8 to 2.0 seconds after the superuser had been found.** The watcher listed all 18 by number, first as "not over yet", later as "saved" |
| In that moment the superuser tries to end these saves, and to switch the guard off | Neither worked. All 6 saves went on, each time. Switching the guard off had to wait for them |
| **The disk doesn't answer, and nobody signs in** | PPG stopped by itself after 1.1 seconds. As long as the 6 saves weren't over, an approval and a start were refused. The disk answered after 5.8 seconds, and then both worked |
| **The watcher is ended while 6 saves wait**, and a new one is started | The new one listed all 6, and later wrote down that all were saved |
| The same, but the disk answers before a watcher is back | 6 saves kept, 0 listed. **This is the gap in 3.4** |
| **Every write takes at least 0.1 seconds**, 8 people save, and a superuser signs in. 5 times | The look waited for the saves in the last step. 46 saves kept, and none became permanent after the look. The last one entered the last step 88 to 131 ms before it |
| The same, and the watcher is ended by force. 5 times | The last save entered the last step −260 to −68 ms after the watcher's end (enforced: 1,000 ms; minus means before it), and was visible −175 to 44 ms after it (no limit) |
| **The disk doesn't answer for more than 30 seconds**, 6 saves at once. Tried once (`SLOW_DISK_TRYOUT_2026-12-27.txt`) | PostgreSQL gave up after 32 seconds and started itself again. 53 seconds after the beginning it answered. None of the 6 saves was kept |

How I did it: another program held the file that PostgreSQL had to write next, or PostgreSQL's own setting delayed every write. A disk that really breaks can behave differently. That is **not tested**.

*You may find a crash of `postgres.exe` on 27 December 2026 at 18:38 in Windows' error list. That was the last test in this table, on a throwaway installation.*

### 3.4 What the design does about it

It can't make the disk faster, and it can't undo such a save. So it makes sure that none is overlooked:

1. The check waits up to one second for saves in the last step. With a normal disk the look therefore comes after them.
2. If they last longer, the check isn't clean any more, and PPG stops even if nobody signed in.
3. The check lists each such save by PostgreSQL's own number, and writes down later whether it was saved.
4. As long as one isn't over, no approval and no start is possible.
5. You review them together with the stop.

**One gap remains.** If the watcher itself is gone while the disk is slow, and the saves are over before a new watcher starts, nobody lists them. The rows are there, and their times show it, but somebody has to look for them. So the recovery needs one more step: compare the last saves before the stop with the watcher's last look. PostgreSQL keeps the times for that only if a setting is switched on (`track_commit_timestamp`). By default it is off. Switching it on belongs to Decision 9.

### 3.5 A correction to my report of 26 December

There I wrote, for example: "The last save ended 1.2 to 22.2 ms before the look that found the superuser." PostgreSQL notes that time when a save **enters** the last step, not when it ends. So those numbers say when the last save entered it. That no save enters after the look that found the superuser doesn't rest on these times but on the lock, and it stands.

---

# 4. The guard's own weakness

**The guard doesn't protect itself.** A PostgreSQL superuser or the owner of a table can switch it off, change it or remove it, and nothing stops them at that moment. What protects PPG is that the watcher sees it from outside, and that PPG then stops.

### 4.1 Case by case

What the words mean here:

- **Immediate:** at the next quick look. That is before PPG's next operation and before its next save, because each of them asks for a new look; otherwise about every quarter of a second. It is not the very same moment.
- **Periodic:** at the next complete comparison. A new one begins 5 seconds after the last one ended.
- **Impossible:** this design can't see it, or only by luck.

Each case was tested while 8 people saved without a pause. The change came over an open connection of PPG's own account, through a test function that has a superuser's rights. So the watcher had to notice the **change**, not a superuser who signs in. From `GUARD_DAMAGE_RUN_6`. The times count from the moment at which my test heard that the change was done; minus means before it. Switching the guard off and on again are two steps: PPG had stopped before my test heard that the second one was done.

| Your point | What I did | Detection | Last save entered / PPG stopped | Saved afterwards |
|---|---|---|---|---|
| **Disabled** | Guard switched off on a table | Immediate | −37 ms / 77 ms | 0 |
| | Switched on in a weaker way, so that some sessions skip it | Immediate | −1 ms / 79 ms | 0 |
| | Removed from the table | Immediate | −3 ms / 87 ms | 0 |
| **Replaced** | Its function exchanged for an empty one | Immediate | 15 ms / 59 ms | 0 |
| **Permissions changed** | Everybody may run its function | Immediate | 2 ms / 59 ms | 0 |
| | Its function gets another owner | Immediate | −40 ms / 70 ms | 0 |
| | The table gets another owner, who may then switch the guard off | Immediate | −3 ms / 103 ms | 0 |
| **Function body modified** | Its text changed directly in PostgreSQL's own list | Immediate | 38 ms / 95 ms | 0 |
| **Bypassed through another account** | Another account may write a table without the guard | Immediate | 39 ms / 92 ms | 0 |
| | A new account is made | Immediate | 55 ms / 135 ms | 0 |
| **Changed and reversed** | Guard switched off and on again at once | Immediate | −117 ms / −55 ms | 0 |
| | A new account made, and removed a second later | Immediate | 3 ms / 48 ms | 0 |
| | **An account made and removed at once** | **Impossible** | Noticed 0 of 20 times in this run, and 1 of 100 times in all 5 runs that tried it | |

"Saved afterwards" counts what was begun after the change. A new start of PPG was refused in all 12 cases. The alarm stays until you approve a new state, also when the change was undone.

**Why a change that was put back is seen, but not something new that is gone again:** PostgreSQL gives every written line a new number. A line that was changed and put back reads the same but has another number. A line that was added and removed leaves nothing behind.

### 4.2 What is seen late or never

| | Detection | Why |
|---|---|---|
| PostgreSQL's program files are exchanged | **Periodic** | Tested with a copy of the files (`BL16`) |
| PPG's own account changes its own password, settings or default rights | **Immediate** | The guard doesn't stop that, because these aren't rows in PPG's tables. The quick look sees that something was written in these lists (`BL03.a_quick_look_sees_that_something_was_written`; for the default rights: *code inspection*). PPG stopped, and the complete comparison named all three changes (`IF.what_the_guard_cannot_see`) |
| PostgreSQL's data files are changed on the disk, past the server | **Periodic**, and only where the changed content is read | The watcher asks the server, not the files. *Code inspection only* |
| Anything new that is made and removed between two quick looks | **Impossible** | Nothing is left to see. An object inside PPG's database leaves a number in its log of structure changes (PO-R4-10). PPG has to compare that number; B6 must build it |
| A superuser works only in the server's memory | **Impossible** | The watcher sees the superuser's connection if it lasts until the next quick look, but not what they do |
| A superuser connection that ends before the next quick look | **Impossible** | Decision 6 closes the door for them |
| Somebody controls the watcher, the approved state or this Windows account | **Impossible** | R4 stays OPEN. No program on this PC can solve it |

### 4.3 What keeps PPG from serving while the guard is gone or damaged

Five things, one behind the other:

1. **The quick look** sees that the guard, its function, its rights, its table or an account was written. Nothing is clean until the complete comparison has judged it. A change that was put back stays a finding until you approve a new state.
2. **The database's own list of ways around the guard** has to be empty. While it isn't, the check is never clean, no new state can be made that you could approve, and PPG doesn't start. So it also holds if somebody approves the change without noticing it. In the tests of 4.1 this list was switched off on purpose, so that the first protection had to do it alone. The list was tested by itself (`ST.a_new_way_of_saving_is_never_clear`).
3. **PPG asks for itself** before every save. A missing guard alone lets no save of PPG through.
4. **PPG's own second.** If the guard is taken away exactly between the clean answer and the COMMIT, PostgreSQL still ends a save of PPG that takes longer than one second. Tested with a save that takes 3 seconds and has no guard: 0 of 5 kept with this second, 2 of 2 without it.
5. **Twenty refusals in a row.** If the guard refuses everything although the check is clean, it is broken in the other direction, and PPG stops, too. Tested: 19 refusals and it goes on, 20 and it stops.

**If the guard doesn't answer at all:** it is no program of its own. It runs inside each save, and without its yes nothing is saved. PostgreSQL undoes a save that it doesn't finish within half a second. Tested with 170 tries: 0 saved, and PPG stopped after 960 ms.

### 4.4 Two mistakes in my proposal that this work found

- **After a crash of PPG the database didn't refuse.** The guard knew only whether the check was clean, not whether PPG serves. Another program with PPG's password could have saved. Now the check gives its sign only while PPG's own record says "started" and PPG's own line to it is open. Tested: refused after an orderly end and after a forced end of PPG, saved while PPG serves.
- **PPG's own second had no effect.** Another limit (15 seconds, D-103) was already running, and PostgreSQL doesn't restart a running limit when only its value is changed. 5 of 5 saves that took 3 seconds were kept (`GUARD_DAMAGE_RUN_2_FAILED`). Corrected: now 0 of 5.

---

# 5. What a stopped PPG may write

**The contradiction is gone: a stopped PPG writes to no table at all.** The old rule 3 spoke of writing down and counting without saying where. Both go into files outside the database.

| What | Where | Who writes it | Protection |
|---|---|---|---|
| **Why PPG stopped** | A file, the service record (`service.jsonl` in the stand-in) | PPG itself, as its last act | Every line carries the fingerprint of the line before it. So the next start is refused if a line was changed, or is missing in the middle (`OB.damaged_service_record`). If the reason can't be written, PPG ends all the same, and the next start is refused because there was no orderly end (`OB.stop_that_cannot_be_written`) |
| **Refused sign-outs** | A second file (`failures.jsonl` in the stand-in) | The small program that still answers while PPG is stopped | The same chain. It holds no name, no address and no token |
| **PPG's tables, by the stopped PPG** | **None** | | Its process has ended, so it has no connection. The program that still answers has no database driver, no password and no code to connect |
| **PPG's tables, by another program with PPG's password** | **None** | | The guard refuses every save while PPG doesn't serve, from the check's next look on (2.4) |
| **The sessions table**, emptied in a recovery | Database | **The operator** with their own account, never PPG | See 5.2 |
| **Planned maintenance** | Database | The operator, in a window you signed | The check sees it, and you approve the result before PPG starts |

**What the chain can't do:** whoever controls this Windows account can write both files anew, or cut off their end (R4). The watcher doesn't compare the Windows rights on the folder of these two files yet; B6 has to add that.

### 5.1 How it agrees with PO-R4-03 and PO-R4-04

| Your decision | What the stand-in does (tested, `STOPPED_RUN_2`) |
|---|---|
| "No logout operation may run against the database during the stop" (PO-R4-04) | 500 requests to a stopped PPG (201 sign-outs, 200 saves, 99 reads): every one got "stopped". PostgreSQL saw no new connection and gave out no transaction number |
| "PPG must truthfully tell the user that logout was not performed" (PO-R4-04) | The answer: "You were not signed out on the server, because PPG has stopped. This device has forgotten your sign-in." |
| "PPG must write the first failure immediately, then write a summary containing the number of subsequent failures after 10 minutes and at orderly shutdown" (PO-R4-03) | The first refused sign-out had its line at once. The 200 further ones became one line with their number. In the test the time was 3 seconds instead of 10 minutes |
| "an unrecorded count may be lost if PPG crashes before writing the summary" (PO-R4-03) | That stays so. *Not tested* |
| "all sessions that existed before that stop must be invalidated" (PO-R4-04, PO-R5-01) | The operator deletes them in the recovery (5.2) |

**A sign-out that was under way when PPG stopped** gets another answer: "The server did not confirm that you were signed out." Nobody knows at that moment whether it was saved, so PPG claims neither.

**What B6 still has to add:** the summary line has one number for all refused sign-outs. Your sign-in design (Issue 3, PROPOSED) asks for a number for each cause.

### 5.2 The one table that changes while PPG is stopped

In a recovery all sessions have to go. The guard refuses that too, even for a superuser, whether they say that they asked or not (`save_not_checked`, `watcher_not_clear`). So the operator does it in **one** transaction: guard off for this one table, delete, guard on again.

- Nobody can create a new session meanwhile, because the table is locked.
- Nobody else ever sees the guard switched off.
- The check reports it afterwards, although the guard is exactly as before. So it is part of what you review before you sign.
- It is no exception for PPG. PPG's own account can't switch the guard off.

Tested with 3 sessions: all gone, no way around the guard left, and a new session was refused during and after the work.

**Not built yet:** that PPG refuses to start as long as a session from before the stop is left, or if nobody can confirm that all are gone (PO-R4-11, PO-R5-01). B6 has to add that. Until then it rests on the operator and on your review.

---

# 6. Complete inventory of what PPG does with its database

I made this list by searching the source, not from memory. `INVENTORY_2026-12-27.txt` holds the search with every line it found and the fingerprints of the files. `app/src` and the migrations are unchanged.

**How to read the tables**

- **Nothing here is covered today.** PPG runs on SQLite, asks nobody, and SQLite has no guard. The columns say what the design covers once B6 has built it.
- **Check** = covered by PPG's own two questions: before it begins, and before it saves or answers.
- **Guard** = the guard in the database refuses the save, even if PPG forgot to ask.
- **Evidence:** "code" = read in the source, nothing more. P1 to P8 = the way of saving in PostgreSQL that takes its place was tested on the throwaway (6.4).
- R = reads, S = saves. **O1 to O8 are the eight saves outside the shared save step.**

### 6.1 Web requests (`app/src/app.ts`)

| | Entry point | What it does with the database | Check | Guard | Evidence | What B6 must do |
|---|---|---|---|---|---|---|
| E1 | `POST /api/login` `:67` | R user `:148`. S session and event `:168`. **O2** S failed sign-in `:155` | yes | S yes, R no | code | A sign-in function in PostgreSQL (migration `0006`, OPEN). The failed sign-in becomes an ordinary save on the one path |
| E2 | `POST /api/logout` `:74` | S session and event `:78`. **O1** S session alone, if the event can't be saved `:94`; that failure goes into a file (`failure-record.ts:28`), not into the database | yes | yes | code | A sign-out function (`0006`). While PPG is stopped: no sign-out in the database, counted instead (part 5) |
| E3 | `GET /api/me` `:109` | R by E12 | yes | no | code | One path |
| E4 | `GET /api/code-formats` `:113` | R by E12; the answer itself is fixed | yes | no | code | One path |
| E5 | `GET /api/organizations` `:119` | R `store.ts:271`, `:273` | yes | no | code | One path |
| E6 | `POST /api/organizations` `:120` | R `:231`. S `store.ts:163`. **O4** S refusal `:212` | yes | S yes, R no | code; P1, P8 | `create_organization`; the refusal through `record_denial` |
| E7 | `POST …/country-and-format` `:123` | R `:263`, `store.ts:210`. S `store.ts:204`. **O5** S refusal `:253` | yes | S yes, R no | code; P2, P8 | `set_organization_country_and_format`; `record_denial` |
| E8 | `GET …/units` `:131` | R `store.ts:298` | yes | no | code | One path |
| E9 | `POST …/units` `:132` | R `store.ts:287`. S `store.ts:342`. **O7** S refusal `:338` | yes | S yes, R no | code; P3, P8 | `INSERT` into `ppg.units`; `record_denial` |
| E10 | `GET …/units/{id}` `:135` | R `store.ts:306`. **O6** S refusal `:323` | yes | S yes, R no | code; P8 | One path; `record_denial` |
| E11 | `PATCH …/units/{id}` `:136` | R `store.ts:306`. S `store.ts:317`. O6, O7 | yes | S yes, R no | code; P4, P8 | `correct_unit_name`; `record_denial` |
| E12 | The sign-in check before E2 to E11, and before every unknown address under `/api/` `:72` | R session `auth.ts:49`, user `store.ts:99`. **O8** S deletes an expired session `auth.ts:54` | yes | S yes, R no | code | Reading a session deletes nothing any more. Expired sessions are refused, and deleted as a save of their own |
| E13 | The membership check before E7 to E11 `:190` | R `tenancy.ts:27`. **O3** S refusal `:196` | yes | S yes, R no | code; P8 | `ppg_auth` functions; `record_denial` |
| E14 | Fixed pages `/`, `/app.js`, `/style.css` `:54` | Nothing | no operation | | code | While PPG is stopped, the program in front answers "stopped" |

Every S also reads: the audit event looks up the actor's role (`store.ts:115`, `:121`), and a new member is checked first (`store.ts:238`).

### 6.2 Start, command line and timers

| | Entry point | What it does | Check | Guard | Evidence | What B6 must do |
|---|---|---|---|---|---|---|
| S1 | **Start:** `server.ts:12` opens the database, `db.ts:113` | Makes and changes the **structure**: `:120`, `:141`, `:156`, `:174`, `:205`, `:221`, `:224`. R `:139`, `:154`, `:159`, `:196`, `:219`. S rows `:158` in the shared step `:122` | yes, as a start | No: structure isn't rows. The quick look sees it | code | **PPG changes no structure any more.** Structure comes only from approved migrations, run by an operator while PPG is ended. PPG's account has no right to change it, and the check isn't clean if it ever gets one |
| S2 | **Start:** `server.ts:15` | Checks its failure file. No database | | | code | Add the service record (part 5) |
| S3 | **Start:** `server.ts:20` to `:22` | Opens the port | | | code | Only after an approval or an ordinary restart, and a clean answer |
| S4 | `npm run seed`: `scripts/seed-dev.ts:30` | As S1. R `:34`. S user `store.ts:83` | yes, if it stays part of PPG | yes | code | Through the one path, or as maintenance with PPG ended |
| S5 | **Three set-up functions outside the shared step:** `insertUser` `store.ts:78` (called only by S4), `setUserPassword` `store.ts:89`, `deleteSessionsForUser` `auth.ts:64` (both called by nobody) | S `store.ts:83`, `:90`, `auth.ts:65` | no caller | yes | code | Each needs a database function and the one path before anybody may use it |
| S6 | `addMembership` `store.ts:256`, inside the shared step, called by nobody | S `store.ts:257` | no caller | yes | code | The same |
| S7 | **Scheduled tasks** | **None exist.** The search for timers, schedules, other threads and other programs in `app/src` finds nothing | | | code | T-W4 in 6.5 fails as soon as one reaches the database outside the one path |
| S8 | Maintenance programs (`pg-dev.ts`, `pg-test-db.ts`, `pg-cluster.ts`) | Not part of PPG. They sign in as `postgres` | no | Refuses them too, until the operator switches it off | throwaway | Rules 6 and 9: they run only while PPG is ended |
| S9 | `app/src/pg.ts`, a path to PostgreSQL that **nobody calls yet**. It comes from commit `ee97471`, whose approval is open | Nothing today | not built in | yes, once it saves | code | If you accept this file: build PPG's two questions into it, and make it the one path |

### 6.3 Reading has no guard in the database

PostgreSQL can run something of ours at the end of a save, but not when somebody only reads. So for every R above, only PPG's own questions stand between a found difference and an answer. Three things limit that:

1. PPG's program ends with the first answer that isn't clean.
2. It asks at least every quarter of a second, even when nobody uses it.
3. Only **one** place in its code may reach the database (T-W4).

### 6.4 PostgreSQL: the approved migrations, which PPG doesn't use yet

| | Way of saving with PPG's account | Tables it changes | Tested on the throwaway (`IN_FLIGHT_RUN_11`) |
|---|---|---|---|
| P1 | `create_organization` | organizations, memberships, audit_events | Without asking: refused. After asking: saved |
| P2 | `set_organization_country_and_format` | organizations, audit_events | The same |
| P3 | `INSERT` into `ppg.units` | units, audit_events | The same |
| P4 | `correct_unit_name` | units, audit_events | The same |
| P5, P6, P7 | `request_`, `approve_` and `remove_unit_assignment` | unit_memberships, audit_events | The same |
| P8 | `record_denial` | audit_events | The same |

**Reading:** eight functions (`list_organizations_for_admin` and seven of `ppg_auth`), and the read rights on `organizations`, `units` and `table_classification`. No guard.

**Missing in PostgreSQL:** sign-in, sign-out, new user, and counting refused requests. They belong to `0006`, which is OPEN.

### 6.5 How a new way of saving is kept from bypassing the guard

Four tests that B6 has to pass. They run again with every later migration and every change in `app/src`:

| | Requirement | State today |
|---|---|---|
| **T-W1** | After all migrations, PostgreSQL's own lists show no known way in which one of PPG's accounts could save without the guard. While there is one, the check is never clean, no state can be approved, and PPG doesn't start | **Passed on the throwaway** (`ST.known_ways_around_the_guard`). I made 22 ways around the guard, one after the other. Each was named, and without them the list was empty |
| **T-W2** | The list of ways to save comes from PostgreSQL, not from a person. Each one must be refused without asking and saved after asking. A way that nobody tested makes the test fail and is named | **Passed on the throwaway** (`IF.no_way_is_untested`). A new function and a new table that I planted would have made it fail, and were named |
| **T-W3** | Three bypasses are planted for good: a table without the guard, a function with the owner's rights, a removed guard. PPG must refuse to start with each | **Passed on the throwaway**, with the stand-in (`ST.a_new_way_of_saving_is_never_clear`). With PPG itself: *not tested* |
| **T-W4** | In `app/src` only one file may use the database driver, and nothing may use SQLite any more | **Half.** `app/test/pg-one-path.test.ts` checks the first part. It comes from commit `ee97471`, whose approval is open. The second part can pass only after B6 |

"Known way" is meant literally: these are the 22 ways I know. A new version of PostgreSQL can bring others, so T-W1 has to be reviewed at every upgrade.

---

# 7. Four separate decisions

**A "yes" to one is never a "yes" to another.** Each one names what it doesn't include.

### 7.1 What each one decides

| | Decides | Doesn't decide |
|---|---|---|
| **Decision 1** | What D-056 watches, when PPG stops, and what must be true before it comes back. It is a rule, not a technique | How it is built |
| **Decision 6** | Whether the connection rules keep superusers out while PPG serves. It changes ADR-001 §3.2c | Whether a superuser who gets in all the same stops PPG. That is Decision 1 |
| **Decision 7** | How your approvals are signed, and how PPG knows that they come from you | What you approve, and when an approval is needed |
| **Decision 9** | How the database refuses: the guard, its half seconds, and that PostgreSQL ends a save by itself | Whether it has to refuse. That is rule 5 of Decision 1 |

### 7.2 What can be approved now, and what must be settled first

| Decision | Can the rule be approved before anything is built? | What must be settled first |
|---|---|---|
| **1** | **Yes.** It says what must be reached | For the **words**: nothing any more. For **building** it: Decisions 7 and 9, because rules 5 and 7 need something in the database that refuses, and rule 9 needs a signature. For **accepting** B6: the tests with PPG itself |
| **6** | **Yes**, alone and at any time | To **put it into force**: its own addendum to ADR-001, which you approve by itself, and the maintenance procedure that opens and closes the door |
| **7** | **Yes** for the rule: "an approval counts only if it is signed with my own key" | To **put it into force**: where the key is kept, what happens if it is lost, and a signing command that you have tried yourself. None of that exists. The tests use a made-up key |
| **9** | **Yes** for the rule: "PostgreSQL ends and undoes a save that takes too long" | To **put it into force**: the exact migration by its SHA-256, an addendum to ADR-001 (exception to §5.1 and D-087), and the numbers in 7.4 |

### 7.3 How they depend on each other

| If you approve only … | Then |
|---|---|
| **Decision 1** | The rule stands. B6 can't meet it yet: rules 5 and 7 need Decision 9, and rule 9 needs Decision 7 |
| **Decision 6** | Little value. The door is closed, but nothing stops PPG when somebody opens it |
| **Decision 7** | Useful by itself: every later approval can be proven |
| **Decision 9** | The database could refuse, but there is no rule yet about what it should follow |
| **1 and 9, not 6** | It works. Superuser connections shorter than about half a second can stay unseen, and BL-04 stays OPEN |
| **1 and 9, not 7** | Everything stops as it should. But a restart rests on an approval that anybody with this Windows account could have written |

**My recommended order:** 1, then 9 and 7, then 6. Each with its own question.

### 7.4 Decision 9: the exact words, corrected

> **Decision 9. The guard in the database (development only)**
>
> 1. Rule 5 of Decision 1 is built with a guard inside PostgreSQL. PostgreSQL runs it at the end of every save in every table that PPG may write.
> 2. A save may rely on a quick look for at most half a second after that look began, and on PPG's own question for at most half a second. After that it has half a second to enter PostgreSQL's last step. If it takes longer, PostgreSQL ends and undoes it. This is an exception to ADR-001 §5.1 and D-087, for the end of a save only. Nothing else in them changes.
> 3. The check isn't clean any more when its last complete comparison began more than 14 seconds ago. PPG stops when it gets no answer for one second.
> 4. PPG itself also gives every save one second, in case the guard was taken away between its question and the save. At the end of a save, these shorter limits take the place of the 15 seconds of D-103. So a whole save can last up to one second longer than D-103 allows today.
> 5. The database lets a save through only while PPG serves. PPG stops when the guard refuses 20 saves in a row although the check is clean.
> 6. The check isn't clean while one of PPG's accounts has a known way of saving without the guard. Then no state can be approved, and PPG doesn't start.
> 7. Only an operator may switch the guard off, only while PPG doesn't serve, and in one transaction with the change it is needed for.
> 8. In a recovery, the times of the last saves are compared with the last look of the check. For that, PostgreSQL's setting `track_commit_timestamp` is switched on.
> 9. The guard comes as a migration of its own, with an addendum to ADR-001. I approve each of them by itself, the migration by its exact SHA-256.
> 10. This decision changes nothing on the development installation and doesn't start B6.

**The numbers are my proposal.** With longer times fewer good saves are refused, but the last save can enter later. The half second also limits how much one save can hold: in the last run a save with 1,000 rows went through, and one with 4,000 or 10,000 was refused. In one earlier run 1,000 rows took longer and were refused as well. PPG has no save today that writes so many rows, but an import would have to be cut into parts.

**What it costs**

- *Speed.* Every operation waits for two quick looks, and they now read more. One person's save took 116 ms in the last run (middle value), and 51 ms in the run before that change. 8 people together made 38 saves a second, and 76 before. That the change alone made it slower is my inference.
- *Good saves that are refused.* With 8 people who save for a minute without a pause, 8 of 2,288 were refused because half a second was over, although nothing was wrong. The program is told, so nothing is lost silently, but it has to try again or tell the person.
- *The PC.* The watcher used 12 % of one processor core and 94 MB of memory with an idle server. Before the change it was 13 % and 103 MB.

I think this is acceptable for development. For daily work nobody has shown it.

### 7.5 Decision 6: unchanged

The exact words are in part 4 of the report of 26 December. Nothing found since then changes them.

### 7.6 Decision 7: the exact words, for the rule only

> **Decision 7. My approvals are signed (development only)**
>
> 1. An approval that lets PPG serve counts only if it carries a signature made with my own key. The key opens only with a passphrase that only I know.
> 2. Each approval names what it answers: the stop, the approved state, and the last line of the watcher's record. It works once.
> 3. PPG and the watcher hold only the public half of the key. It can check a signature, not make one.
> 4. Claude never sees the passphrase and never signs for me.
> 5. Before this is put into force I try the signing command myself on a throwaway installation, and I decide where the key is kept and what happens if it is lost.
> 6. A signature proves that my key was used. It doesn't protect against somebody who controls my Windows account while I type the passphrase (R4 stays OPEN).

---

# 8. BL-06: the evidence, and what is still missing

**BL-06 is OPEN. Test 7c is FAIL. DP-10 is PROPOSED, NOT APPROVED.** The arrangement of the 109 databases is unchanged.

`BL06_EVIDENCE_2026-12-27.txt` holds the BL-02, BL-03 and BL-06 lines of the watcher's runs 4 to 14, word for word, the failures included, with the fingerprint of each run.

**Was this allowed?** On 19 December you wrote "Do not run a third experiment", in your review of the experiment with Mitigations 2 (change counters) and 3 (the server's log). The helper uses neither, and ran on throwaway installations only. So I took your condition as met. If you meant it more broadly, please tell me.

### 8.1 Your own seven conditions

In my report of 26 December I wrote about K4, K5 and BL-02: "These criteria are my proposal. I found no record that you approved them." That left out something important: **on 25 December you had set seven conditions yourself** ("The solution must demonstrate all of the following"). Those are the criteria that count. K4 and K5 come on top, for the development installation.

| | Your condition | Test | Throwaway, all 6 runs with the helper | Development |
|---|---|---|---|---|
| 1 | "A legitimate, approved test database does not create a false alarm" | `BL06.no_false_alarm`, `all_109_databases_quiet`, `quiet_after_dropping_all` | Passed in 6 of 6 | Not run (K4) |
| 2 | "An unexpected database is detected" | `BL02`, 10 tests; `BL06.one_unexpected_among_109` | Passed in 6 of 6 | Not run (K5) |
| 3 | "A genuine unauthorized permission change is detected" | `BL03`, 17, later 18 tests | Passed in 6 of 6 | Not run (K6) |
| 4 | "A real security-relevant change made while a test database is created is still detected" | `BL06.real_change_while_a_test_database_is_made`, 4 kinds | Passed in 6 of 6 | Not run |
| 5 | "Detection does not depend on database naming conventions alone" | `BL02.disguised_as_test_database`, `replaced_under_the_same_name` | Passed in 6 of 6 | Not run |
| 6 | "Monitoring remains reliable when databases are created or removed during operation" | `BL06` with 109 databases made and dropped | Passed in 6 of 6 | Not run (K4) |
| 7 | "The application does not receive excessive privileges" | `PRIV.ppg_app_unchanged` | Passed in 6 of 6 | Unchanged |

You also wrote: "Do not close BL-01–BL-06 until the integrated solution has passed its defined tests."

### 8.2 The runs with 109 databases and the helper

| Run | PASS | FAIL | BL06 | BL02 | Looks while the 109 were made | Time | SHA-256 begins |
|---|---|---|---|---|---|---|---|
| `WATCHER_RUN_9` | 90 | 0 | 14 of 14 | 10 of 10 | 23 complete comparisons | 504 s | `DC5AFA261A5D7189` |
| `WATCHER_RUN_10` | 90 | 0 | 14 of 14 | 10 of 10 | 29 complete comparisons | 847 s | `BA167D219EC52782` |
| `WATCHER_RUN_11` | 90 | 0 | 14 of 14 | 10 of 10 | 27 complete comparisons | 956 s | `423C6176D7E511DB` |
| `WATCHER_RUN_12` | 90 | 0 | 14 of 14 | 10 of 10 | 23 complete comparisons | 568 s | `0C5A40256E7FCBCF` |
| `WATCHER_RUN_13` | 93 | 0 | 16 of 16 | 10 of 10 | 26 complete comparisons and 272 quick looks | 794 s | `A6D57539BD2835E0` |
| `WATCHER_RUN_14` | 93 | 0 | 16 of 16 | 10 of 10 | 26 complete comparisons and 272 quick looks | 761 s | `898BBFDC927211E8` |

You asked about the first four. The last two are new, with the final code. There the watcher ran exactly as it would for real: a complete comparison every five seconds and quick looks all the time, while the 109 databases were made and while they were dropped.

### 8.3 The earlier failure records

These are the two you mean, from `WATCHER_RUN_8` of 26 December, with the old listener. Word for word:

```text
FAIL|BL06.all_109_databases_quiet|watcher|messages about base were lost
FAIL|BL06.one_unexpected_among_109|database|ppg_extra: not an expected database; watcher|messages about base were lost
```

Both are the same alarm: Windows had dropped messages about the folder `base`. In the second test the unregistered database **was** found. The test failed because of the additional alarm.

**The same alarm came in one more run, which my last report didn't say:** `WATCHER_RUN_6` of 25 December, with only 20 databases:

```text
FAIL|BL06.no_false_alarm|watcher|messages about base were lost
```

So the old listener failed in 2 of its 5 last runs (runs 4 to 8), and not only with 109 databases. A second failure line of run 6 was a mistake in my test: it moved a file that wasn't there.

An earlier version failed for another reason (`WATCHER_RUN_3`, 5 databases, four lines): it took databases that were just being made or dropped for wrong ones. That was corrected before run 4.

### 8.4 Can the helper hide a real change?

It is no filter. It switches nothing off and decides nothing. It only gives the watcher something more to see:

- The **complete comparison** reads PostgreSQL's own list of databases. It doesn't use the helper.
- The **quick look** reads that list too, several times a second. It doesn't use the helper either.
- The helper matters for **one** case only: a database that comes and goes between two looks.

| Real change | Result |
|---|---|
| A right, a membership, a database right or a setting changes while a test database is being made | Reported, 4 of 4 kinds, in every run (`BL06.real_change_while_a_test_database_is_made`) |
| A database is made while the watcher **and the helper** are off, so the helper never heard of it | Reported all the same, in every run, because PostgreSQL lists it (`BL02.copy_of_ppg`) |
| An unregistered database beside 109 registered ones | Reported in every run (`BL06.one_unexpected_among_109`) |
| One that is made and dropped at once, beside 109 | Reported in every run (`BL06.made_and_dropped_beside_109`) |
| The same, in the middle of 6 registered ones being made | Reported in every run (`BL06.made_and_dropped_among_new_ones`) |

**The honest limit:** if somebody replaced the helper with a program that says "I'm alive" and nothing else, a database that comes and goes between two looks would be missed. One that stays would still be found. Whoever can replace the helper controls this Windows account (R4).

### 8.5 If the helper fails, there is an alarm

| Failure | Result | Test |
|---|---|---|
| Windows drops messages | Alarm in 6 of 6 runs. I made Windows drop messages on purpose | `BL06.a_dropped_message_is_an_alarm` |
| The helper is ended by force | Alarm in 6 of 6 runs, with the next quick look | `BL06.the_helper_is_ended` |
| It can't start, or the folder isn't there | Alarm in 2 of 2 runs (new test) | `BL06.a_helper_that_cannot_work` |
| It runs, but says nothing any more | Alarm after 15 seconds, in 2 of 2 runs (new test) | `BL06.a_silent_helper` |

"Alarm" means: the check isn't clean. So PPG stops, the database refuses every save, and no approval is possible. After lost messages the alarm stays until you approve a new state. If the watcher is started anew, it doesn't repeat this alarm, but PPG still needs your recovery approval. The last two tests are new; on 26 December the last one was only read in the code.

**That Windows never drops a message again is an assumption.** If it does, the result is an alarm too many, not a missed change.

### 8.6 K4 and K5: what exactly is required

Both run on the development installation. **Nothing there has been run or changed.** Before them come Decision 1, Decision 2 (the watcher on development), a first approved state, and your permission for the test day. The details in this table are my proposal.

| | K4: registered test databases | K5: an unregistered database |
|---|---|---|
| **Before** | PPG is ended. The watcher runs from the approved files and is clean. A maintenance window that you signed is open, because the test tool signs in as `postgres` | The same |
| **Steps** | 1. Make a test database with the project's own tool. 2. Wait until one complete comparison has ended. 3. Drop it. 4. Wait for one more comparison. **All of it twice**, as in test 7c | A. Make an empty database `ppg_extra` that isn't in the register, wait for one complete comparison, and drop it. B. Make it again and drop it at once. **Each twice** |
| **Passed if** | From step 1 to the end the watcher's record shows **no finding**. Only the connections announced for that window stand there | A: the record says "`ppg_extra`: not an expected database" within 15 seconds. B: it says that a database folder was made or removed that nobody registered. Both stay after the drop, and no start of PPG is possible until you approve a new state |
| **Failed if** | Any finding appears, even one that goes away again | One of them isn't reported, or an alarm ends by itself |
| **Afterwards** | PPG starts only with your maintenance approval, as after every planned superuser connection (rule 6) | PPG starts only after you approved a new state, and with your maintenance approval |

If you want more certainty, K4 can be repeated once with all 109 databases. On the throwaway, making and dropping them took about two and a half minutes, and they needed about 930 MB on the disk.

### 8.7 When BL-06 can be closed

| | | State |
|---|---|---|
| 1 | Your seven conditions, on the throwaway, with the final code | **Passed** in 2 of 2 runs with the final code, and in 6 of 6 with the helper |
| 2 | BL-02 there as well, because the two belong together | **Passed**, 10 of 10 in every run |
| 3 | K4 and K5 on the development installation | **Not run** |
| 4 | You decide what K4 means for test 7c | **Open.** My recommendation: K4 gets its own result, and 7c keeps its FAIL for good. It tested another technique |
| 5 | You close BL-06 yourself | **Open** |

**You should know this before you decide:** the watcher accepts a test database because it stands in a register. My options report of 19 December called a similar idea ("the watcher accepts an announced change") "not recommended", because a superuser can imitate the announcement. What is different now: the watcher compares the database itself with its entry instead of counting changes, and a superuser connection stops PPG in any case. What remains: whoever can write the register can announce a database (R4).

**What Decision 1 changes here:** the test tool signs in as a superuser. So test databases can never be made while PPG serves. PPG has to be ended first.

---

# 9. What stays unresolved, and what needs your decision

### 9.1 Risks that stay OPEN

Decision 1 accepts none of them, and I don't ask you to accept one here.

| | Risk | What reduces it |
|---|---|---|
| **U1** | A save that has entered the last step becomes permanent after PPG stopped. With a slow disk there is no limit | Each one is listed; no recovery before it is over; you review it |
| **U2** | The watcher is gone at that moment, so nobody lists such saves | The extra recovery step in Decision 9 |
| **U3** | A superuser connection, an account, a right or an object that comes and goes between two quick looks | Decision 6 for superusers; the log of structure changes for objects (B6). For accounts and rights: nothing yet |
| **U4** | Whoever controls this Windows account controls PPG, the watcher, its record, the register and the approved state (R4) | Nothing on one PC |
| **U5** | While PPG serves, the database can't tell PPG from another program that has PPG's password and says that it asked | Protection of the password |
| **U6** | Reading has no guard in the database (6.3) | PPG's own questions, and one path only |
| **U7** | If Windows holds up PostgreSQL at the worst moment, the clock is changed, or the guard is exchanged in the middle of a save, a save can enter the last step after the limit | The comparison reports a changed clock (more than 5 seconds) and a sleeping PC. The exchanged guard is found, and PPG's own second still ends a slow save |
| **U8** | The list of ways around the guard holds the ways I know | Review at every new PostgreSQL version; an independent review |
| **U9** | PPG stops although nothing bad happened: a slow disk, a busy PC, 20 refusals in a row, a lost Windows message | It is the safe direction, but each stop costs you a review. How often it happens in daily use is unknown |
| **U10** | If the disk doesn't answer at all, PPG can't write down why it stopped. Then it hangs without serving anybody, or ends without a note | The next start is refused, because there was no orderly end. Tested with a file that can't be written (`OB.stop_that_cannot_be_written`). For a disk that doesn't answer: *code inspection only* |
| **U11** | The server has 20 places for connections, and 3 are kept for superusers. With the 8 connections of my stand-in, PPG, the watcher (up to 8) and the backup (1) need exactly the other 17 | More places, or fewer connections for PPG: `app/src/pg.ts` plans 5. Belongs to Decision 2 |
| **U12** | What is inside the registered test databases, their template and `template0` isn't compared | They hold made-up data only. Accounts and rights that count for the whole server are compared in any case |

### 9.2 What is not proven

- **PPG itself does none of this.** Everything was tested with a stand-in that follows the rules PPG would have to follow.
- Nothing was run on the development installation.
- Not built, not even in the stand-in: that PPG refuses to start while a session from before the stop is left (PO-R5-01), and that it notices a new start of Windows (PO-R4-18).
- Not tested: a restore from a backup, a PC that sleeps in the middle of a save, a disk that really breaks, more than 8 people at once, and hours of normal use.
- Nobody independent has reviewed the design, the programs or this document.

### 9.3 Your decisions, each by itself

| | Question | My recommendation | When |
|---|---|---|---|
| **Decision 1** | The words in part 1 | Approve | Now |
| **Decision 9** | The words in 7.4 | Approve the rule. The migration comes to you later, with its SHA-256 | After Decision 1 |
| **Decision 7** | The words in 7.6 | Approve the rule, and let me build the signing command on the throwaway | At any time |
| **Decision 6** | The unchanged words of 26 December | Approve | At any time |
| **BL-06** | Do K4 and K5 as in 8.6 count as the remaining conditions, and what does K4 mean for test 7c? | Yes; and 7c keeps its FAIL | Before the test day on development |
| **Decision 2** | The watcher on the development installation | Not ready to ask. It needs U11 settled and the final programs reviewed | Later |
| **Commit `ee97471`** | Its approval is unclear. I assumed nothing and left it untouched | Only you can say | When you like |

### 9.4 What a "yes" to Decision 1 moves forward

1. I show you the exact entry for `DECISION_LOG.md`. I write it only when you agree. The list of what the check can't see (4.2 and 9.1) is attached to it. After that you can close BL-01.
2. Decisions 9 and 7, each with its own question.
3. I prepare the guard as a migration, and the signing command. Both on the throwaway only.
4. Then Decision 2 and the test day with K1 to K9. After that, BL-02 to BL-06 can be closed one by one.

B6 stays BLOCKED until you start it yourself.

---

# Appendix

### A. All runs for this request

| Evidence file | PASS | FAIL | Recorded | What it is |
|---|---|---|---|---|
| `STOPPED_RUN_1` | 13 | 0 | 1 | The stopped service, before the gap after a crash was closed |
| `SLOW_DISK_RUN_1_TEST_MISTAKE` | 0 | **1** | 0 | My test wanted more connections than the server allows |
| `SLOW_DISK_TRYOUT_2026-12-27` |  |  |  | Two try-outs with the server alone: held 1.5 seconds, and held until PostgreSQL gave up |
| `SLOW_DISK_RUN_2` | 5 | 0 | 4 | Slow disk, before the last corrections |
| `GUARD_DAMAGE_RUN_1_TEST_MISTAKE` | 9 | **1** | 0 | My test's clean-up took rights away from PPG's account |
| `GUARD_DAMAGE_RUN_2_FAILED` | 13 | **1** | 1 | **A real mistake in my proposal**: PPG's own second had no effect |
| `GUARD_DAMAGE_RUN_3` | 15 | 0 | 1 | The same tests after the correction |
| `STOPPED_RUN_2` | 14 | 0 | 1 | The stopped service, with the final code |
| `WATCHER_RUN_13` | 93 | 0 | 13 | All watcher tests with 109 databases, with the final code |
| `SLOW_DISK_RUN_3` | 5 | 0 | 4 | Slow disk, with the final code |
| `IN_FLIGHT_RUN_11` | 19 | 0 | 8 | Saves under way, with the final code |
| `FAILSAFE_RUN_10` | 7 | 0 | 1 | The check ends or hangs, with the final code |
| `DOOR_RUN_6` | 24 | 0 | 2 | Closed door (Decision 6), with the final code |
| `OPTION_B_RUN_10` | 53 | 0 | 10 | Stop and recovery, with the final code |
| `WATCHER_RUN_14` | 93 | 0 | 13 | All watcher tests once more, with the final code |
| `GUARD_DAMAGE_RUN_4` | 19 | 0 | 1 | The guard's weakness, with three more changes and a comparison that gets stuck. My test broke a rule of the project (see below) |
| `GUARD_DAMAGE_RUN_5_TEST_MISTAKE` | 18 | **1** | 1 | The same, with the corrected test. My test expected one of two possible reasons (see below) |
| `GUARD_DAMAGE_RUN_6` | 19 | 0 | 1 | The same once more, with both tests corrected |

"Recorded" is never a pass. It is a measurement or a known limit.

Every number in parts 2 to 5 comes from the last run of its series. The watcher, the stand-in, the program in front of it and the guard didn't change after 19:12 on 27 December. So every run from `GUARD_DAMAGE_RUN_3` on used the versions in appendix C; only my test files changed later.

**Two last mistakes in my tests.** (1) In `GUARD_DAMAGE_RUN_4` my test made a database directly. The project allows that only in its own database modules, and its check failed for that reason: 399 of 400 tests passed. I corrected my test, not the check, and then all 400 passed (`EXISTING_SUITE_2026-12-27B.txt`). (2) In `GUARD_DAMAGE_RUN_5_TEST_MISTAKE` one line says FAIL: the comparison was stuck, the last save entered the last step after 13,999 ms, and PPG stopped after 14,005 ms. So the 15 seconds held. But two checks watch this age, the watcher's and PPG's own, and PPG's was a few milliseconds faster. My test accepted only the watcher's words. Now it accepts both; its limits are unchanged. `GUARD_DAMAGE_RUN_6` is the complete repeat.

For the test with a new database, PPG's account on the throwaway had two rights that it doesn't have otherwise: to make a database, and to read all settings.

### B. How sure each important claim is

"Proven by a test" always means: with the stand-in, on a throwaway installation. **It proves nothing about PPG itself.** A test shows what happened, not that something else can never happen.

| Claim | How sure |
|---|---|
| After a look that found something, a save that isn't in the last step yet is refused | **Proven by a test** (`IF.nothing_after_a_detection`, `SD.nothing_after_a_detection`, all `GD` cases). The reason is the lock, not speed |
| PostgreSQL ends a save that takes too long, 1 second after the last clean look at the latest | **Proven by a test** with a watcher that hangs (`IF.the_whole_second`). That its timer covers every case: **code inspection only** |
| The same for the 15 seconds after the last complete comparison began | **Proven by a test** (`GD.the_comparison_hangs`). Every case: **code inspection only** |
| Both limits can be missed if Windows holds up PostgreSQL, the PC sleeps, the clock is changed or the guard is exchanged at that moment | **Code inspection only** |
| Several saves can become permanent after the detection | **Proven by a test** (`SD.kept_after_a_detection`) |
| Each of them is listed, and PPG can't come back before they are over | **Proven by a test** (`SD.unfinished_saves_are_listed`, `SD.no_recovery_while_a_save_is_unfinished`) |
| A disk that really breaks behaves like my slow one | **Not tested** |
| The guard can't be switched off under a save that has written a row | **Proven by a test**, and stated in PostgreSQL's manual |
| If the guard's function is exchanged in the last moment, at most one save per connection escapes it | **Code inspection only** |
| 12 kinds of damage are seen at the next quick look | **Proven by a test** (`GD`) |
| I know every way around the guard | **Assumption** |
| A stopped PPG touches no table, and counts refused sign-outs | **Proven by a test** (`ST`) |
| The inventory in part 6 is complete | **Code inspection only** |
| The helper's failures end in an alarm | **Proven by a test** (`BL06`) |
| Windows doesn't drop the helper's messages in daily use | **Assumption.** If it does, there is an alarm |
| K4 and K5 | **Not run** |
| PPG itself does any of this | **Not built** |

### C. The final code (first 16 characters of each SHA-256)

| File | SHA-256 begins |
|---|---|
| `scripts/pg-watch.ts` | `8CFA0BA5D699E14C` |
| `scripts/pg-gate.ts` | `AEF40CD082E85713` |
| `scripts/pg-front.ts` | `77634BAA33EE4A9B` |
| `db/install/save_guard.sql` | `D2F17D4FD9F463B7` |
| `db/install/watch_role.sql` | `426E1B55F13F88F1` |
| `scripts/pg-watch-test.ts` | `9A97F39BCD157C63` |
| `scripts/pg-inflight-test.ts` | `BC216976ADF77A6C` |
| `scripts/pg-failsafe-test.ts` | `9FD2B9D4511C5752` |
| `scripts/pg-optionb-test.ts` | `C7277C8CBACE15B9` |
| `scripts/pg-limits-test.ts` | `A0D317865970CD47` |
| `test/pg-watch.test.ts` | `9F687D42C45328C8` |

None of it is committed or pushed. **Unchanged:** `app/src`, the migrations, `DECISION_LOG.md`, ADR-001, the 109-database arrangement and the development installation. `oi125_step3` wasn't opened, and Codex wasn't run. Commit `ee97471` is as I found it; what the records show about it stands in part 8 of the report of 26 December.

### D. Sources

- PostgreSQL 18's source: [`xact.c`](https://github.com/postgres/postgres/blob/REL_18_STABLE/src/backend/access/transam/xact.c) (the last step), [`xlog.c`](https://github.com/postgres/postgres/blob/REL_18_STABLE/src/backend/access/transam/xlog.c) (writing to the disk), [`open.c`](https://github.com/postgres/postgres/blob/REL_18_STABLE/src/port/open.c) (a file that another program holds)
- PostgreSQL's manual: [time limits](https://www.postgresql.org/docs/18/runtime-config-client.html), [delayed writes](https://www.postgresql.org/docs/18/runtime-config-wal.html), [switching a trigger off](https://www.postgresql.org/docs/18/sql-altertable.html), [locks](https://www.postgresql.org/docs/18/explicit-locking.html)
