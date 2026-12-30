# PPG: Recovery design review and next milestone

| | |
|---|---|
| **Date** | 30 December 2026 |
| **Written by** | Claude. No independent person has checked it |
| **Status** | Review and proposal. **Nothing new in it is approved, built or tested** |
| **Files reviewed** | The working files of 30 December 2026 on top of commit `ee97471`, whose approval is open. Fingerprints: section 9 |
| **Unchanged** | OI-017 OPEN. D-056 OPEN. B6 BLOCKED. BL-01 to BL-06 not closed. Test 7c FAIL. DP-10 PROPOSED, NOT APPROVED. DP-2 DEFERRED. R1 to R4 OPEN. Decisions 1 to 9 not approved |

**IDs.** `RVG` (gap), `RVC` (change), `RVD` (decision), `RVT` (task), `RVM` (milestone) and `RVA` (acceptance criterion) are working IDs of this document only. No existing ID is changed or replaced. You give the final decision numbers; D-105 to D-124 are already proposed for your answers of 19 December.

| Word | Meaning |
|---|---|
| **Session** | One row in the table `ppg_identity.sessions`. It keeps one person signed in to PPG. It isn't a PostgreSQL connection |
| **Watcher** | The separate program that compares the server with the approved state and answers PPG's questions |
| **Guard** | The check inside PostgreSQL that runs at the end of every save |
| **Stand-in** | A small program that plays PPG's part in the tests |
| **Service record** | PPG's own file that says whether it may serve. One line for each event |
| **Types A to E** | What happened (PO-R5-03). The *routes* A to D are something else: how damage is repaired |
| **Option B** | Your direction of 25 December: a detected superuser connection stops PPG. The words (Decision 1) aren't approved |
| **R1 to R4** | The open risks: R1 changed and put back between two looks; R2 a superuser switches off or falsifies the safeguards; R3 somebody only reads; R4 whoever controls this PC |

| Label | Meaning |
|---|---|
| **TESTED** | On a throwaway installation, with the stand-in, made-up data and a made-up key |
| **CODE ONLY** | Read in the source, never run |
| **LIMIT** | This design can't fix it. Never a PASS |
| **OPEN** | Not decided or not solved |

**Short names.** SD and EV: the sign-in design, issue 3. CD: the consolidated document on Decision 1. ER: the engineering report of 25 December. BP: the build plan. "l." is a line number. Full paths: section 9.

---

## 1. Executive Summary

**Current position**

- PPG itself has no recovery. It runs on SQLite and uses none of the parts described here.
- With the stand-in, stopping at what the watcher sees and staying stopped are TESTED (`OPTION_B_RUN_10.txt`: 53 PASS, 0 FAIL, 10 recorded measurements or limits).
- Coming back is incomplete. Nobody signs the users out, a stop has no type, and a damaged service record has no way back.
- If the guard is never switched off, three more things have no way today: new made-up users, PPG's own tests in test databases, and the repair of damaged rows.

**Recommended technical direction**

1. The guard stays on all the time, without an exception.
2. You sign one approval file for each recovery. A small program checks it and writes one line. It never touches the database.
3. PPG signs everybody out itself, at its start after your approval and before it serves anybody. This goes through the guard like every other save, and the database allows it only during such a start.

**Point 3 replaces the deletion account that I proposed in the chat on 30 December.** That account needed an opening in the guard. Point 3 needs none, but it has a price: the list you approved says "Never `ppg_app` or `ppg_login`" for this step (SD6, l.1068). So it needs your decision (RVD-01).

**Main remaining risks**

- A superuser, or whoever controls this PC, can switch off or falsify every safeguard. All records lie on this one PC (R2, R4: OPEN).
- What is changed and put back between two looks can stay unseen (R1: OPEN). Reading has no guard (R3: OPEN).
- After a stop because of a superuser connection, a silent watcher or a normal database outage, no permitted way back exists yet.
- No approval can be proven to be yours. All tests used a made-up key (Decision 7).

**Ready for implementation or testing?** **No, for both.** The entry criteria in 5.5 aren't met. The next step is one decision on paper: RVD-01.

---

## 2. Recommended Recovery Architecture

Everything in this section is a proposal, unless a cell says otherwise.

### 2.1 Components and responsibilities

| Component | What it does in a recovery | State today |
|---|---|---|
| **You, the Product Owner** | You review the stop and sign one approval file. In development only you approve (PO-R4-15) | Decided. How you sign is Decision 7, not approved |
| **Operator** | Keeps the evidence, investigates, repairs, runs the approval program, starts PPG. Never approves | Proposed (SD7.4) |
| **Watcher** (`pg-watch.ts`) | Compares the server with the approved state and answers PPG. *New:* it permits the sign-out only during a recovery start, and checks by itself that no session is left | TESTED. The new part isn't built |
| **Guard** (`save_guard.sql`) | Refuses every save unless the watcher is clean, PPG serves and PPG has just asked. Always on | TESTED. Decision 9, not approved |
| **Approval program** | Checks your signed file and writes one line into the service record. Signs in to no database | The core is TESTED (`approve()` in `pg-gate.ts`). Types, damaged records and protection against a second writer aren't built |
| **Service record** | Says whether PPG may serve | TESTED as a chain of lines. Stop codes and the line `sessions_ended` aren't built |
| **PPG**, today the stand-in (`pg-gate.ts`) | Checks the record and the approval at its start, signs everybody out, then serves | The start check is TESTED with the stand-in. The sign-out isn't built. PPG itself has none of it |
| **Two database functions** | `end_all_sessions` deletes the session rows. `sessions_exist` answers yes or no | Not built. `sessions_exist` is on your approved list (SD6, l.1054) |

