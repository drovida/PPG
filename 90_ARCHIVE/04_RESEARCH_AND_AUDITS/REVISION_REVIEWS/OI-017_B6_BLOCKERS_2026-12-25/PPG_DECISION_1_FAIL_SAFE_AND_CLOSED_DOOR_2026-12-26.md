# PPG Decision 1: the five-second delay and the closed door

| | |
|---|---|
| **Date** | 26 December 2026 |
| **Written by** | Claude. No independent person has checked it |
| **Status** | Proposal. **Nothing is approved. Nothing on the development installation was changed** |
| **Belongs to** | `PPG_DECISION_1_OPTION_B_BL-01-06_PLAN_2026-12-25.md`, called "the plan" here. The plan itself is unchanged |
| **Replaces in the plan** | Part 1, "How the watcher finds one", steps 1 and 4; part 3.2; part 3.5, "Work in progress"; part 4.2, row 1; test K7 |
| **B6** | BLOCKED |

**What was tested:** the watcher (`pg-watch.ts`) and a small stand-in program that plays PPG's part (`pg-gate.ts`), on throwaway installations with made-up data. **PPG itself has none of this behaviour.**

---

# 1. Decision 1: one sentence I propose to change

The exact words are in part 1 of the plan, lines 29 to 74. Rule 1 there says:

> PPG also stops when the check gives no current answer.

"Current" was the problem. In the old design it meant "at most 5 seconds old". I propose this instead:

> PPG asks the check before every operation, and again before every save. Without a fresh and clean answer PPG accepts nothing, saves nothing, and stops.

Nothing else in the words changes.

---

# 2. The five-second delay

### Why it existed

The watcher wrote its last answer into a file, and PPG accepted that answer while it was less than 5 seconds old. When the watcher ended, the last good answer stayed valid until it was too old. During that time requests were served and data was saved.

### What changed

1. PPG no longer trusts an old answer. It asks a new question with a random number **before every operation, and again just before every save**.
2. The watcher looks at the connections and the rules files **after** the question arrives. Then it signs its answer. The key exists only in the watcher's memory and is new at every start.
3. PPG stops at once if the line to the watcher is cut. It also stops if there is no valid answer within 1 second. While it waits, it does nothing.
4. Unfinished work is undone.

### Measured: old rule against new rule

8 people saved without a pause while each event happened.

| Event | Old rule: accepted afterwards | New rule: accepted afterwards |
|---|---|---|
| Watcher ended by force, 10 times | 19,209 of 20,923 tries | **0 of 1,189** |
| Watcher hangs for 8 seconds, 5 times | 7,121 of 7,919 | **0 of 635** |
| A superuser signs in, 10 times | 249 of 1,814 | **0 of 1,208** |
| PostgreSQL stopped, once | Not measured | **0 of 120** |
| Work begun half a second before the watcher's end (old rule: one second before), 5 times | 5 of 5 saved | **0 of 5** |
| One long database command running when the watcher ends, 5 times | Not measured | **0 of 5** |
| False stops in 60 seconds of heavy use (old rule: 30 seconds) | None | **None**, 7,770 saves |

Old rule: `FAILSAFE_RUN_1_OLD_RULE.txt`. New rule: `FAILSAFE_RUN_5_FINAL_CODE.txt`.

**The superuser row shows a gap I hadn't reported before:** under the old rule, PPG still accepted 249 saves after a superuser had signed in.

### What remains

- **A few milliseconds.** A save that already has its clean answer is sent to the database at once, and that can't be called back. The latest such save was finished **35 ms** after the event (`FAILSAFE_RUN_4_NEW_RULE.txt`), and 17 ms in the final run. If the PC paused exactly between the answer and the save, it could take longer. That wasn't tested.
- **It costs speed.** One save took about 30 ms instead of 16 ms, and 8 people reached 130 saves per second instead of 229.

### What would have to change

**Both.** The watcher's part is built, for throwaway installations only. PPG's part belongs to B6. Read in the source, not tested:

- `app/src/pg.ts`, the new path to PostgreSQL, has one place where every transaction begins (line 70) and one where it is saved (line 75). The two questions would go there. Nothing in PPG uses this file yet.
- Today's program on SQLite writes in 8 places outside its shared save step: `app.ts` lines 94, 155, 196, 212, 253, 323 and 338, and `auth.ts` line 54. In B6 these must go through the one path, or they would escape the rule.
- PPG also needs its own stop, its service record and the check of your approval.

---

# 3. The closed door

