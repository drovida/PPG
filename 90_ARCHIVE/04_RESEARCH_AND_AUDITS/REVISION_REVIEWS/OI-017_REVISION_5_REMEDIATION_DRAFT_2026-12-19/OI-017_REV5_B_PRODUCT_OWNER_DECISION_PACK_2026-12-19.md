# `OI-017` Revision 5: Product Owner Decision Pack (all remaining decisions)

| | |
|---|---|
| **Label** | **PROPOSED — NOT APPROVED.** Part 1 is decided. Everything in parts 2 and 3 is open |
| Date | 19 Dec 2026 |
| Belongs to | `PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_PROPOSED_2026-12-19.md` ("the design"). SD, EV and A numbers are its sections |
| Replaces for use | The pack of revision 4. That file stays unchanged as a record |
| Written by | Claude. A recommendation is advice. It decides nothing |

**How to use it**
- You can answer everything in one message. Part 4 has a form to copy.
- **Each answer counts only for its own question.** A question without an answer stays open.
- `PO-R4-…` and `PO-R5-…` are numbers of these packs. An official Decision ID (next free: D-104) is given only when you have a decision recorded.
- **No answer here starts B6, applies a migration or allows real users or a pilot.** Only PO-R4-27 is about Codex.

## Overview

| When needed | Questions |
|---|---|
| **Already decided** (part 1) | PO-R4-01 to PO-R4-07 |
| **Really needed before B6 starts** (part 2) | **Eleven about the design:** PO-R4-08, 09, 10, 11, 12, 14, 15, 17, 18, 19 and PO-R5-01. **Then two last steps, in this order:** PO-R4-27 (the Codex check) and PO-R4-26 (the whole design) |
| **Can wait** (part 3) | During B6: PO-R4-13, PO-R4-25. Before the next change window: PO-R4-24. Before a pilot: PO-R4-16, 20, 21, 22, 23 |

**Already answered by an earlier decision or rule, in whole or in part, so you aren't asked that part again:**

| Question | What is already settled | What is left to ask |
|---|---|---|
| PO-R4-13 Template | ADR-001 §14.1: rebuilding is a separate command that someone must call on purpose | Only your yes at that time |
| PO-R4-16 Deputy | RG-9 already requires a "named operator and deputy" before deployment | Only whether one is needed earlier |
| PO-R4-24 Log reviews | ADR-001 §8.5.4 item 4 asks for a review after each window, "in this project, you or Codex". **That section is headed "Proposed controls … each for your decision".** You approved the ADR as a whole (A-6); I found no separate decision on this item | Only what to do about the five that are missing |
| PO-R4-27 Codex | D-097 already says that Codex reviews the sign-in design before it is built | Only your permission for this run and these files |
| PO-R4-08 Account | PO-R4-05 speaks of the account `ppg_login` and its safeguards, but doesn't approve the account | The approval itself |

---

## Part 1: your seven decisions (nothing to do)

Your exact words are in A7 of the design. Short form:

| Decision | Your answer |
|---|---|
| PO-R4-01 | **B.** For development, an honest separate attempt is enough. Before any pilot, a record outside PPG's computer |
| PO-R4-02 | **A.** A logout that the database never answered is outside D-054 and has its own rule |
| PO-R4-03 | **A.** Count them. The exact times, and a number not yet written when PPG crashes, may be lost |
| PO-R4-04 | **A, and more:** D-056 comes first, and all sessions end after every drift stop |
| PO-R4-05 | **A.** F-02 accepted for made-up data on this PC, until B9 or 31 March 2027. **No effect before the five safeguards are built and tested** |
| PO-R4-06 | **A.** A removal that can't be recorded doesn't take effect |
| PO-R4-07 | **A.** `0006` stays one migration, with its own review and your approval of its SHA-256 |

**They aren't in `DECISION_LOG.md` yet.** I recommend recording them before B6. That needs your separate permission.

---

## Part 2: really needed before B6 starts

### PO-R4-08: A separate database account for signing in

