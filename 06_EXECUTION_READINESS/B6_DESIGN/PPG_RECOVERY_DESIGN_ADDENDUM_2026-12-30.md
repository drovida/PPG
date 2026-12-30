# Proposed addendum: ending all sessions without PPG's own accounts

Addendum to [the recovery design review](PPG_RECOVERY_DESIGN_REVIEW_AND_NEXT_MILESTONE.md) ("the review"), 30 December 2026. Written by Claude. No independent person has checked it. **Nothing new in it is approved, built or tested.** IDs and short names continue those of the review: SD and EV are the sign-in design, CD the consolidated document, ER the engineering report, "l." a line number.

## 1. Executive conclusion

1. **No compliant mechanism is feasible today.** Your approved list says that the operator ends the sessions "as superuser" (SD6, l.1068). A guard that is always on refuses a superuser too (TESTED, `STOPPED_RUN_2.txt:9`). Under Option B that connection is also a new finding, so the approval you signed no longer fits (TESTED, `OPTION_B_RUN_10.txt:11`).
2. **The dedicated recovery account can be made sound on paper, but it doesn't preserve every existing decision.** One approved phrase would have to change: "as superuser" in SD6 (PO-R4-11). SD2.4, PO-R4-15, PO-R5-01, PO-R5-03 and the types A to E stay word for word. It is still the direction I recommend (way 2), because no superuser is needed after your signature.
3. **One other way changes no approved word** (way 5). But a superuser would work in every recovery, and you would review and sign twice each time. I don't recommend it.
4. **Both ways need two named exceptions,** one in the guard and one in the watcher. Neither is approved.
5. **Until you decide, PPG must stay stopped after every stop that needs a recovery.** That is the safe side. PPG itself has none of these parts today.

**RVD-01:** my first proposal, that PPG does it itself, is **REJECTED**. The question stays **OPEN**. That proposal had a fault the review didn't name: it would also have broken two checks you approved, "PPG is ended" and "no application connection".

## 2. Existing approved constraints

| Constraint | Source | State |
|---|---|---|
| PPG itself doesn't sign everybody out. Neither `ppg_app` nor `ppg_login` does this step | Your message of 30 December; SD6 l.1068 | Decided |
| `ppg_login` keeps exactly its six functions and has no table right | PO-R4-08; SD2.4 l.564–573 | Decided |
| The operator ends "every session, at once", through `approve-state`, "as superuser". Checks: PPG is ended, no application connection, the type fits, your approval is on record, no session is left afterwards | PO-R4-11; SD6 l.1068 | Decided. Any other account needs a new decision (l.1043) |
| In development only you approve coming back, and the evidence is kept | PO-R4-15 | Decided |
| After every recovery all sessions are invalid. If that can't be confirmed, PPG stays stopped | PO-R5-01 | Decided |
| Only types A to E. Never for ordinary restarts, planned windows, normal outages or one person's sign-out. For B to E the file names the real incident and claims no drift stop | PO-R5-03 | Decided |
| Three records with one reference. Nobody claims that the audit trail shows it | PO-R4-11 | Decided |
| No exception that silently lets ordinary saves through while PPG is stopped | Your rule of 27 December | In force |
| The guard is never switched off | Your message of 29 December | Direction, **not approved** |
| Every detected superuser connection stops PPG and is reviewed | Option B, 25 December | Direction, **wording not approved** |

## 3. Recovery mechanisms evaluated

Ways 1 to 4 are those of the review. Ways 5 to 10 are new. "Yes" means on paper: only the deletion in way 3 was ever TESTED, with 3 sessions.