"Closed" means that PostgreSQL's connection rules hold no line that lets a superuser in. The new option `--closed-door` makes the watcher refuse its clearance while the door is open. It checks the rules file at every question. It also tries the door itself, with a wrong password, at every new approval, every change, every lost connection, and once an hour.

### Can a superuser get past it?

| Tried | Result | Test |
|---|---|---|
| 75 ways to sign in with the right password: 3 superuser accounts, all addresses, 4 databases, replication, encrypted, under the watcher's name | None came in. 63 were refused by the rules; 9 failed because the server has no encryption; 3 because it doesn't listen on the network | `DR.every_way_in` |
| 30 seconds of attempts, 4 at a time | 0 of 701 came in. PPG kept serving | `DR.many_attempts` |
| 18 tricks from inside, each with `ppg_app`, `ppg_backup` and `ppg_watch`: becoming a superuser, changing the rules, ending PPG's connections. **Not tried with `ppg_migrator`** | All refused | `DR.from_inside` |
| The database program started directly on the same data while the server runs, in two ways | Both refused: the data is in use | `DR.past_the_running_server` |
| A superuser who was inside before the door was closed | PPG can't start | `DR.session_left_open` |

### Can the rule be weakened silently while PPG runs?

**In no way that I tried.** After each of these changes, PPG accepted nothing more and stopped:

- a line for `postgres` added; a line that includes another rules file; a line that lets everybody in; the name file changed;
- another rules file named in the settings, in two places; the rules file removed;
- rules opened, a superuser signs in and leaves, rules put back; the same with the original file moved away and back;
- rules opened and put back with the same content, size, file number **and time**: noticed 5 of 5;
- PostgreSQL started again with another rules file, without changing any watched file.

### Maintenance

| | Result | Test |
|---|---|---|
| **Planned** | An approval and a start were refused while the window, the door or the superuser was still there, in 4 combinations. A start without a signature and a signature with another key were refused too. After the right approval PPG served | `DR.planned_maintenance` |
| **Emergency** | Opening the door stops PPG. A recovery approval was refused while the superuser was inside, and so were a maintenance approval and a start without an approval. After the recovery approval PPG served | `DR.emergency_opening`, `DR.emergency_maintenance` |

### Limits

1. **The door doesn't keep out somebody who may change the files.** On Windows, PostgreSQL reads the rules again for every new connection. In all 3 rounds in which a superuser tried, they came in right after the rules were opened. What is proven is that PPG accepts nothing more.
2. **Work with the server off isn't fully visible.** The database program can be started directly on the data while the server is off. PPG is stopped then, and a changed account comment was noticed afterwards. Changed rows in PPG's own tables would not be noticed.
3. **A Windows administrator, or whoever controls this Windows account,** can change the watcher, the stand-in, the records and the files. No program on this PC solves that. R4 stays OPEN.
4. **The file's hidden change time** can be falsified with special tools. Not tested.
5. **The watcher's own tries stand in the server's log** as refused sign-ins of superusers. Whoever reads the log must know that.
6. **It changes ADR-001 §3.2c,** so it needs Decision 6.

---

# 4. What is proven and what isn't

| Security claim | Status |
|---|---|
| After the watcher ends, hangs or sees a superuser, the **stand-in** accepts and saves nothing new | **Proven by a test** |
| Work that had begun before the watcher's end isn't saved, if it hadn't yet got its last clean answer | **Proven by a test**, 10 of 10 |
| Only an answer to the present question, from the right watcher, within a second counts | **Proven by a test** (unit test, over a real line) |
| The stand-in stays stopped until a signed approval fits that very stop | **Proven by a test** |
| No superuser came in through the closed door, in the ways listed | **Proven by a test**, for these ways only |
| The listed changes of the rules stop the stand-in | **Proven by a test**, for these changes only |
| PPG doesn't resume before maintenance is over and approved | **Proven by a test**, for the stand-in |
| Without the closed door, every superuser connection is seen | **Disproved by a test.** Open for 0 ms: 0 of 20 seen. 100 ms: 8 of 20. 250 ms: 19 of 20. 500 ms: 20 of 20 |
| The watcher stays quiet while 109 databases are made | **Not proven.** 2 tests fail, see part 5 |
| There is no switch in the stand-in that turns the rule off | **Code inspection only** |
| The watcher's key is only in memory | **Code inspection only** |
| In PPG, the two questions fit into one place, and 8 writes must be moved | **Code inspection only** |
| A save with a clean answer finishes within milliseconds | Measured, at most 35 ms. That it always stays so short is an **assumption** |
| Nobody who controls this Windows account is hostile | **Assumption.** Nothing here protects against it |
| The approval really comes from you | **Assumption** until Decision 7; the tests used a made-up key |
| **PPG itself stops** | **Not yet tested. PPG can't do it** |
| The development installation | **Not yet tested.** Nothing was run there |
| Restart of Windows, sleep, a real change of the clock, a crash of PostgreSQL or a restore under Option B | **Not yet tested** |
| Another program that uses `ppg_app` and its password | **Not yet tested.** It looks like PPG |
| More than 8 people at once, or more than 60 seconds of heavy use | **Not yet tested** |
| Review by an independent person | **Not done** |