### 2.2 Recovery sequence, step by step

| # | Who | Step |
|---|---|---|
| 1 | PPG | Stops and writes the reason as codes. If that line can't be written, the last line stays `started`, and the next start refuses (TESTED, `OPTION_B_RUN_10.txt:50`) |
| 2 | Operator | Copies the service record, the watcher's record and the server's log. Saves the list of structure changes and the list of sessions, without token fingerprints |
| 3 | Operator | Finds the cause and repairs by route A, B, C or D (SD7.4). A superuser may be needed here. Each such connection that the watcher sees stands in its record and is part of your review. The guard stays on, so damaged rows can't be repaired in place (RVG-10) |
| 4 | Operator, you | All superuser connections end. The watcher proposes the present state as a file. You approve that state by its SHA-256. After that the watcher must be clean |
| 5 | You | Sign **one approval file**: the reference, the type, what happened, why the sessions must end, and what exactly it answers |
| 6 | Approval program | Checks everything and writes **one line**, `approved`. If anything doesn't fit, it writes nothing |
| 7 | PPG | Takes its port, checks the record and the approval again, gets a fresh and clean answer, writes `started`. **It serves nobody yet** |
| 8 | PPG | Signs everybody out: deletes all session rows in steps of at most 200. Each step is an ordinary save that the guard checks |
| 9 | PPG, then the watcher | PPG asks whether a session is left. If not, it writes `sessions_ended` with the reference and the number. The watcher then asks the same by itself, and only then is it clean |
| 10 | PPG | Serves. Everybody signs in again |
| 11 | Operator | Compares the three records: your file, the service record, the server's log. The result goes into a second file. If they don't agree, PPG is ended (type E) |

Steps 8 and 9 never run for an ordinary restart, planned maintenance, a normal outage or one person's sign-out (PO-R5-03). At a first start PPG only asks whether a session exists (RVC-06).

**Why PPG itself should sign everybody out: the four ways compared**

| | **1. PPG at its start (recommended)** | **2. A deletion account** (proposed in the chat on 30 December) | **3. The operator as superuser** (on your approved list) | **4. A recovery number** |
|---|---|---|---|---|
| How | PPG deletes the rows after your approval, before it serves | A separate account deletes them before the approval line is written | The guard is switched off, the rows are deleted, the guard is switched on again | PPG mixes each token with a number that changes at every recovery, so old tokens fit no row |
| The guard | Always on, unchanged | Needs one opening | **Switched off for a moment** | Always on, unchanged |
| A superuser is needed | No | No | **Yes,** and the watcher reports it | No |
| The rows are gone | Yes | Yes | Yes | **No.** Inside the database they stay valid for at most 8 hours, for anybody with PPG's password and an old token |
| New in the database | One function, one right for `ppg_login`, one for the watcher | An account, a function, a connection rule, a change in the guard | Nothing | Nothing |
| Conflict with words you approved | "Never `ppg_app` or `ppg_login`" (SD6, l.1068); "exactly the rights defined in SD2.4" (PO-R4-08) | "as superuser" (SD6, l.1068) | None. It doesn't fit the direction "always on" | `sessions_exist` and the three records (PO-R4-11) |
| State | Not built | Not built | The deletion is TESTED with 3 sessions, before the approval (`STOPPED_RUN_2.txt:9`) | Not built |

Ways 1 to 3 also need `sessions_exist`, which is on your approved list and isn't built.

My own earlier comparison rejected way 1 (EV1.7, l.2890). Its two reasons look different now:

- **"A standing right to sign everyone out."** The right would work only while the watcher holds a lock that means "recovery start". At any other time the database refuses it.
- **"An approval would exist before the sessions are gone."** PPG serves nobody before step 9 is done. If it ends earlier, a new recovery is needed. This is also the order of your own words in PO-R4-04: first the approval, then the end of the sessions.

**What still speaks against way 1:** PPG gets a right that you had excluded, and the program that deletes is also the program that serves. That is why the watcher checks too in step 9. This is my judgement. Nobody independent has reviewed it.

### 2.3 Security boundaries and trust assumptions

| Boundary | What the design relies on | What it doesn't protect against |
|---|---|---|
| **PPG and the database** | PPG's account can't switch off or remove the guard (TESTED, `IN_FLIGHT_RUN_11.txt:15`) | A superuser or the owner of the tables. Reading: the guard sees only saves (R3) |
| **The watcher** | A signed answer to each question, and an account of its own | Somebody with that account's password can imitate "clean" in the database. What comes and goes between two looks (R1) |
| **Your approval** | Your private key and your passphrase (Decision 7) | A stolen key, or somebody who controls your Windows account while you type (R4) |
| **The three records** | Each line of the two record files holds the fingerprint of the line before. One reference ties the three together | All three lie on one PC. **They aren't independent evidence** (R4) |
| **The operator** | Follows the procedure | In step 3 a superuser can do anything, also to what the later steps rely on (R2) |

**Assumed, not shown:** the disk keeps what it has confirmed, Windows reports every new start, and the PC's clock isn't changed unnoticed.

### 2.4 Failure and interruption behaviour