| Way | PPG's accounts stay out | SD6 entry unchanged | Guard always on | Your signature still fits | Old rows gone | Result |
|---|---|---|---|---|---|---|
| 1. PPG itself, at its start | **No** | **No** | Yes | Yes | Yes | **REJECTED by you** |
| **2. A separate recovery account** | Yes | All but "as superuser" | Yes, with one named rule | Yes | Yes | **Recommended direction** |
| 3. Superuser, guard off for one transaction | Yes | Yes | **No** | **No,** a second one is needed | Yes | The approved way. Doesn't fit your two directions |
| 4. A recovery number inside PPG | **No** | **No** | Yes | Yes | **No** | Out, like way 1 |
| 5. Superuser, with a rule in the guard | Yes | Yes | Yes, with a rule for a superuser | **No,** a second one is needed | Yes | Changes no approved word. Not recommended |
| 6. The separate account deletes after PPG has written `started` | Yes | **No:** PPG isn't ended | Yes, unchanged | Yes | Yes | Breaks more approved words than way 2 |
| 7. The separate account, while the watcher lets all saves through | Yes | All but "as superuser" | **No:** open for every account | Yes | Yes | Excluded by your rule of 27 December |
| 8. PPG ignores sessions from before a certain time | Yes | **No** | Yes | Yes | **No** | Rejected before (EV1.7, l.2893) |
| 9. Wait until every session has expired | Yes | **No:** no operation, no records | Yes | Yes | **No:** expired rows stay, so `sessions_exist` still says yes | Not usable |
| 10. A new installation for every recovery (route C) | Yes | Unclear: nothing is deleted | Yes | Yes | Yes, with all other data | Made-up data only. **No recovery for real data** |

**Why I don't recommend way 5**
- The most powerful account would work in every recovery. The guard can't hold a superuser back, so its rule would help only against mistakes.
- The watcher would have to permit a deletion while it reports a superuser.
- That connection comes after your first signature, so you would need a second review and a second signature every time.

**Also considered and dropped**
- *The watcher's account deletes.* The program that checks would get a right to change data.
- *The migration account in a window.* Rejected before (EV1.7, l.2892), and the guard refuses it too.
- *A function that also writes an audit event.* Not chosen before (EV1.7, l.2894). This proposal writes none.
- *A function that switches the guard off and on by itself.* That isn't "always on", and the watcher lists it as a way around the guard (`save_guard.sql:86–87`).
- *`TRUNCATE`, or changing the table's structure to spoil the rows.* That uses the very gap that needs closing (RVG-12).
- *Letting every deletion of a session through.* Ordinary sign-outs would then be saved during a stop, against PO-R4-04.

## 4. Recommended compliant mechanism, or explanation why none is currently feasible

**None is feasible with today's approvals,** for the reasons in section 1. Way 10 needs no new account and no exception, but it throws the data away.

**Recommended direction: way 2.** It has six parts:

| Part | What it does | What it can't do |
|---|---|---|
| **Account `ppg_recovery`** | Signs in with its own password, from this PC, to `ppg` only, one connection at a time. May run one function | No table right, no other function, no membership, not a superuser |
| **Function `end_all_sessions`** | Deletes all session rows in one save. Writes the reference, the number and the transaction number into the server's log | Returns no names and no tokens. Refuses while `ppg_app` or `ppg_login` is connected to `ppg` |
| **Guard** | Gets one named rule for this one action (7.2) | Nothing changes for any other account |
| **Watcher** | Checks your signed file by itself and opens the recovery (7.1) | Can't sign or approve anything |
| **Approval program** (`approve-state`) | Carries out section 5 | Never signs in as superuser after your signature |
| **PPG** | Checks your file again and asks whether a session is left | Deletes nothing |

**Can a function do this without broad table rights? Yes.** It would belong to `ppg_security`, which already has the right to delete sessions (`0003_access_foundation.sql:212`, `:236–238`). No account gets a new right on a table.

**But the function alone isn't enough.** While PPG isn't serving, the guard refuses this account like every other (`save_guard.sql:43–49`, CODE ONLY). So the guard needs the rule in 7.2.

**Gaps found in this investigation**