- **What it means technically:** today's plan has one database account, `ppg_app`, for all of PPG. If someone smuggles a command into any page, that command has all rights of that account. A second account, `ppg_login`, would be used only by the sign-in code, the last logout step and the session check after a recovery. Then an ordinary page can't sign anyone in or read a stored password hash.

| Option | For | Against |
|---|---|---|
| **A. Yes** | The main protection of this design | One more account and password. Doesn't help if the whole server is taken over (F-02) |
| B. No, one account for everything | Simpler | A hole in any page could open a session as a platform administrator |

- **Recommended: A.** It limits an attack on one page to that page's user.
- **Depends on / conflicts:** it changes the approved role design of ADR-001 §3, so it needs your yes. PO-R4-05 is written for this account: with B, that acceptance no longer fits and must be asked anew.
- **If open:** sign-in can't be built. **Reference:** SD2.4.
- **Accept:** "PO-R4-08: A. I approve the account `ppg_login` with exactly the rights of SD2.4."
- **Reject:** "PO-R4-08: B. No new account. Propose another way."

### PO-R4-09: Time limits for that account

- **What it means technically:** D-103 cuts off work that takes too long: 5 seconds for one command, 10 for waiting inside a transaction, 15 for a whole transaction. D-103 names only `ppg_app`. Without limits, a sign-in that hangs could hold a connection for ever, and the server allows only 20.

| Option | For | Against |
|---|---|---|
| **A. The same values** | One rule for both | Not measured for sign-in |
| B. Other values | Could fit better | There is no basis for other numbers yet |

- **Recommended: A.** The slow part of a sign-in, checking the password, happens outside the database, so the limits don't touch it.
- **Depends on / conflicts:** only needed with a yes to PO-R4-08. No conflict; D-103 stays as it is and is checked again in B7.
- **If open:** the account has no approved limits. **Reference:** SD2.4.
- **Accept:** "PO-R4-09: A. The D-103 values also apply to `ppg_login`."
- **Reject:** "PO-R4-09: B. Propose other values."

### PO-R4-10: Noticing a change that was made and undone

- **What it means technically:** someone could switch a protection off, read data, and switch it on again. A check afterwards finds nothing. The database keeps a numbered list of structure changes. If PPG may read the **numbers** (not the contents), it sees that something happened and stops.
- **The price, and it is higher since PO-R4-04:** a command smuggled into a page can add a number on purpose. Then PPG stops, **and the recovery signs everybody out.** No data is exposed, and the list names the account that did it.

| Option | For | Against |
|---|---|---|
| **A. Yes, stop on any new number** | Undone changes are noticed. A smuggled command shows itself | It can be used to stop PPG and sign everyone out |
| B. Yes, but ignore entries by PPG's own accounts | Can't be used to stop PPG | Hides exactly the entries that show an attack |
| C. No | No new right | Undone changes stay invisible. Test T22.8 falls away |

- **Recommended: A, for development only.** With made-up users a stop harms nobody, and an attack should be loud. A pilot needs this question again.
- **Depends on / conflicts:** supports D-056. Changes ADR-001 §3.2b and §3.4. Works together with PO-R4-04 as described.
- **If open:** this part can't be built. **Reference:** SD7.2, EV3 no. 11.
- **Accept:** "PO-R4-10: A, for development. Ask me again before a pilot."
- **Reject:** "PO-R4-10: C. No right on the change log."

### PO-R4-11: The list of allowed special operations

- **What it means technically:** D-080 asks for a strict list of who may do what with special rights. SD6 is that list. Anything not on it is refused by the database. **Two entries are new since revision 4,** because of PO-R4-04:
  1. **Ending all sessions after a drift stop.** Only the operator's recovery command does it, with the database's superuser, after your approval to resume.
  2. **`sessions_exist`.** PPG asks the database "is any session left?" and gets only yes or no.
- **One point you should know before you say yes:** for entry 1 the record is in PPG's service record, your approval record and the server's log. **The database's own audit trail shows nothing,** because an audit event needs a signed-in person, and here there is none.

