# `OI-017` Revision 4: Product Owner Decision Pack

| | |
|---|---|
| **Label** | **PROPOSED — NOT APPROVED. Every decision below is open** |
| Date | 19 Dec 2026 |
| Belongs to | `PPG_OI-017_SIGN_IN_DESIGN_REVISION_4_PROPOSED_2026-12-19.md` ("the design"). SD and EV numbers are its sections |
| Written by | Claude. A recommendation is advice. It decides nothing |

**How to use it**
- **Each decision stands alone.** A yes to one is never a yes to another. Silence is no answer.
- To answer, copy the sentence under "Accept" or "Reject", or write your own words.
- `PO-R4-…` are numbers of this pack only. An official Decision ID (next free: D-104) is given only when you have a decision recorded.
- **No answer here allows B6, a migration, a pilot or a Codex run,** except that PO-R4-27 is the question about Codex itself.

## Overview

| When | Decisions |
|---|---|
| **1. Before the design can be finished** | PO-R4-01 to PO-R4-07 |
| **2. Before B6** | PO-R4-08 to PO-R4-20, PO-R4-25, PO-R4-26 |
| **3. Before a pilot** | PO-R4-21 to PO-R4-23 |
| **4. At any time** | PO-R4-24; PO-R4-27 (Codex, best after group 1) |

**If you only have time for a few:** PO-R4-01, 02, 03, 04, 05 and 06. These are the ones that the review named as blocking.

---

## Group 1: before the design can be finished

### PO-R4-01: Is D-054 met when the recording fails too?

- **Question:** D-054 asks for "a separate attempt" to record a failed logout record. Is it met when PPG really made that attempt and told the person the truth, **even if the attempt failed** and nothing lasting is left (cases N1 to N3 of SD4.7)?
- **Relevant:** D-054 (CONFIRMED), D-078, finding H-01. SD4.7.

| Option | For | Against |
|---|---|---|
| **A. Yes, an honest attempt is enough** | Matches the word "attempt". No record can keep a session open | In rare cases a failed logout leaves no trace |
| B. Yes for development only; for the pilot a third place outside PPG's computer is needed | Same now, stricter later | One more thing to build, with the witness |
| C. No, a lasting record is always needed | Complete | Not possible on one computer. It would force "no logout without a record", which contradicts D-054's first sentence |

- **Recommended: B.** No text can remove these cases on one PC, and the pilot needs an outside computer anyway (H2).
- **If you don't decide:** D-054 and the design aren't shown to agree. H-01 stays open, and B6 can't be called ready.
- **Accept:** "PO-R4-01: I choose B. For development, D-054 is met by a real separate attempt and a truthful message, also if the attempt fails. Before any pilot, a record outside PPG's computer is required."
- **Reject:** "PO-R4-01: No. A failed logout must always leave a lasting record. Propose a new design."

### PO-R4-02: Does D-054 cover a logout where the database never answered?

- **Question:** If the database doesn't answer at all, PPG can't find out who asked and ends nothing (row L11). Is this outside D-054, which speaks of a normal audit write that fails?
- **Relevant:** D-054. SD4.3 (L11), SD4.5.

| Option | For | Against |
|---|---|---|
| **A. Outside D-054, with a rule of its own:** "not signed out" is said honestly, and the failure is recorded without a name | True to what happened. No false name | The session can stay open for up to 8 hours |
| B. Inside D-054: the session must be ended anyway | Sounds stronger | Not possible while the database doesn't answer |

- **Recommended: A.**
- **If you don't decide:** a logout while the database is away has no approved rule.
- **Accept:** "PO-R4-02: A logout that fails because the database never answered is outside D-054. PPG must say that the server didn't confirm it, and record the failure without a name."
- **Reject:** "PO-R4-02: No. Such a logout is covered by D-054. Propose how."

### PO-R4-03: May such failures be counted?

- **Question:** May PPG write one line at once and then, after 10 minutes, one line with the number of further failures, instead of one line for each?
- **Relevant:** D-054, D-079 (no numbers set yet), finding M-01. SD4.5.

| Option | For | Against |
|---|---|---|
| **A. Count, 10 minutes** | No failure is silent. Nobody can fill the disk with invented requests | Single times are lost. The number is lost if PPG is killed in that time |
| B. One line for each failure | Every time is kept | Anyone who can reach PPG can fill the disk while the database is away |
| C. As in revision 3: further failures leave nothing | Simplest | Silent failures. The review objects to it |

