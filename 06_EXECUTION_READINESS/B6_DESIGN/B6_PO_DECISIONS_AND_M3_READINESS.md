# B6: the decisions only you can make, and how ready M3 is

**30 December 2026, updated on 31 December with the proof run for `ppg_watch`, and on 1 January 2027 with the results of M3 part 1 and of the guard. Written by Claude for the Product Owner. By itself this paper approves nothing.** Every recommendation is mine and is marked as such. Nobody independent has checked it. State of the code: commit `ffa1549`, and after it `cf92804` of 1 January 2027, which holds the proof run, M3 part 1 and this paper. The guard with PPG came after that and isn't committed.

**Five answers of the Product Owner are recorded here. Everything else is still open.**

- **Decision 1** (30 December 2026), with the four changes of question 1. The full approved words are in the annex at the end.
- **Question 2** (30 December 2026), a separate watcher with its own account, in disposable installations only and under seven conditions.
- **Condition 3 of question 2** (1 January 2027): **declared met,** for disposable installations with made-up data only. By your ruling of 30 December it had been not met until then.
- **Question 3** (31 December 2026), M3 part 1, in disposable installations only.
- **The guard with PPG itself** (1 January 2027): authorized, built, tested and **accepted**, in disposable installations with made-up data only. Your words stand under question 5. Question 5 itself (the guard as a migration) is still open.

**You also authorized one proof run for `ppg_watch`** (30 December). It is done, and the results are under question 2.

**M3 part 1 is built, tested and accepted** (1 January 2027), for disposable installations. PPG itself now stops and stays stopped, and the 11 cases have run with PPG itself. What passed, what failed and what can't be guaranteed is in the [M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md).

**Words used**

| Word | Meaning |
|---|---|
| **Watcher** | A separate program that compares the PostgreSQL server with the state you approved. Decision 1 calls it "the check" |
| **Stand-in** | A small test program that plays PPG's part. It isn't PPG |
| **Guard** | A check inside PostgreSQL that refuses a save when the watcher isn't clean |
| **Disposable installation** | A throwaway PostgreSQL server on this PC with made-up data only |
| **PASS, FAIL, BLOCKED, NOT TESTED** | As in `AGENTS.md`. **LIMIT** means that no program on this PC can guarantee it. A LIMIT is never a PASS |

---

## 1. The short answer

1. **B6 is BLOCKED for three different reasons.** Some decisions are missing. PPG can stop since 1 January 2027, and the database itself refuses too, but there is no way back, and both exist in disposable installations only. And one part can't be solved by any program on this PC, because a PostgreSQL superuser or a Windows administrator stands above every program here.
2. **The three decisions for M3 part 1 are made** (section 5.1), and it is built, tested and accepted in disposable installations. You declared condition 3 met on 1 January 2027, for the same installations. The way back needs questions 4 to 8.
3. **Five more are needed before PPG can come back after a stop** (section 5.2).
4. **Three are needed before B6 can be accepted** (section 5.3). More code won't replace them.
5. **My recommendation:** build M3 in two parts, first the stop (built), then the way back. B6 stays BLOCKED meanwhile, as it did during M1 and M2.

---

## 2. Status today

| Item | Status | Where it is recorded |
|---|---|---|
| M1 and M2 | ACCEPTED within their scope: disposable installations, made-up data | M1 and M2 reports |
| M3 part 1 (PPG stops and stays stopped) | **ACCEPTED** on 1 Jan 2027, within its authorized scope: disposable installations with made-up data only. Committed on 1 Jan 2027 with this paper | Question 3; [M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md) |
| The guard, connected to PPG (rules 5 and 7 of Decision 1) | **ACCEPTED** on 1 Jan 2027, disposable installations with made-up data only. Includes the right of `ppg_watch` to read the guard's list of gaps there. Not committed | Question 5; [M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md), sections 12 and 13 |
| M3 part 2 (the way back) | **NOT AUTHORIZED** | Questions 4 to 8 |
| B6 | **BLOCKED,** for its start and its acceptance | Your words of 24 and 25 Dec 2026; gates document, section 4 |
| D-056 | **OPEN.** The rule is confirmed ("fails closed"), and since 30 Dec 2026 also what it watches and when PPG stops (Decision 1). A part is built, in disposable installations only. Missing: the way back, a new start of Windows, and everything on the development installation | `DECISION_LOG.md`, D-056 |
| `OI-017` | **OPEN** | D-101 lists what its closure needs |
| Sign-in design (Issue 3) | **NOT APPROVED** (PO-R4-26) | Sign-in design, SD11 |
| Decision 1 (what D-056 watches, and when PPG stops) | **APPROVED with four changes,** 30 Dec 2026, for development only. Built for PPG's start and its web requests, and since 1 Jan 2027 also rule 5 (the database refuses too) and rule 7 (time limits), in disposable installations. Not built: the way back, and rule 3 for command-line tools such as `seed-dev.ts` (RVD-06) | Question 1 and the annex |
| Question 2 (separate watcher, account `ppg_watch`) | **APPROVED with seven conditions,** 30 Dec 2026, for disposable installations only. **Condition 3: DECLARED MET by you on 1 Jan 2027,** for the same installations. All 11 cases have passed, on 31 Dec with the stand-in and on 1 Jan 2027 with PPG itself, and nobody but the watcher can sign in with that account while PPG serves | Question 2, "The solution of 1 January 2027" |
| Decisions 2 to 9 | Not approved. Decision 5 is answered for one folder only | `README.md` of this folder |
| RVD-01 to RVD-08, RVD-10 to RVD-12 | OPEN. "PPG itself signs everybody out" was REJECTED | Recovery addendum |
| Risks R1 to R4 | OPEN, accepted by nobody | Sign-in design, SD7.13 |
| Test 7c / DP-10 / DP-2 | FAIL / PROPOSED, NOT APPROVED / DEFERRED. The same step with the real watcher and PPG itself, on 1 Jan 2027: no false alarm, 0 of 2. That is a new result with a name of its own, and the old one stays a FAIL | Sign-in design, SD7.12; section 5.3, question 11 |
| Migration `0006` | Disposable installations only. SHA-256 `9e8a3d58cf9af174b14e775c211e5b2e89e6dd24ba2600a8ad7bba6e8ccd1009`, unchanged | M2 report; PO-R4-07 |

---

## 3. What exactly blocks B6

### 3.1 The start of B6

| Blocker | What is missing, exactly | Kind | Question |
|---|---|---|---|
| **What D-056 watches, and when PPG stops** (BL-01) | The words are approved since 30 Dec 2026. BL-01 itself closes only when you say so | Your word on closing it | 1 |
| **Unexpected databases** (BL-02), **unauthorized permissions** (BL-03), **24 hidden settings** (BL-05) | The watcher finds them. Its account is approved since 30 Dec 2026, for disposable installations only. You declared its condition 3 met on 1 January 2027, for the same installations. Since that day the watcher has run with PPG itself, in disposable installations. It has never run on the development installation. **Technically solved and tested in disposable installations** | Your word on closing them; for development also Decision 2 | 2 |
| **Unauthorized connections** (BL-04) | Refused attempts and very short connections aren't seen. Nobody has decided who reviews what | Decision, and partly a LIMIT | 9 |
| **Approval of the sign-in design** (BL-10, BL-11) | An independent check (D-097), then your approval (PO-R4-26). Codex isn't authorized | Decision, later | Section 5.4 |
| **Your permission** (BL-12) | Not given for B6. You allowed M1, M2 and M3 part 1 as separate pieces, and they closed no blocker | Decision | – |

### 3.2 The acceptance of B6

All of 3.1, and also:

| Blocker | What is missing, exactly | Kind |
|---|---|---|
| **PPG has no way back** (BL-19) | The stop and the guard are built and accepted since 1 January 2027, for disposable installations only ([M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md)). The T22 tests of the recovery and of a new start of Windows haven't run | Questions 4 to 8, then building and proof |
| **The way back contradicts itself** | The approved way deletes all sessions "as superuser". A superuser connection is itself a reason to stop, and the guard refuses that deletion | Decision (questions 4 to 8) |
| **False alarm of test databases** (BL-06) | Test 7c is FAIL. **Technically solved in disposable installations:** on 1 January 2027 the runs K4 and K5 and the repeated step of 7c passed with PPG itself. They haven't run on the development installation | Your decision (question 11); for development also Decision 2 |
| **R1 to R4** (BL-13 to BL-16) | Nobody has accepted them, and nothing on this PC removes R2 to R4 | LIMIT, then decision (question 10) |
| **B7's tests** (PO-R4-14) | 403 of 404 tests pass on PostgreSQL. One has no equivalent there: NOT TESTED. Again with the stop built in: 404 of 405 passed on 1 January 2027, and the same one is missing (one test was added at the end of M2) | Proof |