| ID | Severity | Gap | Evidence |
|---|---|---|---|
| **RVG-21** | High | Any new line in the watcher's record makes your signed file useless. That includes a line about the recovery itself | `pg-gate.ts:125` |
| **RVG-22** | High | PPG's start checks less than the approval program. It checks your signature and which line the file answers, but not the kind, the approved state or the watcher line in your file. An `approved` line written by hand, with a real but outdated file, would pass as soon as the watcher is clean | `pg-gate.ts:148–153` (CODE ONLY); against SD7.1 l.1131 |
| **RVG-23** | Medium | The approval program must find PPG's port free. But the program in front keeps the outer port open while PPG is stopped, and the inner port changes at every start | `pg-front.ts:59–61`, `:79`; `pg-gate.ts:233`; SD7.4 l.1253 |
| **RVG-24** | Medium | "Every session, at once" means one save. The review's steps of 200 rows (RVC-01) don't fit that. One save holds only so many rows: 1,000 new rows went through once, 4,000 didn't. Deletions were never measured. If they don't fit, PPG stays stopped, and going on needs a new decision from you | SD6 l.1068; SD7.10 l.1673; `IN_FLIGHT_RUN_11.txt:16` |
| **RVG-25** | Medium, OPEN | At a very first start somebody must ask whether a session exists. `ppg_login` has the right, but SD2.4 and SD6 name this use only after a recovery | SD2.4 l.573; SD6 l.1054; SD7.4 l.1280 |
| **RVG-26** | High | A stand-in watcher for test databases needs more than the review said (8.2) | `watch_role.sql:19`; `pg-watch.ts:335` |

## 5. Detailed recovery sequence

| # | Who | Step | If it ends or fails here |
|---|---|---|---|
| 1 | PPG | Stops and writes the reasons as codes | If that line is missing, the last line is `started`, and the next start refuses (type B) |
| 2 | Operator | Keeps the evidence, with a list of the sessions but without token fingerprints. Runs `verify`. Repairs if needed. A superuser may work here, and the guard stays on | PPG stays stopped |
| 3 | Operator, you | All superuser connections end. You review what the watcher wrote and approve the present state. The watcher is clean | PPG stays stopped |
| 4 | You | Sign one file (contents below). **From here on no step needs a superuser** | PPG stays stopped |
| 5 | Approval program | Takes PPG's inner port and keeps it until step 10. So neither PPG nor a second copy of itself can run. Checks the file | Nothing has changed |
| 6 | Watcher | Checks the same file by itself, writes "recovery opened" and takes the two recovery locks | The recovery stays closed. Nothing has changed |
| 7 | Approval program | Signs in as `ppg_recovery` and calls the function. Asks the watcher once more, then saves. The guard checks at the save | Refused: every row is still there. No answer: it asks PostgreSQL what became of the save, or runs again. Both are safe |
| 8 | Approval program | Calls the function again on a new connection. It must find 0 rows. Reads the reference and the number back from the server's log. Signs out | No `approved` line, so PPG stays stopped |
| 9 | Watcher | Sees that the account is gone and everything is clean. Releases both locks and writes "recovery closed" | The recovery closes by itself at the next look. PPG stays stopped |
| 10 | Approval program | Asks once more, then writes `approved` with the type, the number and "none left". **Now the file is used. It permits one start.** Frees the port | The sessions are gone, and PPG stays stopped. Running again finds 0 rows and tries the line again. A line cut in half: type D |
| 11 | PPG | Takes its port, checks the record and every field of your file again, gets a clean answer and writes `started`. It answers every request with `503` | The next start refuses (type B) |
| 12 | PPG | Asks `sessions_exist` through `ppg_login`. This use is approved (SD2.4 l.573; SD6 l.1054) | "Yes": it writes `stopped` with `sessions_remain` (type E). No answer: it doesn't serve and asks again |
| 13 | PPG, operator | PPG serves. The operator compares the three records | If they differ, PPG is ended (type E) |

**Running again works only while the file still fits.** If a superuser connects after step 4, the watcher restarts or anything else new is recorded, you need a new review and a new signature.

**What the signed file must hold**
- Your signature, with nothing changed since.
- A reference that was never used.
- One type, A to E, that fits the stop codes. For B to E also the incident, the reason, and that no drift stop is on record. For E also the earlier reference.
- The last line of the service record that it answers. If the record is missing or damaged: the old file's fingerprint, or that there was none.
- The approved state, and the last line of the watcher's record that you reviewed.