- **Recommended: A.**
- **If you don't decide:** C can't be used, and A and B aren't allowed. This part of logout can't be built.
- **Accept:** "PO-R4-03: Failures without a known person may be counted: one line at once, one line with the number after 10 minutes and at an orderly end."
- **Reject:** "PO-R4-03: No. Each failure needs its own line."

### PO-R4-04: A logout while PPG is stopped

- **Question:** When the drift check has stopped PPG, a logout can't run. Does D-056 (stop everything) come before D-054 (end the session anyway)?
- **Relevant:** D-054 and D-056, both CONFIRMED. **They point in different directions here, and neither names the other.** SD4.3 (L12a).

| Option | For | Against |
|---|---|---|
| **A. D-056 first: no logout runs.** The person is told so, and the attempt is counted | PPG doesn't write to a database it no longer trusts | The session is valid again after the recovery, if it hasn't expired. Route B ends all sessions |
| B. D-054 first: logouts still run | Sessions end | PPG writes to a structure that may have been tampered with |

- **Recommended: A.** While PPG is stopped, nobody can use a session.
- **If you don't decide:** two confirmed decisions stay in conflict in this case.
- **Accept:** "PO-R4-04: While the drift check has stopped PPG, D-056 comes first. No logout runs. PPG says so and counts the attempt."
- **Reject:** "PO-R4-04: No. Logouts must also work during a drift stop."

### PO-R4-05: The risk F-02, for development only

- **Question:** Do you accept, with the limits below, that whoever controls PPG's server could sign in as any known person, because the database can't check passwords itself?
- **Relevant:** D-053 (CONFIRMED), D-051, `OI-021` (OPEN), findings F-02 and H-02. **Full text of the limits: SD2.8.**
- **In short:** only this PC and made-up data; no real person, no other computer, no pilot; five safeguards built and tested in B6; **ends when B9 is finished or on 31 March 2027,** whichever comes first; invalid at once if a limit is broken. It satisfies none of the conditions for real users.

| Option | For | Against |
|---|---|---|
| **A. Accept with these limits** | B6 can be built under D-053. Made-up data only is at stake | The weakness exists in development, and must be dealt with later |
| B. Accept without an end date | Less to remember | A forgotten acceptance could reach a pilot |
| C. Refuse | No accepted risk | The design must change, and D-053 may have to be reopened |

- **Recommended: A.** The date is my proposal; name another if you like.
- **If you don't decide:** nobody has accepted the risk, and B6 can't start.
- **Accept:** "PO-R4-05: I accept F-02 for synthetic local development only, with the scope, forbidden uses, safeguards, end date and conditions of SD2.8 of Revision 4. `OI-021` and every gate for real users stay open."
- **Reject:** "PO-R4-05: I don't accept F-02. Propose a design that avoids it."

### PO-R4-06: Removing someone from an FCP when nothing can be recorded

- **Question:** An administrator removes a person's FCP assignment, and PPG can save **neither** the audit event **nor** the failure record. What happens? **D-098 (5) doesn't cover this case.**
- **Relevant:** D-098 (5), Constitution §3 and §7, finding H-03. SD4.6.

| Option | For | Against |
|---|---|---|
| **A. The removal isn't saved.** The administrator is told and can try again | No removal without a name. Trying again is safe | The person keeps access until one record can be saved. In an emergency PPG can be stopped |
| B. The removal stands without a record | Access ends at once | Nobody can show who did it. It opens a path to remove access without a trace, which must be specially closed |

- **Recommended: A.** You called it your provisional expectation; **I haven't treated that as a decision.**
- **If you don't decide:** the content of `0006` can't be final, and T35.2 can't be written, unless you choose the split in PO-R4-07.
- **Accept:** "PO-R4-06: Option A. If neither the audit event nor the failure record can be saved, the removal is not saved, and the administrator is told."
- **Other choice:** "PO-R4-06: Option B. The removal stands without a database record."

### PO-R4-07: One migration `0006`, or two?

- **Question:** Does `0006` wait for PO-R4-06, or may it be split?
- **Relevant:** A-2 (approved grants), ADR-001 §7.3. SD8.2.

| Option | For | Against |
|---|---|---|
| **A. One migration, after PO-R4-06** | One review, one window, no state in between | Everything waits for that answer |
| B. Split. `0006` then also **takes away** `ppg_app`'s right to call `remove_unit_assignment` until the second migration | Sign-in and logout don't wait | Two reviews, two approvals, two windows. Changes an approved grant for some time |