---

## 4. The controls: what exists, and how far it is proven

### 4.1 Implemented and evidenced

| Control | Evidence | Limit |
|---|---|---|
| Separate database accounts, change windows, migrations `0001` to `0005`, forced row-level security, FCP boundary, log of structure changes | Built on the development installation. You accepted B1 to B5 on 16 and 17 Dec 2026 | Tested against the database, not through PPG. No independent check |
| `verify`, a check of the whole installation | Part of B1 to B5 | Runs only when somebody starts it. It looks at 2 of the 24 hidden settings |
| Evidence folder `PPG_Dev_Evidence` | Read right of `CodexSandboxUsers` removed on 30 Dec. `tierc.evidence` and `restore.evidence`: PASS | **This folder only.** The group can still read `PPG_TierC`, `PPG_Dev` and the project folder |

### 4.2 Tested only in disposable installations

**(a) PPG's own code (M1 and M2)**

| Control | Result |
|---|---|
| Organizations, FCPs, sign-in, sign-out and accounts on PostgreSQL | 403 of 404 tests passed, plus one added later that passed with its group (23 of 23) |
| `ppg_login` has exactly its approved rights, and `ppg_app` has none of them | PASS |
| Every outcome of a sign-out, since 1 January 2027 also those during a stop | PASS |
| PPG refuses the development installation and every database without the disposable mark | PASS |
| `sessions_exist`, the question whether anybody is still signed in | In `0006` and tested. PPG doesn't use it yet |
| **PPG stops and stays stopped** (M3 part 1, new) | Every stop test passed with PPG itself. Numbers, limits and failures: [M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md) |
| **Nobody but the watcher can sign in as `ppg_watch` while PPG serves; PPG's password alone can't save; PPG ends by itself when your exception for this PC ends** (new, 1 January 2027; your declaration on condition 3 rests on the first, the other two aren't accepted yet) | PASS with PPG itself, same report, section 13 |
| **Everything of M1 and M2 again, with the stop built in** | 404 of 405 passed on 1 January 2027, and the same one is missing (one test was added at the end of M2) |

**(b) Prototypes with a stand-in. This is not evidence about PPG**

| Prototype | Last runs | What it showed |
|---|---|---|
| Watcher | `WATCHER_RUN_13`, `_14`: 93 PASS, 0 FAIL each | Finds unexpected databases, excess rights and changes to each of the 24 settings. No false alarm with 109 test databases |
| Stop at a superuser connection | `OPTION_B_RUN_10`: 53 PASS, 0 FAIL | The stand-in stopped about a tenth of a second after the connection opened, and stayed stopped through 10 restarts |
| Guard | `GUARD_DAMAGE_RUN_6`: 19 PASS; `IN_FLIGHT_RUN_11`: 19 PASS | Switching the guard off, removing it or going round it was noticed, and nothing was saved afterwards |
| Behaviour while stopped | `STOPPED_RUN_2`: 14 PASS | 500 requests to the stopped stand-in: none reached the database |
| Closed door (no superuser sign-in while PPG serves) | `DOOR_RUN_6`: 24 PASS | 632 attempts, none got in |
| PPG looks at the account `ppg_watch` itself (new, 31 December) | `self-2026-12-31-final-self`: 26 PASS, 0 FAIL | All 11 cases of question 2. The stand-in also stopped when the watcher said "clean" and that was false |

Except for the last row these are the runs of December, with the programs of 27 December (appendix C of the consolidated document). The proof run changed the watcher, the stand-in, the file of the account and some tests. How the older tests came out after that, two failures included, is under question 2. M3 part 1 changed some of these programs again; those results are in its report.

### 4.3 Proposed, not implemented

- The guard as an approved migration.
- The separate recovery account and the end of all sessions.
- Your signed approvals, and the program that checks them.
- A stop at a new start of Windows (PO-R4-18). (The stop at the end of the exception, PO-R4-19, is built since 1 January 2027.)

### 4.4 Not tested

- The closed door and a slow disk with PPG itself. (The guard was tested with PPG itself on 1 January 2027; see question 5.)
- The T22 tests that need a way back or a new start of Windows.
- The end of all sessions through a recovery account.
- Which signal tells a real start of Windows (T22.6).
- A power cut, sleep while PPG serves, more than 30 minutes of use, or more than 24 people at once. (30 minutes with 8 people, and 24 people at once, passed on 1 January 2027.)
- Isolation of real records that belong to one FCP only: no such records exist.

### 4.5 What a superuser or a Windows administrator can still do: LIMIT

**No control in this paper protects against these two.** What was measured with the stand-in:

| Risk | What stays possible | Measured |
|---|---|---|
| **R1** A change is made and put back between two looks | An account, a membership or a setting for all accounts comes and goes unseen | Noticed 0 of 10 for each kind (`WATCHER_RUN_14`). An account made and removed at once: 0 of 20 (`GUARD_DAMAGE_RUN_6`) |
| **Short superuser connections** | Work done in less than about half a second | Noticed 0 of 20 at once, 8 of 20 at 0.1 s, 14 of 20 at 0.25 s, 20 of 20 at 0.5 s |
| **Refused sign-in attempts** | The watcher doesn't see them. They stand only in the server's own log | 20 wrong passwords: none noticed |
| **R2** A superuser switches a safeguard off or falsifies its answer | Always possible | Some tricks were noticed. That is no guarantee |
| **R3** Somebody only reads | Leaves nothing to compare. The guard protects saves, not reading | Not measurable |
| **R4** Whoever controls this Windows account or PC | Can change PPG, the watcher, the records and the approved state together | Nothing here can prevent it |
| **A save already in PostgreSQL's last step** | It can become permanent after the stop if the disk is slow | 18 of 18 did, about 2 seconds later (`SLOW_DISK_RUN_3`) |

Three records on one PC are not independent evidence of each other. Real protection needs a second place and a second person (H2 to H4 in SD7.5), which is planned before a pilot.

---

## 5. The decisions

**Each question stands alone. A yes to one is never a yes to another, and none of them starts or accepts B6.** The old names are kept in brackets.

### 5.1 Needed to begin M3: three decisions

#### Question 1. What does D-056 watch, and when does PPG stop? (Decision 1)

> **ANSWERED: choice A, approved with the four changes. Product Owner, 30 December 2026.**
> I asked: "Do you approve question 1, the rule for when PPG must stop, with the four changes shown in the document?" The answer: "Approve with changes". I read "changes" as the four in the table below, because no others were named.
> **What this doesn't do** (rule 10 of the decision itself): it starts neither B6 nor M3, accepts no risk, and approves no other decision. D-056 stays OPEN: the rule is approved, but not built.

*The text below is kept as it was when I asked.*

- **The issue.** D-056 says that PPG must stop when the protected structure deviates. It doesn't say what counts as a deviation. The proposed words are in part 1 of `PPG_DECISION_1_CONSOLIDATED_2026-12-27.md`, lines 47 to 85. In short: every difference stops PPG, no answer stops PPG, every detected superuser connection stops PPG, and it stays stopped until you decide.
- **Why it matters.** Nobody can build or test a stop without knowing what must cause it.
- **Four changes are needed first,** because of what you said later or because the texts contradict each other. The original stays unchanged; these are proposals beside it:

| Place | Today | Proposed | Why |
|---|---|---|---|
| First sentence | "…the whole PostgreSQL server of the development installation" | "…the whole PostgreSQL installation that PPG uses: the development installation or a disposable test installation" | M3 would run in disposable installations only |
| Rule 5, last sentence | "Only an operator may switch the guard off, only while PPG doesn't serve, and it must be on again before PPG starts." | "This decision allows nobody to switch the guard off." | Your direction of 29 December. Question 5 settles the rest |
| Table "When PPG may start again" | Every stop needs a recovery approval | Add a line: "PPG stopped only because the database couldn't be reached: not decided here. Until it is, PPG stays stopped, and the record doesn't call it a difference." | D-056 says that an outage isn't automatically a deviation. Question 8 decides the way back |
| Below that table | It speaks of "signed" approvals | Add: "How an approval is signed is Decision 7." | Rule 10 says that Decision 7 isn't approved here |

*Rule 8 needs no change any more. It says that the operator ends the sessions, "never PPG", and that is what you decided on 30 December. The `README.md` of this folder still says otherwise.*

| Choice | Security | Daily work |
|---|---|---|
| **A.** Approve with the four changes | Strictest rule. The limits in 4.5 stay | PPG stops at every planned superuser task too. Each time you decide before it returns |
| **B.** Approve as written on 27 December | Allows an operator to switch the guard off | As A |
| **C.** A superuser connection is recorded but doesn't stop PPG | Weaker, and against your direction of 25 December | Fewer stops |
| **D.** Not now | Nothing gets worse | M3 can't begin |

- **My recommendation: A.** Not an approved decision.
- **After a yes:** the rule can be built and tested. The numbers in rule 7 (1 and 15 seconds) take effect only with the guard, so in M3 part 2.

#### Question 2. May the watcher run as its own program with its own account, in disposable installations? (part of BL-02, BL-03, BL-05)

> **ANSWERED: approved with seven conditions. Product Owner, 30 December 2026. Your words:**
>
> "I approve Question 2: a separate watcher running under its own PostgreSQL account, ppg_watch, in disposable test installations only.
>
> This approval is subject to the following conditions:
> 1. Apply least-privilege access.
> 2. The account must not read PPG application tables, passwords, credentials or secrets.
> 3. It must not modify database data, roles, permissions or settings.
> 4. Demonstrate and test its actual permissions.
> 5. Store its credentials securely outside application source code.
> 6. This approval does not authorize deployment in development or production installations.
> 7. This approval does not authorize M3 implementation yet."

**How each condition stands today,** 1 January 2027, after the tests of M3 part 1 with PPG itself. "Shown" is my word for "the tests passed". Whether a condition is met is your decision. Details: [M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md).

| | State | What is shown | What is missing |
|---|---|---|---|
| **1** Least privilege | **Shown** | The whole list of rights was compared in each database the account can open: exactly the approved ones. One right more on one column makes the test fail | – |
| **2** No tables, passwords, credentials or secrets | **Shown** | Reading PPG's tables, functions, passwords and secrets was tried in each of those databases and refused. The text of other people's commands isn't visible. The six settings that could hold a password or a command are not set | In another installation the six settings must be looked at again |
| **3** No change of data, roles, permissions or settings | **MET, declared by you on 1 January 2027** (below) | Every change of data, objects, accounts, rights and settings that was tried was refused. Temporary tables and large objects are closed too. What can't be refused, its own password and default settings, stopped PPG itself every time (cases 1 to 10). **Since 1 January 2027 nobody but the watcher gets in at all while PPG serves** | Whoever controls this Windows account, and a superuser: LIMIT |
| **4** Actual permissions tested | **Shown** | Up to 224 forbidden commands in each of four databases, PPG's own test database included: all refused. Nothing in the databases had changed afterwards | – |
| **5** Credentials outside the source code | **Shown** | The password is random and lies in the installation's own `secrets` folder, outside the project. Only this Windows user has a right on the file and its folder. PostgreSQL holds only a hash, and the server's log doesn't show the password | Whoever controls this Windows account can read it: LIMIT (R4) |
| **6** Not in development or production | **In force** | `watch_role.sql` refuses every installation without the disposable mark, and port 55432 | Nothing. Development stays Decision 2 |
| **7** No M3 yet | **Answered by question 3** | M3 part 1 was authorized on 31 December, and nothing of it was built before | – |

**Two points on condition 3. My sentence below, "It can … change nothing", was too strong:**

- **A gap that can be closed.** PostgreSQL gives every account some rights by default. `ppg_watch` could therefore make temporary tables in `postgres` and `template1`, and store "large objects" in every database it opens. That isn't PPG's data, but it is writing. These rights can be taken from everybody in the disposable installation; `save_guard.sql:54` already does it for large objects in `ppg`. The proof run didn't cover this gap. **Closed in M3 part 1:** the rights are taken from everybody in the disposable installations, and the attempts are refused.
- **A LIMIT.** PostgreSQL lets every account change its own password and its own default settings. No right can be withdrawn to prevent that. It can only be noticed. You ruled on this point, and the proof run was about it; see below.

Both rest on PostgreSQL's own manual, read on 30 December 2026: [rights that every account has by default](https://www.postgresql.org/docs/18/ddl-priv.html), and [what an account may change about itself](https://www.postgresql.org/docs/18/sql-alterrole.html).

> **RULING ON CONDITION 3. Product Owner, 30 December 2026. Your words:**
>
> "I do not approve condition 3 as fully met.
>
> I accept the proposed approach as a design direction for disposable test installations only:
>
> 1. Changes that ppg_watch can make to its own password or default settings must be detected reliably.
> 2. If the watcher cannot reliably detect or verify its own state, PPG must fail closed and remain stopped under Decision 1.
> 3. The implementation must not rely solely on the watcher's continued cooperation to detect its own tampering.
> 4. Before ppg_watch is used, demonstrate how these changes are detected, including how detection works if the watcher loses its ability to connect.
> 5. Test these cases and report actual results. Do not mark them PASS before testing.
> 6. Record this as a controlled limitation until the evidence demonstrates that the required stop behaviour works.
>
> This is not approval to use ppg_watch yet, and it does not authorize M3 implementation."

> **CONDITION 3 DECLARED MET. Product Owner, 1 January 2027.** I asked: "Do you declare condition 3 for `ppg_watch` met, for disposable test installations with made-up data only?" The answer: "Declare it met".

**Condition 3 is MET since 1 January 2027, for disposable test installations with made-up data only.** From 30 December until then it was a controlled limitation, open.

- **What the declaration rests on:** the solution and the tests with PPG itself below ("The solution of 1 January 2027"). If that solution is changed, its tests must pass again.
- **What it doesn't do:** it doesn't allow `ppg_watch` on the development installation or in production, or with real data. It closes none of BL-01 to BL-06, B6 stays BLOCKED, and D-056 stays OPEN. It accepts nothing else that was built on the same day, and no risk.
- **What stays a LIMIT, never a PASS:** a superuser, and whoever controls this Windows account (R4).

`ppg_watch` may still be used only in disposable installations, for what you authorized there.

**What the prototype did before the proof run** (line numbers of commit `ffa1549`):

- **It compared its own account like every other.** The watcher sees that an account was written again, which a new password also does, and what its default settings are (`pg-watch.ts:93-98`, `:102`). No test had ever done this to `ppg_watch` itself.
- **Gap 1: a stranger wasn't noticed.** Every connection of `ppg_watch` from this PC to its usual databases counted as the watcher's own (`pg-watch.ts:247`). Somebody who had its password could sign in unseen.
- **Gap 2: a default setting that was set and removed again left no trace.** `ppg_watch` had no approved default setting, so nothing was left to compare.
- **Gap 3: only the watcher looked.** If it wrongly said "clean", the stand-in believed it. That is what your point 3 forbids.

**All three gaps were real:** the proof run showed each of them with the unchanged prototype first.

**The design: PPG looks too.** Built in the prototype for the proof run, so with the stand-in only. PPG itself doesn't have it.

1. **The watcher knows its own connections by number.** Any other connection of `ppg_watch` is a difference. This closes gap 1.
2. **There is always a trace.** `ppg_watch` gets one approved default setting in each place where it signs in. Changing and restoring it writes it again, and that is visible. This closes gap 2.
3. **PPG looks for itself at every question,** over its own connection and as `ppg_app`. It compares with the approved state, not with the watcher's word:
   - the default settings of `ppg_watch`;
   - whether the connections of `ppg_watch` are exactly those that the watcher named in its signed answer;
   - whether the account `ppg_watch` was written again, for example with a new password.
4. **Either look alone stops PPG.** So does a look that fails, or something it can't read.

The first two of these looks need no new right: every account may read them. **The third needs one right that `ppg_app` didn't have:** to read whether this one account was written again, never a password or its hash. You allowed it for the installations of the proof run only.

**If the watcher can't connect any more,** four things can happen. Each must end in a stop, and in the proof run each did (cases 1, 7, 8 and 9):

- Its old connections stay open. PostgreSQL asks for the password only at sign-in. The watcher and PPG then both still see the change.
- Its connections are gone and it can't sign in again. It answers "can't check".
- It says nothing. PPG gets no valid answer within one second.
- It says "clean" although it has no connection. PPG sees for itself that none is there.

**The cases, and what happened with the stand-in on 31 December.** With PPG itself they ran on 1 January 2027: all 11 passed, and the [M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md) has the table. Cases 1 to 10 must each stop it, and it must stay stopped after a restart and after the repair. In case 11 it must go on.

| | Case | Unchanged prototype | Changed prototype, final run |
|---|---|---|---|
| 1 | New password, old connections stay open | PASS, stopped 2 of 2 | **PASS,** stopped 10 of 10 |
| 2 | New password, then the old one put back | PASS, 2 of 2 | **PASS,** 10 of 10 |
| 3 | Own default setting changed, in general and for one database | PASS, 2 of 2 | **PASS,** 10 of 10 |
| 4 | The same, put back between two looks | **FAIL:** the watcher noticed 0 of 2 | **PASS,** 10 of 10 |
| 5 | Somebody else signs in as `ppg_watch` and stays | **FAIL:** noticed 0 of 2, and 185 saves were accepted meanwhile | **PASS,** 10 of 10 |
| 6 | Somebody uses up all connections of `ppg_watch` (13 before, 10 now) | **FAIL,** 0 of 1 | **PASS,** 5 of 5 |
| 7 | The watcher is locked out: by a new password, by somebody who takes all connections, or after PostgreSQL was started again | Not run | **PASS,** 12 of 12 |
| 8 | The watcher is ended, or hangs | Not run again; shown in December | **PASS,** 10 of 10 |
| 9 | The watcher says "clean" although its account was changed (7 variants) | **FAIL,** 0 of 14 | **PASS,** 37 of 37 |
| 10 | PPG's own look fails, or can't read something | Not possible: that look didn't exist | **PASS:** 8 of 8 stops, and one refused start |
| 11 | Nothing is wrong: PPG must not stop | PASS: 2,982 saves in a minute, none refused | **PASS:** 2,947 saves in a minute, none refused |

- **After none of these stops was a save accepted.** The stop came at most half a second after the change, and about 1.1 seconds after the watcher began to hang.
- **It stayed stopped.** 202 starts were tried after the stops and after the repair. All were refused.
- **The one right:** `ppg_app` reads one number that changes when the account is written again. 11 ways to get at a password hash, to change that view or to change `ppg_watch` were refused.
- **Cost:** 50 saves a second before, 49 now, with 8 people. A single save took 99 thousandths of a second before and 77 now, but 143 in an earlier run with nearly the same code. So that number says little.

**The older tests, run again with the changed prototype**

| Test | December | 31 December |
|---|---|---|
| Complete watcher run, on an installation as M2 makes it | 93 PASS, before M2 | **16 PASS, then 1 FAIL, and the run ended there.** See the first point below |
| The same, in a copy outside the project whose test databases don't let `ppg_login` in | – | 93 PASS, 0 FAIL |
| Stop at a superuser connection | 53 PASS | 53 PASS, 0 FAIL |
| The watcher ends, hangs, or the database stops | 7 PASS | 7 PASS, 0 FAIL |
| Damaging the guard | 19 PASS | 19 PASS, 0 FAIL |
| Behaviour while stopped | 14 PASS | 14 PASS, 0 FAIL |
| Saves under way | 19 PASS | **17 PASS, 2 FAIL.** See the second point below |
| Closed door | 24 PASS | 25 PASS, 0 FAIL. The run before it had **1 FAIL,** because my test demanded more than is possible (see below) |
| Slow disk | 5 PASS | 5 PASS, 0 FAIL. The run before it had **1 FAIL,** because the PC slept |

**What didn't work on 31 December. Both points are older than the proof run:** the committed prototype fails the complete watcher run and "Saves under way" in the same places.

1. **The watcher doesn't know `ppg_login`,** the account that came with M2. A test database that lets `ppg_login` in counts as wrong, so no approved state can be made while one exists. For the same reason the closed door never counts as closed; the closed-door test leaves the lines of `ppg_login` out and says so in every run. Question 3 allows the correction; the proof run didn't. **Corrected in M3 part 1.**
2. **The guard's tests don't know what M1 and M2 added:** the functions `current_user_profile`, `logout`, `remove_unit_assignment_fallback` and `revoke_session`, and the table `audit_failures`. The tests are there to notice exactly that. They belong to the guard (question 5). **Corrected with the guard on 1 January 2027.**

**What went wrong on the way**

- **A mistake of mine, corrected.** I first gave `ppg_app` its right through a function with a superuser's rights. The guard rightly reported that as a way around it. It is a read-only view now, and every result of the changed prototype above is from after that correction.
- **Three time checks of "Saves under way" failed once** with that earlier version. Every save was refused there, which is the safe side. They passed twice with the final one. I don't know the cause.
- **I changed three older tests.** The right of `ppg_app` is compared exactly, instead of "nothing new". The lines of `ppg_login` are left out of the closed-door test. And that test used to call it correct that PPG goes on when somebody signs in as `ppg_watch`. I first demanded a stop instead. That was too much, because a visit this short can go unseen. Now it only records whether the visit was noticed, and that never counts as a PASS. The other runs were made before this last correction, which touches the closed-door test alone.
- **The PC slept during three runs.** Two of them failed because of that: a first copy of the complete watcher run, and the slow disk. Repeated without sleep, both passed. The third, "Saves under way", had the same result with and without sleep.

**What stays a LIMIT:**

- **A short visit isn't seen.** *(Since 1 January 2027 such a visitor doesn't get in while PPG serves; see below. This point describes the state before.)* Somebody signs in as `ppg_watch`, changes nothing and leaves at once: noticed 0 of 10 times. In the closed-door test such a visitor tried 16 forbidden commands in 31 thousandths of a second, and then two forbidden ways to sign in. All were refused, and nobody noticed the visit. A visit that changes the password or a default setting leaves a trace, and that is noticed.
- A default setting for `template0`, set and put back, leaves no trace. `ppg_watch` can't sign in there, so it has no effect.
- A watcher that lies could also name the stranger's connection as its own. PPG would then not notice that connection. It would still notice a new password or default setting. *(Closed on 1 January 2027, tested; see below.)*
- A superuser can deceive both looks.
- Whoever controls this Windows account can change the watcher and PPG alike (R4).
- A change can fall between the last look and the save (rule 7 of Decision 1).