| Option | For | Against |
|---|---|---|
| **A. Yes, as written, for development** | One list that a test can compare with the real rights | The audit trail has that gap |
| B. Yes, but ending all sessions must also write an audit event | The audit trail is complete | One more function and one more exception in the function that writes all audit events. The design and `0006` grow |
| C. Not yet, with changes you name | Fits your wishes | The design must be changed first |

- **Recommended: A.** In development three other records show it. I would ask about B again before a pilot.
- **Depends on / conflicts:** fills D-080. The Constitution asks for traceable actions (§3, §7): A meets that outside the database only. Contains PO-R4-04 and PO-R4-06. Entry 2 needs PO-R4-08.
- **If open:** D-080 has no list, and `0006` can't be finished. **Reference:** SD6, SD7.10 point 6, EV1.7.
- **Accept:** "PO-R4-11: A. I approve the entries of SD6 as the allow-list under D-080, for Feature 01 in development."
- **Other choice:** "PO-R4-11: B." or "PO-R4-11: C. Change this first: …"

### PO-R4-12: One test database for each test file

- **What it means technically:** tests fill a database with made-up data. If 27 test files share one database, each finds what the earlier ones left, and many expected results must be rewritten. With a fresh copy for each file, every file starts clean.

| Option | For | Against |
|---|---|---|
| A. One database for all files | Fits D-091 word for word. Fast | Files disturb each other. Rewriting expectations can hide real faults |
| **B. One database for each file** | Clean start. Existing expectations stay | Slower: about 22 copies for a full run; the time isn't measured |

- **Recommended: B.** D-091 wants each run to start from a known copy. B does that for each file.
- **Depends on / conflicts:** D-091 (CONFIRMED) says "One database per run". B reads each file as a run of its own, which is wider than the words. **That is why you are asked.** Also touches ADR-001 §14.1.
- **If open:** only A is allowed. **Reference:** SD8.7.
- **Accept:** "PO-R4-12: B. Under D-091, each test file may count as a run with its own test database."
- **Reject:** "PO-R4-12: A. One database for the whole suite."

### PO-R4-14: When the existing tests move to PostgreSQL

- **What it means technically:** PPG has 377 existing test cases for Feature 01. B6 changes the program. The approved order moves the tests only in B7. In between, at least 19 of the 27 test files can't run, so nobody sees whether an old answer changed.

| Option | For | Against |
|---|---|---|
| A1. B7 moves them; B6 is accepted alone | The approved order | B6 can be accepted with a fault that only B7 shows |
| A2. B7 moves them; B6 is accepted only together with B7 | The approved order, without that gap | You wait longer before B6 is accepted |
| **B. B6 moves each test file together with its code** | Faults show at once | B6 gets larger. Changes the approved order |

- **Recommended: B.** These tests are the only record of what Feature 01 answers today. If you want to keep the order: A2.
- **Depends on / conflicts:** B changes the build plan (lines 666 and 667) and needs a line about ADR-001 §12 in the addendum. Those edits need your permission as well. With B, PO-R4-12 is needed at the start of B6, and PO-R4-25 by its end.
- **If open:** the approved order applies, and it stays unclear where test T23 counts. **Reference:** SD8.6.
- **Accept:** "PO-R4-14: B. B6 moves each existing test file together with the code it tests."
- **Other choice:** "PO-R4-14: A1." or "PO-R4-14: A2."

### PO-R4-15: Who lets PPG run again after a stop, in development

- **What it means technically:** after a drift stop PPG refuses everything. The recovery command asks for the reference to an approval and writes it into PPG's service record. PPG can't check who gave it, so the rule must be clear between people.

| Option | For | Against |
|---|---|---|
| **A. Only you** | Clear | PPG waits for you |
| B. Whoever runs PPG | Faster | The same person may cause, judge and clear a stop |

- **Recommended: A.** Nobody else waits in development.
- **Depends on / conflicts:** D-056 asks for an "approved resolution process", and PO-R4-04 says "recovery has been approved". **Neither says by whom.** A no to A leaves PO-R4-04 without an approver until you name one.
- **If open:** no stop can be ended properly. **Reference:** SD7.4.
- **Accept:** "PO-R4-15: A. In development, only I approve resuming service after a stop."
- **Other choice:** "PO-R4-15: The approver is: …"