A stop code without a decided type (RVD-02 to RVD-05) fits no file. Once the exception for this PC has ended, no file counts (SD7.11).

In this design the approval program, the watcher and PPG each check all of this. They would share program code, so these aren't independent controls. None of them can know whether the incident you describe is true.

**What could look like a success, and what stops it**

| Danger | What stops it |
|---|---|
| **Interruption** | `approved` is written last, after the second count. PPG then asks the table again by itself. Both would have to be wrong |
| **Two things at once** | The port lets only one program work. The function locks the table, with a time limit. The guard refuses all other saves |
| **Stale approval** | The file names one service line, one state and one watcher line, and its reference counts once |
| **Incomplete service record** | A cut, damaged or missing record never permits a start. It needs a file of its own (type D). A stop line whose codes have no type fits no file |

**How PPG verifies that all old sessions are invalid before it serves**
1. It starts only on an `approved` line, which is written only after a second call found 0 rows.
2. From the deletion until PPG's own `started` line, the guard refuses every new session. The exceptions are in section 6.
3. PPG asks the table itself, through another account and another program than the one that deleted.
4. It answers `503` until the answer is "no session".
5. Every later request looks up its session in the table (`0003_access_foundation.sql:40–46`). A token whose row is gone finds nobody.

## 6. Security analysis and residual limitations

Everything new is NOT BUILT. "TESTED" means the stand-in on a throwaway installation, with a made-up key.

| Danger | Prevention | Detection | What stays open |
|---|---|---|---|
| The account signs everybody out at the wrong time | The function and the guard both refuse without the two recovery locks | The watcher reports every connection of this account outside an open recovery | Whoever has its password can stop PPG just by connecting. With the watcher's password as well, they can sign everybody out |
| Ordinary saves while PPG is stopped | The guard, unchanged for all other accounts (TESTED, `STOPPED_RUN_2.txt:14`) | Not needed: the save is refused | A superuser, or somebody with the watcher's password |
| A new session between the deletion and the start | The same guard | PPG's own question (step 12) | The same |
| A forged, old, used or wrong approval | The checks in section 5. Today's checks are TESTED (`OPTION_B_RUN_10.txt:11`, `:15–16`). Types and the repair of RVG-22 aren't built | The comparison in step 13, but not for a stolen key | A stolen key. No approval can be proven to be yours yet (Decision 7) |
| Two programs at once, or PPG started too early | The port is held | Two writers would break the chain of the service record | Technically unverified (RVG-23) |
| "No session left" is false | Two programs and two accounts ask | The watcher reports a changed row rule | A rule that hides rows and was approved by mistake: LIMIT |
| The disk loses the deletion | None | PPG's own question, if it happens before step 12 | Later: OPEN, for at most 8 hours (RVG-19) |
| Something comes and goes between two looks | None for the connection. A save may rely on a look for at most half a second | Measured, no guarantee: 20 of 20 connections of 500 ms were noticed, 8 of 20 of 100 ms (`OPTION_B_RUN_10.txt:59`, `:61`) | R1: OPEN |
| An older copy of the service record is put back | None | Only if the watcher was restarted or its record has moved on since (`pg-gate.ts:152–153`, CODE ONLY) | LIMIT |
| The three records are changed so that they agree | None | None | One PC, one Windows account: LIMIT (R4) |
| **A superuser, or whoever controls this PC** | **None** | Only if they leave a trace | **Can't be guaranteed.** R2 and R4: OPEN |

**What this mechanism doesn't solve:** the way back after a normal outage (the conflict with PO-R5-03 stays OPEN), stops without a decided type, recognising a new start of Windows (type C), and reading, which has no guard (R3).

## 7. Watcher and guard changes required

### 7.1 The watcher

The watcher authorizes nothing. Your signature does. The watcher holds only the public half of your key, so it can check a file but never make one.