**The solution of 1 January 2027: nobody else gets in.** Until then a stranger with the watcher's password could sign in, and PPG stopped when it noticed. A very short visit stayed unseen. Now:

1. **The account may have six connections, and the watcher holds all six all the time.** PostgreSQL refuses a seventh, whoever asks and however short the visit.
2. **If the watcher loses one, or doesn't get all six, it isn't clean.** PPG stops, or doesn't start.
3. **PPG remembers the six connections from the watcher's first answer.** A watcher that lies can't name a stranger's connection as its own later.

| Case, with PPG itself | Result |
|---|---|
| Somebody with the right password tries 200 times while PPG serves, in four databases | **PASS:** refused 200 of 200; PPG went on and saved |
| Each of the six connections is ended once, while somebody tries to sign in all the time | **PASS:** they got the free place 6 of 6 times, and PPG stopped 6 of 6 times, in two runs, within half a second. Nothing was accepted afterwards |
| Somebody signs in before the watcher starts | **PASS:** the watcher never becomes clean, an approval is refused, and so is a start |
| The watcher lies and names the stranger's connection later | **PASS:** stopped 5 of 5 |
| The older cases, with room made for a stranger on purpose | See [section 13 of the M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md) |

**What is left:** the watcher itself, whoever controls this Windows account (R4), and a superuser, whose connection stops PPG when the watcher sees it (one shorter than half a second can escape it). If PostgreSQL or the watcher restarts, somebody could come first; then PPG doesn't start. This answers points 1 to 3 of your ruling by prevention and by detection together.