| What happens | State afterwards | Way back |
|---|---|---|
| Something doesn't fit in step 6, or the disk is full | No `approved` line. Nothing has changed | Remove the cause. The same file works if nothing else changed |
| After your signature a superuser connects, the watcher restarts or something changes | The file doesn't fit any more | A new review and a new signature |
| The `approved` line is cut | The service record is damaged | Type D |
| PPG ends between `approved` and `started` | The approval isn't used yet. Nobody was served | Start again |
| A superuser connects between `approved` and `started` | PPG refuses to start and writes `stopped` (CODE ONLY, `pg-gate.ts:153–158`) | A new review and a new file. Its type: RVD-02 |
| PPG ends between `started` and `sessions_ended`, for any reason | Some or all sessions are gone. Nobody was served | The stop line also gets the code `sessions_remain`: type E. If another code in that line has no type yet, PPG stays stopped until you decide it. After a crash without a stop line: type B |
| The answer to a deletion is missing | Unknown whether it was saved | PPG asks the table. Deleting again does no harm |
| A session is left, or nobody can confirm that none is | PPG serves nobody and stops | Type E |
| The three records don't agree | PPG is ended | Type E |
| **PostgreSQL stops while PPG serves** | PPG stops (TESTED, `OPTION_B_RUN_10.txt:48–49`) | **OPEN.** No permitted way back today (RVD-05) |
| An older copy of the service record is put back | Not always noticed (SD7.5, l.1313) | LIMIT |
| The disk loses the deletion after step 9 | Old sessions could live again, for at most 8 hours (SD7.10, l.1724) | OPEN |

---

## 3. Critical Technical Gaps

**Critical:** without it no safe recovery is possible. **High:** blocks a type of recovery, a later build step or an important claim. **Medium:** has to be settled, but doesn't block by itself.