- **Recommended: A.** **Never split without taking that right away:** the old function would hide the new refusal, and a removal could stand without a name.
- **If you don't decide:** A applies, because nothing allows a split.
- **Accept:** "PO-R4-07: `0006` stays one migration and waits for PO-R4-06."
- **Other choice:** "PO-R4-07: `0006` may be split as described in SD8.2, including the temporary removal of that right."

---

## Group 2: before B6

### PO-R4-08: The new database account `ppg_login`

- **Question:** May a separate account for signing in be added, with the rights of SD2.4?
- **Relevant:** ADR-001 §3 (approved role design), D-053. SD2.4, EV1.1.

| Option | For | Against |
|---|---|---|
| **A. Yes** | An attack through an ordinary page can't sign anyone in or read a stored password hash | One more account and password. Doesn't help if the whole server is taken over |
| B. No, one account for everything | Simpler | Any hole in any page could open a session as a platform administrator |

- **Recommended: A.**
- **If you don't decide:** sign-in on PostgreSQL can't be built.
- **Accept:** "PO-R4-08: I approve adding the account `ppg_login` with exactly the rights of SD2.4."
- **Reject:** "PO-R4-08: No new account. Propose another way."

### PO-R4-09: The same time limits for `ppg_login`

- **Question:** Do the limits of D-103 (5, 10 and 15 seconds) also apply to `ppg_login`? D-103 names only `ppg_app`.
- **Relevant:** D-103. SD2.4.

| Option | For | Against |
|---|---|---|
| **A. The same values** | One rule. No sign-in can hold a connection for long | Not measured for sign-in |
| B. Other values | Could fit better | No basis for other numbers yet |

- **Recommended: A,** checked again in B7 as D-103 says.
- **If you don't decide:** the account has no approved limits.
- **Accept:** "PO-R4-09: The D-103 values also apply to `ppg_login`."
- **Reject:** "PO-R4-09: No. Propose values for `ppg_login`."

### PO-R4-10: Noticing undone changes, and what it costs

- **Question:** May PPG read the number of the last structure change, so that it stops when something was changed and changed back, **even though a page under attack could then stop PPG on purpose**? For development only.
- **Relevant:** D-056, ADR-001 §3.2b, finding M-02. SD7.2.

| Option | For | Against |
|---|---|---|
| **A. Yes, for development** | Shows changes that were made and undone | An injected command can stop PPG. In development nobody is harmed |
| B. Yes, but ignore entries by PPG's own accounts | Can't be used to stop PPG | Hides the very entries that show an attack |
| C. No | No new right | Undone changes stay invisible |

- **Recommended: A.** For the pilot it must be asked again.
- **If you don't decide:** B6 can't build this part, and T22.8 can't pass.
- **Accept:** "PO-R4-10: For development, PPG may read the numbers of the change log, and stops on any new one. Ask me again before a pilot."
- **Reject:** "PO-R4-10: No. PPG gets no right on the change log."

### PO-R4-11: The list of allowed special operations

- **Question:** Do you approve the list in SD6 as the strict list that D-080 asks for?
- **Relevant:** D-080. SD6.

| Option | For | Against |
|---|---|---|
| **A. Yes, as written** | B6 has one list that a test can check | Ending another person's session isn't on it; needed before real users |
| B. Yes, with changes you name | Fits your wishes | The design must be changed first |

- **Recommended: A.**
- **If you don't decide:** D-080 stays without its list.
- **Accept:** "PO-R4-11: I approve the entries of SD6 as the allow-list under D-080, for Feature 01."
- **Reject:** "PO-R4-11: Not approved. Change this first: …"

### PO-R4-12: One test database for each test file

- **Question:** D-091 says "one database per run". May each test **file** count as a run of its own?
- **Relevant:** D-091 (CONFIRMED), ADR-001 §14.1, finding H-04. SD8.7.

| Option | For | Against |
|---|---|---|
| A. One database for the whole suite | Fits D-091 literally. Fast | Files disturb each other. Many expected results must be rewritten |
| **B. One database for each file** | Every file starts clean. Existing expectations stay | Slower: about 22 copies per full run, not measured. Reads D-091 more widely than it was written |

