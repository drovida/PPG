# `OI-017` Revision 5, second issue: Product Owner Decision Pack

| | |
|---|---|
| **Label** | **PROPOSED — NOT APPROVED.** Part 1 is decided. Everything else is open |
| Date | 19 Dec 2026 |
| Belongs to | `PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_2_PROPOSED_2026-12-19.md` ("the design"). SD, EV and A numbers are its sections |
| Replaces for use | The pack of the first issue, which holds the options and reasons you chose from. That file stays unchanged as a record |
| Written by | Claude. A recommendation is advice. It decides nothing |

**You don't have to answer anything in this pack now.** It shows what you decided, what stays open and when it is needed.

`PO-R4-…` and `PO-R5-…` are numbers of these packs. An official Decision ID (next free: D-104) is given only when you have a decision recorded.

## Overview

| State | Questions |
|---|---|
| **Decided** (part 1) | Eighteen: PO-R4-01 to 12, 14, 15, 17, 18, 19 and PO-R5-01 |
| **Before B6, as the last two steps** (part 2) | PO-R4-27 (the Codex check), then PO-R4-26 (the design as a whole) |
| **Open on purpose, for a later stage** (part 3) | PO-R4-13, 16, 20, 21, 22, 23, 24, 25 |

---

## Part 1: your eighteen decisions (nothing to do)

Your exact words are in A7 and A8 of the design. **They count, not this short form.**

| Decision | Your answer |
|---|---|
| PO-R4-01 | **B.** For development, an honest separate attempt is enough. Before any pilot, a record outside PPG's computer |
| PO-R4-02 | **A.** A logout that the database never answered is outside D-054 and has its own rule |
| PO-R4-03 | **A.** Count them. The exact times, and a number not yet written when PPG crashes, may be lost |
| PO-R4-04 | **A, and more:** D-056 comes first, and all sessions end after every drift stop |
| PO-R4-05 | **A.** F-02 accepted for made-up data on this PC, until B9 or 31 March 2027. **No effect before the five safeguards are built and tested** |
| PO-R4-06 | **A.** A removal that can't be recorded doesn't take effect |
| PO-R4-07 | **A.** `0006` stays one migration, with its own review and your approval of its SHA-256 |
| PO-R4-08 | **A.** The account `ppg_login`, with exactly the rights of SD2.4 |
| PO-R4-09 | **A.** The D-103 time limits also apply to `ppg_login` |
| PO-R4-10 | **A, for development with made-up data only.** PPG stops on any new number in the change log, its own accounts included. The risk stays documented and tested. Ask again before any pilot |
| PO-R4-11 | **A, for Feature 01 in development.** SD6 is the allow-list. Ending all sessions needs three records that fit together. Nobody may claim an event in the database's audit trail |
| PO-R4-12 | **B.** Each test file is a run of its own, with its own fresh database. The runner enforces it. No expectation is weakened |
| PO-R4-14 | **A2.** B7 moves the existing tests. B6 isn't accepted before they have passed. No known gap counts as a pass |
| PO-R4-15 | **A.** In development only you approve resuming. The evidence of it is kept |
| PO-R4-17 | **A.** After every end that wasn't orderly, PPG waits for your approval |
| PO-R4-18 | **A.** The same after every new start of Windows that is reliably reported. The detection must be tested before anybody calls it reliable |
| PO-R4-19 | **A, as a strict temporary exception.** The limits of this PC are accepted for made-up data, until B9 is finished or 31 March 2027. It ends by itself. **D-056 isn't satisfied by it.** Ask again before any extension or pilot |
| PO-R5-01 | **A.** All sessions end after every recovery. If that can't be confirmed, PPG stays stopped |

**They aren't in `DECISION_LOG.md` yet.** Recording them needs your separate permission.

### Where I had to read your words more exactly

Please look at these in your review. If one isn't what you meant, say so.

| # | Your words | My reading | Where |
|---|---|---|---|
| 1 | "until … 31 March 2027" | It ends at the **beginning** of that day: 00:00 UTC, which is 02:00 in Rwanda. Not at its end | SD7.11 |
| 2 | "must expire automatically … when B9 is completed" | No program can know that B9 is finished. A mark in the code is set as the last part of B9. The date comes by itself in any case | SD7.11 |
| 3 | "the required existing tests" | Every existing test case that has a form on PostgreSQL. Only the SQLite-only ones named in SD8.5 aren't required | SD8.6 |
| 4 | "exactly the rights defined in SD2.4" | On a test database the account may connect as on `ppg`, because the test database stands in for it | SD2.4 |
| 5 | "its own fresh test database" | **One** database for each file. So four files that start two servers are split into two each, with every test unchanged | SD8.7 |
| 6 | "I approve the SD6 allow-list" | The entry you read said "after a drift stop". Because of PO-R5-01 it now says "in a recovery" | SD6 |
| 7 | "No known test gap may be treated as an accepted pass" | A test that shows a known limit isn't a pass. B6 can be accepted with such a limit only if a decision of yours accepts that limit | SD8.6 |