### PO-R4-17: Is that approval also needed after a crash of PPG

- **What it means technically:** PPG writes "started" when it begins and "closed" when it ends normally. After a crash, "closed" is missing. PPG then can't know whether it simply crashed, or noticed a problem and had no time to write it down.

| Option | For | Against |
|---|---|---|
| **A. Yes, after every end that wasn't normal** | No noticed stop gets lost this way | One approval after each crash |
| B. No | Convenient | A drift stop could disappear, and PPG would serve |

- **Recommended: A, for development.** In development nobody is waiting. Ask again before a pilot.
- **Depends on / conflicts:** **B conflicts with D-056 and with PO-R4-04:** a lost drift stop would skip the approval and the end of all sessions.
- **If open:** the service record can't be built. **Reference:** SD7.1.
- **Accept:** "PO-R4-17: A. After every end that wasn't orderly, PPG waits for an approval."
- **Reject:** "PO-R4-17: B."

### PO-R4-18: Is it also needed after every new start of Windows

- **What it means technically:** in a power cut the disk may lose the last line, "started". The file then looks as if PPG had ended normally. The only hint left is that Windows was started again. So PPG would trust no older line after a new start of Windows.

| Option | For | Against |
|---|---|---|
| **A. Yes, after every start that Windows reports** | Catches such a loss, if Windows reports the start | One approval after each restart, also a planned one |
| B. No | Convenient | After a power cut PPG could serve although it should wait |

- **Recommended: A, for development.**
- **Depends on / conflicts:** belongs to PO-R4-17 and D-056. **How PPG learns reliably that Windows was started is UNRESOLVED** until test T22.6. If no way works, PPG asks for an approval at every start (SD7.7).
- **If open:** as with PO-R4-17. **Reference:** SD7.1.
- **Accept:** "PO-R4-18: A. After every new start of Windows that is reported, PPG waits for an approval."
- **Reject:** "PO-R4-18: B."

### PO-R5-01: Do all sessions end after those recoveries too (new)

- **What it means technically:** you decided that all sessions end after **every** drift stop. If PPG noticed a drift and crashed before writing it down, that looks exactly like an ordinary crash. Nobody can tell the two apart afterwards. So "every" can be kept only if sessions also end after a crash, after a new start of Windows, and when the record is missing or damaged.

| Option | For | Against |
|---|---|---|
| **A. Yes, after every recovery approval** | Keeps your decision in all cases that PPG can see. One simple rule | Everyone signs in again, also after a harmless crash or a planned restart of Windows |
| B. No, only if PPG wrote down a difference | Fewer sign-ins | **Old sessions can survive a drift stop whose line was lost.** The recovery command gets more complicated |

- **Recommended: A.** The price is one new sign-in. An ordinary restart of PPG and a planned change window aren't affected: sessions stay.
- **Depends on / conflicts:** follows from PO-R4-04. It matters only as far as PO-R4-17 and PO-R4-18 are answered with yes, because otherwise there is no recovery in those cases.
- **Not covered by either option:** the cases in which PPG doesn't notice at all (PO-R4-19).
- **If open:** the recovery command can't be finished, and test T22.28 has no expected result. **Reference:** SD7.10.
- **Accept:** "PO-R5-01: A. All sessions end after every recovery, also after a crash, a new start of Windows, or a missing or damaged record."
- **Other choice:** "PO-R5-01: B. Sessions end only after a recorded difference. I accept that a lost stop can leave old sessions valid."

### PO-R4-19: The limits that remain on this PC

- **What it means technically:** some losses can't be seen by any program on one computer: a disk that loses a line it reported as saved while Windows runs on, an older copy of the file put back, or someone who controls the computer. Then PPG can serve although it should wait. **Sessions from before that stop then also stay valid,** for at most 8 hours.

| Option | For | Against |
|---|---|---|
| **A. Accept, for made-up data only, with an end date** | B6 can be built | **D-056 and PO-R4-04 aren't fully met on this PC** |
| B. Refuse | Both stay strict | No program on one PC can do it. B6 waits for a second computer |