- **Recommended: B.** Same reason as D-091 itself: each run starts from a known copy.
- **If you don't decide:** only A is allowed.
- **Accept:** "PO-R4-12: Under D-091, each test file may count as a run with its own test database."
- **Reject:** "PO-R4-12: No. One database for the whole suite."

### PO-R4-13: Rebuilding the test template

- **Question:** May the template for test databases be rebuilt **once, after** `0006` has been approved and applied to the development instance?
- **Relevant:** ADR-001 §14.1, D-089. The template holds `0001` to `0004` only. SD8.7.

| Option | For | Against |
|---|---|---|
| **A. Once, after `0006`** | Done once. No test database is needed before | Application tests wait until then |
| B. Now and again after `0006` | D-102 can be tested at once | Done twice |

- **Recommended: A.** The rebuild deletes the old template, which holds no data.
- **If you don't decide:** no test database can be made.
- **Accept:** "PO-R4-13: After `0006` is applied to the development instance, the test template may be rebuilt once."
- **Reject:** "PO-R4-13: Not yet. Ask me again at that time."

### PO-R4-14: When are the existing tests moved?

- **Question:** Does B7 move the existing tests to PostgreSQL, as the approved order says, or does B6 move each test file together with the code it tests?
- **Relevant:** Build plan B6 to B8, ADR-001 §12 and T23. SD8.6.

| Option | For | Against |
|---|---|---|
| A1. B7 moves them; B6 is accepted on its own | The approved order | B6 can be accepted with a fault that only B7 shows |
| A2. B7 moves them; B6 is accepted only together with B7 | The approved order, and no gap | Longer wait for acceptance |
| **B. B6 moves them with the code** | Faults show at once | B6 gets larger. Changes the approved order |

- **Recommended: B.** If you want to keep the order: A2.
- **If you don't decide:** the approved order applies, and it stays unclear where T23 counts.
- **Accept:** "PO-R4-14: Option B. B6 moves each existing test file together with the code it tests."
- **Other choice:** "PO-R4-14: Option A1." or "PO-R4-14: Option A2."

### PO-R4-15: Who lets PPG run again after a stop, in development?

- **Question:** Who approves resuming service?
- **Relevant:** D-056. SD7.4.

| Option | For | Against |
|---|---|---|
| **A. Only you** | Clear. Nobody waits in development | PPG waits for you |
| B. The person who runs PPG | Fast | The same person causes, judges and clears a stop |

- **Recommended: A.**
- **If you don't decide:** D-056's "approved resolution" has no approver, and no stop can be ended properly.
- **Accept:** "PO-R4-15: In development, only I approve resuming service after a stop."
- **Reject:** "PO-R4-15: The approver is: …"

### PO-R4-16: A deputy for that

- **Question:** Is a deputy named, and from when?
- **Relevant:** RG-9, `OI-004`. SD7.4, H4.

| Option | For | Against |
|---|---|---|
| **A. None in development; a named deputy is required before a pilot** | Fits today: one PC, one user | PPG may wait while you are away |
| B. A deputy now | Faster | Nobody is proposed |

- **Recommended: A.**
- **If you don't decide:** H4 can't be met, so no pilot.
- **Accept:** "PO-R4-16: No deputy in development. Before any pilot I name an approver and a deputy."
- **Other choice:** "PO-R4-16: The deputy is: …"

### PO-R4-17: A new approval after a crash of PPG?

- **Question:** Must resuming be approved after every crash or forced end of PPG, even if nothing else is wrong?
- **Relevant:** D-056. SD7.1.

| Option | For | Against |
|---|---|---|
| **A. Yes** | PPG can't tell a crash from a stop it had no time to save | One approval after each crash |
| B. No | Convenient | A noticed stop could get lost and PPG would serve |

- **Recommended: A,** for development. Ask again before a pilot.
- **If you don't decide:** the service record can't be built.
- **Accept:** "PO-R4-17: Yes. After every end that wasn't orderly, PPG waits for an approval."
- **Reject:** "PO-R4-17: No."

### PO-R4-18: A new approval after each new start of Windows?

- **Question:** Must resuming be approved after every start of Windows that Windows reports, also a planned one?
- **Relevant:** D-056. SD7.1. **How PPG learns of a new start is unresolved** (T22.6).

| Option | For | Against |
|---|---|---|
| **A. Yes** | A power cut can lose PPG's last line. This rule catches the cases that Windows reports | One approval after each restart. Doesn't catch every case |
| B. No | Convenient | After a power cut PPG could serve although it should wait |