| ID | Severity | Issue | Evidence | Consequence | Required resolution |
|---|---|---|---|---|---|
| **RVG-01** | Critical | After a recovery the old sessions still work. The stand-in never asks about sessions | `pg-gate.ts:16–17`, `:140–162`; CD l.389, l.699 | PO-R4-04 and PO-R5-01 aren't met | RVC-01, RVC-02 |
| **RVG-02** | Critical | The approved way to sign everybody out works as superuser. The guard refuses that. And the superuser connection is itself a new finding, so your signed approval doesn't fit any more | SD6 l.1068; SD7.10 l.1670–1675; `save_guard.sql:38–49`; `pg-gate.ts:122–125`; `STOPPED_RUN_2.txt:9` | Either the guard is switched off in every recovery, or nobody is signed out | RVD-01 |
| **RVG-03** | Critical | No type A to E is decided for a stop because of a superuser connection, a silent watcher or 20 refused saves. The end of the exception (PO-R4-19) has none either | SD7.4 l.1266–1272, l.1279; `pg-gate.ts:164–171`, `:230`; CD l.56, l.80 | The stop that Option B is about has no permitted way back | RVD-02, RVD-03, RVD-04 |
| **RVG-04** | High, OPEN | A normal outage: the texts contradict each other. Every stop needs a recovery approval (CD l.80). Every recovery signs everybody out (PO-R5-01). For an outage that isn't permitted (PO-R5-03). And SD7.3 says that an outage is no stop at all (l.1223) | The four texts; `OPTION_B_RUN_10.txt:48–49` | Whenever PostgreSQL stops while PPG serves, PPG has no permitted way back | RVD-05; RVT-05 prepares it |
| **RVG-05** | High | A recovery approval is accepted after any stop. It has no type, no incident and no reason | `pg-gate.ts:126–128` | An outage could be treated like a drift stop, against PO-R5-03 | RVC-03, RVC-04 |
| **RVG-06** | High | The stop line holds free text and at most five findings, and none if the watcher's record can't be read | `pg-gate.ts:67–69`, `:194` | No type can be worked out from it, and a sixth finding is missing | RVC-03 |
| **RVG-07** | High | A damaged service record can't be recovered, because the program refuses. A deleted one looks like a first start | `pg-gate.ts:53`, `:119`, `:126`, `:143`; `OPTION_B_RUN_10.txt:51` | Type D has no way back, or old sessions survive a "first" start | RVC-06 |
| **RVG-08** | High | The approval program trusts the last line of the service record. It doesn't check that PPG's port is free, that no connection of PPG's accounts is left, or that no other program is writing. PPG touches the record before it takes its port. An approval may rest on an answer that is up to 5 seconds old | `pg-gate.ts:33`, `:51–58`, `:114–134`, `:187`, `:233`; wanted by SD7.4 l.1253 and SD7.10 l.1672 | Two programs can break the record. A second PPG started by mistake stops the first one | RVC-02, RVC-05 |
| **RVG-09** | High | The watcher doesn't know `ppg_login`, the planned sign-in account (PO-R4-08). *Not named in an earlier report* | `pg-watch.ts:247`, `:251`, `:254` (CODE ONLY) | With today's watcher, the first sign-in in B6 would stop PPG | RVC-07 |
| **RVG-10** | High | Rows that must be written while PPG isn't serving are refused: made-up users, the reseed of B8, migrations that change rows, the repair of damaged rows. Until now the answer was to switch the guard off | `save_guard.sql:43–49`; SD5 l.1035; BP l.668; CD l.437; `IN_FLIGHT_RUN_11.txt:27` | Once the guard is there, B8 can't be done as planned. **For real data no repair in place exists: OPEN, and it blocks a pilot** | RVD-06 for made-up users; RVT-06 |
| **RVG-11** | High | PPG's own tests can't save in a test database. The copy has to hold the guard, but the watcher holds its locks only in `ppg`. *Not named in an earlier report* | `save_guard.sql:44`; `pg-watch.ts:577`, `:629`; `pg-test-db.ts:90–92` (CODE ONLY) | B7 can't pass, so B6 can't be accepted (PO-R4-14) | RVD-07, RVC-10 |
| **RVG-12** | High | The guard sees rows only. It doesn't stop `TRUNCATE`, `DROP`, or a change of the guard by the owner of the tables. `TRUNCATE` has a protection of its own, which an owner can remove | `save_guard.sql:12–15`; `GUARD_DAMAGE_RUN_6.txt:1–9`; D-059, D-093 | A mistake in an open window is at best reported afterwards, not prevented | RVD-08. Until then your review of every migration |
| **RVG-13** | High | No approval can be proven to be yours. The tests used a made-up key, and a signing command for you doesn't exist yet | CD l.497, l.544–551 | Anybody with this Windows account could have written it | Decision 7, unchanged |
| **RVG-14** | High | Type C can't be recognised. No source for "Windows was started again" is chosen | `pg-gate.ts:16–17`; SD7.1 l.1148–1158 | PO-R4-18 isn't met | Test T22.6 of the sign-in design. Not part of RVM-01 |
| **RVG-15** | Medium | One save can hold only so many rows. Measured: 1,000 were saved, 4,000 were refused | `IN_FLIGHT_RUN_11.txt:16` | Signing out many people in one save would be refused | RVC-01: steps of at most 200, to be shown by a test |
| **RVG-16** | High, LIMIT | A superuser can switch off the guard, change the records and put everything back | Your review of 19 December, l.105 and l.136; [role attributes](https://www.postgresql.org/docs/18/role-attributes.html) | No recovery design on this PC can prevent it or reliably show it (R2) | None on this PC. Independent control before a pilot |
| **RVG-17** | High, LIMIT | What comes and goes between two looks leaves nothing to see. Noticed: 0 of 20 connections of 0 ms, 8 of 20 of 100 ms, 14 of 20 of 250 ms | `OPTION_B_RUN_10.txt:58–60`; `GUARD_DAMAGE_RUN_6.txt:17` | PPG goes on serving, so no recovery takes place (R1) | Decision 6 reduces it for superusers. R1 stays OPEN |
| **RVG-18** | High, LIMIT | The three records lie on one PC, under one Windows account | PO-R4-11; R4 | They can agree and still be false | None on this PC. Controls H1 to H4 before a pilot (SD7.5) |
| **RVG-19** | Medium, OPEN | The disk can lose a deletion that it has confirmed | SD7.10 l.1724 | Old sessions could live again, for at most 8 hours | None on this PC. Control H1 before a pilot |
| **RVG-20** | Medium | A row rule that hides sessions would hide them from the deletion and from both checks | `0003_access_foundation.sql:236–238`; [row security](https://www.postgresql.org/docs/18/ddl-rowsecurity.html) | "No session left" could be false | The watcher reports every changed rule. If you approve such a rule by mistake: LIMIT |

---

## 4. Design Changes Required

None of these is built. The first version of each would be a copy for throwaway installations only.

| ID | Exact component and behaviour | Reason | Dependencies | Your approval needed? |
|---|---|---|---|---|
| **RVC-01** | **New database function `ppg_api.end_all_sessions(reference)`,** owner `ppg_security`. Only `ppg_login` may run it. It deletes at most 200 session rows for each call, and only while the watcher holds a third lock, "recovery start" (two exist: `save_guard.sql:8–10`). It accepts a reference only in its fixed form, and writes it with the number into the server's log | Everybody is signed out through the guard, without a superuser (RVG-01, -02, -15) | RVD-01; `ppg_login` | **Yes:** RVD-01. Later the migration by its SHA-256 |
| **RVC-02** | **PPG's start** (first in `pg-gate.ts`): take the port before touching the record. After a recovery approval: sign everybody out, ask `sessions_exist`, write `sessions_ended`, then serve. An earlier end adds the code `sessions_remain` | No service before the end of the sessions is confirmed (PO-R5-01) | RVC-01, RVC-03, RVC-07 | **Yes,** with RVD-01 |
| **RVC-03** | **The stop line** (`stop()` and `startUp()`): a closed list of codes, worked out from **all** findings, beside the full text. Each code has exactly one type or none. If one of several codes has none, PPG stays stopped | A type can be checked instead of believed (RVG-03, -05, -06) | RVD-02 to RVD-05 for the undecided codes | **Yes** for the types. No for the technique |
| **RVC-04** | **The approval file:** reference; type; for B to E the incident and the reason; for E the earlier reference; the fingerprints of the last service line, the approved state and the last line of the watcher's record; your signature | One file says exactly what you approved (RVG-05, -13) | Decision 7 for a real key | **Yes,** by Decision 7 |
| **RVC-05** | **The approval program,** separate from PPG: one writer at a time; PPG's port must be free; no connection of PPG's accounts; a question asked now instead of an old answer. It signs in to no database and writes one line | RVG-02, RVG-08. It replaces steps 2 to 5 of SD7.10, which work as superuser | RVC-04, RVC-07 | **Yes,** with RVD-01 |
| **RVC-06** | **Damaged or missing record (type D):** the old file is kept, and a new one begins with a recovery approval that holds its fingerprint, as SD7.4 l.1262 says. **First start:** PPG asks `sessions_exist`. If there is a session, it isn't a first start but type D | RVG-07 | RVC-02, RVC-04 | First start: Decision 8, unchanged |
| **RVC-07** | **The watcher:** (a) accept `ppg_login` in `ppg`, from this PC only; (b) hold the third lock only while its look is clean and the last two lines of the service record are your valid recovery approval and PPG's own start; (c) after `sessions_ended`, ask `sessions_exist` once by itself before it is clean; (d) tell how many connections PPG's accounts have | RVG-01, -08, -09. Point (c) keeps two separate checks | RVC-01; the right to run `sessions_exist` for the watcher's account | **Yes,** with RVD-01. On development: Decision 2 |
| **RVC-08** | **The guard: no change in `save_guard.sql`.** Only proposed words change. Two places let an operator switch it off: the last sentence of rule 5 of Decision 1 (CD l.55) and rule 7 of Decision 9 (CD l.523). The last sentence of rule 8 (CD l.63) says that PPG never deletes the sessions | "Always on" and "an operator may switch it off" exclude each other. So do rule 8 and way 1 | RVD-01, RVD-06 | **Yes:** the words of Decisions 1 and 9 |
| **RVC-09** | **Order on a new installation:** first the made-up users, then the guard, then the first approved state. The build plan has the reseed (B8) after B6 | RVG-10 | RVD-06 | **Yes** |
| **RVC-10** | **Test databases:** the test tool brings a stand-in watcher that works only in one registered test database | RVG-11 | RVD-07, RVT-06 | **Yes:** ADR-001 §14.1 is affected |

---

## 5. Test Readiness

**Nothing in this section may be run now.** The test numbers are those of the corrected test plan of 30 December. That plan exists only in the chat and was made for way 2. RVT-03 turns it into a file.

### 5.1 BUILD REQUIRED

| What is missing | Tests that wait for it |
|---|---|
| The sign-out at PPG's start (RVC-01, -02, -07) | 1.1a, 1.3, 1.4, 2.6, 3.1a, 3.1b, 3.3a, 3.3b, 3.4, 3.6, 3.8, 4.1b, 4.3, 4.4, 7.1, 7.2 |
| Stop codes and the typed approval file (RVC-03, -04) | 2.1, 2.2a, 2.2b, 2.2c, 2.2d, 2.2f |
| The approval program (RVC-05) | 3.2, 3.5, 3.7, 4.1a, 4.2 |
| Type D and the first start (RVC-06) | 1.1b, 2.2e |
| The structure lock and the comparison of a restored copy | 5.1 to 5.6, 8.1, 8.2. Not part of RVM-01 |

Tests 2.3 to 2.5, 2.7 and 2.8 were made for the deletion account. For way 1 they have to be rewritten as tests of the new right of `ppg_login`.

### 5.2 TEST REQUIRED

The code exists for throwaway installations. No test shows this behaviour yet (CODE ONLY):

- A superuser connects between the approval and the start: PPG refuses to start (`pg-gate.ts:153–158`).
- A maintenance account writes rows while PPG is ended: the guard refuses. This was tested only for a superuser (`IN_FLIGHT_RUN_11.txt:27`).
- A save in a test database that holds the guard: refused, because the watcher holds no lock there (`save_guard.sql:44`).
- Two programs write to the service record at the same time (`pg-gate.ts:51–58`).
- An account named `ppg_login` connects: the watcher reports it (`pg-watch.ts:247–251`).
- The guard alone refuses, even when PPG's account has every right on the seven tables (6.1a). The same with each real account (6.1b), and saved after asking (6.2).
- All connections are closed and opened again: the old sessions still work (1.2). Closing connections doesn't sign anybody out.

### 5.3 LIMIT

These get the result LIMIT, never PASS:

- A superuser deletes rows, or switches safeguards off and on again (9.1, 9.2).
- Somebody uses the password of one of PPG's accounts or of the watcher, or your key (9.3, 9.4).
- All three records are changed so that they agree (9.5).
- A connection or an account comes and goes between two looks (9.6).
- Somebody keeps a lock for good. PPG then stops, which is safe, but it can be kept stopped (9.7).
- A rule that hides rows was approved by mistake (9.8).
- Rows were damaged before a copy was made, or honestly changed after it (9.9). Not part of RVM-01.
- The disk loses what it confirmed, or an older copy of the service record is put back.

### 5.4 NOT TESTED

This stays untested even if the whole milestone passes:

- PPG itself: its sign-in, sign-out, `401` answer and start check.
- A real new start of Windows, a full disk, a power cut.
- The way back after a normal outage. The way back after a superuser connection, a silent watcher or 20 refusals, as long as their types aren't decided.
- Your own key, real data, backup and restore.
- PPG's own tests (B7) with the guard, the development installation, and anything for a pilot.

### 5.5 Entry criteria before any throwaway testing is authorized

| | Criterion | Met today? |
|---|---|---|
| **Before anything is built** | | |
| 1 | RVD-01 is decided in writing | No |
| 2 | The specifications RVT-01 and RVT-02 are finished, and you have read them | No |
| 3 | The test list RVT-03 is finished. Every test names its account, its steps and its expected result. Every LIMIT is marked before the first run | No |
| 4 | Your written authorization names the programs, the throwaway account, the functions, the number of runs and what may stay on the disk (RVD-09) | No |
| **Before the first run** | | |
| 5 | Changed programs and SQL exist only as copies for throwaway use. The SQL refuses every other installation, as `save_guard.sql:16–23` does | No |
| 6 | The test tools refuse the development port and every folder outside the throwaway root | The code exists (`pg-lifecycle.ts:52–60`). To be shown again |
| 7 | No test can reach a command that works on the development installation. `pg-dev.ts` does so whenever `--throwaway` is missing (`:41–45`) | No |
| 8 | The comparison "nothing else was changed" (RVA-11) is ready, and ran once without a difference | No |

---

## 6. Product Owner Decisions Required

**Each decision stands by itself. A "yes" to one is never a "yes" to another.**

| Decision ID | Exact question | Recommended direction | If you approve | If you don't | Blocks the critical path? |
|---|---|---|---|---|---|
| **RVD-01** | In a recovery, may PPG itself delete all sessions at its start, after your signed approval and before it serves anybody, with a right that the database allows only during such a start? | **Yes** (way 1) | The guard needs no exception. The words "Never `ppg_app` or `ppg_login`" (SD6) change for this one step, and `ppg_login` gets one right more than PO-R4-08 allows. The watcher's account may ask whether a session exists | The approved way stays: the operator deletes as superuser before you sign, and the guard is switched off for a moment each time. Or you choose way 2, with an opening in the guard | **Yes. It comes first** |
| **RVD-02** | Does a stop because of a detected superuser connection count as recovery type A? | **Yes.** Under Option B such a connection is a difference from the approved state | After your review PPG can come back, and everybody signs in again | PPG stays stopped after every such stop | Yes for B6. No for RVM-01 |
| **RVD-03** | Does a stop because the watcher gave no valid answer, while the database could be reached, count as type A? | **Yes.** SD7.3 already treats a check that can't finish as a difference (l.1222) | As RVD-02 | As RVD-02 | Yes for B6. No for RVM-01 |
| **RVD-04** | Does a stop because the guard refused 20 saves in a row, although the watcher was clean, count as type A? | **Yes.** A safeguard then doesn't work as approved | As RVD-02 | As RVD-02 | Yes for B6. No for RVM-01 |
| **RVD-05** | What lets PPG come back after a normal database outage, if no difference is found afterwards? | **OPEN until you decide.** My proposal: PPG stays stopped until you sign an approval of a kind of its own. It ends no session. *No such approval exists today* | PO-R5-03 stays as it is, and PPG has a way back | The contradiction stays. After each outage PPG has no permitted way back | Yes for B6's acceptance. No for RVM-01 |
| **RVD-06** | If the guard is never switched off: are made-up users created only before the guard is put on a new installation? | **Yes,** for Feature 01 in development | The order in the build plan changes (RVC-09). A later user needs a new decision | The guard needs an exception for maintenance, or it must be switched off | No for RVM-01. Yes for B8 |
| **RVD-07** | Must PPG's own tests run with the guard on in their test databases? | **Yes,** with a stand-in watcher for that one database. A design comes first (RVT-06) | The tests show the behaviour that PPG will really have | The tests run without the guard and say nothing about it | No for RVM-01. Yes for B7, and so for B6's acceptance |
| **RVD-08** | Should PostgreSQL itself refuse structure commands outside an approved window? | **Not now.** Decide again before a pilot | With a yes: more to build, and a superuser can still switch it off | With a no: as today, such a command is at best reported afterwards (D-059, D-093) | No |
| **RVD-09** | May RVM-01 be built and tested on throwaway installations, with exactly the scope of section 8? | **Not to be asked yet.** Only after entry criteria 1 to 3 | Building and testing begin, on throwaway installations only | Everything stays on paper | Yes, later |

**Existing decisions keep their IDs and aren't asked here:** Decision 1 (its rules 5 and 8 need new words first), Decision 2, Decision 6, Decision 7, Decision 8, Decision 9. Also not asked here: how PPG comes back after the end of the exception (SD7.4, l.1279).

**Order on the critical path:** RVD-01, then the specifications, then RVD-09 and the milestone. Before B6 can be accepted, at the latest: RVD-02 to RVD-05, RVD-07 and Decisions 1, 7 and 9, each by itself. B6's other blockers aren't listed here.

---

## 7. Work That Can Proceed Now

All of it is paper work. It needs no server, no account and no change of an existing file. Each task begins when you say so.

| ID | Task | Expected output | Dependencies | Complete when |
|---|---|---|---|---|
| **RVT-01** | Specify the approval file, the stop codes and the approval program (RVC-03 to RVC-06) | One file with every field, code, refusal and line | None | Every code has exactly one type or the word "undecided". Every refusal says what stays unchanged. All seven conditions of SD7.4 are covered or named as open |
| **RVT-02** | Specify the sign-out (RVC-01, -02, -07) | One file with the rights, the lock, the order of the lines and every interruption | **RVD-01** | Every row of table 2.4 has one defined result. No step needs a superuser or switches the guard off |
| **RVT-03** | Turn the test plan of 30 December into a file and fit it to RVD-01 | One list: account, preparation, steps, expected result, PASS or LIMIT | RVT-01; RVT-02 for the sign-out | No test without an expected result. The preparation doesn't switch the guard off either |
| **RVT-04** | Propose new words for the affected texts, beside the originals | A table: today's words, proposed words, reason. It covers SD2.4, SD6, rules 5 and 8 of Decision 1 and rule 7 of Decision 9 | RVD-01, RVD-06 | Every sentence that lets somebody switch the guard off, or excludes PPG from the sign-out, is listed. The originals are unchanged |
| **RVT-05** | One page on the normal outage | The texts that contradict each other, the ways out, and what each costs | None | You can decide RVD-05 from this page alone. Until then the conflict stays OPEN |
| **RVT-06** | Design note: made-up users, PPG's own tests and damaged rows with a guard that is always on | One file with a way for each, or the word "open" | None | Every save in SD5, B7 and B8 has a way that doesn't switch the guard off, or is named as open. For real data it says plainly what is missing |

---

## 8. Recommended Next Engineering Milestone

**RVM-01: A signed recovery that signs everybody out while the guard stays on.** Not authorized. It needs RVD-01, the entry criteria in 5.5 and RVD-09.

**Objective.** Show on throwaway installations, with the stand-in, that PPG comes back only after a fitting signed approval, that no old session survives, and that the guard is never switched off for it.

**Scope**

- RVC-01 to RVC-07 as copies for throwaway installations, and a test program for them.
- One throwaway account that plays `ppg_login`, with the rights that these tests need and no others.
- Types A, B, D and E. Also the cases that must not sign anybody out: ordinary restart, planned maintenance, first start.

**Exclusions**

- PPG itself, `app/src`, the migrations, `0006`, the development installation, the 109 databases.
- Type C, the way back after an outage, and every stop whose type isn't decided. There the test shows only that PPG stays stopped.
- The structure lock, the closed door (Decision 6), your real key (Decision 7), backup and restore, PPG's own tests in test databases.
- Any claim about a pilot or real data.

**Measurable acceptance criteria**

| ID | Criterion |
|---|---|
| **RVA-01** | The whole test list passes in 3 runs in a row, each on a new throwaway installation and with the same program fingerprints. 0 FAIL, 0 skipped. Every LIMIT is reported as LIMIT |
| **RVA-02** | Types A, B, D and E, each with 0, 1, 3 and 250 sessions: no session row is left, no old token finds a person, and the other six guarded tables are unchanged in number and content. A separate program measures it |
| **RVA-03** | The guard is on the whole time: the watcher's record shows no change of it, and its fingerprint is the same before and after. No superuser connects between your signature and PPG's first answer |
| **RVA-04** | Every wrong approval is refused with its expected text: missing, unsigned, changed, used before, for another stop, for another state, with a wrong type, without a type, for an undecided code. No line is written and no row changes |
| **RVA-05** | `end_all_sessions` deletes 0 rows and gives its named error in every other situation: normal service, ordinary restart, maintenance, first start, PPG ended, after `sessions_ended` |
| **RVA-06** | An ordinary restart and planned maintenance keep every session: the same rows before and after |
| **RVA-07** | The approval program is killed at 2 points and PPG at 6, all named in RVT-03, 20 times each. In 160 of 160 cases nobody is served with an old session, and the next start does what table 2.4 says |
| **RVA-08** | Two approval programs start together, 20 times: exactly one `approved` line and an unbroken record, 20 of 20 |
| **RVA-09** | A superuser connects and stays until the watcher has seen it, at 4 named moments, 20 times each: from then on PPG serves nobody, 80 of 80 |
| **RVA-10** | In every finished recovery the three records hold the same reference and the same number. If one of them is changed, the comparison says so |
| **RVA-11** | A comparison before and after shows no change in the development installation, `app/src`, the migrations and the project's documents. The project's own check still passes completely |

A passed milestone would close RVG-01, -02, -05 to -09 and -15 **for the stand-in and the throwaway copies only**. It would not close BL-01 to BL-06, start B6 or approve any decision.

---

## 9. Evidence and References

### 9.1 Directly verified in this review

Read in the files on 30 December 2026. Reading code doesn't prove how it behaves.

| File | Used for | SHA-256, first 16 characters |
|---|---|---|
| `app/scripts/pg-gate.ts` | Approval, start, stop line: `:16–17`, `:33`, `:51–58`, `:62–69`, `:114–134`, `:140–171`, `:187–201`, `:230–233` | `AEF40CD082E85713` |
| `app/scripts/pg-watch.ts` | Allowed accounts, locks, lost connection: `:247–254`, `:500`, `:556–559`, `:577`, `:627–630`, `:681–717` | `8CFA0BA5D699E14C` |
| `app/db/install/save_guard.sql` | What the guard asks and where: `:5–15`, `:16–23`, `:38–49` | `D2F17D4FD9F463B7` |
| `app/scripts/pg-test-db.ts` | The template must equal `ppg`: `:90–92` | `A4A3C898EE431F78` |
| `app/scripts/pg-lifecycle.ts`, `app/scripts/pg-dev.ts` | Safety checks of the test tools: `:52–60`; `:41–45` | `FA1F0F2AA8CBD876`, `E652B06E88DC2053` |
| `app/db/migrations/0002_feature01_tables.sql`, `0003_access_foundation.sql` | The sessions table and its rules: `:29–34`, `:152–153`; `:40–46`, `:212`, `:236–238` | `3896D900612D6E58`, `01C6BA54CA3F27A9` |
| **SD, EV:** `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_ISSUE_3_DRAFT_2026-12-24/PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_3_PROPOSED_2026-12-24.md` | SD5, SD6, SD7.1 to SD7.5, SD7.10, EV1.7 | `02F4E9BD41CE8C91` |
| **CD:** `PPG_DECISION_1_CONSOLIDATED_2026-12-27.md`, in this folder | Decisions 1, 7 and 9: l.45–85, l.378–389, l.437, l.491–551, l.695–701 | `0BEE10F81F08AF66` |
| **ER:** `PPG_OI-017_B6_BLOCKERS_ENGINEERING_REPORT_2026-12-25.md`, in this folder | Your exact words: PO-R4-04 l.600–604, PO-R4-08 l.644, PO-R4-11 l.662, PO-R4-15 l.680, PO-R5-01 l.698, PO-R5-03 l.719–723 | `5984E3E33278DD7F` |
| **BP:** `06_EXECUTION_READINESS/OI-017_BUILD_PLAN_2026-12-16.md` | B6 to B8: l.666–668 | `DDF9641A67BC66B7` |
| `DECISION_LOG.md` | D-056 l.149, D-059 l.152, D-080 l.525, D-093 l.538 | `A7DB5C2E43D5EB04` |
| `C:\PPG_D056_REVIEW\PRODUCT_OWNER_WORDS.md` | Your review of 19 December: l.105, l.136 | `0F1B74BD34D819FC` |

Your answers PO-R4-01 to PO-R5-03 aren't in `DECISION_LOG.md` yet.

### 9.2 Tested earlier, not in this review

All on 27 December 2026, on throwaway installations, with the stand-in, made-up data and a made-up key. The files are in this folder.

| Evidence | What it shows |
|---|---|
| `OPTION_B_RUN_10.txt` | 53 PASS, 0 FAIL, 10 recorded. Wrong approvals `:11`, coming back `:12`, one use only `:15`, ordinary restart `:19`, killed PPG `:36`, stopped database `:48–49`, damaged record `:51`, short connections `:58–63` |
| `IN_FLIGHT_RUN_11.txt` | 19 PASS, 0 FAIL, 8 recorded. 22 ways around the guard refused `:15`, rows in one save `:16`, maintenance that changes rows `:27` |
| `STOPPED_RUN_2.txt` | 14 PASS, 0 FAIL, 1 recorded. The sessions deleted as superuser with the guard off for one transaction `:9` |
| `GUARD_DAMAGE_RUN_6.txt` | 19 PASS, 0 FAIL, 1 recorded. The damaged guard is noticed `:1–9`. An account made and removed at once isn't `:17` |
| `EXISTING_SUITE_2026-12-27B.txt` | The project's own check: 400 of 400 after a correction in my test file `:17` |

### 9.3 Design proposals

All of section 4, ways 1, 2 and 4, the steps of 2.2, the third lock, the line `sessions_ended`, the steps of 200 rows, and section 8. No project file contains them, except what SD7 already proposes.

### 9.4 Engineering inferences

These are conclusions from code or texts. Nobody has tried them:

- The superuser step inside `approve-state` (SD7.10) can't work together with the watcher, because it makes a new finding after your signature.
- The first sign-in with `ppg_login` would stop PPG.
- A save in a test database that holds the guard would be refused.
- 200 rows should fit into the guard's half second. Measured was one save of 1,000 rows in 475 ms, which is no guarantee.
- The lock for a recovery start answers the first reason why EV1.7 rejected way 1.

### 9.5 PostgreSQL 18 documentation consulted

| Page | Fact used |
|---|---|
| [pg_locks](https://www.postgresql.org/docs/18/view-pg-locks.html), [explicit locking](https://www.postgresql.org/docs/18/explicit-locking.html) | Advisory locks belong to one database. A session-level lock ends with its connection |
| [Role attributes](https://www.postgresql.org/docs/18/role-attributes.html) | A superuser bypasses all permission checks except the right to log in |
| [Row security](https://www.postgresql.org/docs/18/ddl-rowsecurity.html) | Rules can hide rows. Superusers always bypass them |
| [ALTER TABLE](https://www.postgresql.org/docs/18/sql-altertable.html), [trigger behaviour](https://www.postgresql.org/docs/18/trigger-definition.html), [TRUNCATE](https://www.postgresql.org/docs/18/sql-truncate.html) | A trigger set to `ENABLE ALWAYS` runs in every replication role. `TRUNCATE` doesn't run the triggers for deleted rows |
| [Messages in PL/pgSQL](https://www.postgresql.org/docs/18/plpgsql-errors-and-messages.html), [logging](https://www.postgresql.org/docs/18/runtime-config-logging.html) | A function can write a line into the server's log. With the default setting the level `LOG` is written |
| [pg_dump](https://www.postgresql.org/docs/18/app-pgdump.html) | Triggers belong to the section after the data. So a complete restore into a new database could load rows before the guard exists: an inference, NOT TESTED |

### 9.6 Not done

No server was started. No test, build or migration was run. No account or database was created. No existing project file was changed. No outside reviewer and no Codex was used. The real development data was not opened.

---

## 10. Final Status

| | |
|---|---|
| **Design status** | PROPOSED, NOT APPROVED. Under investigation. "The guard is always on" is your preferred direction, not a decision |
| **Implementation status** | NOT BUILT. The parts of earlier rounds exist only for throwaway installations. PPG itself has none of them |
| **Test status** | NOT TESTED for everything new in this document. The earlier results hold for the stand-in only |
| **Security limitations** | R1 to R4 stay OPEN and are accepted by nobody. A superuser, or whoever controls this PC, can defeat every safeguard. The three records aren't independent evidence. Reading has no guard. For real data no recovery is shown |
| **Your approvals still required** | RVD-01 now. RVD-02 to RVD-08, each by itself. RVD-09 only after the specifications. Decisions 1, 2, 6, 7, 8 and 9 as before |

**Nothing in this document closes an issue, approves a decision, accepts a risk or authorizes any building or testing.**