It recognises `ppg_recovery` by the account that PostgreSQL confirmed at sign-in, not by a program name. A superuser who acts as another account is still seen as a superuser (TESTED for `ppg_app`, `OPTION_B_RUN_10.txt:53`).

**The account is tolerated only while all of this is true.** At any other moment its connection is a finding, like a stranger's:
1. PPG isn't serving, and `ppg_app` and `ppg_login` have no connection to `ppg`.
2. Your signed recovery file is there, fits, and isn't used.
3. The watcher's look is clean, and no maintenance window is open.
4. The approval program's own line to the watcher is open. If that program dies, the recovery closes at the next look.
5. It is one connection, to `ppg`, from this PC, and not a superuser's.

While this lasts, the watcher holds two locks. One carries the time of its look, the other a number made from your file's fingerprint. So the function and the guard act only for that very file. This prevents mix-ups; the proof is your signature. These locks are never held together with the lock for ordinary saves.

**Its own two notes need a rule (RVG-21).** Between the watcher line you reviewed and the `approved` line, only "recovery opened" and "recovery closed" for this one file may stand. The approval program checks that, and PPG checks it again. After the `approved` line nothing new is tolerated, as today.

### 7.2 The guard

- **For every account except `ppg_recovery`, not one line of the check changes.**
- For `ppg_recovery` the lock for ordinary saves never counts, not even while PPG serves.
- Its save passes only if it deletes rows of `ppg_identity.sessions`, the watcher holds both recovery locks, and the watcher's look is at most half a second old.
- The rest stays: asked just before, only at the save itself, half a second to finish, never switched off.

**This is an exception to "refuse every save while PPG isn't serving".** The most it can do is make everybody sign in again. Nothing can be read, added or altered through it.

### 7.3 All proposed changes

| ID | Change | Preserves existing decisions? | New decision needed? | Technically unverified? | Guaranteed against a superuser or Windows administrator? |
|---|---|---|---|---|---|
| **RVC-11** | Account `ppg_recovery`, with its connection rules and its entry in the set-up check (`checks.sql:27–51`) | All but "as superuser" in SD6. ADR-001's list of accounts grows | **Yes:** RVD-01, RVD-10 | Yes | No |
| **RVC-12** | Function `end_all_sessions` | As RVC-11 | **Yes:** RVD-01, RVD-10 | Yes | No |
| **RVC-13** | The named rule in the guard | Yes. Only proposed words change (CD l.55, l.521) | **Yes:** RVD-11 | Yes | No |
| **RVC-14** | The watcher opens and closes a recovery | Yes. Only proposed rules change | **Yes:** RVD-12 | Yes | No |
| **RVC-15** | The approval program uses this account and holds a fixed inner port. `verify` moves before your signature, because it signs in as superuser | Yes. The steps of SD7.10 are a proposal | No separate one, but useless without RVD-01 | Yes | No |
| **RVC-16** | PPG checks every field of your file and asks `sessions_exist` | Yes: SD7.1 l.1131, SD7.10 l.1679–1689 | No | Yes | No |
| **RVC-17** | The watcher knows `ppg_login` (8.1) | Yes: PO-R4-08, your Reading 4 | No separate one. The watcher as a whole still needs yours (Decision 2) | Yes | No |
| **RVC-10** (from the review) | Stand-in watcher for test databases, now with its right to connect there (8.2) | Yes. ADR-001's rules for test databases are affected | **Yes:** RVD-07 | Yes | No |

**What this replaces in the review:** the recommendation of way 1 (sections 1 and 2.2), RVC-01, the deletion in RVC-02, RVC-07 (b) and (c), "signs in to no database" in RVC-05, and "no change" in RVC-08.

## 8. PPG sign-in and testing implications

### 8.1 The watcher doesn't know `ppg_login` (RVG-09)

- **Confirmed in the code.** Three accounts may connect today (`pg-watch.ts:247`). With today's watcher the first sign-in would stop PPG (CODE ONLY).
- **It is missing in more places than the review said.** With the closed door (Decision 6), the list of known accounts (`:254`) also judges the connection rules (`:256–263`) and the watcher's own test of the door (`:665`).
- **The repair needs no new right.** The watcher accepts `ppg_login` in `ppg` and in registered test databases, as your Reading 4 allows, and nowhere else. SD2.4 stays word for word.