- **Recommended: A,** for development.
- **If you don't decide:** as in PO-R4-17.
- **Accept:** "PO-R4-18: Yes. After every new start of Windows that is reported, PPG waits for an approval."
- **Reject:** "PO-R4-18: No."

### PO-R4-19: The limits that remain on this PC

- **Question:** Do you accept, **for development with made-up data only,** that PPG can in some cases serve although it should wait: after a loss that Windows doesn't report, after an older copy was put back, or when someone controls the computer?
- **Relevant:** D-056, ADR-001 T22 (which asks that a restart alone never resumes service). Finding H-05. SD7.5.

| Option | For | Against |
|---|---|---|
| **A. Accept for development** | B6 can be built. Only made-up data | **D-056 isn't fully met on this PC** |
| B. Refuse | D-056 stays strict | No software on one PC can do it. B6 waits for another computer |

- **Recommended: A,** ending at the same time as PO-R4-05.
- **If you don't decide:** D-056 and the design don't fully agree, and B6 can't be called ready.
- **Accept:** "PO-R4-19: I accept the limits of SD7.5 for synthetic local development only, until B9 is finished or 31 March 2027, whichever comes first."
- **Reject:** "PO-R4-19: Not accepted."

### PO-R4-20: H1 to H4 as conditions for a pilot

- **Question:** Do the four controls become mandatory before any pilot: storage proven by power cuts, an outside witness, separate people, and named people with a rehearsal?
- **Relevant:** D-095, `OI-124`, RG-8. SD7.5, SD7.8.

| Option | For | Against |
|---|---|---|
| **A. Mandatory** | The gaps of SD7.5 can't slip into a pilot | Costs time, a second computer and a specialist |
| B. Recommended only | More freedom | Could be forgotten under time pressure |

- **Recommended: A.** **A yes doesn't mean that any of them is met.**
- **If you don't decide:** they stay a proposal, and nothing forbids a pilot without them.
- **Accept:** "PO-R4-20: H1 to H4 are mandatory before any pilot, with the evidence of SD7.8. None of them is met today."
- **Reject:** "PO-R4-20: No. These are the conditions I want instead: …"

### PO-R4-25: The number of tests that counts

- **Question:** Is the dated count of 377 test cases (27 test files, 223 definitions, 19 Dec 2026) the reference for T23? Older documents say 108, about 215 and 369.
- **Relevant:** ADR-001 T23 and §12, build plan B7, finding M-04. SD8.7.

| Option | For | Against |
|---|---|---|
| **A. Yes, always with date and commit** | One number that can be repeated | The other documents must be corrected later |
| B. Keep the older numbers | No correction | Nobody can say when T23 is met |

- **Recommended: A.** The corrections need a separate yes.
- **If you don't decide:** T23 can't be judged.
- **Accept:** "PO-R4-25: 377 test cases, counted on 19 Dec 2026, is the reference for T23. Later counts carry their date and commit."
- **Reject:** "PO-R4-25: No."

### PO-R4-26: The design as a whole

- **Question:** Do you approve Revision 4 as an addendum to ADR-001, for development?
- **Relevant:** D-097, D-101. SD9. **Best asked last,** after the other answers and the Codex check.

| Option | For | Against |
|---|---|---|
| A. Approve now | Fast | Codex hasn't seen it. Open answers would leave holes |
| **B. Approve later,** after group 1, group 2 and the Codex check | You decide on a checked text | Takes longer |
| C. Reject | — | A new design is needed |

- **Recommended: B.**
- **If you don't decide:** nothing is approved. That is the safe state.
- **Later, to accept:** "PO-R4-26: I approve Revision 4 with SHA-256 … as an addendum to ADR-001, for development only. B6 needs my separate approval."
- **Reject:** "PO-R4-26: Not approved, because: …"

---

## Group 3: before a pilot

### PO-R4-21: Who keeps the outside witness?

- **Question:** Who looks after the second computer that confirms PPG's records, and has that person authority of their own?
- **Relevant:** H2, H3, `OI-124`, RG-9. SD7.6 parts 1 and 6.

| Option | For | Against |
|---|---|---|
| A. The person who runs PPG | Nobody new | **No protection** against anything this person does |
| **B. Another person in your organization, not under the operator's orders** | Real separation | That person must be found and reachable |
| C. An outside company | Strongest separation | Cost, a contract, access to technical data |