**The limitation ended on 1 January 2027, with your declaration above.** The cases had run with PPG itself by then. The stand-in's results never count for PPG.

**What I changed for the proof run.** M3 part 1 changed these files again.

| File | Change | SHA-256 begins |
|---|---|---|
| `app/scripts/pg-watch.ts` | Knows its own connections by number and names them in its signed answer | `8613B011C347BAB5` |
| `app/scripts/pg-gate.ts` | The stand-in looks at the account itself, and writes down every reason for a stop | `B17F866CC8E875EE` |
| `app/db/install/watch_role.sql` | Four approved default settings, 10 connections instead of 13, and the view for `ppg_app` | `6FC55FC240B92CEC` |
| `app/scripts/pg-self-test.ts` | New: the 11 cases | `E05C1E3D189C299B` |
| `app/scripts/pg-watch-test.ts`, `app/scripts/pg-failsafe-test.ts`, `app/test/pg-watch.test.ts` | The tests named above | `10AA8AAA1978234D`, `D1C9984E3D27A92A`, `04DB18F482B32920` |

Nothing in `app/src` and no migration was changed. Every run had its own new installation in `C:\Users\HP\PPG_TierC`, in folders that begin with `self-2026-12-30-` and `self-2026-12-31-`. The final runs have `final` in their names. Each folder holds its output as `run-output.txt`.