### 8.2 PPG's own tests (RVG-11)

**Confirmed in the code.** A test database must be an exact copy, so it holds the guard (`pg-test-db.ts:90–92`). The guard asks for the watcher's lock in its own database (`save_guard.sql:44`), and nobody holds one there. Every save would be refused.

| Option | Guard unchanged? | Price |
|---|---|---|
| **T-1.** A stand-in watcher for each registered test database | Yes | The watcher's account needs a right to connect there and a connection rule, and the expected state of test databases changes (RVG-26) |
| **T-2.** The guard asks for the lock only in `ppg` | **No,** a second exception | The protection would hang on the database's name |
| **T-3.** Test databases without the guard | Yes, but the copy is no longer exact | The tests say nothing about the guard |

I still recommend T-1, although it costs more than the review said. **RVD-07 stays OPEN.** The test tools also sign in as superuser (`pg-lifecycle.ts:93`), so under Option B they can't run beside a serving PPG.

### 8.3 The very first start (RVG-25)

The review let PPG ask `sessions_exist` there. Your approved texts name that use only after a recovery. I don't assume it is covered. It belongs to Decision 8, unchanged.

## 9. New or revised Product Owner decisions required

Each stands by itself. Way 2 works only if all four are "yes", and none follows from another. **I am not asking for any of them now.**

| ID | Exact question | My recommendation | If the answer is no |
|---|---|---|---|
| **RVD-01** (OPEN, revised) | May the words "as superuser" in the approved entry SD6 become "as `ppg_recovery`", with every other word unchanged? | Yes, but only after you have read the exact specification | Way 5 or way 3 remains, each with its price (section 3) |
| **RVD-10** (new) | May the account `ppg_recovery` exist, with exactly these rights: connect to `ppg`, use the schema `ppg_api`, run `end_all_sessions`? | Yes | As RVD-01 |
| **RVD-11** (new) | May the guard let this one account delete sessions during an open recovery, and nothing else? | Yes, as a named and limited exception | Only way 3 remains: the guard is switched off for one transaction. That gives up "always on" |
| **RVD-12** (new) | May the watcher tolerate this account while a recovery that you signed is open? | Yes, only under the five conditions in 7.1 | As RVD-11 |

**Would follow later, each with its own approval:** an addendum to ADR-001 (§3.1 to §3.2c) for the account, and the SQL by its exact SHA-256.

**Not needed:** a new right for `ppg_login`, a right for the watcher to ask `sessions_exist` (withdrawn), or the structure lock (RVD-08 unchanged).

**Unchanged and OPEN:** RVD-02 to RVD-08. Without RVD-02, way 2 can't be used after a stop caused by a superuser connection, which is Option B's main case. RVD-09 isn't asked.

## 10. Test-readiness implications

- **Not ready.** None of the entry criteria 1 to 4 in 5.5 of the review is met. Criterion 1 now means RVD-01, RVD-10, RVD-11 and RVD-12.
- **The test plan of 30 December fits again,** because it was written for a separate account. The rewriting of tests 2.3 to 2.5, 2.7 and 2.8 that the review announced falls away.
- **Expected results that change:**
  - 1.4 (many rows): all gone in one save, or all still there with no `approved` line.
  - 2.5a and 2.8: two recovery locks instead of one.
  - 3.7 and 4.2: the port is held.
  - 3.8 (a connection left open): reported, and a new signature is needed.
- **Tests still to be written:**
  - 1.5: PPG's question answered with yes, no and an error, by a throwaway account that may only ask.
  - 2.9: a wrong approval number is refused.
  - 2.10: the guard refuses this account although the lock for ordinary saves is held.
  - 3.9: the approval program dies and the recovery closes by itself.
  - 3.10: an `approved` line written by hand, with a real but outdated file, is refused (RVG-22).
  - 6.3: `ppg_login` is accepted where it may be and reported everywhere else.