---

## Part 2: the last two steps before B6, in this order

**Neither is asked now.** You said: prepare the Codex package, but don't send it.

### PO-R4-27: The check by Codex

- **What it means technically:** the files of the manifest are sent as plain text to OpenAI's service. Codex reads them and answers with findings. It can't change anything and has no access to this PC. Secrets, real data and local-only files aren't in the list; local folder names are masked first.
- **State:** your answers are written in, and the manifest is made from the final files. **Nothing has been sent.**
- **Why it is needed:** D-097 wants this check before the sign-in is built. Each run needs your own permission (AGENTS rule 6).
- **Options:** A. One read-only check of this issue, after your review. B. Wait. C. Not at all, which would conflict with D-097.
- **Recommended: A.** **Reference:** SD12 and the manifest.
- **To accept, when you are ready:** "PO-R4-27: I authorize one read-only Codex check of the revision with SHA-256 …, with the files of the manifest. Findings only. It approves nothing."

### PO-R4-26: The design as a whole

- **What it means technically:** with a yes the design becomes an addendum to ADR-001, and B6 would build exactly that text. ADR-001's own text doesn't change.
- **Options:** A. Now. B. After the Codex check. C. Reject.
- **Recommended: B.** You then decide on a checked text.
- **What you would decide with it, because no answer so far covers it:**
  - The **way** things are done: the steps of the recovery, the reference that ties the records together, how the exception ends, how the test runner refuses.
  - The changed expectations of two existing tests (lines 142 and 157, SD8.4).
  - **One limit that your exception doesn't name:** a change of an account's setting, for example, that is made and undone between two checks. PPG can't notice it. Until you decide it, it also stands in the way of accepting B6 (SD8.6, SD11).
- **A yes accepts no risk of EV3 that you haven't accepted by itself,** and doesn't start B6.
- **Later, to accept:** "PO-R4-26: I approve the revision with SHA-256 … as an addendum to ADR-001, for development only. B6 needs my separate approval."

---

## Part 3: open on purpose, for a later stage

**You asked not to be asked now.** The table only says when each is needed. Options and recommendations are in the pack of the first issue, part 3.

| Question | What it is about | Needed | What changed through your answers |
|---|---|---|---|
| **PO-R4-13** | When the template for test databases is rebuilt | During B6, after `0006` is on the development instance | Nothing. Each test file's database is a copy of it |
| **PO-R4-24** | The five missing log reviews | Before the next change window, so before `0006` is applied | Nothing |
| **PO-R4-25** | Which number of existing tests counts | **When T23 is judged, now in B7** | With A2, the acceptance of B6 also rests on this number |
| **PO-R4-16** | A deputy who may approve a recovery | Before a pilot | In development only you approve |
| **PO-R4-20** | H1 to H4 as conditions for a pilot | Before a pilot | **None is met.** They are meant to replace the exception of PO-R4-19 |
| **PO-R4-21** | Who keeps the witness | Before a pilot | Nothing |
| **PO-R4-22** | What PPG does when the witness can't be reached | Before a pilot | Nothing |
| **PO-R4-23** | Whether the keeper must also release planned changes (W1 or W2) | Before a pilot | Nothing. **It stays OPEN** |

**New points that come up later because of your answers.** They aren't asked now either:

| When | Point |
|---|---|
| **When B7 is planned** | Four existing test cases check the seed, and the plan changes the seed only in B8. Either the seed moves in B7 as well, or B6 waits for B8 (SD8.6) |
| **Before the end of B9** | After it, PPG stops serving on this PC. The outside specialist's review and other later work need a new decision from you (SD7.11) |
| **If test T22.6 finds no reliable source** for the start of Windows | Whether PPG asks for an approval at every start instead (SD7.1) |
| **Before a pilot** | PO-R4-10, PO-R4-11 and PO-R4-19 again, as you said; the record outside PPG's computer (PO-R4-01); whether the end of all sessions needs an event in the audit trail |

---

## Part 4: permissions that aren't design decisions

Each needs its own words from you, and none is given by this pack or by your eleven answers:
1. Recording your decisions in `DECISION_LOG.md`.
2. Committing these documents.
3. Changing the build plan and the older test numbers.
4. Sending anything to Codex.
5. The start of B6.
6. The setup change on the development instance (`ppg_login`). **PO-R4-08 approves the account, not the change of the instance.**
7. The SQL of `0006`, by its exact SHA-256, after its own review, and the window for it.

**Not asked now:** the outside specialist and the cost (A-5); the policy questions for real users (`OI-021`, SD10.3); how long records are kept (`OI-011`); backups (D-083, SD10.2); the host (`OI-124`); the pilot itself (`OI-004`).