- **Recommended: B or C,** once the host is known. I know no name to propose.
- **If you don't decide:** H2 and H3 can't be met.
- **Accept:** "PO-R4-21: The keeper of the witness is never PPG's operator. I name the keeper and a deputy before the pilot."
- **Reject:** "PO-R4-21: No. My rule is: …"

### PO-R4-22: PPG is serving, and the witness can't be reached

- **Question:** What does PPG do then? (At a start without the witness it never serves. That isn't in question.)
- **Relevant:** D-056. SD7.6 part 4.

| Option | For | Against |
|---|---|---|
| A. Stop at once | Safest | Every fault of the network stops PPG, also during a tender deadline |
| **B. Go on for a fixed time with an alert, then stop** | Survives short faults | During that time a swap of the computer isn't noticed |
| C. Go on without limit | Never stops | The witness loses its purpose |

- **Recommended: B.** The length needs measuring on the host and is asked then.
- **If you don't decide:** the protocol can't be built.
- **Accept:** "PO-R4-22: Option B. Propose the length before the pilot."
- **Other choice:** "PO-R4-22: Option A."

### PO-R4-23: Must the keeper also release planned changes?

- **Question:** After a planned change window, is the witness's ordinary confirmation enough (W1), or must the keeper release it by hand, as after a stop (W2)?
- **Relevant:** D-082, finding M-06. SD7.9 point 6. **This question stays OPEN until you answer it. The design doesn't choose.**

| Option | For | Against |
|---|---|---|
| W1. An ordinary confirmation | Planned changes go faster | Whoever controls PPG's computer can get a changed structure confirmed alone |
| W2. The keeper releases it | A changed structure always needs two people | Each planned change waits for the keeper |

- **My leaning: W2,** because changes are rare and the window is downtime anyway. I would ask the specialist first.
- **If you don't decide:** the protocol stays incomplete, so H2 can't be met.
- **Accept:** "PO-R4-23: W2. The keeper releases every window approval."
- **Other choice:** "PO-R4-23: W1." or "PO-R4-23: Stays open until the specialist has answered."

---

## Group 4: at any time

### PO-R4-24: The five missing log reviews

- **Question:** ADR-001 §8.5.4 item 4 asks for a review of the logs after each change window. I found no record of one for `0001` to `0005`. What should be done?
- **Relevant:** ADR-001 §8.5.4, finding M-03. SD11.

| Option | For | Against |
|---|---|---|
| **A. Do them now,** from the logs that still exist, and record what can no longer be checked | Closes the gap as far as possible | Needs someone other than the operator. I haven't checked whether all logs still exist |
| B. Record that they weren't done, and start with B6 | Honest and quick | The five windows stay unreviewed. They hold no data |

- **Recommended: A,** together with a register of windows from B6 on. If nobody else is available: B.
- **If you don't decide:** an approved rule stays unmet without an explanation.
- **Accept:** "PO-R4-24: Option A. The reviewer is: …"
- **Other choice:** "PO-R4-24: Option B."

### PO-R4-27: Sending Revision 4 to Codex

- **Question:** May the package of the manifest be sent to Codex for a read-only check?
- **Relevant:** D-097, AGENTS rule 6. SD12, `OI-017_REV4_D_CODEX_PACKAGE_MANIFEST_2026-12-19.md`.

| Option | For | Against |
|---|---|---|
| A. Now | Earlier answer | Codex would check text that your answers may change |
| **B. After group 1 is answered and written in** | Codex checks the real thing once | Later |
| C. Not at all | Nothing leaves the PC | D-097 wants Codex to check the sign-in design |

- **Recommended: B.** The content goes to OpenAI's service. No secret or real data is in it; local folder names are masked before sending, and you see the final list first.
- **If you don't decide:** nothing is sent.
- **Accept, when it is time:** "PO-R4-27: I authorize one read-only Codex check of Revision 4 with SHA-256 …, with the files of the manifest. Findings only. It approves nothing."
- **Reject:** "PO-R4-27: Don't send it."

---

## Not asked now

These are yours too, but nothing in B6 needs them yet: the outside specialist and the cost (A-5); the policy questions on sign-in limits and powerful accounts (`OI-021`, SD10.3); how long records are kept (`OI-011`); who may make and read backups (D-083, SD10.2); the host (`OI-124`); the pilot itself (`OI-004`).