- RVA-05 and RVA-07 need new words. **RVM-01 is still not authorized, and its scope no longer fits.**
- Tests 9.1 to 9.9 stay LIMIT, never PASS. That includes a superuser who acts as `ppg_recovery` (9.3).

## 11. Recommended next engineering milestone

**RVM-02: the exact specification of the separate-account recovery, on paper only.** It takes in the unfinished tasks RVT-01 to RVT-04 for way 2. It begins only when you say so.

**Not included:** code, SQL files, accounts, a server, tests, or changes to existing documents.

| ID | Complete when |
|---|---|
| **RVA-12** | The full text of the function, the account's rights and the guard's rule is written. A line-by-line comparison shows no change in the guard's check for any other account, and none in SD2.4 |
| **RVA-13** | One table gives exactly one result for every combination of last service line, state of the file, answer of the watcher and open connections. Whatever isn't listed stays closed |
| **RVA-14** | Every check in SD6 l.1068 and every step in SD7.10 l.1670–1675 names the program, the account and the result if it fails |
| **RVA-15** | An interruption after each of the 13 steps has one defined state and one way back. Where a decision of yours is missing, the result is "PPG stays stopped". None ends with PPG serving before its own check |
| **RVA-16** | The test list is a file. Every test has an account, a preparation, steps and an expected result, and every LIMIT is marked |
| **RVA-17** | The proposed words for RVD-01, RVD-10, RVD-11 and RVD-12 stand beside today's words, each by itself |
| **RVA-18** | If one of these can't be met, the milestone ends with "not feasible" and the reason |

A finished RVM-02 closes no gap and no blocker, and approves nothing. It gives you exact words to accept or reject.

## 12. Evidence and exact code/document references

**Read again for this addendum (30 December).** Reading code doesn't prove how it behaves.

| File | Used for |
|---|---|
| [save_guard.sql](../../app/db/install/save_guard.sql) | The guard's check `:27–51`, its list of ways around it `:73–94` |
| [pg-watch.ts](../../app/scripts/pg-watch.ts) | Allowed and known accounts `:241–263`, test databases `:335`, new lines `:533–542`, serving `:556–559`, lock for ordinary saves `:627–629`, questions `:648–655`, door test `:663–678` |
| [pg-gate.ts](../../app/scripts/pg-gate.ts) | Approval `:114–134`, start `:140–162`, running `:164–171`, port `:233` |
| [pg-front.ts](../../app/scripts/pg-front.ts) | The two ports `:58–61`, `:79` |
| [watch_role.sql](../../app/db/install/watch_role.sql), [checks.sql](../../app/db/install/checks.sql) | The watcher's rights `:15–37`; the fixed list of accounts and rules `:27–51` |
| [pg-test-db.ts](../../app/scripts/pg-test-db.ts), [pg-lifecycle.ts](../../app/scripts/pg-lifecycle.ts) | Exact copy `:90–92`; superuser by default `:93` |
| [0003_access_foundation.sql](../../app/db/migrations/0003_access_foundation.sql) | Session lookup `:40–46`, rights of `ppg_security` `:212`, `:236–238` |
| [Sign-in design (SD, EV)](PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_3_PROPOSED_2026-12-24.md) | SD2.4 l.562–573, SD2.7 l.633, SD6 l.1043–1069, SD7.1 l.1099–1133, SD7.4 l.1249–1282, SD7.10 l.1654–1730, SD7.11 l.1734–1750, EV1.7 l.2886–2895 |
| [Consolidated document (CD)](PPG_DECISION_1_CONSOLIDATED_2026-12-27.md) | Decision 1, rules 5, 6 and 8: l.55, l.56, l.63. Decision 9, rules 5 and 7: l.521, l.523 |
| [Engineering report (ER)](PPG_OI-017_B6_BLOCKERS_ENGINEERING_REPORT_2026-12-25.md) | Your words: PO-R4-04 l.600–604, PO-R4-08 l.644, PO-R4-11 l.662, PO-R4-15 l.680, PO-R5-01 l.698, PO-R5-03 l.719–723 |