**What I left out:** change counters and reading the server's log, because you refused both on 19 December. A trigger inside the database can't help: [PostgreSQL doesn't run these for changes to accounts](https://www.postgresql.org/docs/18/event-trigger-definition.html).

**The proof run: may I make it?**

> **ANSWERED: choice A. Product Owner, 30 December 2026.** I asked: "Do you authorize the proof run, including that one extra right for `ppg_app`?" The answer: "Authorize proof run". The authorized words:
>
> I authorize a proof run for `ppg_watch`, only in new disposable test installations with made-up data. For it Claude may change the watcher prototype `pg-watch.ts`, the stand-in `pg-gate.ts`, their tests and `watch_role.sql`. In those installations only, `ppg_app` may get one more right: to read whether the account `ppg_watch` was written again, never a password or its hash. PPG itself isn't changed. Every case in the table is run, and the actual results are reported, failures included. This isn't approval to use `ppg_watch`, it doesn't authorize M3, and nothing is committed or pushed.

| Choice | Security | Daily work |
|---|---|---|
| **A.** The proof run, with that one right | PPG can notice a new password without the watcher. `ppg_app` learns one fact more, and no secret | One test run. PPG isn't touched |
| **B.** The proof run without that right | Only the watcher can notice a new password while its connections stay open. **Your point 3 isn't met for the password** | The same |
| **C.** The watcher signs in without a password, for example with a certificate | A changed password would open nothing and lock nobody out | A larger change of the connection rules and of ADR-001. I haven't examined it |

*The text below is kept as it was when I asked question 2.*

- **The issue.** ADR-001 section 8.4 proposes that PPG's own account `ppg_app` makes the check. That account can't see 24 server settings, and PPG would be checking itself. The prototype uses a separate account, `ppg_watch`.
- **Why it matters.** The hidden settings block B6 by your decision of 25 December, and you approved no additional rights. So I can't take this account for granted.
- **Its exact rights** (`app/db/install/watch_role.sql`, SHA-256 begins `426E1B55F13F88F1`): read all server settings; connect to `ppg` and read its structure; see that an account or password was changed, never the password hash; see who is connected. **It can read no PPG table and change nothing.** The file refuses the development installation by itself.
- **One right more than in that file:** connect to the one test database that PPG uses in a test, and read its structure. Section 7 says why.
- **Please know:** the watcher has two similarities to the mitigations you refused. It notices that a row was written again, which has the same aim as Mitigation 2. It also checks that the old part of the server's log is unchanged. It uses no change counters and never searches the log for commands.

| Choice | Security | Daily work |
|---|---|---|
| **A.** Own program, own account | All 24 settings are watched. One more account, with a password of its own on this PC | A second program must run beside PPG. With an idle server it used 12 % of one processor core and 94 MB |
| **B.** `ppg_app` makes the check | The 24 settings stay unseen, so that blocker stays | One program less |
| **C.** Give `ppg_app` the right to read all settings | The application gets more rights, and it still checks itself | One program less |

- **My recommendation: A,** for disposable installations only. Not an approved decision.
- **After a yes:** the watcher can run beside the real PPG. The development installation stays a separate question (Decision 2), and the account needs an addendum to ADR-001 before that.

#### Question 3. May I build M3 part 1, "PPG stops and stays stopped"?

> **ANSWERED: choice A. Product Owner, 31 December 2026.** I asked: "Do you authorize M3 part 1 as worded in question 3?" The answer: "Authorize M3 part 1". The authorized words are the ones quoted below, unchanged.
> **What this doesn't do:** it starts no other part of B6, ends no limitation, accepts no risk and approves no other question. Condition 3 stays not met, B6 stays BLOCKED, D-056 stays OPEN.

**The plan I work to** (31 December):

| | |
|---|---|
| **Objective** | PPG itself stops, and stays stopped, in disposable installations with made-up data |
| **Done when** | All ten points of section 6 have passed with PPG itself. What hasn't passed is reported as FAIL, BLOCKED, NOT TESTED or LIMIT |
| **Order** | 1. The rights of `ppg_watch` and their tests. 2. The watcher learns `ppg_login` and PPG's one test database. 3. The stop in PPG. 4. The 11 cases and the stop tests with PPG. 5. Everything of M1 and M2 again |
| **Files that change** | In `app/src` the places every request, save and sign-out passes through, and one new file for the stop. Also the watcher, the stand-in, the file with the watcher's rights, tests and this paper |
| **Files that don't** | The three files of commit `ee97471`, all migrations, `save_guard.sql`, `DECISION_LOG.md` |
| **Risks** | PPG stops without a reason. PPG goes on although it should stop. An older test is made to pass by hiding the stop from it. Each has a test or is written down |

**Result, 1 January 2027: built, tested and ACCEPTED.** I asked: "Do you accept M3 part 1 for disposable installations, including the second right of `ppg_app`?" The answer: "Accept M3 part 1". The acceptance holds for disposable installations only. It doesn't end condition 3, accepts no risk and answers no other question.

The ten points of section 6 stand one by one in the [M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md), with what failed and what stays a LIMIT. **I named two things in it before you decided:**

- `ppg_app` got a second new right that your words don't name. It reads the numbers of the log of structure changes, so that PPG can do what you decided in PO-R4-10. It exists in the disposable installations only, and your acceptance includes it there.
- PPG stopped once without a reason, in a trial, when the watcher took more than a second to answer.

*The text below is kept as it was when I asked.*

- **The issue.** M3 isn't authorized. It is a part of B6, as M1 and M2 were, so it needs your explicit permission.
- **Why it matters.** Until PPG itself stops, all evidence is about a stand-in.
- **Proposed words:**

> I authorize M3 part 1 in disposable test installations with made-up data only. PPG may get: the question to the watcher before every operation, every save and every answer; a service record of its own, in a file outside the database; the stop, in which PPG closes its database connections and answers every request with "service stopped"; and the refusal to start after a stop, a crash or a damaged record. The watcher may learn the account `ppg_login`, and may look into the one test database that PPG uses. PPG also looks at the account `ppg_watch` itself, as my ruling on condition 3 requires. For that, `ppg_app` keeps the one extra right of the proof run, in these installations only. The seven conditions of question 2 and that ruling apply: their tests come first, and nothing is built on the account until they pass. The 11 cases are then run with PPG itself. Condition 3 stays not met until I decide otherwise. Not included: a way back, the guard, any migration, the development installation, real data, Codex, commit or push. B6 stays BLOCKED, D-056 stays OPEN, and R1 to R4 stay open and unaccepted.

| Choice | Security | Daily work |
|---|---|---|
| **A.** Part 1 now | No new exposure: made-up data, disposable installations. After a stop, a test installation is left as it is and a new one is made | First real evidence soon. Part 2 follows when you have answered 5.2 |
| **B.** All of M3 at once | The same | Nothing can begin before all eight decisions |
| **C.** Nothing until BL-02 to BL-05 are formally closed | Your start rule applied most strictly | By my proposed closing criteria the watcher must first run on the development installation. That needs Decisions 1, 2 and 3 |

- **My recommendation: A.** Not an approved decision. Questions 1 and 2 are answered, and the proof run for `ppg_watch` is done. Since then the proposed words also name the one right of `ppg_app`, the 11 cases with PPG itself, and condition 3.
- **After a yes:** section 6 describes the work and when it counts as done.

### 5.2 Needed before PPG can come back: five decisions

These are needed for M3 part 2, not for part 1. **Until they are made, a stopped PPG stays stopped. That is the safe side.**

#### Question 4. Who ends all sessions in a recovery? (RVD-01, RVD-10, RVD-11, RVD-12)

- **The issue.** After every recovery all sessions must be ended (PO-R5-01). The approved words say that the operator does it "as superuser". But every superuser connection is a new reason to stop, and the guard refuses the deletion.
- **Why it matters.** As the words stand, a recovery either switches the guard off or never ends.

| Choice | Security | Daily work |
|---|---|---|
| **A.** A separate account `ppg_recovery` that can do only this one thing | No superuser after your approval. The worst it can do is make everybody sign in again. One more account and one named exception in the guard | One approval from you for each recovery |
| **B.** The superuser does it, with an exception in the guard for a superuser | The most powerful account works in every recovery | You review and approve twice each time |
| **C.** The superuser does it, with the guard off for one transaction | Gives up "the guard is never switched off" | You review and approve twice each time |

You rejected that PPG itself does it, so it isn't offered. A new installation for every recovery works only for made-up data and is no answer for real data.

**Choice A needs four separate answers, and works only if all four are yes:**

| | Question |
|---|---|
| **RVD-01** | May "as superuser" in the approved list (SD6) become "as `ppg_recovery`", with every other word unchanged? |
| **RVD-10** | May this account exist, with exactly three rights: connect to `ppg`, use the schema `ppg_api`, run `end_all_sessions`? |
| **RVD-11** | May the guard let this one account delete sessions during an open recovery, and nothing else? |
| **RVD-12** | May the watcher tolerate it then, under the five conditions in section 7.1 of the recovery addendum? |

- **My recommendation: A.** Not an approved decision. It keeps `ppg_login` exactly as you approved it.
- **After a yes:** I write the exact specification, and then it can be built in a disposable installation once you allow part 2.

#### Question 5. The guard inside the database (Decision 9)

- **The issue.** PPG's own questions aren't enough. A forgotten path, or another program with PPG's password, could still save. Rule 5 of Decision 1 therefore asks the database to refuse as well.
- **Why it matters.** Without the guard there is no enforced limit for a save that was already under way when the difference appeared.
- **Words:** part 7.4 of the consolidated document. Two changes are needed. Rule 7 would become: "Nobody switches the guard off." Rule 5 would add: "The only exception is the recovery account, if I approve it."

| Choice | Security | Daily work |
|---|---|---|
| **A.** Approve with the two changes | The strongest that was tested. It doesn't hold back a superuser | With the stand-in: about 0.1 s for each save, 38 saves a second with 8 people, and 8 of 2,288 good saves refused although nothing was wrong. A save with 1,000 rows went through, one with 4,000 didn't |
| **B.** Approve, but an operator may switch it off for maintenance | A gap each time | Easier maintenance |
| **C.** No guard | Rules 5 and 7 of Decision 1 can't be met | Fastest |

- **My recommendation: A.** Not an approved decision.
- **Done on 1 January 2027, for disposable installations only.** The Product Owner authorized connecting the guard to PPG and testing it, with made-up data. Results and limits: [M3 part 1 report, section 12](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md). The choice above, the two changes of words and the migration are still open.
- **ACCEPTED on 1 January 2027.** Your words: "I accept the Database Guard integration for disposable test installations using synthetic data only. I also explicitly approve the additional `ppg_watch` permission to read the guard's gap list, strictly within those disposable test installations. This approval does not extend to development or production databases, real data, or real FCP environments." You named its limits with it: a superuser may still disable the guard, and it isn't complete protection.
- **Added after your acceptance, as you asked (not accepted yet):** a program that has PPG's password and falsely claims that it asked can't save any more. Every save must show a secret text that only the running PPG and the watcher know. And when PPG stops, its record names the saves whose user may have got no answer. Results: [section 13 of the M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md).
- **After a yes:** the guard gets a migration of its own, and you approve its exact SHA-256 separately. Two questions then follow: how made-up users are created (RVD-06), and how PPG's own tests run with the guard (RVD-07).

#### Question 6. Are your approvals signed with your own key? (Decision 7)

- **The issue.** In development only you may let PPG resume (PO-R4-15). A plain file can't show whether you wrote it or somebody else did.
- **Why it matters.** Otherwise anybody who uses this Windows account, a program included, could write "approved".

| Choice | Security | Daily work |
|---|---|---|
| **A.** A key that opens only with a passphrase you alone know | Shows that your key was used. Doesn't help if somebody records what you type on this PC | You type a passphrase for each approval. If the key is lost, you need a new one |
| **B.** A plain approval file | Proves nothing about who wrote it | Easiest |
| **C.** A second device | Strongest | Costs money. I have no price |

- **My recommendation: A,** the rule only. Not an approved decision. You try the command yourself in a throwaway installation before it counts, and I never see the passphrase.
- **After a yes:** the approval file and the program that checks it can be specified and built.

#### Question 7. Which stops may lead to an ordinary recovery? (RVD-02, RVD-03, RVD-04)

- **The issue.** You allowed five recovery types, A to E. Type A is "PPG noticed a difference". Three kinds of stop aren't assigned to any type.
- **Why it matters.** A stop without a type has no permitted way back.

| | May this stop count as type A? | My recommendation | If no |
|---|---|---|---|
| **RVD-02** | PPG found a superuser connection | Yes | PPG stays stopped for good after each one |
| **RVD-03** | The watcher gave no valid answer, although the database could be reached | Yes | The same |
| **RVD-04** | The guard refused 20 saves in a row, although the watcher was clean | Yes | The same |

- **Consequences of a yes:** security stays the same, because you still review and approve each time, and everybody signs in again. In daily work each such stop costs one approval.
- **After a yes:** the stop record gets fixed codes, and the approval program can check the type instead of believing it. The recommendations are mine, not approved decisions.

#### Question 8. How does PPG come back after an ordinary database outage? (RVD-05)

- **The issue.** The texts contradict each other. D-056 says that an outage isn't automatically a deviation. The proposed Decision 1 stops PPG when there is no answer. A recovery signs everybody out, but PO-R5-03 forbids that for ordinary outages.
- **Why it matters.** As it stands, PPG has no permitted way back after PostgreSQL was merely restarted.

| Choice | Security | Daily work |
|---|---|---|
| **A.** A separate kind of approval from you. It ends no session | Nobody watched while the database was away, so a person looks before PPG returns | One approval for each outage |
| **B.** PPG returns by itself when a complete comparison finds nothing | What was changed and put back during the outage may stay unseen | No work for you |
| **C.** Treat it as a recovery | As A | Everybody signs in again. PO-R5-03 would have to change |

- **My recommendation: A,** for development. Not an approved decision. For a pilot this must be asked again, because a tender deadline can't wait for one person.
- **After a yes:** the outage can be tested in M3 part 2.

### 5.3 Needed before B6 can be accepted: three decisions

#### Question 9. What is enough for "unauthorized connections"? (BL-04, Decision 6)

- **The issue.** You require that such attempts and connections are detected, recorded and reviewed. The watcher sees connections that stay open for about half a second or longer. Refused and shorter ones stand only in the server's own log.
- **Why it matters.** This requirement blocks B6 by your decision of 24 December. Better code in the watcher can't close the gap, because there is nothing left to see.

| Choice | Security | Daily work |
|---|---|---|
| **A.** Close the door (Decision 6: no superuser can sign in while PPG serves), and a named person reads the server's log by hand at fixed times | Prevents most of what the watcher misses. Reading by hand finds things late, and a superuser can switch the log off: LIMIT | Changing the rules file for each maintenance task. Reading time for you, since the reviewer may not be the operator. An addendum to ADR-001 |
| **B.** Only reading by hand | Finds things late, prevents nothing | Reading time |
| **C.** Leave it open | The gap stays, and so does the blocker | None |

Reading the log automatically is Mitigation 3. You refused it, so it isn't offered.

- **My recommendation: A,** asked after M3 part 2. Not an approved decision.
- **After a yes:** the door can be built in a disposable installation. BL-04 closes only when you say so.

**What is left of the scope of D-056, exactly** (1 January 2027). The rule itself is approved (Decision 1). What is built and tested watches databases, permissions, accounts, all 24 hidden settings, connection rules, program files and open connections. Undecided is only this:

| | Undecided | What follows from it | Evidence there is |
|---|---|---|---|
| 1 | **Refused and very short sign-ins** (this question) | Until you decide, BL-04 blocks B6. Nothing in PostgreSQL shows them afterwards except its own log | 20 wrong passwords: none noticed by the watcher, all in the log. For `ppg_watch` a short visit is impossible now |
| 2 | **The approved values of the 24 settings** (Decision 3) | The watcher compares with values that I chose for the test installation. Nobody has approved them | A change to each of the 24 stopped PPG itself: [section 13 of the M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md) |
| 3 | **R1 to R4** (question 10) | LIMIT; no program on this PC removes them | Section 4.5 |
| 4 | **Whether BL-01, BL-02, BL-03 and BL-05 are closed** | They close only on your word, each by itself | Sections 3.1 and 4 |

**One more part of D-056 needs something only this PC can give:** PPG must wait for your approval after every new start of Windows (PO-R4-18), and the way it notices that must be tested first. That test needs this PC restarted, shut down and switched on again, and sent to sleep for long (hibernation). I can't do that while I work on it, and after such a stop PPG has no way back yet. So it belongs to M3 part 2.

#### Question 10. How are R1 to R4 handled? (BL-13 to BL-16)

- **The issue.** B6 can't be accepted while they are open, and no program on this PC can close R2, R3 or R4.
- **Why it matters.** Even if every M3 test passes, B6 can't be accepted without this decision, and M4 (PPG on the development installation) waits for that acceptance.

| Choice | Security | Daily work |
|---|---|---|
| **A.** They stay open. Work goes on with made-up data in disposable installations. B6 stays not accepted | No risk is accepted | M4 can't begin under today's order |
| **B.** An independent control first: another computer that receives PPG's records, held by a second person | The only choice that makes tampering visible to somebody else. It still doesn't prevent it | A second device or a rented server, and a person you trust. I have no price |
| **C.** M4 may begin with made-up data while B6 stays not accepted | No risk is accepted, but the order in the roadmap changes | You decide it when M3 is done |
| **D.** You write an exception in your own words, for each risk by itself | The risk is then yours | None |

- **My recommendation: A for now, and B before any pilot.** Not an approved decision. I don't recommend D, and I don't assume it.
- **After a decision:** with A, M3 goes on. With B, the control can be designed for the host (`OI-124`).

#### Question 11. May DP-10 be closed as not needed? (DP-10, BL-06, Test 7c)

- **The issue.** DP-10 proposed that PPG's check ignores all other databases, so that test databases set off no false alarm. You didn't adopt it, because an unauthorized database would then go unseen. It has stood as PROPOSED, NOT APPROVED since.
- **What has changed.** The watcher ignores no database. It tells an approved test database from any other by its line in the register of test databases, not by its name. Tested with PPG itself on 1 January 2027, in a disposable installation:

| Your conditions of 25 December for BL-06 | Result |
|---|---|
| 1. An approved test database gives no false alarm | **PASS:** the step of Test 7c, twice: 0 alarms. Made and dropped again, twice (K4): 0 alarms. 109 made and dropped while the watcher looked (without PPG): 0 alarms. Details: [section 13 of the M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md) |
| 2. An unexpected database is detected | **PASS:** 4 of 4 (K5), after about 5 to 6 seconds; 15 are allowed. It stays found after the database is gone |
| 3. and 4. A real unauthorized change is detected, also while a test database is being made | **PASS:** 4 kinds of change, 4 of 4, and only the real change was named |
| 5. Detection doesn't depend on names alone | **PASS:** it goes by the register |
| 6. Monitoring stays reliable when databases come and go during operation | **PASS for the watcher.** PPG itself can't serve meanwhile, because only a superuser makes databases, and a superuser's connection stops PPG (Decision 1) |
| 7. PPG gets no excessive rights | **PASS:** none for this |

- **One part of DP-10 can't be met at all now.** It demands that PPG goes on while a test database is made. Decision 1, which you approved later, demands that PPG stops then. Tested: it stops, because of the superuser and not because of the database.

| Choice | Security | Daily work |
|---|---|---|
| **A.** DP-10 is closed as not needed. The result of 1 January settles the false alarm for disposable installations. The recorded Test 7c stays a FAIL for good, because it measured a mechanism you refused | Every other database is still noticed | Test databases are made while PPG is ended, as today |
| **B.** DP-10 stays open | The same | The same, and BL-06 goes on blocking the acceptance |
| **C.** DP-10 is adopted | Weaker: an unauthorized database goes unseen. Point (a) contradicts Decision 1 | – |

- **My recommendation: A.** Not an approved decision.

### 5.4 Not needed now

| Item | Needed when |
|---|---|
| **Decision 2,** the watcher on the development installation | Before M4. Not ready: PPG can hold 7 connections, its own look included, and the watcher 6. Together that is 13 of the 17 places that PostgreSQL leaves free by default. That question (U11) is answered; the review of the final programs isn't |
| **Decision 3,** the approved values of the 24 settings | With Decision 2. The tests use values made for the test installation |
| **Decision 8,** the very first start | Before M4. In tests, the set-up supplies a made-up first approval |
| **RVD-06, RVD-07** | After question 5 |
| **RVD-08,** PostgreSQL refuses structure commands outside a window | Before a pilot. I recommend "not now" |
| **BL-06,** runs K4 and K5 on the development installation | With a test day there. In a disposable installation both passed on 1 January 2027 |
| **Independent check, then approval of the sign-in design** (D-097, PO-R4-26) | Before the acceptance of B6. Codex isn't authorized |
| **Migration `0006`** for development or production | Before M4, with your approval of its exact SHA-256 |
| **D-104:** does it mean that a takeover is suspected? | Before anybody relies on your F-02 acceptance. Only you can say; I make no recommendation |
| **Your decisions of 19 to 30 December** in `DECISION_LOG.md` | When you lift the hold. Until then they stand only in the reports and in this folder |

### 5.5 Refused, and not brought back here

PPG itself signs everybody out (30 December). Mitigation 2, PostgreSQL's change counters, and Mitigation 3, automatic reading of the server's log (19 December). **The old Decision 4 and Request 2 are narrow forms of these two, so I don't propose them,** although the `README.md` of this folder still lists Decision 4 as ready to ask. DP-10 also stays not adopted.

---

## 6. Recommended engineering direction

**A recommendation, not an approved decision.**

| | M3 part 1: stop and stay stopped | M3 part 2: come back |
|---|---|---|
| **Needs** | Nothing more. Questions 1 to 3 are answered, and it is built and tested | Questions 4 to 8, and your permission to build |
| **Contains** | The questions to the watcher, the service record, the stop, the refusal to start. The guard came after it, by your separate authorization | Your signed approval, the end of all sessions, the way back after an outage |
| **New migration** | None | Yes, each with your approval of its SHA-256 |
| **Where** | Disposable installations only | Disposable installations only |

**Part 1 counts as done only when all of this has passed with PPG itself.** The result of each point is in the [M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md).

1. PPG stops at an unexpected database, an excess right, a foreign connection, a superuser connection and a change to each of the 24 settings (T22.1, and the watcher's own tests).
2. PPG stops at every new number in the log of structure changes, also when the change was undone (PO-R4-10; T22.8, T22.14 (a) to (d)).
3. PPG stops when the watcher doesn't answer.
4. A stopped PPG has no connection to the database. Every request gets "service stopped", and nothing is read or saved.
5. It stays stopped: after ten restarts, after the difference is repaired, and after a crash (T22.3, T22.4, T22.7, and T22.5 for those cases).
6. It refuses to start when its record is missing, damaged or can't be written (T22.2, T22.10, T22.11, T22.12, T22.19).
7. A sign-out during the stop tells the truth: it wasn't carried out (T14.L12a up to the recovery, T14.L12b).
8. Everything of M1 and M2 still passes.
9. Each LIMIT of section 4.5 stands in its own list and is never counted as a PASS.
10. **Before anything else is built on it,** `ppg_watch` has exactly its approved rights, compared as a whole. Everything conditions 2 and 3 forbid is tried and refused, in every database it can open. What can't be refused, its own password and default settings, stops PPG in every case of the table under question 2, also when the watcher is silent or wrong.

**What part 1 would not show:** a way back, a new start of Windows, or anything about the development installation. (Rules 5 and 7 came with the guard.) **D-056 would stay OPEN.**

---

## 7. How ready M3 is

| Subject | Finding |
|---|---|
| **One place for the question before each save** | Used in M3 part 1. Before it: every transaction of PPG passes through `app/src/postgres.ts:40-48`. The question fits just before the save (line 46), so `app/src/pg.ts` stays unchanged |
| **One place for the question before each request** | Used in M3 part 1. Before it: every request under `/api/` passes through `app/src/app.ts:55` |
| **Prototypes to build on** | `pg-watch.ts` (858 lines), `pg-gate.ts` (284), `save_guard.sql` (108). They are proposals. The 7 older type errors in the D-056 prototypes are corrected since 1 January 2027 |
| **Gap: the watcher doesn't know `ppg_login`** | **Closed in M3 part 1.** Before it: known (RVG-09), and since 31 December also shown by two tests that fail or have to leave it out (question 2). The places are `pg-watch.ts:251`, `:258` and `:339` |
| **Gap, new: PPG and the watcher look at different databases** | PPG accepts only databases named `ppg_test_…` (`postgres.ts:17`). The watcher looks inside `postgres`, `template1` and `ppg` only (`pg-watch.ts:59`). Together they would miss structure changes in the very database PPG uses. **My way out:** the watcher also looks into that one test database (questions 2 and 3). The other way, letting PPG use `ppg`, would loosen a refusal that an accepted M1 test requires (`one-path.ts:150-155`), so I don't propose it. **Closed in M3 part 1:** the watcher looks into that one test database, tested |
| **Gap, new: PPG's existing tests work as superuser** | **Solved in M3 part 1** as described here. The test runner holds a superuser connection (`pg-groups.ts:296`). With the stop in place, that alone would stop PPG in all 403 tests. PPG must have no off switch. So only the test program may supply an "all clean" answer, never a setting. ADR-001 (T19b) uses the same idea |
| **Risk: time** | Your exception for this PC ends when B9 is finished or on 31 March 2027 at 02:00 Rwanda time, whichever comes first (PO-R4-19). After that PPG on PostgreSQL serves nobody until you decide anew. Since 1 January 2027 PPG does this by itself, and its tests with the real watcher fail from then on too |

**In one line:** M3 part 1 is built, tested and accepted. M3 part 2 isn't ready: it needs questions 4 to 8.

---

## 8. Safe work that needs none of these decisions

All of it is paper. None of it touches application code, a database or a protected file.

| Work | Result |
|---|---|
| **The stop codes, the approval file and the approval program** (RVT-01) | One specification. What depends on questions 4 to 8 is marked "undecided" |
| **How made-up users, PPG's tests and damaged rows work with a guard that is always on** (RVT-06) | One note. It prepares question 5 |
| **A review package for `0006`** | What it does, its SHA-256 and its test evidence, ready for your later review |
| **A list of the 24 settings** | Proposed value and the value measured in a disposable installation, side by side. It prepares Decision 3 |

**Since 1 January 2027 code goes on too:** you asked for the technical work on the blockers of B6, in disposable installations. What came of it is in section 13 of the [M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md). M3 part 2 isn't authorized, and every other feature needs its own gate.

---

## 9. What is allowed, and what isn't

| Allowed today | Needs your decision first | Not allowed |
|---|---|---|
| The paper work of section 8 | Any use of the account `ppg_watch` beyond your words of question 3 | PPG itself signs everybody out |
| M3 part 1, in the words of question 3 | M3 part 2 (questions 4 to 8) | Mitigations 2 and 3 |
| The guard, and the technical work on the blockers of B6, in disposable installations with made-up data (1 January 2027) | The watcher on the development installation | Changing `app/src/pg.ts` or the other two files of commit `ee97471` |
| | `0006` outside disposable installations | Real people, real FCP codes or real records in PostgreSQL |
| | Codex or any other outside review | Starting or changing the development installation |
| | Commit, push, pull request | Changing rights on `PPG_TierC` or `PPG_Dev` |
| | Recording decisions in `DECISION_LOG.md` | Counting a LIMIT or an untested point as a PASS |

---

## 10. Records that are out of date

I changed none of them, because this task allows only this one new file.

| Record | What is out of date |
|---|---|
| `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md`, section 1 (line 12) and the rows B6 and B7 (lines 173 and 174) | They describe the state after M1 ("without signing in", 282 of 324 tests), not after M2 (403 of 404) |
| `README.md` of this folder | Says that Decision 1 is waiting and that its rule 8 needs new words, and that Decision 4 is ready to ask (see 5.1 and 5.5). It doesn't list this paper |
| `DECISION_LOG.md` | Your approvals of Decision 1 and question 2, your ruling on condition 3 and your declaration that it is met, your authorizations of the proof run and of M3 part 1, and your acceptances of M3 part 1 and of the guard aren't recorded there. You told me not to change that file, so they have no Decision ID |
| `DOCUMENT_REGISTER.md`, the line of the M3 part 1 report | Says that condition 3 for `ppg_watch` stays not met. You declared it met on 1 January 2027 |
| M2 report | Says "Nothing is committed". Since then: `ffa1549` |
| `BACKUP_PROCEDURE.md` | The backup of 30 December isn't recorded yet |

---

## 11. Sources

| Source | Used for |
|---|---|
| `AGENTS.md`, `CLAUDE.md`, `DECISION_LOG.md` (D-056, D-097, D-101, D-103, D-104), `OPEN_ISSUES.md`, `SECURITY_GOVERNANCE.md`, `SYSTEM_ARCHITECTURE.md` | Rules, decisions and statuses |
| `IMPLEMENTATION_ROADMAP.md`, `EXECUTION_READINESS_GATES.md`, the build plan of 16 December | M3, M4, B1 to B9 |
| [ADR-001](../../03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md), section 8.4 and tests T19b and T22 | The approved architecture |
| [M1 report](../M1_IMPLEMENTATION_REPORT_2026-12-30.md), [M2 report](../M2_IMPLEMENTATION_REPORT_2026-12-30.md) | Results of M1 and M2 |
| [M3 part 1 report](../M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md) | What M3 part 1 built, and its results |
| [Your decisions of 19 December](PRODUCT_OWNER_DECISIONS_2026-12-19.md) | PO-R4 and PO-R5 |
| [Sign-in design, Issue 3](PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_3_PROPOSED_2026-12-24.md), A9, SD2.8, SD6, SD7, SD8.4, SD8.6, SD11 | Your words of 24 and 25 December, risks, tests |
| [Consolidated document](PPG_DECISION_1_CONSOLIDATED_2026-12-27.md), parts 1, 7 and 8 | Decisions 1, 7 and 9, BL-06 |
| [Recovery review](PPG_RECOVERY_DESIGN_REVIEW_AND_NEXT_MILESTONE.md) and [addendum](PPG_RECOVERY_DESIGN_ADDENDUM_2026-12-30.md) | RVD-01 to RVD-12 |
| [Engineering report](PPG_OI-017_B6_BLOCKERS_ENGINEERING_REPORT_2026-12-25.md), sections 4, 11 and 12 | BL-01 to BL-32, requests |
| Test outputs in `90_ARCHIVE/04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_B6_BLOCKERS_2026-12-25/` | The numbers in 4.2 and 4.5 |
| `app/src/postgres.ts`, `pg.ts`, `app.ts`; `app/scripts/pg-watch.ts`, `pg-gate.ts`; `app/db/install/watch_role.sql`, `save_guard.sql` | Read only, for section 7 |

For the proof run of 30 and 31 December, the numbers under question 2 come from the outputs in `C:\Users\HP\PPG_TierC` that are named there. The results of M3 part 1 come from the outputs named in its report. For everything else no test was run for this paper, and every number comes from the runs named above.

---

## Annex: Decision 1 as approved on 30 December 2026

These are lines 47 to 85 of `PPG_DECISION_1_CONSOLIDATED_2026-12-27.md`, word for word, with the four changes of question 1 put in. Two headings lost the note "unchanged"; nothing else differs. The original file wasn't changed. If the two differ, this annex is what you approved.

> **Decision 1. What D-056 watches, and when PPG stops (development only)**
>
> D-056 covers the whole PostgreSQL installation that PPG uses: the development installation or a disposable test installation: every database, account, ownership, membership, right, setting, connection rule and connection. No database is ignored. A separate program, **the check**, compares all of it with the state I approved. PPG's own database, `postgres` and `template1` are also compared from the inside. The registered test databases, their template and `template0` are compared from the outside only: that they are the expected ones, who owns them, who may use them, and their settings.
>
> 1. **Every difference stops PPG.** Any difference from the state I approved stops PPG. A change that was put back counts as a difference wherever it leaves a trace.
> 2. **No answer stops PPG.** PPG asks the check before every operation, before every save, and before it gives out anything it read. Without a fresh and clean answer PPG accepts nothing, saves nothing, and stops. "Fresh" means: after this very question was asked, the check made a **quick look**. It saw who is connected, whether the server's settings files are as approved, and whether anything was written in the lists of accounts, rights, settings and databases or in the structure of PPG's database. What was written isn't clean until a **complete comparison** of the server has judged it.
> 3. **"Operation"** means everything PPG does for a person, another program or a timer that reads PPG's data, changes it or answers from it: every web request under `/api/`, every start, every command-line tool and every scheduled task, also those added later.
> 4. **"Save"** means every COMMIT that adds, changes or deletes at least one row in PPG's tables, whatever program sent it. That includes sign-ins, failed sign-ins, sign-outs, refused requests and the deletion of expired sessions.
> 5. **The database refuses too.** PPG's own questions aren't enough. The database itself must refuse every save while the check isn't clean, while nobody checks, while PPG doesn't serve, and when the check wasn't asked just before. Rule 7 says from which moment. This holds for every way of saving, also for one that was forgotten or is added later. This guard can't protect itself against a superuser or the owner of a table. So a guard that is missing, changed, switched off or can be bypassed counts as a difference: PPG stops, and it doesn't start while that is so. This decision allows nobody to switch the guard off.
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

**What counts as a superuser connection** (part of the decision)

| | A connection to the PostgreSQL server counts if one of these is true |
|---|---|
| 1 | Its account is a superuser. The account's rights decide, not the name `postgres` |
| 2 | Its account can become a superuser, because it is a member of a superuser role |
| 3 | It signed in as a superuser and now acts as another account |
| 4 | Its account can't be determined |

**When PPG may start again** (part of the decision)

| Situation | What is needed |
|---|---|
| PPG was stopped, crashed, or was ended by force | Your signed **recovery approval** |
| PPG was ended in an orderly way for planned maintenance | Your signed **maintenance approval**, after the work |
| PPG was ended in an orderly way, and the same watcher saw nothing at all since | No approval. This is an ordinary restart |
| PPG's very first start | Your signed **first-start approval** (Decision 8) |
| PPG stopped only because the database couldn't be reached | Not decided here. Until it is, PPG stays stopped, and the record doesn't call it a difference |

An approval names the stop it answers, the approved state of the database, and the last line of the watcher's record. It works once.

How an approval is signed is Decision 7.