- **Recommended: A, ending with PO-R4-05:** when B9 is finished or on 31 March 2027, whichever comes first.
- **Depends on / conflicts:** **a real conflict with D-056 and with ADR-001's test T22,** which ask that a restart alone never resumes service. I name it; only you can accept it. Before a pilot, H1 and H2 are meant to close it (PO-R4-20).
- **If open:** B6 can't be called ready. **Reference:** SD7.5, SD7.10 point 8.
- **Accept:** "PO-R4-19: A. I accept the limits of SD7.5 for synthetic local development only, until B9 is finished or 31 March 2027, whichever comes first."
- **Reject:** "PO-R4-19: B."

### The last two steps, in this order

### PO-R4-27: The check by Codex

- **What it means technically:** the files of the manifest are sent as plain text to OpenAI's service. Codex reads them and answers with findings. It can't change anything and has no access to this PC. Secrets, real data and local-only files are not in the list; local folder names are masked first.

| Option | For | Against |
|---|---|---|
| A. Now, with revision 5 as it is | Earlier findings | Your eleven answers may change the text, so a second run may be needed |
| **B. After your answers above are written in** | Codex checks the real thing once | A little later |
| C. Not at all | Nothing leaves the PC | **Conflicts with D-097,** which wants this check before the build |

- **Recommended: B.**
- **Depends on / conflicts:** D-097 settles **that** the check happens. Your permission for each run is still needed (AGENTS rule 6). **Reference:** SD12 and the manifest.
- **If open:** nothing is sent, and D-097's order isn't kept.
- **Accept, when it is time:** "PO-R4-27: I authorize one read-only Codex check of the revision with SHA-256 …, with the files of the manifest. Findings only. It approves nothing."
- **Reject:** "PO-R4-27: Don't send it."

### PO-R4-26: The design as a whole

- **What it means technically:** with a yes the design becomes an addendum to ADR-001, and B6 would build exactly that text. ADR-001's own text doesn't change.

| Option | For | Against |
|---|---|---|
| A. Approve now | Fast | Codex hasn't seen it, and the open answers leave holes |
| **B. Approve later,** after your answers and the Codex check | You decide on a checked text | Takes longer |
| C. Reject | — | A new design is needed |

- **Recommended: B.**
- **Depends on / conflicts:** all questions above; D-097; D-101 (`OI-017` stays open in any case). **A yes accepts no risk of EV3 that you haven't accepted by itself.**
- **If open:** nothing is approved. That is the safe state. **Reference:** SD9.
- **Later, to accept:** "PO-R4-26: I approve the revision with SHA-256 … as an addendum to ADR-001, for development only. B6 needs my separate approval."
- **Reject:** "PO-R4-26: C, because: …"

---

## Part 3: can wait

**You don't have to answer these now.** B6 can start without them.

### During B6

**PO-R4-13: Rebuild the template for test databases?**
- **Technically:** test databases are copies of a template. The template holds `0001` to `0004` and is out of date. Rebuilding deletes the old one, which holds no data.
- **Options:** **A.** once, after `0006` is on the development instance. B. now and again later.
- **Recommended: A.** Once is enough. **Depends on** your approval of `0006`, so it can't be done earlier in a useful way. ADR-001 §14.1 already makes it a separate step.
- **Accept, at that time:** "PO-R4-13: A. After `0006` is applied to the development instance, the test template may be rebuilt once."

**PO-R4-25: Which number of tests counts?**
- **Technically:** test T23 means "all existing tests still pass". Documents name 108, about 215, 369 and 377 tests. Without one number nobody can say when T23 is met.
- **Options:** **A.** 377, counted on 19 Dec 2026, with date and commit. B. an older number.
- **Recommended: A.** It can be counted again. **Needed** when T23 is judged: at the end of B6 if you choose B in PO-R4-14, otherwise in B7. Correcting the older documents needs a separate yes.
- **Accept:** "PO-R4-25: A. 377 test cases, counted on 19 Dec 2026, is the reference for T23. Later counts carry their date and commit."

### Before the next change window