---

# 5. All runs

| Run | PASS | FAIL | Limits recorded | What happened |
|---|---|---|---|---|
| `FAILSAFE_RUN_1_OLD_RULE` | 1 | 4 | 1 | The old rule, measured on purpose. It confirms your concern |
| `FAILSAFE_RUN_2_NEW_RULE_FAILED` | 3 | 1 | 0 | A mistake in the order of my test: it reviewed the event while the watcher was still hanging. The watcher rightly refused |
| `FAILSAFE_RUN_3_FALSE_STOP` | 0 | 1 | 0 | **A defect in the new rule:** PPG stopped without a reason, because the clocks of two programs differed by 1 ms. Corrected: an answer may seem up to 50 ms ahead. Old answers are still refused |
| `FAILSAFE_RUN_4_NEW_RULE` | 7 | 0 | 1 | |
| `DOOR_RUN_1` | 23 | 1 | 2 | The failure was my test's own clean-up. The run also showed **a defect in the watcher:** it took a refused connection that was cut for an open door. Corrected: it asks again, and only a clear refusal counts |
| `DOOR_RUN_2` | 23 | 1 | 2 | My test looked too early. The watcher's record shows that it noticed the change 5 of 5 times |
| **`DOOR_RUN_3`** | **24** | **0** | **2** | **Final code** |
| **`FAILSAFE_RUN_5_FINAL_CODE`** | **7** | **0** | **1** | **Final code** |
| **`OPTION_B_RUN_7`** | **53** | **0** | **10** | **Final code.** The earlier Option B tests. A superuser stopped the stand-in after 25 to 47 ms, 3 of 3 |
| **`WATCHER_RUN_8`** | **84** | **2** | **13** | **Final code.** The earlier watcher tests with 109 databases. See below |
| **`EXISTING_SUITE_2026-12-26`** | **399** | **0** | | The project's own check. It doesn't check TypeScript types |

**The 2 failures with 109 databases are open.** Tests: `BL06.all_109_databases_quiet` and `BL06.one_unexpected_among_109`. Both are the same false alarm: while many databases are made, Windows drops messages about new folders, and the watcher says that it may have missed something. My correction of 25 December wasn't enough: after it, the alarm stayed away once (`WATCHER_RUN_7`) and came back once. A separate measurement on a scratch folder showed dropped messages even on an idle PC. The alarm errs on the safe side: nothing unexpected is accepted. But it would turn planned maintenance with many test databases into a recovery approval. **So BL-06 can't be called passed**, and the "10 of 10" in part 5.2 of the plan no longer holds. A real correction needs a small helper program that asks Windows for folder names only. I haven't built it.

One more correction without a failed test: if the watcher's connection to the server is lost, this now stays a finding until you approve a new state. Before, a very fast restart of the server could have gone unnoticed until the next full look.

---

# 6. What stays as it is

The 109 databases, Test 7c (FAIL), DP-10 (PROPOSED, NOT APPROVED), and Mitigations 2 and 3 (not approved, not used). `app/src`, the migrations, `DECISION_LOG.md`, ADR-001 and `oi125_step3` were not touched. No Codex, no commit, no push by this session.

**A commit from another session:** `ee97471`, "B6 task 1", 25 December 16:45, adds `app/src/pg.ts` and two test files. It is also on GitHub. `DECISION_LOG.md` holds no entry that authorizes B6. This session didn't make, change or remove it.

**Code of the final runs (SHA-256, first 16 characters):** `pg-watch.ts` `744BEA026637E2F5`, `pg-gate.ts` `66F7B61E5A976BCC`, `pg-failsafe-test.ts` `9A7139EE9A4E7C49`, `pg-optionb-test.ts` `98A65EDB3272A2CC`.

**One similarity you should know about:** the watcher now also compares the hidden change time of four settings files. This has the same aim as Mitigation 2, but it uses Windows file times, not PostgreSQL's counters.