**Tested earlier, not now** (stand-in, throwaway installation, made-up data and key):
- [STOPPED_RUN_2.txt](../../90_ARCHIVE/04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_B6_BLOCKERS_2026-12-25/STOPPED_RUN_2.txt): deletion as superuser `:9`, no save while PPG isn't serving `:14`
- [OPTION_B_RUN_10.txt](../../90_ARCHIVE/04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_B6_BLOCKERS_2026-12-25/OPTION_B_RUN_10.txt): approvals `:11`, `:15–16`, who is a superuser `:53`, short connections `:59`, `:61`
- [IN_FLIGHT_RUN_11.txt](../../90_ARCHIVE/04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_B6_BLOCKERS_2026-12-25/IN_FLIGHT_RUN_11.txt): rows in one save `:16`

**PostgreSQL 18 manual**

| Page | Fact used |
|---|---|
| [Session information](https://www.postgresql.org/docs/18/functions-info.html), [SET SESSION AUTHORIZATION](https://www.postgresql.org/docs/18/sql-set-session-authorization.html) | A function can see which account signed in. Only a superuser can pretend to be another one. What became of a save can be asked afterwards |
| [CREATE FUNCTION](https://www.postgresql.org/docs/18/sql-createfunction.html) | A function can work with its owner's rights. By default everybody may run it, so that right must be taken away |
| [CREATE ROLE](https://www.postgresql.org/docs/18/sql-createrole.html), [ALTER ROLE](https://www.postgresql.org/docs/18/sql-alterrole.html) | A connection limit is only approximate and never holds for superusers. An account can change its own password |
| [LOCK](https://www.postgresql.org/docs/18/sql-lock.html) | Whoever may delete rows of a table may also lock it |
| [Statistics views](https://www.postgresql.org/docs/18/monitoring-stats.html) | Every account can see that a connection exists, with its account and database |
| [Logging](https://www.postgresql.org/docs/18/runtime-config-logging.html) | An ordinary account can't switch off the logging of its own statements |
| [Advisory locks](https://www.postgresql.org/docs/18/explicit-locking.html) | A lock held for a connection ends with that connection |

**My inferences, tried by nobody:** all of ways 2 and 5, the two recovery locks, the watcher's two notes, holding the port, RVG-22, and that all sessions in development fit into one save.

**Not done:** no server was started, and no test, build or migration was run. No account, database, password or key was created. No project file was changed. `oi125_step3` and the real development data weren't opened. No Codex or outside review was used.

**Status, unchanged:** OI-017 OPEN. D-056 OPEN. B6 BLOCKED. BL-01 to BL-06 not closed. Test 7c FAIL. DP-10 PROPOSED, NOT APPROVED. DP-2 DEFERRED. R1 to R4 OPEN. Decisions 1 to 9 not approved. RVD-01 to RVD-08 and RVD-10 to RVD-12 OPEN, RVD-09 not asked. This design: NOT APPROVED, NOT BUILT, NOT TESTED.

---

## Added when this file was saved (30 December 2026)

This text was delivered in the conversation of 30 Dec 2026 and is saved here so that RVD-10 to RVD-12 have a home. Only the link targets were changed.

**The next specification, RVM-02, was started and then paused** by the document reset of the same day. It isn't written. These facts were found while preparing it. They are readings of the code and of PostgreSQL's documentation, not test results:

- `pg_stat_activity` is remembered within one transaction. A function that looks more than once must call `pg_stat_clear_snapshot()` before each look, as `window_close.sql` does.
- `DELETE` needs a delete policy, and also a select policy when it reads columns.
- In PostgreSQL 18 an `AFTER` trigger runs as the role that was active when the change was queued.
- On Windows, holding a port on `127.0.0.1` doesn't stop another program from opening the same port on all addresses.
- The guard runs once for each row. How many sessions one recovery can delete within the time limit is NOT TESTED.
- PPG's own test databases would need a narrow exception in the guard, which belongs to RVD-07.

Nothing here is approved, built or tested.