**PO-R4-24: The five missing log reviews**
- **Technically:** after each change window someone other than the operator should read two logs: you or Codex (ADR-001 §8.5.4 item 4). I found no record of that for `0001` to `0005`.
- **Options:** **A.** do it now, from the logs that still exist. B. record that it wasn't done.
- **Recommended: A,** else B. The design goes on expecting such a review after every later window. If Codex is the reviewer, sending it the logs needs your separate permission. **Not a condition for writing code in B6,** but `0006` needs the next window, so settle it before that. I haven't checked whether all logs still exist.
- **Accept:** "PO-R4-24: A. The reviewer is: …" or "PO-R4-24: B."

### Before a pilot

| Question | Technically | Options | Recommendation | Depends on |
|---|---|---|---|---|
| **PO-R4-16** A deputy who may approve a recovery | If only one person may approve, PPG stays stopped while that person is away | **A.** None in development, one named before a pilot. B. One now | **A.** RG-9 already demands a deputy before deployment | PO-R4-15 |
| **PO-R4-20** H1 to H4 as conditions for a pilot | Storage tested by power cuts; a second computer as witness; separate people; named people and a rehearsal | **A.** Mandatory. B. Only advised | **A.** They are meant to close the gaps of PO-R4-19. **None is met today.** Until you decide, they are only a proposal | `OI-124` (the host), the specialist |
| **PO-R4-21** Who keeps the witness | Whoever keeps it could also change it | A. PPG's operator. **B.** Another person. **C.** An outside company | **B or C.** With A it protects against nothing the operator does | PO-R4-20, the host |
| **PO-R4-22** The witness can't be reached while PPG serves | PPG can stop, or go on without the check | A. Stop at once. **B.** Go on for a fixed time with an alert. C. Go on without limit | **B.** The length is measured on the host | PO-R4-20 |
| **PO-R4-23** Must the keeper also release planned changes | Either an ordinary confirmation, or a person at the witness | W1. Confirmation. W2. Release by the keeper | **Stays OPEN.** I lean to W2 and would ask the specialist first. Nothing in B6 needs it | PO-R4-21, D-082 |

**Other points that a pilot needs and that come from your seven decisions:** where the record outside PPG's computer lies (PO-R4-01), and whether the end of all sessions needs an audit event (PO-R4-11). I will ask them when the host is known.

---

## Part 4: the form

**This is not an answer.** The lines show my recommendations. Change or delete any line, then send it. What you leave out stays open.

```text
PO-R4-08: A. I approve the account ppg_login with exactly the rights of SD2.4.
PO-R4-09: A. The D-103 values also apply to ppg_login.
PO-R4-10: A, for development. Ask me again before a pilot.
PO-R4-11: A. I approve the entries of SD6 as the allow-list under D-080, for Feature 01 in development.
PO-R4-12: B. Under D-091, each test file may count as a run with its own test database.
PO-R4-14: B. B6 moves each existing test file together with the code it tests.
PO-R4-15: A. In development, only I approve resuming service after a stop.
PO-R4-17: A. After every end that wasn't orderly, PPG waits for an approval.
PO-R4-18: A. After every new start of Windows that is reported, PPG waits for an approval.
PO-R5-01: A. All sessions end after every recovery, also after a crash, a new start of Windows, or a missing or damaged record.
PO-R4-19: A. I accept the limits of SD7.5 for synthetic local development only, until B9 is finished or 31 March 2027, whichever comes first.
```

PO-R4-26 and PO-R4-27 aren't in the form, because I recommend giving them later.

## Part 5: permissions that aren't design decisions

Each needs its own words from you, and none is given by this pack:
1. Recording your decisions in `DECISION_LOG.md`.
2. Committing these documents.
3. Changing the build plan and the older test numbers.
4. The start of B6.
5. The setup change on the development instance (`ppg_login`).
6. The SQL of `0006`, by its exact SHA-256, after its own review, and the window for it.

**Not asked now:** the outside specialist and the cost (A-5); the policy questions for real users (`OI-021`, SD10.3); how long records are kept (`OI-011`); backups (D-083, SD10.2); the host (`OI-124`); the pilot itself (`OI-004`).
