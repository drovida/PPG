# PPG `OI-017`: sign-in, logout, user profile and user creation on PostgreSQL

| | |
|---|---|
| **Label** | **PROPOSED — NOT APPROVED** |
| Date | 24 Dec 2026, last changed on 25 Dec 2026 |
| Revision | **5, third issue (proposed).** The second issue with its known errors corrected and the Product Owner's later words worked in. What changed is in A0, A6 and EV11. "Revision 5" below means this issue, unless it says "first issue" or "second issue" |
| Made from | The second issue of revision 5, `PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_2_PROPOSED_2026-12-19.md`, SHA-256 `6818ADCEA1352AB9587A6B4B4B212D4C85E3F51889FE6B0F75574331B6DF3CC8`, 2,621 lines. That file and its four companions are unchanged. It was made from the first issue, SHA-256 `00F18D948358FCA3ABDAD8165C6A75C54C6E72477DF133239240C909379C7A6C`, that from revision 4, SHA-256 `6E69F2DEA53B641887DD679EEF7543293B5A9D31630C7FD61BC015921EBD9A3D`, and that from revision 3, SHA-256 `C4EB89BE44260437AAC2D854DD012D415110886DD1C8D5DDA070AFA0A2F5D674` |
| Own SHA-256 | Not calculated for this version, on the Product Owner's instruction (A9, part 9). The last reported value belongs to the version before and stands in the row "Changed". A file can't hold its own fingerprint. This issue has no companion files, because only this document was asked for |
| Written by | Claude, on the Product Owner's instruction of 24 Dec 2026 to "prepare Issue 3 of the sign-in design as a document only", with eight conditions (A9). Earlier instructions: EV7 to EV10 |
| Changed | 24 Dec 2026, on the Product Owner's two messages in A9, part 7: SD7.12 (DP-10 isn't adopted), the new SD7.14, and the places that refer to them. The list is in EV11. The version before had SHA-256 `0CB23B9654D3BBB60F88DBB25257F8C17EDC88B350B8374CC83744AD931E45D4`. **Again on 25 Dec 2026,** on your two messages in A9, part 8: the new SD7.15, and the places that assumed that `ppg_app` can read every setting (EV11). The version before that had SHA-256 `420F9789D06EB3CA31E0D959604C19913FABD370D23172103F6318E84155F641`. **Once more the same day,** on your message in A9, part 9: the hidden-settings gap blocks B6's start too. The version before that last change had the reported SHA-256 `AB245E77F709B1D949F6E170FA234EA95D19B6232D824776C655FB57C777166A`. On your instruction it is kept as an **unverified value,** and no new one was calculated |
| Status | **PROPOSED. The design isn't approved, built or tested. Twenty points are decided (A7 to A9); they aren't in `DECISION_LOG.md` yet. D-056 is OPEN and B6 is BLOCKED. DP-10 wasn't adopted and stays PROPOSED, NOT APPROVED (SD7.12). Three security requirements are unresolved (SD7.14), and so is the hidden-settings gap (SD7.15). Each of these four blocks B6's start and its acceptance. SD7.12 and SD7.14 aren't approved by you yet (A9, part 8). Codex hasn't checked revision 3, 4 or 5, and isn't authorized to** |
| Completes | ADR-001 §6.2 (the login redesign), §7.5 (the logout failure record, D-078), §19 D6 (the allow-list entries, D-080), §8.4 (how service resumes after the drift check stops it) |
| Must respect | D-053 to D-056, D-058, D-078 to D-080, D-082 to D-092, D-095 to D-098, D-100 to D-104 (EV5) |
| Method | Desk work: the documents, the migrations `0001` to `0005`, Feature 01's code and PostgreSQL's documentation were read, and for SD7.15 three files of PostgreSQL's source code. **For this issue no database was used and nothing was run.** It uses the results of two experiments of 19 Dec 2026, which ran with your permission on throwaway installations (SD7.13), and an earlier measurement of password hashing in memory (EV4). Every behaviour below is VALIDATION REQUIRED |
| Next | Your review of this text, and your answers to the questions in A0. After that, each with your separate approval: a Codex check (SD12), the approval of the design, build step B6 |

**Seven words that mean different things here:**

| Word | Meaning |
|---|---|
| **Confirmed** | Recorded as CONFIRMED in `DECISION_LOG.md` |
| **Decided** | Decided by the Product Owner in the conversation of 19 Dec 2026, in the words of A7, A8 and A9, **and not yet recorded in `DECISION_LOG.md`.** Recording needs a separate permission |
| **Proposed** | Written here or elsewhere, and not approved |
| **Open** | Nobody has decided it |
| **Implemented** | The code or SQL exists |
| **Tested** | It was run, and the result is recorded |
| **Independently reviewed** | Someone who didn't write it has checked it |

**Four labels say how sure something is (new in the third issue; the lists are in EV12):**

| Label | Meaning |
|---|---|
| **VERIFIED** | I read it myself on 24 Dec 2026 (for SD7.15 on 25 Dec 2026), in the file or the evidence. **It says what stands there, not that a program works** |
| **REPORTED** | A result that was written down earlier, mostly from my own runs. Nobody independent has checked it |
| **ASSUMPTION** | The design relies on it, and nobody has shown it yet |
| **OPEN** | Nobody has decided it, or nobody knows it |

Links that begin with `../` count from the folder `04_RESEARCH_AND_AUDITS/`, as in revision 3.

**Revision history:** 1, 18 Dec 2026: first version. 2, the same day: after Claude's own evaluation (EV2). 3, the same day: after Codex's review of revision 2 (verdict REJECT) and four reviews by the Product Owner (EV6, EV7). 4, 19 Dec 2026: after the independent review of revision 3 (EV8). 5, the same day: with seven decisions worked in (EV9). 5, second issue, the same day: with eleven more answers (EV10). **5, third issue, 24 Dec 2026: this proposal, with the second issue's known errors corrected and your later words worked in (EV11). Changed the same day, after you declined DP-10 (SD7.12, SD7.14), and on 25 Dec 2026 for the hidden-settings gap (SD7.15).**

**Part A is for the Product Owner. Part B is the technical design for Codex and for build step B6. Part C is the evaluation: alternatives, defects, remaining risks, decisions and the list of corrections.** Part B's sections are numbered SD1 to SD12, so they aren't confused with the build steps B1 to B9.

---

# Part A: summary and decisions

## A0. This third issue: what it is, and what needs you

**It is the whole design again, with every known error of the second issue corrected.** It approves nothing and starts nothing. The second issue stays unchanged. **Changed later on 24 Dec 2026:** you didn't adopt DP-10 (SD7.12), and three security requirements are recorded as unresolved (SD7.14). **Changed on 25 Dec 2026:** PostgreSQL hides 24 of its settings from `ppg_app`, so the planned drift check can't see a change to them. That is recorded as a gap of its own, OPEN, and it blocks B6's start and acceptance (SD7.15).

**Nothing has moved forward by writing it:** `OI-017` and D-056 are OPEN. B6 is BLOCKED and not authorized. DP-10, mitigations 2 and 3, the limited acceptance P2 and the separate test installation are NOT APPROVED. DP-2 is deferred. F-02 stands exactly as you accepted it. Codex isn't authorized.

**1. The errors of the second issue.** I know of twenty. **EV11 lists all of them, E-01 to E-20:** what stood there and where, why it was wrong, and what this issue says instead. The ones that matter most to you:
- It counted test databases for each file. You decided one for each of the 109 test groups (E-01).
- It let the operation that ends all sessions cover every recovery, by my own reading. You then limited it to five types (E-04).
- It made the risk of undone changes look small, and hid it inside the approval of the design. It is a question of its own, it is open, and it blocks B6 (E-05).
- It counted some limits as covered by your exception that aren't (E-08, E-12).
- It didn't mention that test databases raised a false alarm (E-10).
- It said that the files for Codex hold no real data. The real FCP code stands in some of them (E-13).

**2. What needs you.** No question here has an answer yet, and this document treats none of them as answered:

| # | Question | Needed before | Where | My recommendation |
|---|---|---|---|---|
| 1 | How can a test database stand beside a running PPG without a false alarm, and without hiding a real problem? **You didn't adopt DP-10,** the rule proposed for it (24 Dec 2026) | B6 is built | SD7.12 | **None.** My recommendation to adopt DP-10 is withdrawn |
| 2 | Does D-104 mean that "a takeover is suspected", which would make the acceptance of F-02 invalid? | Anybody relies on that acceptance | SD2.8 | **None.** It is a risk interpretation, and yours alone |
| 3 | The open risks R1 to R4, and how development may go on while they are open (DP-2) | B6 is accepted | SD7.13 | **None,** as you asked |
| 4 | The very first start on a new installation: may `approve-state` accept the word `first`, which ends no session? | B6 is built | SD7.4 | Yes. It deletes nothing and accepts no risk |
| 5 | Is the check of your approval record on this PC enough to count as "approval verified"? | B6 is built | SD7.4 | **None.** A yes would accept a limit: whoever runs the command could also write the record |
| 6 | How does PPG come back after the exception has ended? | That moment | SD7.11 | Decide it together with the new permission that PPG then needs anyway |
| 7 | Who reviews the logs if you ran the command yourself? | The first change window or recovery | SD7.4 | Write down beforehand who runs it and who reviews it. ADR-001 asks for two different people |
| 8 | May the Windows rights on the evidence folder be changed, so that evidence can be saved there again? | The next test run that has to save evidence | SD8.7, point 3 | Yes: take the second group's right to read away. It needs your separate approval |
| 9 | May the twenty decisions, and your words on DP-10, be recorded in `DECISION_LOG.md`? | Anybody builds on them | EV5, A9 | Yes, after your review. Today they stand only in drafts. **On 24 Dec 2026 you said: not yet** (A9) |
| 10 | **Requirement 1:** how are unexpected databases detected? | B6 starts | SD7.14 | **None.** No mechanism is selected, as you asked |
| 11 | **Requirement 2:** how are unauthorized database permissions detected? | B6 starts | SD7.14 | **None,** as no. 10 |
| 12 | **Requirement 3:** how are unauthorized connection attempts and connections detected, recorded and reviewed? | B6 starts | SD7.14 | **None,** as no. 10 |
| 13 | **The hidden-settings gap:** how is a change to one of the 24 settings noticed that `ppg_app` can't read? | B6 starts | SD7.15 | **None.** No solution is selected, as you asked |

**Later, each with your own approval:** the Codex check (SD12), the approval of the design (PO-R4-26), migration `0006` and the account `ppg_login` (SD8.1, SD8.2), the start of B6, and the questions for a pilot (PO-R4-13, PO-R4-16, PO-R4-20 to PO-R4-25).

**3. How sure is what stands here?** EV12 lists what I verified, what is only reported, what is assumed and what is open.

## A1. What changes for a user

Almost nothing. Signing in, signing out and the answers on screen stay as they are today. Two rare messages become more exact: if PPG can't tell whether a sign-out was recorded, it says so; and if PPG has stopped, it says that the sign-out **wasn't carried out** (SD4.3).

**After every stop that needs an approved recovery, everyone must sign in again** (decided: PO-R4-04, PO-R5-01, PO-R5-03). That includes a crash of PPG and a new start of Windows. Every session is ended before PPG serves anyone (SD7.10).

**Signing out has limits, as today.** The browser says "Signed out." only when the server has confirmed it. If the database can't be reached, a sign-out can't be completed: the session can stay open on the server for up to 8 hours, and the browser says that the server didn't confirm it. Such a failure now leaves a record or is at least counted, except in the few cases that SD4.7 names.

For whoever runs PPG two things change. After a crash of PPG, and after every new start of Windows **that Windows reports**, PPG doesn't serve again until **you** approve it (decided: PO-R4-15, PO-R4-17, PO-R4-18; SD7). And PPG on this PC has an end date: it stops serving once you have confirmed that B9 is finished and the mark for it is in the code, or at 02:00 Rwanda time on 31 March 2027, whichever comes first, unless you decide again (PO-R4-19, SD7.11). The provisional password method (scrypt) also stays until the outside specialist selects the final one (D-096, D-097).

## A2. The main finding

D-053 says the application checks the password, not the database. **So the database can't see for itself that a password was right. It must take the application's word.**

If nothing else is done, an attack on any page of the application could ask the database for a session as any person whose email is known, including a platform administrator. That would weaken the main purpose of `OI-017`: the database protects each Organization even when the application code is wrong.

ADR-001 §6.2 asks for a design where "application code can't create sessions" without a successful check. **Under D-053 that can't be fully achieved. It can only be limited.**

**What remains after this design:** someone who takes over the whole application server could still sign in as any person whose email they know. Codex agrees that the risk is real and stated fairly. **You accepted it on 19 Dec 2026 for development with made-up data on this PC only, with fixed limits and an end date** (PO-R4-05, SD2.8). **The acceptance has no effect until its five safeguards are built and tested.** It covers no real user and no pilot. Whether the closure of `OI-125` (D-104) touches it is an open question that only you can answer (SD2.8).

## A3. The five questions, and what needs you

| # | Question | Recommendation | Who decides |
|---|---|---|---|
| 1 | Who may ask the database for a session? | A separate database account, used only by the sign-in code. Ordinary pages can't sign anyone in | **Decided** (PO-R4-08, with the time limits of PO-R4-09) |
| 2 | Where is a failed logout record kept? | In the existing file, and also in a new database table when the database can still save one, linked by one number. What can't be recorded one by one is counted. **In a few cases nothing can be kept** (SD4.7) | **Decided** (PO-R4-01 to PO-R4-04) |
| 3 | Which privileged operations are allowed? | The list in SD6. Anything not on it is refused by the database | **Decided** for Feature 01 in development (PO-R4-11) |
| 4 | How does service resume after an unexpected drift stop? | PPG is designed to stay stopped until the cause is fixed **and you approve,** also after a crash of PPG, and after a new start of Windows if Windows reports one. **On this PC that isn't guaranteed** (below, and SD7.5). All sessions are ended first (SD7.10) | **Decided** for development (PO-R4-04, PO-R4-15, PO-R4-17 to PO-R4-19, PO-R5-01, PO-R5-03). **Not decided:** two cases that none of the recovery types covers (SD7.4), the changes that PPG doesn't notice (SD7.13), the false alarm of test databases (SD7.12), the three requirements on other databases (SD7.14), and the settings that `ppg_app` can't read (SD7.15) |
| 5 | How does this join the frozen ADR-001? | As an addendum beside it. The approved text doesn't change | Engineering choice |

**Twenty decisions are made:** PO-R4-01 to PO-R4-07 (your words: A7), PO-R4-08 to 12, 14, 15, 17 to 19 and PO-R5-01 (A8), and PO-R5-02 and PO-R5-03 (A9). You also confirmed several readings, with limits (A9). DP-10 you didn't adopt (24 Dec 2026, A9). **What still needs you is in A0.** The second issue said here that nothing else had to be decided before the Codex check. That is no longer true (EV11, E-15).

**What was asked, and what is still asked:**
1. **Still asked, after the Codex check:** do you approve this design as an addendum to ADR-001, for development (PO-R4-26)? **That yes accepts none of the risks in EV3 by itself.** It doesn't settle the three requirements of SD7.14 either; they block B6's start and acceptance. Nor does it settle the hidden-settings gap (SD7.15), which also blocks B6's start and acceptance. The four risks that matter most are separate questions. Three are answered, one is open:
   - **OPEN: a change that is made and put back before PPG looks again, and what a superuser can do** (SD7.13). You said that it stays open and blocks B6's acceptance. Nothing in this design settles it.
   - **The takeover of the application server** (A2). **Answered:** accepted for development only, with limits (SD2.8, PO-R4-05). Whether D-104 touches that acceptance is open (SD2.8).
   - **A stop can get lost on this PC, and PPG could then serve although it should wait for you.** That can happen if the power fails or the disk loses the last line **and** Windows doesn't report a new start, if an older copy of the record is put back, or if someone controls the computer. I can't say how often. It isn't only theory: Windows recorded three unexpected ends on this PC in the 30 days before 18 Dec 2026. Nothing of this has been tested. **Answered (PO-R4-19):** accepted as a strict, temporary exception for made-up data on this PC. **It doesn't mean that D-056 is met** (SD7.5, SD7.11).
   - **A logout that can't be completed can leave the session open for up to 8 hours.** In four cases nothing lasting shows it. **Answered** for development (SD4.7, PO-R4-01 to PO-R4-04).
2. **Answered, for development.** Only you approve resuming service after a stop (PO-R4-15). The same approval is needed:
   - **after every end of PPG that wasn't orderly** (PO-R4-17). PPG can't tell a crash from a stop it had no time to save;
   - **after every new start of Windows that the chosen mechanism reliably reports, also a planned one** (PO-R4-18). After a power cut the disk may have lost PPG's last line, and PPG can't tell a power cut from a planned start. Without this rule, a power cut could let PPG serve although it should wait. **The rule works only if Windows reports the new start. That is untested, and nobody may call it reliable before test T22.6.** "Shut down" and switching on again probably doesn't count here, because Fast Startup is on (SD7.1).

   The price is one approval after each of them (SD7.1). It makes the risk smaller; it doesn't remove it.
   **All sessions end after every one of these recoveries** (PO-R5-01, PO-R5-03), because PPG can't tell a crash from a drift stop that it had no time to save. If the end of the sessions can't be confirmed, PPG stays stopped (SD7.10).
3. **Answered (PO-R4-06):** if an administrator removes a person from an FCP and PPG can save **neither** the audit event **nor** the separate failure record, the removal doesn't take effect. The administrator is told that it failed, that the person still has access, and that trying again is safe. D-098 (5) stays unchanged for the case that the failure record is saved: there the removal stands (SD4.6).

**The order of work is decided (PO-R4-14, option A2):** B7 moves Feature 01's existing tests, as the approved order says. **B6 can't be accepted until B7 has moved them and they have passed.** What that means step by step is in SD8.6.

**These points go a little beyond the approved text. Each was a decision of its own:**
- **A failed or unclear logout gets a line in the failure file, or is counted there** (**decided:** SD4.7, PO-R4-01 to PO-R4-04):
  - If PPG couldn't find out who asked, the first failure gets a line at once that names nobody. Further ones in the next 10 minutes are counted, and a second line then says how many there were. **So none is silent any more,** but the count doesn't say who they were.
  - The same happens when the drift check has stopped PPG.
  - **Nothing lasting is left** if neither the database nor the file can save, if PPG itself ends at that moment, if the disk loses what it confirmed, or if the request never reached PPG.
  - **So a missing record never proves that a logout worked.** The session may still be open, for up to 8 hours (SD4.3).
  - The browser never says "Signed out." without the server's confirmation.
  - The counting and the 10 minutes are decided (PO-R4-03). **You accepted two losses with it:** the exact time of each further failure isn't kept, and the number is lost if PPG crashes before it is written.
  - Three existing tests expect no line, so their expected result would change, and for one of them also the answer to the user (SD8.4).
- **PPG may read the number of the last database structure change,** so it notices a change that was made and undone again (**decided for development:** PO-R4-10, SD7.2). It can't read what changed. **The price that you accepted:** a command smuggled into a page can stop PPG, and the recovery then signs everyone out.

**Four more points on the list in SD6:**
- **All sessions end in every recovery of the types A to E, and in no other case** (PO-R4-04, PO-R5-01, PO-R5-03). The operator's recovery command does it, never PPG itself and never a person through the application (SD7.4, SD7.10).
- **Nobody can end one other person's session yet.** B6 doesn't need it, because there are no real users. It **is** needed before real users, so that a former staff member or a stolen account can be shut out. It comes with the accounts and roles feature.
- **Creating a user is possible only in an approved change window, for the reseed** (D-058, D-085). The application can't create users.
- **During an approved change window, the migration account can change any of PPG's data** (ADR-001 §3.6). The list doesn't limit it. Your approval of the window and the logs do.

## A4. Before real people may sign in (`OI-021`)

Today nothing limits how often someone may try a password. That is acceptable only while PPG runs on this PC with made-up users. **Real users must not be allowed before all of these exist and have been tested** (details in SD10):

1. A limit on repeated wrong passwords, which an attacker can't use to lock a real person out before a deadline.
2. A second sign-in step for the most powerful accounts.
3. Rules for passwords, and a safe way to change or reset one.
4. A way to disable an account and end its sessions at once.
5. Session rules: how long a session lasts, what happens when nobody uses it, and how long an expired one is kept.
6. Alerts, with a named person who acts on them.
7. Encrypted connections.
8. **Control of the powerful accounts:** who gets one, who approves it, a regular check of who still has one, and a safe way back in when someone is locked out. This covers people (platform administrators) and database accounts.

Your policy answers for these aren't needed now. They are listed in SD10.3. `OPEN_ISSUES.md` §5.2 already suggests raising `OI-021` from P2 to P1, and this evaluation supports that.

## A5. What I chose without asking

These have an obvious default. Say so if you disagree.

| Point | Choice | Why |
|---|---|---|
| Longest session | 8 hours, enforced by the database | Today's value. Provisional: session rules belong to `OI-021` |
| The `pgcrypto` extension | Not needed, so not installed | PostgreSQL's built-in functions and the application's own random numbers are enough |
| Expired sessions | Removed after each successful sign-in, for everyone, not only for the person who signs in | No scheduled job is needed. Sessions of people who never return don't stay forever |
| A new user created by the reseed | Leaves an audit event, without the email | Today it leaves none. Creating an administrator should be visible |

## A6. What changed

### From the second to the third issue of revision 5

Only the correction of known errors, your later words (A9), and what both touch directly. **The structure of the design stays the same.** The errors one by one, with the place in both issues, are in EV11.

| Subject | What changed in the text | State |
|---|---|---|
| Test databases | One fresh database for each of the 109 test groups. Every group is listed with its starting state. No test file is split (SD8.7) | **Decided** (PO-R5-02) |
| Ending all sessions | Only in a recovery of the types A to E. What your approval record must hold for each type (SD6, SD7.4, SD7.10, T22.32) | **Decided** (PO-R5-03). How the types are recognised is proposed |
| The end of the exception | The exact moment, your confirmation of B9 first, then the mark in the code (SD7.11) | **Decided** (A9) |
| Which tests are required | 347 by my count. The 30 cases left out are named, each with its reason (SD8.5, SD8.6) | **Decided** (reading 3). The count is mine |
| Known limits | Each stands by itself, with your decision or without one. One without a decision blocks B6's acceptance (SD8.6) | **Decided** (reading 7) |
| Changes that PPG doesn't notice, and the superuser | **New: SD7.13.** What is affected, how an attack could go, what was tested, and which mitigations you refused | **OPEN. Blocks B6's acceptance** |
| Test databases beside a running PPG | **New: SD7.12 and T22.31.** What the drift check would compare under DP-10 | **DP-10 not adopted on 24 Dec 2026: PROPOSED, NOT APPROVED. The false alarm is OPEN** |
| Other databases on PPG's PostgreSQL installation | **New: SD7.14.** Three requirements, each tracked by itself: unexpected databases, unauthorized database permissions, unauthorized database connections | **OPEN. They block B6's start and acceptance** |
| Settings that `ppg_app` can't read | **New on 25 Dec 2026: SD7.15.** PostgreSQL hides 24 settings from it, so the planned drift check can't see a change to them. Nothing else shows it reliably | **OPEN, a gap of its own. It blocks B6's start and acceptance** |
| F-02 and D-104 | The question is written down, without an answer (SD2.8) | **OPEN, yours alone** |
| The Codex check | What must be true before anything is sent (SD12) | **Not authorized** |
| Evidence | Four labels, and lists of what is verified, reported, assumed and open (EV12) | — |

### From the first to the second issue of revision 5

Only what your eleven answers needed, and what they touched directly. The full list is in EV10. **This table shows the second issue. What is no longer right is marked.**

| Answer | What changed in the text |
|---|---|
| PO-R4-08, PO-R4-09 | The account `ppg_login` and its time limits are decided. **Its rights in SD2.4 are unchanged** |
| PO-R4-10 | PPG stops on every new number, its own accounts included. The accepted risk is written down and tested (SD7.2, T22.14) |
| PO-R4-11 | SD6 is the approved list for Feature 01 in development. **New: one reference ties the three records of a recovery together** (SD7.10 point 6, T22.30) |
| PO-R4-12 | What a "test run" is, how the runner enforces it, and what may never be changed to make a test pass (SD8.7, T23.1 to T23.4). Four test files must be split *(no longer right: EV11, E-01)* |
| PO-R4-14 | B6 is "built, not accepted" until B7 has moved the existing tests and they have passed (SD8.6) |
| PO-R4-15 | Only you approve. The evidence of it is fixed by a fingerprint (SD7.4) |
| PO-R4-17, PO-R4-18 | The two rules on crashes and on new starts of Windows are decided. The source for the start of Windows stays unresolved |
| PO-R4-19 | **New: SD7.11.** The limits of this PC are a temporary exception to D-056 with an end that PPG enforces |
| PO-R5-01 | All sessions end in **every** recovery *(now: of the types A to E, PO-R5-03)*. The text for a "no" is gone (SD7.10) |

### From revision 4 to revision 5

Only what your seven decisions needed, and what they touched directly. The full list is in EV9. **This table shows the first issue.**

| Decision | What changed in the text |
|---|---|
| PO-R4-01 | D-054 is met, for development, by a real attempt and a truthful message. A record outside PPG's computer is now a condition for any pilot (SD4.7, SD7.7) |
| PO-R4-02 | A logout that the database never answered is outside D-054 and has its own rule (SD4.7) |
| PO-R4-03 | Counting is decided, with the two losses that you accepted (SD4.5) |
| PO-R4-04 | D-056 comes first. **New: all sessions from before a drift stop are ended before PPG serves again** (SD7.10, with its tests). The browser must now say that the logout wasn't carried out, which needs a small change in `app/public/app.js` |
| PO-R4-05 | F-02 is accepted for development only. It has no effect before the five safeguards exist and are tested (SD2.8) |
| PO-R4-06 | A removal that can't be recorded doesn't take effect. T35.2 can be written (SD4.6) |
| PO-R4-07 | `0006` stays one migration. What its separate review must cover is listed (SD8.2) |

### From revision 3 to revision 4

The numbers are those of the independent review of 19 Dec 2026. The full list, with every changed section, is in EV8. **The last column shows the state before your seven decisions.**

| Finding | What changed | What it still needs |
|---|---|---|
| **H-01** Logouts without a record | Failures that were silent before are counted. The last logout step leaves a line **before** it runs. Four cases stay without a record, and each is named (SD4.7) | Your ruling on what D-054 covers |
| **H-02** A takeover of the server | An acceptance text with scope, forbidden uses, safeguards and an end date (SD2.8). Three safeguards would be built into PPG itself | Your acceptance or refusal. `OI-021` stays open |
| **H-03** Removing an FCP assignment | Both options compared in full; what each does to `0006` and its tests; a way to split `0006` | Your choice |
| **H-04** Test databases and scripts | One way to make, separate, check and remove test databases (SD8.7); every script with its gaps (SD8.8). **New:** the fix of SD3.2 would break the test data of four scripts | Your approval of a small change to ADR-001 §14.1 |
| **H-05** Drift stop and recovery | What B6 builds is separated from what the pilot needs (SD7.7). Evidence for each of H1 to H4 (SD7.8). A full protocol **proposal** for the outside witness (SD7.9) | Your decisions; the specialist; tests on the pilot host |
| **H-06** The Codex package | A file list with a reason for each file (SD12 and the manifest) | Your approval before anything is sent |

### From revision 2 to revision 3

| Area | Revision 2 | Revision 3 |
|---|---|---|
| **Logout** | A timeout while recording a failed logout could undo the logout | Ending the session is tried a last time alone, so no record can undo it. No function hides an error any more |
| **Removing an FCP assignment** | Left as built in `0004`, with the same weakness | Two steps. If the audit event fails, the removal stands and the failure is recorded. What happens if both records fail is your decision (A3) |
| **Audit record without a name** | Rated Medium; only the person was checked | Rated High. Person and role are read together, and no function can hide the refusal |
| **Unclear logouts** | No line in the file | A line that says what is certain and what is unknown, and an honest message. If PPG couldn't find out who asked, the line names nobody, and there is at most one in 10 minutes. The cases without any line are listed. *(Changed again in revision 4: SD4.5, SD4.7)* |
| **Drift stop** | A stop file. Deleting it restarted PPG | A record that must exist and must show that the last run ended well. It is designed to keep a stop through a crash of PPG, a full disk and a new start of Windows that Windows reports. **On this PC it can't cover every case;** what is left, and what the pilot needs, is in SD7.5. Undone structure changes are noticed |
| **Expired sessions** | Only the person's own, at the next sign-in | Everyone's, in a separate step that can't disturb a sign-in |
| **Powerful accounts** | One line | Eight accounts with today's state, what must come first, and tests |
| **B6** | Incomplete file and test lists | Longer lists, checked against the repository, with all 29 test files by name; the order of `0006`; acceptance criteria. Three points about the existing tests are open (SD8.5). In which step they are ported is your decision (SD8.6) |

**The basic structure stays:** the separate sign-in account, the event-first order at logout, both failure records, the allow-list and the addendum.

## A7. Your seven decisions of 19 Dec 2026, in your words

They were given one by one in the conversation of 19 Dec 2026, on the basis of revision 4 and its Decision Pack. **They aren't recorded in `DECISION_LOG.md` yet.** None of them authorizes B6, applying a migration, real users or a pilot. If the rest of this document differs from these words, the words here count.

**PO-R4-01.** To the question "do you choose A, B or C?" you answered: "Development only". That is option B of the pack, whose text is: "For development, D-054 is met by a real separate attempt and a truthful message, also if the attempt fails. Before any pilot, a record outside PPG's computer is required." I repeated it that way, and you confirmed the seven decisions as stated.

**PO-R4-02.**
> A — Not covered; it gets its own rule.
>
> D-054 does not require PPG to end a session when the database has not responded and the session cannot be identified. PPG must truthfully report that logout was not confirmed and make a separate unidentified failure-recording attempt.

**PO-R4-03.**
> A — Count them.
>
> Failures without a known person may be counted rather than written individually. PPG must write the first failure immediately, then write a summary containing the number of subsequent failures after 10 minutes and at orderly shutdown.
>
> Counting subsequent failures in this way satisfies the separate unidentified failure-recording attempt required by PO-R4-02.
>
> I accept that the exact time of each subsequent failure is not retained and that an unrecorded count may be lost if PPG crashes before writing the summary.

**PO-R4-04.**
> A, with all sessions ended after every D-056 drift stop.
>
> While the drift check has stopped PPG, D-056 takes precedence over D-054. No logout operation may run against the database during the stop. PPG must truthfully tell the user that logout was not performed and count the attempt as decided in PO-R4-03.
>
> After a D-056 stop has been investigated, recovery has been approved, and PPG is authorized to resume service, all sessions that existed before that stop must be invalidated. Users must sign in again.

**PO-R4-05.**
> A — Accept F-02 for development only, with limits.
>
> I accept F-02 for synthetic local development only, with the scope, forbidden uses, five safeguards, end date and invalidating conditions defined in SD2.8 of Revision 4.
>
> This acceptance ends when B9 is finished or on 31 March 2027, whichever comes first. If any required safeguard is absent, fails, or is bypassed, this acceptance is invalid.
>
> No real personal data or real users may be used under this acceptance. OI-021 and every gate for real users remain OPEN.

Later the same day you added: "The acceptance has no effect until the safeguards are implemented and tested."

**PO-R4-06.**
> A — The removal isn't saved.
>
> If neither the audit event nor the separate failure record can be saved, the FCP assignment removal must not take effect.
>
> PPG must truthfully tell the administrator that the removal failed, that the person still has access, and that the administrator may safely try again.
>
> D-098(5) remains unchanged for the separate case where the audit event fails but the failure record is successfully saved.

**PO-R4-07.**
> A. Migration `0006` stays as one migration and includes the FCP assignment removal behavior decided in PO-R4-06.
>
> The migration must preserve the agreed atomicity and audit requirements. Its complete SQL, rollback behavior, privileges, and tests require a separate review. I must approve its exact SHA-256 before it is applied.

Each of the six written answers also says that it covers its own question only and authorizes neither B6 nor a pilot.

## A8. Your eleven answers of 19 Dec 2026, in your words

You gave them after reviewing the complete Decision Pack of the first issue of revision 5. The letters are the options of that pack. **They aren't recorded in `DECISION_LOG.md` yet.** You also wrote: no code or database changes, no migration `0006`, nothing sent to Codex, no start of B6 and no pilot. If the rest of this document differs from these words, the words here count.

> PO-R4-08: A. I approve the separate database account `ppg_login`, with exactly the rights defined in SD2.4.

> PO-R4-09: A. The D-103 timeout values also apply to `ppg_login`.

> PO-R4-10: A, for synthetic local development only. PPG must stop on any new `ddl_log` number, including entries generated by PPG's own accounts. Ask me again before any pilot. The accepted denial-of-service risk must remain documented and tested.

> PO-R4-11: A, for Feature 01 development. I approve the SD6 allow-list under D-080. The session-ending operation must have correlated evidence in the PPG service record, recovery approval record and server log. The design must not claim that the database audit trail contains an event when it does not. The `sessions_exist` check must be included and tested.

> PO-R4-12: B. Under D-091, each test file may count as a separate test run and must use its own fresh test database. Document the test-run definition and ensure the test runner enforces isolation. Do not weaken test assertions merely to make tests pass.

> PO-R4-14: A2. Keep the approved build order: existing tests move to PostgreSQL in B7. However, B6 cannot be accepted as complete until B7 has migrated and successfully run the required existing tests. No known test gap may be treated as an accepted pass.

> PO-R4-15: A. During development, only I approve resuming PPG after a stop. The recovery process must retain evidence of that approval.

> PO-R4-17: A. After every PPG end that was not orderly, PPG must wait for an explicit recovery approval before serving.

> PO-R4-18: A. After every new Windows start that the selected mechanism reliably reports, PPG must wait for an explicit recovery approval before serving. The Windows-start detection mechanism must be tested. Do not claim reliable detection until that evidence exists.

> PO-R5-01: A. All sessions must be invalidated after every recovery, including recovery following a crash, a reported Windows restart, or a missing or damaged service record. PPG must remain stopped if session invalidation cannot be confirmed.

> PO-R4-19: A, with a strict temporary development-only exception. I accept the limitations documented in SD7.5 for synthetic local development only, until B9 is finished or 31 March 2027, whichever comes first. This is an explicit temporary exception to the full D-056 protection for the single-PC development environment. It does not mean D-056 has been fully satisfied. It does not permit real personal data, real users, production use or a pilot. The exception must expire automatically at the stated deadline or when B9 is completed, whichever comes first. Ask me again before any extension or pilot.

**Open on purpose, as you said:** PO-R4-13, PO-R4-16 and PO-R4-20 to PO-R4-25, each for its later stage.

**Later the same day PO-R5-02 settled what a test run is** (A9). It counts instead of the words "each test file may count as a separate test run" in PO-R4-12. The rest of PO-R4-12 stands.

## A9. Your later words, from 19 to 24 Dec 2026

You gave them after the second issue was written. They are quoted word for word, but only the parts that this design needs. The first six messages, all of 19 Dec 2026, are kept in full in `C:\PPG_D056_REVIEW\PRODUCT_OWNER_WORDS.md`, outside the repository (SHA-256 `0F1B74BD34D819FCABC268433724872571096DEAE0482874F299D7D462C73161`). Those of 24 Dec 2026 aren't in that file. **They aren't recorded in `DECISION_LOG.md` yet.** If the rest of this document differs from these words, the words here count.

**1. The end of the exception, and a risk that you didn't accept (19 Dec 2026)**

> Your interpretation of the 31 March 2027 deadline is correct. The exception expires at 00:00 UTC on 31 March 2027, which is 02:00 Rwanda time.
>
> Your interpretation of B9 completion is also correct, with this clarification: B9 completion must be formally confirmed by the Product Owner. A controlled configuration mark may then be set, and PPG must stop serving when that mark is set. The exception must not be extended without my explicit approval.
>
> Regarding the account setting that can be changed and restored between checks: I did not explicitly accept this risk in my eleven answers. Do not include it within the temporary exception by interpretation. Keep it OPEN and explain its technical implications, affected setting, attack path, and possible mitigations. It must remain a blocker to B6 acceptance until separately resolved.

**2. The readings of the second issue (19 Dec 2026)**

> **Reading 3 — Confirmed.** "The required existing tests" means all 377 existing test cases that have a PostgreSQL equivalent. Tests that specifically test SQLite itself may be excluded, but each exclusion must be named and justified in SD8.5. The four `seed-dev` cases are required.
>
> **Reading 4 — Confirmed with limits.** `ppg_login` may connect to approved test databases that stand in for the real database during testing. It must receive no privileges beyond the narrowly defined SD2.4 rights. Test access must not create production access or unintended database or tenant access.
>
> **Reading 7 — Confirmed.** A test that demonstrates a known limitation must not be reported as PASS. A known limitation can only be treated as an explicitly accepted exception if I separately and expressly accept it with defined scope and conditions. An unaccepted limitation remains a blocker.
>
> **B9 mark — Confirmed.** The mark remains in PPG's code, not in a mutable settings file. I must formally confirm B9 completion before the mark is introduced through an approved code change. PPG must stop serving when the mark takes effect.

Two readings you did **not** confirm: that each test file gets one database, and that the operation of SD6 covers every recovery. PO-R5-02 and PO-R5-03 then settled both. In the same message:

> The account-setting and related reversible-change risk remains OPEN and a blocker to B6 acceptance. I have not accepted it.

**3. PO-R5-02 and PO-R5-03 (19 Dec 2026)**

> PO-R5-02: A. Confirmed.
> Under D-091, a test run is one isolated test group with its own fresh database, used once. A test file may contain multiple groups. Every place that currently receives a clean database must receive one on PostgreSQL.
> The runner must verify each group's declared starting state and prevent database reuse or unintended sharing. Do not weaken test expectations or change the tests merely to reduce the number of databases.
> The reported count of 109 databases must be supported by a complete, traceable mapping of all test files and groups. The runtime and resource cost remain unmeasured and must not be represented as established.

> PO-R5-03: A. Confirmed, for Feature 01 development only.
> The SD6 operation that ends all sessions is also permitted for recovery types B, C, D and E, subject to the stated approval checks and three correlated evidence records.
> For recovery types without a recorded drift-stop event, the approval record must identify the actual recovery incident, its unique reference and the reason session invalidation is required. Do not invent or imply that a drift-stop record exists when it does not.
> The operation is permitted only for the defined recovery types A–E. It is not permitted for ordinary restarts, planned change windows, normal database outages or individual logout operations.
> If the recovery incident cannot be established, approval cannot be verified, or session invalidation cannot be confirmed, PPG must remain stopped.

**4. The two experiments (19 Dec 2026).** PO-R5-04 permitted one experiment, and you permitted one more afterwards. Neither is a design decision:

> This experiment permission does not approve mitigation 2, mitigation 3, or acceptance of the open D-056 risk. The superuser limitation remains OPEN.

> The first experiment's database-creation false alarms must also remain documented. Do not modify the first results or reinterpret those failures as passes.

After reading the results you decided:

> 1. Mitigation 2 (PostgreSQL change counters): NOT APPROVED.
> 2. Mitigation 3 (automatic server-log monitoring): NOT APPROVED.
> 3. The reversible account, membership, server-setting and related change risk remains OPEN.
> 4. The superuser tampering limitation remains OPEN.
> 5. The test-database creation false alarm remains OPEN.
> 6. OI-017 is not ready for B6 acceptance.

> Do not describe either mitigation as sufficient for D-056. Do not convert any of these limitations into accepted risks.

> Do not run a third experiment.

**5. The limited acceptance called P2 (19 Dec 2026).** You asked for an explanation of "why P2 is a new, separate risk-acceptance decision", and wrote:

> Do not treat any earlier F-02 or temporary development exception as approval of this D-056 risk.

> Do not recommend or presume acceptance.

**6. The permission for this third issue (24 Dec 2026)**

> Yes. I authorize you to prepare Issue 3 of the sign-in design as a document only.
> Conditions:
> 1. Do not modify Issue 2 or any existing authoritative record.
> 2. Do not write or implement code, run tests, create migrations, or make Git commits.
> 3. Present DP-10 as a proposed rule awaiting my explicit decision. Do not record it as accepted.
> 4. Do not decide whether D-104 means a takeover is suspected. Preserve this as an unresolved Product Owner risk interpretation. Do not change F-02's status or use this ambiguity to authorize B6.
> 5. Clearly identify every known error in Issue 2 and show how Issue 3 addresses it.
> 6. Distinguish verified evidence, reported results, assumptions, and unresolved questions.
> 7. Do not access `oi125_step3`.
> 8. Do not start Codex or any external review.

**7. DP-10 isn't adopted, and three requirements are unresolved (24 Dec 2026).** After reading SD7.12 you wrote:

> I do not adopt DP-10, either in its original or corrected wording.
> Keep DP-10 as PROPOSED, NOT APPROVED.
> My reason is that ignoring all other databases could leave an unauthorized, unexpected, or overly accessible database undetected. The fact that only a superuser can create databases does not remove this governance concern.
> Do not treat this as acceptance of the risk. Do not change D-073, D-089, D-056, F-02, or any other existing decision.
> For Issue 3:
> 1. Preserve the original test 7c result as FAIL.
> 2. Record DP-10 as unresolved.
> 3. Record detection of unexpected databases and unauthorized database access as unresolved security requirements.
> 4. Do not authorize B6.
> 5. Do not update DECISION_LOG.md or other authoritative records yet.
>
> Stop after presenting the exact proposed wording for the unresolved requirement. Do not run tests, modify code, commit, or start Codex.

And after seeing my proposed wording:

> Do not insert the wording exactly as currently proposed. I approve the direction, subject to the following clarification.
> Separate Requirement 2 into two independently tracked requirements:
> 1. Unauthorized database permissions: detect when a database grants access to accounts or roles that are not on its approved access list.
> 2. Unauthorized database connections: define how unauthorized connection attempts and successful unauthorized connections are detected, recorded, and reviewed. Do not assume that checking permissions alone detects actual connections.
>
> Keep both requirements OPEN and unresolved. Do not select or implement a monitoring mechanism.
> I agree that the scope is the PostgreSQL installation used by PPG, and that these unresolved requirements block B6's start and acceptance.
> Keep DP-10 PROPOSED, NOT APPROVED. Preserve test 7c as FAIL. Do not change any existing decision or authoritative record beyond the Issue 3 document.
> You may now update the new Issue 3 document only, including the affected cross-references and status wording. Do not modify Issue 2, run tests, change code, commit, push, or start Codex.
> Afterward, report the exact path, size, SHA-256, and a concise summary of all changes. Stop for my review.

In SD7.14 your two parts are requirements 2 and 3. Requirement 1 is the detection of unexpected databases.

**8. SD7.12 and SD7.14 aren't approved yet, and the hidden settings are a gap of their own (25 Dec 2026).** After reading the change you wrote:

> I am not approving SD7.12 or SD7.14 yet.
> The update appears directionally correct, but one important issue remains: PostgreSQL may hide some server settings from `ppg_app`.

You asked for the exact text of both sections, the passages that assume that `ppg_app` can read all settings, which settings PostgreSQL may hide and on what evidence, and whether the design can notice a change to them. You also wrote:

> Do not change any files or records. Do not run tests or commands. Do not choose a monitoring mechanism or grant additional privileges.
> Keep Issue 3 as a proposal and wait for my review.

And after reading my answer:

> Yes. You are authorized to correct Issue 3 only and record the hidden PostgreSQL settings problem as a separate OPEN security gap.
> Requirements:
>
> 1. Record all 24 PostgreSQL 18.7 hidden settings as a sourced finding, clearly distinguishing PostgreSQL source-code evidence from anything not tested on our server.
> 2. Record that `ppg_app` currently has no `pg_read_all_settings` membership, based on the setup files you inspected.
> 3. Explain that querying individual hidden settings may produce permission errors, while listing settings may silently omit them.
> 4. Record that the current design has no reliable mechanism to detect changes to all these settings.
> 5. Track this separately from R1–R4. Do not merge it into an existing risk.
> 6. Keep the issue OPEN. Do not select a solution, grant privileges, change ADR-001, or recommend that `ppg_app` receive additional rights as an accepted design.
> 7. Keep DP-10 PROPOSED, NOT APPROVED, and test 7c FAIL.
> 8. Update every affected cross-reference in Issue 3 so no passage still assumes `ppg_app` can read all required settings.
> 9. Do not modify Issue 2, DECISION_LOG.md, OPEN_ISSUES.md, code, tests, or any other project file.
> 10. Do not run tests, commands, Codex, or external reviews. Do not access `oi125_step3`.
>
> When finished, report the exact path, file size, SHA-256, affected sections, and confirm that only Issue 3 changed. Stop for my review.

The gap is in SD7.15.

**9. The hidden-settings gap blocks B6's start and its acceptance (25 Dec 2026).** I had asked whether the gap also blocks B6's start, or only its acceptance. You decided:

> The hidden-settings gap blocks both B6 start and B6 acceptance.
> Please record this in Issue 3 only:
>
> * B6 start: BLOCKED.
> * B6 acceptance: BLOCKED.
> * SD7.15 remains OPEN.
> * No solution or additional privileges are approved.
> * DP-10 remains PROPOSED, NOT APPROVED.
> * Test 7c remains FAIL.
>
> Do not edit any other file. Do not run commands to calculate or verify the SHA-256. Retain the reported SHA-256 as an unverified value. Do not run tests, use Git Bash, commit, push, or use Codex. Do not access `oi125_step3`.
> After the Issue 3-only update, report the exact changed passage and confirm the scope of changes.

**None of these words authorizes B6, a migration, real users, a pilot or a Codex check.**

---

# Part B: technical design

## SD1. Functions

All are `SECURITY DEFINER`, follow ADR-001 §7.1 (pinned `search_path`, full names, no dynamic SQL, generic errors without input, **no exception handler around audit or log writes**), and are revoked from `PUBLIC`. The "callable by" column follows PO-R4-08.

**New functions (twelve):**

| Function | Owner | Callable by | Purpose |
|---|---|---|---|
| `ppg_api.login_lookup(p_email text)` | `ppg_security` | `ppg_login` only | Returns one user's ID and stored hash, or no row |
| `ppg_api.login_succeed(p_user_id uuid, p_ttl_ms integer)` | `ppg_security` | `ppg_login` only | Creates the session, writes `auth.login.succeeded`, returns the profile |
| `ppg_api.login_fail(p_user_id uuid)` | `ppg_security` | `ppg_login` only | Writes `auth.login.failed`. `NULL` means an unknown email |
| `ppg_api.purge_expired_sessions()` | `ppg_security` | `ppg_login` only | Removes sessions that have already expired (SD2.7). Returns the number removed |
| `ppg_api.end_session()` | `ppg_security` | `ppg_login` only | The last step of a failed logout: one `DELETE` of the session whose token is set, and nothing else (SD4.3). Answers whether it still found that session |
| `ppg_api.sessions_exist()` | `ppg_security` | `ppg_login` only | **New in revision 5. Required and to be tested** (PO-R4-11, SD7.10). Answers yes or no: does the session table hold any row? PPG asks this at its first start after a recovery. No parameters, changes nothing, names nobody |
| `ppg_api.current_user_profile()` | `ppg_security` | `ppg_app` | Returns the signed-in user's ID, email, display name and platform-administrator flag, or no row |
| `ppg_api.logout()` | `ppg_security` | `ppg_app` | Writes `auth.logout` and ends the session, together |
| `ppg_api.revoke_session()` | `ppg_security` | `ppg_app` | Only after `logout()` failed: writes a failure row and ends the session, together. Returns the row's ID. Raises `PPG01` if there is no session any more |
| `ppg_api.remove_unit_assignment_fallback(p_user_id uuid, p_unit_id uuid, p_role text)` | `ppg_provisioner` | `ppg_app` | Only after `remove_unit_assignment` failed: removes the assignment and writes a failure row, together (SD4.6) |
| `ppg_audit.write_failure(p_action text, …)` | `ppg_audit_writer` | `ppg_security`, `ppg_provisioner` | Adds one row to the failure table and returns its ID. The person comes from the session (SD4.4) |
| `ppg_admin.create_user(p_email text, p_display_name text, p_password_hash text, p_is_platform_admin boolean)` | `ppg_security` | `ppg_migrator`, **only while a window is open** (SD5) | The reseed. Never changes an existing user |

**Two existing functions are replaced in `0006`,** with the same parameters, owner and grants:
- `ppg_audit.write_event` (`0003`): reads person and role together and refuses an incomplete event (SD3.2).
- `ppg_api.remove_unit_assignment` (`0004`): its exception handler goes (SD4.6).

The files `0003` and `0004` stay unchanged.

`login_lookup`, `login_succeed` and `login_fail` replace the single `login` of ADR-001 §3.5 and §7.2. No new rights on `users` or `sessions` are needed: `0003` already gives `ppg_security` `SELECT` and `INSERT` on `users` and `SELECT`, `INSERT` and `DELETE` on `sessions`.

## SD2. Sign-in

### SD2.1 The steps

1. The application validates the email and password fields, as today. A malformed request gets `400` and no audit event.
2. **Transaction 1** (`ppg_login`): `login_lookup(email)`. The email is compared without letter case, as the unique index does.
3. **No transaction is open.** The application runs scrypt on the stored hash, or on the dummy hash if there was no row, so both cases cost the same. It uses Node's **asynchronous** `scrypt`, not today's `scryptSync` (below).
4. Wrong password or unknown email: **transaction 2** calls `login_fail(user ID or NULL)`, and the answer is the same `401` as today.
5. Right password: the application makes a new token (32 random bytes, `base64url`, as today). **Transaction 2** sets it as `ppg.session_token` for that transaction only, as every other request does, and calls `login_succeed(user ID, lifetime)`. The answer is `200` with the token and the profile.
6. If the audit write fails in step 4 or 5, the transaction rolls back: no session, no token, `500`, as today.
7. If the client disconnects, steps 3 to 5 still finish, so nobody can avoid the `auth.login.failed` event by hanging up early.
8. After the answer to a successful sign-in, the clean-up of SD2.7 runs in its own transaction. Its result never changes the answer.

**Why outside a transaction:** hashing takes far longer than the database calls. An open transaction would hold one of the few connections, and D-103 ends a transaction that sits idle.

**Why asynchronous:** `scryptSync` stops the whole application while it runs. Measured on this PC: 20 sign-ins in a row made every other request wait up to about 1 second; with the asynchronous form it was about 13 milliseconds (EV4). On PostgreSQL this matters more, because other requests hold open transactions meanwhile. Node runs at most four such jobs at a time by default, so memory stays near 64 MB. How many may wait in line is part of `OI-021` (SD10).

### SD2.2 What `login_succeed` checks

1. The token in `ppg.session_token` has the exact form of 43 `base64url` characters. This shows length and form, not randomness. It also guarantees that an empty token can never match a session.
2. The lifetime is between 1 millisecond and 8 hours. **`expires_at` is `statement_timestamp()` plus the lifetime.** The database clock decides, not the application's. `now()` would be wrong: it is the start of the transaction, so a very short session could already be over in step 4, and a Feature 01 test uses one of 1 millisecond (`app/test/auth.test.ts` line 56).
3. It inserts the session. The hash is computed as `session_user_id()` computes it. An unknown user ID fails on the foreign key, and a token already in use fails on the primary key.
4. In a **separate statement**, `session_user_id()` must now return exactly `p_user_id`. Otherwise it raises and everything rolls back. This also refuses any isolation level other than `READ COMMITTED` (D-086).
5. It calls `write_event('auth.login.succeeded', …)`. Because the new session is already visible, the actor and role come from the database.
6. It returns the profile, never the hash.

Step 5 is why the token is passed as the transaction setting and not as a parameter. Otherwise `write_event` would find no session and no actor.

The function must be `VOLATILE`: PostgreSQL gives each query inside a `VOLATILE` function a fresh snapshot ([PostgreSQL 18, §36.7](https://www.postgresql.org/docs/18/xfunc-volatility.html)), so step 4 sees the row from step 3. **To prove by test.**

### SD2.3 What `login_fail` checks

- No valid session may be set, so the event can't be given a false actor.
- A given user ID must exist. The parameter is a UUID, so no typed text can reach the audit trail.
- The event is as today: no actor; the target is the user if known; details `{"reason": "invalid_credentials"}`.

### SD2.4 The separate account, `ppg_login`

**State: the account is decided, with exactly these rights (PO-R4-08), and so are its time limits (PO-R4-09).** It doesn't exist. Creating it is a setup change that needs your separate approval (SD8.1). **Any right beyond this table needs a new decision.**

| Property | Value |
|---|---|
| Attributes | `LOGIN NOINHERIT`; no superuser, bypass, role or database creation; member of nothing, and `ppg_app` is not a member of it |
| Database rights | `CONNECT` on `ppg`; `USAGE` on `ppg_api` only; `EXECUTE` on its six functions only (SD1); no table rights |
| Connection rules | The same two loopback lines as `ppg_app`, and added to the reject lines (ADR-001 §3.2c) |
| Defaults | The same `READ COMMITTED` and the same three timeouts as `ppg_app` (decided: PO-R4-09): 5 seconds for a statement, 10 for an idle transaction, 15 for a whole transaction. As in D-103 they are defaults for a well-behaved application, not limits: a session can change them. They are checked again in B7, as D-103 says |
| Password | Its own, stored as a SCRAM hash, set with logging off (§11). The application reads it from its own setting, separate from `ppg_app`'s and outside the repository |
| Application | ADR-001 §10 allows two database helpers. `withAnonymous` uses the `ppg_login` pool. Only the sign-in route, the last step of a failed logout and the session check after a recovery (SD7.10) call it. `withTenant` uses the `ppg_app` pool. Two connections are enough for `ppg_login` (the server allows 20 in all) |
| Startup check | Each pool refuses to run under any account but its own |

**This changes the approved role design** (ADR-001 §3.1 to §3.2c). It is a cluster-level change made by the setup script as superuser, not a migration.

**In a test database:** the table says `CONNECT` on `ppg`. A test database is a copy that stands in for `ppg`, and ADR-001 §14.1 gives it the same connection rights as `ppg`. So `ppg_login` gets `CONNECT` there too, and nothing more. Without it, no test could sign in.

**You confirmed this on 19 Dec 2026, with limits (reading 4, A9):** "`ppg_login` may connect to approved test databases that stand in for the real database during testing. It must receive no privileges beyond the narrowly defined SD2.4 rights. Test access must not create production access or unintended database or tenant access." *(The second issue still called it my own reading and didn't name the limits: EV11, E-09.)*

**What the limits mean here (PROPOSED):**
- **The account doesn't keep a test away from `ppg`.** An account belongs to the whole PostgreSQL installation. So the same `ppg_login`, with the same password, can connect to `ppg` and to every test database beside it. Only the test tools keep them apart: they make, name and check each test database, and refuse `ppg` (SD8.7).
- **In a test database `ppg_login` has the rights of the table above and nothing else.** T17.2 compares them as a whole: one right more or less fails.
- **A pilot or production installation never holds a test database.** Then no test account and no test password can lead there.

**What each kind of attack gains:**

| Attack | With `ppg_login` |
|---|---|
| Database commands injected through an ordinary page | No sign-in and no stored hash. It can still act **as the person whose request it is**, until that request ends, and read that request's token (ADR-001 §5.2) |
| The `ppg_app` password leaks | As above, but without anyone's token it sees no Organization's rows. The connection rules allow this PC only |
| The `ppg_login` password leaks | Stored hashes and sessions for people whose email the attacker knows. The connection rules allow this PC only |
| The whole application server is taken over | Both passwords, so everything above, plus the passwords typed and tokens used meanwhile |

`ppg_login` can't list emails. **A lookup with no attempt after it leaves no trace in the database** until the attempt counter of SD10 exists.

### SD2.5 Two stronger forms that stay possible later

- **A separate sign-in process.** If sign-in runs as its own small program, taking over the main application no longer gives `ppg_login`'s password. The database design stays the same. Worth deciding with the pilot host (`OI-124`). On one PC under one Windows account it adds little.
- **The database makes the final comparison** (option 3 in EV1.1). It is close to P3, which D-053 withdrew (ADR-001 §6.2). It can be added without password resets: the database would store a SHA-256 fingerprint of the value it stores today, and that fingerprint can be computed from the stored value. An unknown email would then need a believable salt, so one more secret.

Both go to the outside specialist by name (D-095).

### SD2.6 The questions of ADR-001 §6.2, answered

| Question | Answer |
|---|---|
| How does the application get the stored hash without broad access to `users`? | `login_lookup`, one email at a time, for the sign-in account only |
| Without revealing which emails exist? | The client sees the same `401` after the same hashing work. The application itself can tell, as today |
| How is a session issued only after a successful check? | **Not enforceable under D-053** (A2). It is limited to the sign-in account, and each session issued this way writes an audit event in the same transaction |
| What does a compromised application gain? | SD2.4 |
| How do user creation and the reseed store a hash? | The seed script hashes the password and passes only the hash to `create_user` (SD5) |

### SD2.7 Cleaning up expired sessions

An expired session gives no access: `session_user_id()` ignores it (`0003` line 45). But its row holds who signed in and when, so it shouldn't stay forever. Today PPG removes an expired session only if someone tries to use it ([auth.ts](../app/src/auth.ts) line 53).

**`purge_expired_sessions()` runs after each successful sign-in, in its own transaction:**
1. It takes a fixed advisory lock with `pg_try_advisory_xact_lock`. If another clean-up is running, it returns 0 at once.
2. It deletes the oldest rows with `expires_at <= statement_timestamp()`, at most 1,000 per call.

| Safety rule | How it is kept |
|---|---|
| It never ends a valid session | The time condition is fixed inside the function and uses the database clock. The function takes **no parameters**, so no caller can choose a person, a session or a time |
| It never blocks or undoes a sign-in | Its own transaction, after the answer. If it fails, the application logs the error code only, and the next sign-in tries again |
| It can't grow into a long job | At most 1,000 rows per call. Each sign-in adds one row, so the table can't grow without limit |
| It doesn't disturb an action that is running | If a session expires while its last request runs, and the clean-up removes the row, `write_event` refuses and the action is undone (SD3.2). That is the same result as signing out a moment earlier |
| No new right for `ppg_app` | Only `ppg_login` may call it |

**Failure cases:**
- The database clock jumps forward: every session expires, as it would without the clean-up, and people sign in again. No access is gained.
- Nobody signs in for a long time: the expired rows stay until someone does, and no new ones are added.
- A fixed longest time for keeping expired rows would need a scheduled job with its own identity (ADR-001 §4.7). That question goes to `OI-021` and `OI-011`.

No audit event is written, as today when a session expires. The allow-list names the operation (SD6, D-080).

### SD2.8 The remaining risk (F-02), and an acceptance with limits

**State: ACCEPTED by the Product Owner on 19 Dec 2026, for synthetic local development only (PO-R4-05, words in A7). The acceptance has no effect yet:** none of the five safeguards exists. It begins only when all five are built and have passed their tests (T17.2, T17.4). Until then nobody may rely on it.

**What `ppg_login` may do, and what the database can't check:**

| Right | What it gives | What the database checks | What it can't check |
|---|---|---|---|
| `login_lookup` | One person's ID and stored hash, by email | That the account is `ppg_login` | That anybody is really signing in |
| `login_succeed` | **A session for that person, up to 8 hours** | Token form, lifetime, that the person exists | **That the password was right** (D-053) |
| `login_fail` | An event | That the person exists | That an attempt was really made |
| `purge_expired_sessions`, `end_session` | Ends expired sessions, or one whose token it holds | Its own clock; the token | — |
| `sessions_exist` | Whether any session exists at all | — | — |

**The boundary:** PostgreSQL trusts whoever holds `ppg_login`'s password. That password lies on the same computer, under the same Windows account, as the application.

**What someone who controls the application server could do:**
- Read both database passwords, and so get a session as anyone whose email they know, **a platform administrator included.**
- Through those sessions, read and change the data of every Organization whose administrator's email they know. Database isolation by Organization (`SECURITY_GOVERNANCE.md` §5) doesn't stop that, because each session looks genuine.
- Collect stored hashes and try passwords on them elsewhere. Read passwords and tokens as they are used.
- Not, with these two accounts alone: change the structure, use the migration account, or change or delete an audit event. Every session opened this way still leaves an `auth.login.succeeded` event, **which looks like a normal sign-in.**

**Is it limited to made-up data on this PC?** Today yes: PPG on PostgreSQL doesn't run yet, the development instance holds no data and listens on this PC only. **But the weakness belongs to the design, not to the PC.** It would go with the design to any pilot or production host. Two limits that already exist aren't protections of the design: "only `127.0.0.1`" is one line in `config.ts` (line 33), and "only made-up users" is a rule for people.

**Controls that exist now and reduce it:** the server's address; `pg_hba` admits PPG's accounts from this PC only; no real users (D-051, D-050); real data is blocked by `OI-017` itself.

**The accepted limits** (the table of revision 4, unchanged):

| Point | Text |
|---|---|
| **Environment** | Only the development instance and disposable test instances on this PC, port 55432 or 55433, with PPG on `127.0.0.1` |
| **Scope** | Only F-02: a holder of `ppg_login`'s password can open a session without proof that a password was checked. No other risk |
| **Forbidden** | Real people, real email addresses, real Organizations, FCPs, suppliers, bids, payments or documents; any other computer on the network; any pilot, demonstration with real data or production |
| **Safeguards that must be built and tested in B6** | (1) PPG starts only if the database carries `ppg.instance_purpose = development` or the mark of a disposable test instance. (2) PPG refuses any address but `127.0.0.1`. (3) `create_user` refuses every email that doesn't end in `@example.test`, a name reserved for tests. (4) `ppg_login` can't be used by ordinary pages (T17.2). (5) The two passwords lie in separate files that only this Windows user can read |
| **Ends** | When B9 is finished, **or on 31 March 2027,** whichever comes first. Then it needs a new decision. The date is a proposal |
| **Invalid at once if** | Any forbidden use happens; a safeguard is removed or its test fails; PPG runs on another computer; a takeover is suspected; D-053 or the role design changes |
| **Before real users** | `OI-021` in full (SD10); the specialist's written answer on this risk by name (D-095, A-5); your decision on a separate sign-in process or the database's own final comparison (SD2.5); alerts on unusual sign-ins; a separate pilot authorization (`OI-004`, RG-8). **This acceptance satisfies none of them** |

**Does D-104 mean that "a takeover is suspected"? OPEN. That is a risk interpretation, and only you can make it (note of 24 Dec 2026).**
- **What is on record:** on 24 Dec 2026 you closed `OI-125`, the security event on this PC, as "INVESTIGATION CONCLUDED — CAUSE PARTIALLY IDENTIFIED; COMPROMISE NOT CONFIRMED OR RULED OUT". D-104 adds: "The closure is administrative", and "The residual risk is documented, not removed; the direction doesn't say that it is accepted".
- **What isn't on record:** whether that state counts as "a takeover is suspected" in the table above. You haven't said so in either direction. This document doesn't decide it, and it gives no recommendation.
- **F-02's status isn't changed.** PO-R4-05 stands in your words of A7. The acceptance has had no effect so far, because its safeguards don't exist.
- **The open question authorizes nothing.** It is no reason to start or to accept B6, whichever way it is read. B6 stays blocked. As long as the question is open, nobody can say whether the acceptance would be valid once the safeguards exist.

**Why the safeguards are technical:** a rule for people can be forgotten. With (1) to (3) this build can't run on an unmarked database, be reached from another computer, or get an account for a real email address, unless someone changes its code or uses the superuser. Feature 01's own code doesn't check this today.

**Your words add three things to the table:** the acceptance is also invalid if a safeguard is **absent** or **bypassed**; no real personal data may be used; and the end date is decided, so it is no longer a proposal.

**How B6 keeps to this (proposal, to be reviewed).** The safeguards can only be tested together with the sign-in they protect. So:
1. The five safeguards are built before or together with the first sign-in code.
2. Until T17.2 and T17.4 have passed, the new sign-in runs only inside those tests, on a disposable instance or a test database, with made-up users.
3. The results and their date are written down. That record is the beginning of the acceptance. **No record, no acceptance.**
4. A later failure of one of these tests ends it at once, and PPG isn't started on PostgreSQL until you have looked at it.

**Correction in revision 5:** safeguard (5), the separate password files, had no test. T17.4 now covers it.

**The end is enforced by PPG (second issue):** this acceptance and the exception of PO-R4-19 end at the same moment, so one check serves both (SD7.11).

## SD3. Signed-in requests

### SD3.1 Rules for B6

`current_user_profile()` replaces today's `authenticate()` lookups. It first makes the check of SD4.2, point 1. Then it returns no row when `session_user_id()` is `NULL`, and the answer is `401`. `isPlatformAdmin` is for display and for choosing the route. Each database function keeps checking it for itself, as in `0004`.

1. **The request body is read before the transaction starts.** Then the whole request runs in one transaction, as ADR-001 §5 describes, and no transaction waits for a client. An error in the body is kept until the identity and role checks have passed, so every answer stays the same as today.
2. **The application logs only the error code and the constraint name of a database error.** Today `sendError` prints the whole error ([app.ts](../app/src/app.ts) line 389). A PostgreSQL error also carries a message, a detail field and the place in the code, and these can repeat typed text or row values.
3. **The application checks the form of every ID, number and JSON value before sending it.** PostgreSQL repeats a malformed value in its error message, and that message also goes to the database server's log, which rule 2 can't clean.
4. **Two new error codes:** SQLSTATE `PPG01` means "no longer signed in", and the application answers `401`. `PPG02` means "signed in, but no longer in the role this action needs", and the answer is the same as if the role had been missing from the start. PostgreSQL's own `28000` isn't used, because the server also gives it when it refuses a connection, and a server fault must not look like a signed-out user. The functions of `0004` and `0005` keep their present codes for their own checks.
5. **An unclear save is never reported as done.** If the connection is lost after `COMMIT` was sent, the application treats the result as unknown and closes that connection (ADR-001 §10).

### SD3.2 No audit event without its person and role

**Weight: High.** The fix must be in the same migration as logout, or earlier. Today the gap can't be used on PostgreSQL, because no function lets the application end a session. The moment `logout()` exists, it can.

**The problem, in `0003` as built:** `write_event` looks up the session again when it runs. Suppose someone signs out in one window while another request of the same session is being carried out. If the logout is saved after that request's checks and before its audit event, the action goes through **and its event has no actor**. For `set_organization_country_and_format`, which can never be undone, nothing else records who did it. **A person could time a logout on purpose to hide their name.**

Three facts cause it:
- Each query inside a `VOLATILE` function gets a fresh snapshot ([PostgreSQL 18, §36.7](https://www.postgresql.org/docs/18/xfunc-volatility.html)).
- `write_event` stores whatever `session_user_id()` returns (`0003` line 164).
- It looks up the role in a **second** query, a moment later (`0003` lines 169 to 173). So the role can be missing even when the person is there.

The time window is very short. No test covers it.

**The fix, in `0006`. The new `write_event`:**

1. **Reads person and role in one query.** The context functions are `STABLE`, so inside one query they all use the snapshot of that query (§36.7). They can't disagree any more.
2. **No person: raises `PPG01`.** Two actions have none by design, and each is accepted from one login account only: `auth.login.failed` when `session_user` is `ppg_login`, and `user.created` when it is `ppg_migrator`. For these two, a person **must** be absent. `session_user` names the account that opened the connection. A `SECURITY DEFINER` function changes `current_user`, not `session_user` ([§9.27](https://www.postgresql.org/docs/18/functions-info.html)).
3. **A person, but no role: raises `PPG02`,** except for the five actions where that is normal: `auth.login.succeeded`, `auth.logout`, `access.denied`, `permission.denied` and `unit_assignment.approved`. A new action that isn't on this list is refused when its role is missing, so a later feature can't forget the question.

The action is then undone, as if the logout had come first.

**Every present caller was checked against rule 3** (`0003` line 185; `0004`; `0005`): the actions outside the list are written only for a platform administrator, or for a member in the current Organization, so each has a role. An approval by a PF has none, because the PF may have no Organization context, and `pg-api-test.ts` line 463 expects that.

**Caller by caller (read on 19 Dec 2026, not run):**

| Event | Written in | Role at that moment |
|---|---|---|
| `organization.created`, `membership.granted` | `0004` lines 37 and 38 | Platform administrator, checked in line 24 |
| `organization.country_and_format_set` | `0004` line 90 | Platform administrator, line 66 |
| `unit.name_corrected` | `0004` line 124 | Organization administrator, line 109 |
| `unit_assignment.requested` | `0004` line 164 | Organization administrator, line 148 |
| `unit_assignment.removed` | `0004` line 238 | Organization administrator, line 226 |
| `unit_assignment.approved` | `0004` line 204 | May be missing: on the list |
| `permission.denied`, `access.denied` | `0004` lines 160, 199, 233; `0005` lines 51 to 70 | May be missing: on the list |
| `unit.created` | `0003` line 185, by the trigger | **Through `ppg_app`:** Organization administrator, forced by the insert policy (line 247). **Through a superuser:** no policy applies, so the role is missing if no Organization is set |

**The last row has a consequence (new in revision 4).** The test data of four scripts adds FCPs as superuser with a session but **without an Organization**: `pg-cluster.ts` line 406, `pg-access-test.ts` lines 245 and 248, `pg-api-test.ts` lines 258, 261 and 341, `pg-denial-test.ts` lines 194 and 197. Today that gives an event without a role. After `0006` the insert is refused with `PPG02`. **The refusal is right and the test data is wrong:** it must name the Organization (SD8.8).

**Can a role disappear today while the person stays signed in?** No. No function removes a membership or changes the platform-administrator flag. Rule 3 is for the accounts and roles feature, which will.

**No function may hide the refusal.** Revision 2 missed this: the exception handler in `remove_unit_assignment` (`0004` line 239) would catch `PPG01`, and the removal would stand with no event and no name. That handler goes (SD4.6). After `0006`, no PPG function has a handler around an audit or log write.

**Limit:** an action whose event was already written may still be saved just after the logout. Its event names the person. ADR-001 §5.1 (R2) and D-086 accept that.

## SD4. Logout and the failure record

### SD4.1 ADR-001 §7.5 and `write_event` don't fit together

§7.5 deletes the session first and writes the audit event second. `write_event`, as built in `0003`, takes the actor from the session. **After the delete there is no session, so the event would have no actor** (and with SD3.2 it would be refused). The order must be: event first, then delete, in one transaction.

The other way out, giving `write_event` an actor parameter, is rejected: then a faulty function could name any actor (§8.2).

### SD4.2 `logout()`

1. The transaction isn't `READ COMMITTED`, or no token of the right form is set: raise an ordinary error, **not** `PPG01`.
2. `session_user_id()` is `NULL`: raise `PPG01`. The application answers `401`. No event.
3. `write_event('auth.logout', …)` with the user as target.
4. Delete the session by its token hash.
5. No row deleted means another logout was faster: raise `PPG01`, which also removes the event from point 3.

**Why point 1:** `session_user_id()` also returns `NULL` when the isolation level is wrong (`0003` line 43) or no token is set. Without this check PPG would call a session ended that is still valid. `current_user_profile()` (step 0 in SD4.3) and `revoke_session()` make the same check. `end_session()` checks only the token, because its `DELETE` doesn't use `session_user_id()`. A correct PPG never meets these errors, because its helper names the level in every transaction (ADR-001 §10).

Two logouts at once: the second delete waits for the first, then finds no row. Or the second one already finds no session in point 3. Both end in `401`, and the application doesn't treat this as a failed logout. Exactly one event remains, as §7.5 requires. There is no exception handler, as §7.1 requires.

### SD4.3 When `logout()` fails

**The rule: no record may decide whether the session ends.** Revision 2 broke it. It caught the error of the failure row inside the function, but PostgreSQL's catch-all doesn't catch a cancelled statement such as a timeout ([§41.6.8](https://www.postgresql.org/docs/18/plpgsql-control-structures.html)). The logout would have been undone (F-01).

**Three separate transactions. Steps 2 and 3 are needed only if the step before isn't confirmed:**

| Step | Call | Account | Contents |
|---|---|---|---|
| 0 | `current_user_profile()` | `ppg_app` | Asks the database who is signed in. Changes nothing |
| 1 | `logout()`, in the same transaction as step 0 | `ppg_app` | Audit event and end of the session, together |
| 2 | `revoke_session()` | `ppg_app` | Failure row and end of the session, together. The row comes first, so its person comes from the session. If either fails, or no session was deleted, both are undone |
| 3 | `end_session()` | `ppg_login` | **One `DELETE` by the token hash, nothing else.** No record, so no record can undo it. It answers whether it still found the session |

**The rules:**
- **Step 0 is the dividing line.** Until the database has answered it, PPG hasn't asked for anything to end, so PPG can't have ended anything. If the connection breaks before the answer, PPG asks once more on a new connection. That is safe, because the question changes nothing. Without an answer PPG goes no further (L11). After an answer it goes through the steps until the end is confirmed or step 3 has failed.
- **Each step ends in one of three ways:**
  - **Saved:** the server confirmed the save.
  - **Failed:** the server reported an error, a timeout included; or the connection broke before PPG asked to save; or the step couldn't start. The server undoes what the step had done.
  - **Unclear:** PPG asked to save and got no answer.
- Step 2 runs when step 1 failed or is unclear. Step 3 runs when step 2 failed or is unclear. **The answer "no session" is final in every step,** because nothing is left to end: in step 0 or 1 it is L2, later it is L5, L7 or L8. It shows that no valid session is left. It doesn't show who ended it.
- **PPG says "signed out" only when a step that ended the session is saved, or when a step found that the session no longer exists.**
- **If a later step still finds the session, the earlier steps weren't saved.** Otherwise the session would be gone. The later step first waits for an earlier one that is still being saved, because both delete the same row. The same follows if step 2 or 3 is unclear: PPG asks to save it only after it has found the session. So the steps before it certainly weren't saved.
- **If every step failed and none is unclear, this logout certainly ended nothing** (L10a). If a step stays unclear, PPG doesn't know (L10b). The file keeps the two apart.
- A connection that is in doubt is closed, and the next step uses another one.
- If the logout failed or is unclear, the application adds **one line to the file** (SD4.5) and then answers the user. The table calls it "line". In L11 and L12a further failures are counted instead.
- **Before step 3, PPG first writes a line that it is about to try** (`logout_end_attempt`), because step 3 leaves nothing in the database. The result line follows and carries the same number. If the first of the two can't be written, step 3 runs all the same: no record may keep a session open.
- **No exception handler is needed,** so §7.1's rule holds without exception. §7.5 asks for exactly that. Alternatives: EV1.2.

**Every outcome.** "Failure row" means the row in the new database table (SD4.4). "Line" means the line in the file (SD4.5). "Confirmed" means: the database has answered, so PPG doesn't have to guess.

| # | What happens | 1. The session | 2. Failure row in the database | 3. Line in the file | 4. What the person is told | 5. Confirmed or uncertain |
|---|---|---|---|---|---|---|
| **L1** | Normal: step 1 is saved | Ended | None. The `auth.logout` event is there | None | `204`: signed out | **Confirmed** |
| **L2** | Step 0 or 1 finds no valid session: another logout was faster, it expired, or the token never belonged to one | No valid session is left | None from this request. Another logout may have left its event or row | None | `401`, as today: the session had already ended | **Confirmed** that no valid session is left. Not who ended it |
| **L3** | Step 1 fails; step 2 is saved | Ended | **Yes,** with the person | Yes: event `missing`, the row's ID | `500 logout_audit_failed`: signed out, but the record **could not be saved** | **Confirmed** |
| **L4** | Steps 1 and 2 fail; step 3 is saved | Ended | None | Yes: event `missing`, row `none`, both causes | As L3 | **Confirmed** |
| **L5** | Step 1 fails; then step 2 finds no session, or step 2 fails and step 3 finds none | Ended by another logout, or expired | None from this request. The other logout may have left its event or row | Yes: event `missing`, row `none`, second cause `already_ended`, or why step 2 failed | As L3 | **Confirmed** that no valid session is left. Not who ended it |
| **L6** | Step 1 is unclear; step 2, or step 3 after a failed step 2, still finds the session and ends it. So step 1 wasn't saved | Ended | Yes if step 2 was saved, otherwise none | Yes, as L3 or L4: the event is certainly `missing` | As L3 | **Confirmed** |
| **L7** | Step 1 is unclear; then step 2 finds no session, or step 2 fails and step 3 finds none | Ended, probably by step 1 | None. An `auth.logout` event is probably there | Yes: event `unknown`, row `none` | `500 logout_audit_failed`: signed out, but PPG **could not confirm** that the record was saved | The end: **confirmed.** The event: **uncertain** |
| **L8** | Step 2 is unclear; step 3 finds no session | Ended, probably by step 2 | Probably | Yes: event `missing`, also if step 1 was unclear; row `unknown` | As L3 | The end: **confirmed.** The row: **uncertain** |
| **L9** | Step 2 is unclear; step 3 still finds the session and ends it. So step 2 wasn't saved | Ended | None | Yes, as L4 | As L3 | **Confirmed** |
| **L10a** | **Steps 1, 2 and 3 all fail, and none is unclear.** For example the database goes away after step 0 | **Not ended by this logout.** It stays valid until it expires, unless something else ended it | None | Yes, with the person: `logout_unconfirmed`, session `not_ended`, event `missing`, row `none` | `500 internal_error`, never "signed out" | **Confirmed** that this logout ended nothing. Whether the session is open now: **uncertain** |
| **L10b** | **A step is unclear, and no later step is saved or finds "no session"** | **Unknown.** It may stay open until it expires | Unknown if step 2 is unclear and step 3 failed, otherwise none | Yes, with the person: `logout_unconfirmed`, session `unknown`. Event `unknown` if only step 1 is unclear, otherwise `missing`. Row as in the column before | As L10a | **Uncertain** |
| **L11** | **Step 0 gets no answer:** no free connection, the database can't be reached, or the connection breaks or a timeout strikes before the answer, also the second time | **Not touched by PPG.** If it was valid, it stays valid until it expires | None | **The first:** one `logout_unidentified` line at once, without a person, session `not_ended`. **Further ones in the next 10 minutes: counted,** and one `logout_unidentified_total` line says how many | `503 busy`; another database fault: `500 internal_error`. Never "signed out" | **Confirmed** that this logout ended nothing. Whose session, and whether it was valid: **unknown** |
| **L12a** | **The drift check has already stopped PPG** (SD7) when the logout arrives | Not touched: **no logout runs against the database during the stop** (PO-R4-04). Of no use while PPG is stopped. **After a drift stop it is ended with all others before PPG serves again** (SD7.10) | None | As L11, with the cause `service_stopped`. The service record also shows the stop | `503 service_stopped`, with the text that the logout **wasn't carried out** | **Confirmed** that this logout ended nothing |
| **L12b** | **The stop comes while the logout runs.** PPG closes its database connections, so no further step can start | As in the row that fits: L11 during step 0; L10a if nothing was being saved; L10b if a save got no answer; L1 to L9 if the logout was already settled | As in that row | As in that row | As in that row | As in that row |
| **L13** | **The file can't be written** in L3 to L12b | As in that row | As in that row | **None** | As in that row. The server prints a `SECURITY` warning | As in that row. **Without a failure row, that warning is then the only trace** |
| **L14a** | **PPG itself ends** before any step was saved | Not ended | None | None, unless step 3 was about to run: then its attempt line | No answer; the browser says that the server didn't confirm | **Uncertain** for the person |
| **L14b** | **PPG itself ends** after a step was saved, but before it wrote the line or answered | Ended | After step 2: yes. After step 1: none, but the `auth.logout` event. After step 3: none | After step 3: **the attempt line, without a result.** Otherwise none | As L14a | **Uncertain** for the person. An event or a row proves the end. After step 3 the attempt line shows that PPG tried, not that it worked |
| **L15** | **A second attempt** with the same token after L3 to L9 or L14b | Had already ended | No new row. What the first attempt left stays | No new line. What the first attempt left stays | `401`, as L2 | **Confirmed** |
| **L16** | **A second attempt** with the same token after L10a to L12b or L14a, once PPG and the database answer again | L1 if the session was still valid, L2 if it wasn't, or another row if a step fails again | As in that row | As in that row. The line of the first attempt isn't changed | As in that row: normally `204` or `401` | As in that row. `204` and `401` settle what was uncertain before. **After L12a and the recovery from a drift stop it is always `401`,** because all sessions were ended (SD7.10) |

In L14a and L14b PPG may also end while a save is on its way. The server then decides which of the two it is. The next start of PPG refuses to serve (SD7.1).

**The cases of the Product Owner's review, and their rows:**

| Case | Rows |
|---|---|
| The database can't be used before the first step | L11 |
| Timeout or lost connection at step 0 | L11, after a second try |
| At step 1 | Before the save: L3 or L5. After PPG asked to save: L6 or L7. If a later step goes wrong too, see there |
| At step 2 | Before the save: L4 to L7. After PPG asked to save: L8 or L9 |
| At step 3 | Before the save: L10a, or L10b if an earlier step is unclear. After PPG asked to save: L10b |
| A step failed, but looked unclear at first | L6 and L9: a later step shows that it wasn't saved. If no later step can tell: L10b |
| A later step confirms that the session still exists | L6, L9 |
| A later step confirms that no session exists | L5, L7, L8 |
| A second attempt after a failed one | L15, L16 |
| A logout during a drift stop | L12a, L12b |
| The failure file can't be written | L13 |
| PPG ends during the logout | L14a, L14b |

**No record doesn't mean that a logout worked:**
- **What shows that a session ended:** an `auth.logout` event, a failure row, or a file line with session `ended`. Each is written only when the end is certain.
- **What leaves no lasting record at all:** the four cases N1 to N4 of SD4.7, and a session that simply expired.
- So if nothing is found, the correct statement is "not known". **The session may still be open on the server until it expires.** Nobody may report it as a successful logout.
- Events, rows and lines name the person, not the session. Someone with two sessions has ended one of them; the record doesn't say which.

**What a power cut can change afterwards:** "saved" means that PostgreSQL has confirmed the save. A disk that loses confirmed writes (SD7.5) could undo it. The session would then be valid again until it expires, after at most 8 hours. The file line can be lost in the same way. Control H1 covers both, before the pilot.

**A logout during a drift stop (decided, PO-R4-04):** D-056 comes before D-054. No logout runs, PPG says so, and the attempt is counted as in L11. After the recovery from a drift stop, all sessions from before it are ended before PPG serves anyone (SD7.10). So a session whose logout was refused can't live on.

**What the person reads in the browser** ([app.js](../app/public/app.js) lines 227 to 245; **one change, below**):
- `204`: "Signed out." `401`: the session had already ended.
- `logout_audit_failed`: the server's own text, so "could not be saved" or "could not confirm".
- **`service_stopped` (L12a): new in revision 5.** PO-R4-04 asks PPG to say that the logout was **not performed**. Today's text for every unknown error says only that the server "did not confirm it". That is weaker than what PPG knows here. So the browser must show the server's own text for this code, as it does for `logout_audit_failed`. Proposed text: "You were not signed out on the server, because PPG has stopped. This device has forgotten your sign-in."
- **Everything else, also no answer at all:** signed out on this device, but the server didn't confirm it, and the session may stay open on the server until it expires. That is true in L10a to L11, L12b, L14a and L14b, and it is what PO-R4-02 asks for in L11.
- **The browser forgets the session in every case.** So the person can't repeat a failed logout there. Signing in again opens a new session and doesn't end the old one. Only a program that kept the token can try again (L15, L16).

**Failure and recovery, in detail:**
- **How long it takes:** each step can last up to the 5-second statement limit (D-103). With step 0 asked twice, that is about 25 seconds at worst, plus the waits for a connection. The session stays valid until a step is saved. PPG's own time limits must be longer than the database's. If one of them runs out first, the step has failed or is unclear by the same rule.
- **A lost connection on Windows:** PostgreSQL can't check during a statement whether the client is still there ([§19.3.2](https://www.postgresql.org/docs/18/runtime-config-connection.html): not available on every system). Step 1 may go on alone for up to its statement limit. Step 2 then waits for it, and if it times out, step 3 tries again.
- **What nothing can fix:** if the database can't be reached, or can save nothing, no design can end the session there. The limit is the session's end after at most 8 hours, which needs no saving, because `session_user_id()` compares the time. The person is told that the server didn't confirm.
- **Why PPG doesn't keep its own list of refused tokens:** it would be lost at every restart, and there would be two places that decide who is signed in.

**Step 3 leaves no database record.** That is the price of the rule above. So only `ppg_login` may call it: an injected command on an ordinary page can't end a session without a trace. A takeover of the whole server can, but only for tokens it holds. A missing logout event never proved that a session was still in use, because an expired session leaves no event either. **Revision 4 puts a line in the file before step 3,** so the end of PPG at that moment isn't silent any more.

### SD4.4 The failure table

`ppg_audit.audit_failures`: `id` (a random UUID made inside `write_failure`, so no read right is needed to return it), `occurred_at` (database clock), `action`, `actor_user_id`, `organization_id`, `unit_id`, `target_user_id`, `target_role`.

- **`action` accepts only `auth.logout` and `unit_assignment.removed`.** For a logout, the last four columns must be empty. For a removal, all must be filled, from the removed row itself. No typed text, token, email or error message.
- **`write_failure` takes the person from `session_user_id()`** and raises `PPG01` if there is none, as `write_event` does. No caller can name a person (§8.2).
- **A row exists only if the session or the assignment was ended in the same transaction.** So a row always means that access really ended.
- Row-level security enabled and forced; one insert policy, for `ppg_audit_writer`. An append-only trigger and a truncate guard, as on `audit_events`. Class `audit_restricted`.
- `ppg_app` and `ppg_login` have no access. No read path is designed (D-084).
- It needs its own backup grant (D-083).
- The cause stays in the file only.

**Matching the two places.** One failed logout is one incident, so the two are never added up:

| Found | Meaning |
|---|---|
| A file line and its row | One incident, fully recorded |
| A file line with row `none` | The database record failed, or another logout was faster (`already_ended`). The line says which |
| A file line with event, row or session `unknown` | PPG couldn't confirm that part. Look in the audit trail and the failure table for that person and time |
| A file line with a person and session `not_ended` | That logout certainly ended nothing. The session stayed valid until it expired, unless something else ended it. A later `auth.logout` event of the same person may belong to another session |
| A `logout_unidentified` line | One logout request couldn't be handled at that time. Nobody can say whose. The next `logout_unidentified_total` line says how many more there were. **If that line is missing, PPG ended without an orderly end, and the number isn't known.** Find out why the database didn't answer |
| A `logout_end_attempt` line with its result line | One incident. The result line counts |
| A `logout_end_attempt` line without a result line | PPG ended while it tried. The session may have ended or not. The next start of PPG refuses (SD7.1) |
| A row with no file line | The file failed, PPG ended at that moment, **or** someone called `revoke_session()` outside the application. Investigate |
| A file line whose row is missing | The table was changed, or a power cut undid a confirmed save (SD4.3). Investigate |
| **Nothing** | **Not known.** It isn't proof of a successful logout (SD4.3) |

### SD4.5 The file

It stays as built: lines are only added, each with the fingerprint of the line before. A failed logout has one line, or two if step 3 was tried. Changes:

| Field | Values | When |
|---|---|---|
| `event` | `logout_audit_failed`, `logout_unconfirmed`, `logout_unidentified`, `logout_unidentified_total`, `logout_end_attempt` | As today: the session has ended (L3 to L9). New: no step confirmed the end (L10a, L10b). New: PPG couldn't find out who asked, or is stopped (L11, L12a). New in revision 4: how many more there were. New in revision 4: step 3 is about to run |
| `incident` | A random number | New in revision 4. The attempt line and the result line of one logout carry the same one |
| `userId` | The person's ID, or empty | **Only the database's answer to step 0 counts.** Empty in the two `logout_unidentified…` lines, and only there |
| `session` | `ended`, `not_ended`, `unknown` | `ended`: only when SD4.3 allows "signed out". `not_ended`: this logout certainly ended nothing (L10a, L11). `unknown`: a step stayed unclear (L10b), and always in the line before step 3 |
| `auditEvent` | `missing`, `unknown` | This request's own event. `unknown` only if step 1 was unclear and no later step still found the session |
| `failureRow` | The row's ID, `none`, `unknown` | ID: step 2 was saved. `unknown`: step 2 was unclear, and step 3 didn't still find the session. Otherwise `none` |
| `cause` | A cause group | Why step 1 wasn't confirmed. In `logout_unidentified`: why step 0 got no answer |
| `failureRowCause` | A cause group, or empty | **Why step 2 wasn't confirmed, if it was tried and wasn't** (new). Why step 3 wasn't confirmed isn't kept in the file; the server's log has its code |

- The causes are groups of PostgreSQL codes, never a message: `disk_full`, `read_only`, `io_error`, `refused_by_rule`, `not_permitted`, `timeout`, `connection_lost`, `other`. Waiting too long for a free connection counts as `timeout`; a database that can't be reached counts as `connection_lost`. Only `failureRowCause` can also be `already_ended`: step 2 found no session.
- Old names and old lines stay valid, so an existing file still passes its check.
- **The line without a person (L11).** It holds no ID, no token and nothing from the request, because nobody has confirmed any of it. PPG never takes a user ID from the request, the browser or its own memory. The line has session `not_ended`, event `missing` and row `none`: PPG ended nothing. Whether the token belonged to a session at all, it can't say.
- **`logout_unidentified_total`** holds the first and last time, and the number per cause (`timeout`, `connection_lost`, `service_stopped`, `other`). It is written when the 10 minutes are over, if there was more than one, and at an orderly end. **It counts requests, not people:** made-up tokens are in it too.
- **Made-up tokens can't fill the file.** At most two lines without a person are written in 10 minutes, however many requests fail. Every other line needs a session that the database has confirmed. A request without a well-formed token gets `401` at once, as today, and leaves no line.
  - **When the 10 minutes begin:** with a written line. If that line couldn't be written, the next failure tries again. After a new start of PPG they begin anew.
  - **The price:** nobody can tell from the count whether a real person was among them. **An alert must never take one such line for one failure** (it may stand for thousands).
  - **Decided (PO-R4-03), with two accepted losses:** the exact time of each further failure isn't kept; and the number is lost if PPG crashes before it has written the second line (N2 of SD4.7).
  - **How this fits D-054:** SD4.7.
- The limits that Codex accepted on 14 Dec 2026 stay, including one PPG process per file.

### SD4.6 FCP assignments: the same weakness in `0004`

**The problem:** `remove_unit_assignment` catches an error of the audit write and reports `removed_audit_failed` (`0004` lines 237 to 241). A timeout isn't caught, so the removal is undone and the person keeps access. That contradicts D-098 (5). Feature 01 has no route for it, so nobody can meet the problem today.

**Two cases that must be kept apart:**

| Case | Status | What happens |
|---|---|---|
| **1. The audit event fails, and the separate failure record is saved** | **Decided: D-098 (5)** | The removal stands, and the failure is on record |
| **2. The audit event fails, and the failure record fails too** | **Decided: PO-R4-06** (19 Dec 2026). D-098 (5) doesn't speak of it and stays unchanged | **The removal doesn't take effect.** The administrator is told that it failed, that the person still has access, and that trying again is safe |

**The obvious fix, naming the timeout in the handler, is rejected.** It would work for a timeout, but:
- An injected command could set a very short time limit, so that the removal is saved and its audit write is cancelled. **It could remove a person's access without any database record.**
- It would also catch the new refusal `PPG01` (SD3.2).
- It still can't catch a lost connection, a transaction timeout or a failure while saving.

**The proposed fix in `0006`, for case 1: two calls.**
1. `remove_unit_assignment` loses its handler. The removal and its event are saved together or not at all. The result `removed_audit_failed` disappears.
2. If that call fails or is unclear, the application calls `remove_unit_assignment_fallback` in a new transaction. It repeats every check (session, Organization, role, lock), removes the assignment and writes a failure row, together. It has no handler either. Someone who isn't allowed is refused as in the first function.
3. If an administrator's call finds no such assignment, it returns `gone` and writes nothing. Either the first call was saved after all, or somebody else removed it, or it never existed. PPG says only that the assignment doesn't exist.
4. If the second call gets no answer when it is being saved, PPG tells the administrator that it couldn't confirm the removal. Calling again is safe.

**One honest difference from a removal that never leaves the first call:** between the two calls the person still has access, normally for milliseconds, at worst for a few seconds. If PPG ends in between, nothing has been removed and the administrator gets no confirmation.

**Case 2: the two options, and your decision for (a):**

| Option | What it means | What it needs |
|---|---|---|
| **(a) Not saved** (**decided,** PO-R4-06) | The person keeps access until a record can be saved. The administrator is told so and can try again | Nothing more: the second call undoes itself |
| (b) Stands without a record (**not chosen**) | Access ends at once. The database can't show who removed it; at most the failure file can | One more function that removes without a record. It must be closed to `ppg_app`, or an injected command could remove access without a trace |

**Why (a) was recommended:** ending one's own session without a record harms nobody else, so logout may do it. Removing another person's access without a record would hide who did it. The price of (a) is that a broken database can keep someone's access alive, which is what D-098 (5) wants to avoid for case 1.

**What the administrator is told, exactly:**

| What PPG knows | What it says |
|---|---|
| Both calls certainly failed | The removal failed, the person still has access, try again |
| The second call got no answer when it was being saved | PPG **couldn't confirm** the removal; trying again is safe. Here it must not say "still has access", because that could be untrue |

The second row isn't in your words. PO-R4-06 speaks of the case that nothing **can** be saved. I told you on 19 Dec 2026 that I read your answer as leaving this case as it was. It follows from "truthfully".

**The comparison that PO-R4-06 was based on:**

| | **(a) Not saved** | **(b) Stands without a record** |
|---|---|---|
| **Security** | The person keeps access while neither record can be saved. No path exists that removes access without a trace | Access ends at once. But a path exists that removes access without a database record. It must be closed to `ppg_app`; whoever takes over the server can use it |
| **Accountability** | Every removal names who did it. Constitution §3 and §7 (traceable, append-only) are kept | **A removal can stand without a name.** At most the failure file holds it, and whoever runs the application can rewrite that file |
| **Availability** | A removal waits until one record can be saved. If the database can save nothing, (b) can't remove either, because the removal itself is a save | Works in one more case: the database saves the removal but neither record |
| **Trying again** | Safe: nothing was changed. PPG may repeat by itself a few times, then tells the administrator | After an unclear answer, the next try finds nothing and can't say who removed it |
| **In daily work** | The administrator sees "not removed, try again". **If access must end at once, PPG can be stopped:** that ends everyone's use and needs no record | The administrator sees "removed, but not recorded". Someone must then write down by hand who did it |
| **`0006`** | As planned: two functions | One function more, with its own right, allow-list entry and tests |

**When does the difference matter at all?** Only if the database can save a removal but neither an event nor a failure row: for example both tables are locked, a rule refuses both, or a table is damaged. If the database is full or away, both options remove nothing.

**So T35.2 checks that the assignment is still there,** and T35.3 has no exception: no removal exists without an event or a failure row.

**B6 builds and tests the database part,** because T35 must pass before `OI-017` can close (ADR-001 §16). The route, its file line and its screen text come with the accounts and roles feature. **No route may use `remove_unit_assignment` before then.**

### SD4.7 D-054: what can be recorded, and what you decided

**What D-054 says (CONFIRMED, 6 Dec 2026):** when the normal audit write fails during logout, PPG ends the session anyway, makes **a separate attempt** to record the failure, the failure is monitored and investigated, the person is told the truth, and PPG never reports an audit record that wasn't written.

**What it doesn't say:** what happens when the separate attempt fails too; when PPG can't find out who asked; when the drift check has stopped PPG; or when PPG itself ends. Revision 3 called these cases compatible with D-054. **The review of 19 Dec 2026 was right that this was my reading, not your decision.** Since then you have decided it (below).

**What each row of SD4.3 leaves behind:**

| Result | Rows | What is kept |
|---|---|---|
| **1. A lasting record in the database** | L1, L3, L6 if step 2 was saved, L14b after step 1 or 2. Probably L7 and L8 | The event or the failure row, with the person |
| **2. A lasting record in the file** | L3 to L10b, with the person. L11 and L12a: the first at once, the others as a number. L14b after step 3: the attempt line | One incident each, linked by its number |
| **3. No lasting record** | **N1:** neither the database nor the file can save (L13 without a failure row). **N2:** PPG ends before anything was written (L14a), or before the count was written. **N3:** the disk loses what it confirmed (SD7.5). **N4:** the request never reached PPG | Nothing, or only a `SECURITY` warning on the screen |
| **4. The state of the session isn't known** | L10b; L11 and L12a, where PPG ended nothing but can't say whose session it was; L14a and L14b for the person | The line says `unknown` or names nobody. The browser never says "Signed out." |

"Lasting" means: Windows or PostgreSQL has confirmed the save. SD7.5 says what that is worth on this PC.

**In which of the cases N1 to N4 can the session have ended?** In N1, where the person was told, and in N3. Not in N2 and N4: there nothing was ended. So a session that ended without any trace needs at least two failures at once, or a disk that loses confirmed data.

**The ways to fit D-054, compared:**

| | Security | What can be shown later | Availability | What the person can be told | If PPG stops or storage fails |
|---|---|---|---|---|---|
| **1. Revision 3 as it was,** and you accept the silent cases | Good | Weak: after the first line, failures in 10 minutes are silent | Best | The truth | Silent |
| **2. Count instead of silence, and a line before step 3** (revision 4) | The same | **Better:** every failure that reaches PPG is in a line or a number | The same | The truth | N1 to N4 stay |
| 3. A line before **every** logout, then its result | The same | Best: N2 disappears | Slower: one more disk write per logout, two in all | The truth | N1, N3 and N4 stay. The file would hold every person's normal logouts, so it becomes a second audit trail, and it grows without limit |
| 4. No logout unless a record can be saved | **Worse:** a full disk keeps every session open | Complete | Worst | "Not signed out" | **Contradicts D-054** ("revoke the session anyway") |
| 5. A third place, such as Windows' event log or another computer | Good | Better: N1 gets rare | One more thing that can fail | The truth | Needs a Windows change or another computer. It belongs to the pilot, with H2 |

**Decided: way 2 for development (PO-R4-01, PO-R4-03). Before any pilot, way 5 is required:** a record outside PPG's computer (PO-R4-01). Which place that is, is still open and belongs to the pilot host (`OI-124`). Way 3 adds a second trail of personal data for a case in which nothing was ended.

**No text can remove N1, N3 and N4.** D-054 asks for an attempt, so its wording doesn't change. **What it covers was decided on 19 Dec 2026, in four separate decisions** (your words: A7):

| Decision | Ruling | Rows |
|---|---|---|
| PO-R4-01 | **For development,** D-054 is met by a real separate attempt and a truthful message, also if the attempt fails. **Before any pilot, a record outside PPG's computer is required** | N1 to N3 |
| PO-R4-02 | A logout that the database never answered is **outside** D-054. Its own rule: say truthfully that the logout wasn't confirmed, and make a separate attempt to record the failure without a name | L11 |
| PO-R4-03 | Those failures may be counted. Counting **is** the attempt that PO-R4-02 asks for | L11, L12a |
| PO-R4-04 | During a drift stop D-056 comes first: no logout runs, PPG says so, and counts it. All sessions from before the stop end before PPG serves again | L12a, SD7.10 |

**What that settles, and what it doesn't:**
- For development, the design and D-054 now agree on paper, in every row of SD4.3. **Whether the built code does what the rows say is untested.**
- N4, a request that never reached PPG, is outside PPG's reach. The browser says that the server didn't confirm it.
- L12b, a stop while a logout runs: PPG closes its connections, so no further step starts. A save that was already on its way may still be completed by the server. The person isn't told "signed out" unless it was confirmed, and after a drift stop the session ends in any case (SD7.10).
- **For a pilot this isn't enough:** the outside record doesn't exist and isn't designed.
- D-054 isn't complete until the mechanism is independently verified (D-078).
- The four rulings aren't recorded in `DECISION_LOG.md` yet.

## SD5. Creating users

`create_user` is for the reseed only (D-058, D-085):
1. **The hash must look like a hash** (today `scrypt$…` with its five further parts), so a raw password passed by mistake is refused. The final password method will change this rule. **The email must end in `@example.test`,** so this function can't create a real person's account (SD2.8; new in revision 4). Real accounts get a function of their own (D-085).
2. An email that already exists, in any letter case, changes nothing and returns `NULL`. No password, session or flag is touched.
3. Otherwise it adds the user, writes `user.created` and returns the new ID.

- **When:** only inside a change window. **Option M2 removes the right to call `create_user` between windows, not only the memberships** (ADR-001 §8.5.3, D-082). So `0006` gives nobody this right. Opening a window grants it, closing the window takes it away, and the checks between windows confirm that it is gone. The window for `0006` itself opens before the function exists, so the script must accept that.
- **Audit:** `user.created` has no actor, because the migration account isn't a person. The target is the new user's ID, and the details say only that it came from the reseed and whether the user is a platform administrator. The change window's record names the person who approved it, and that approval states how many platform administrators will be created.
- **Passwords:** the seed script generates and hashes them, as today. Values go as bind parameters, so the migrator's statement log doesn't show them (T18 checks this).
- **Never for real users:** the seed script prints the new passwords on the screen (`app/scripts/seed-dev.ts`). That is intended for made-up users only. Real accounts wait for the accounts and roles feature (D-085).
- **Not designed here:** password change, password reset, disabling a user (SD10). When a password change exists, `login_succeed` must also refuse a session if the password changed between the lookup and the issue.

## SD6. The allow-list (D-080)

**State: approved by the Product Owner for Feature 01 in development (PO-R4-11). The entry on ending all sessions was settled later, by PO-R5-03.** The functions behind the list don't exist yet. A pilot needs the list looked at again. **Any new entry needs a new decision.**

Every function that `ppg_app` or `ppg_login` may call to change something or to use a special right, plus the one function for the reseed and the operator's step in a recovery. **For these two accounts, anything else is refused, because no right is granted.** The columns follow the Product Owner's decision package of D1 to D18, §8.

| Operation | Who | On what | Checks in the database | Audit record | Reversible | Extra approval |
|---|---|---|---|---|---|---|
| `login_lookup` | Sign-in code | One email | Account `ppg_login` | **None** (SD2.4); the next step writes one | — | — |
| `login_succeed` | Sign-in code | One user | Account; token form; lifetime limit; user exists | `auth.login.succeeded` | Yes, logout | — |
| `login_fail` | Sign-in code | One user or none | Account; user exists | `auth.login.failed` | — | — |
| `purge_expired_sessions` | Sign-in code, after a sign-in | Sessions **already expired**, of anyone | Account; database clock; no parameters | None; the number goes to the application's log | No, and no access is lost | — |
| `end_session` | Logout, last step only | **Only the session whose token is given** | Account; holds the token | **None in the database;** the file | No; sign in again | — |
| `sessions_exist` (SD7.10) | PPG itself, at its first start after a recovery | Nothing: a yes or no | Account; no parameters | None; a "yes" gives a `stopped` line | — | — |
| `current_user_profile` | A signed-in user | Own profile | Valid session | None | — | — |
| `logout` | A signed-in user | **Own session only** | Valid session | `auth.logout` | No; sign in again | — |
| `revoke_session` | A signed-in user, after a failed logout | **Own session only** | Valid session | Failure row and file | No; sign in again | — |
| `create_organization` | Platform administrator | A new Organization and its first administrator | Administrator session | `organization.created`, `membership.granted` | No: never deleted | — |
| `list_organizations_for_admin` | Platform administrator | Organizations' own values, no FCP | Administrator session | None | — | — |
| `set_organization_country_and_format` | Platform administrator | Empty values, once | Administrator session; value still empty; reason | `organization.country_and_format_set` | **No** | — |
| `correct_unit_name` | Organization administrator | An FCP of their Organization | Session, Organization, role; reason | `unit.name_corrected` | Yes, another correction | — |
| `request_unit_assignment` | Organization administrator | An FCP and a member of their Organization | Session, Organization, role; not for themselves | `unit_assignment.requested` or a denial | Yes, removal | — |
| `approve_unit_assignment` | **Nobody yet** (W6-1, `OI-029`) | — | Always refused | A denial | — | It is the second approval |
| `remove_unit_assignment` | Organization administrator | An assignment in their Organization | Session, Organization, role | `unit_assignment.removed` or a denial | Yes, a new request | None (W6-4) |
| `remove_unit_assignment_fallback` | Organization administrator, after a failed removal | The same | The same | **Failure row,** or a denial. Without a row nothing is removed (PO-R4-06) | Yes, a new request | None (W6-4) |
| `record_denial` | A signed-in user's request | Own refused request | Session; the cases of §8.1 and D-102 | `access.denied`, `permission.denied` | — | — |
| `create_user` | `ppg_migrator`, reseed only | A new, made-up user | Right granted only while a window is open; hash form; email unused and ending in `@example.test` (SD2.8) | `user.created`; statement log | No | **Your approval of the window** |
| **Ending all sessions in a recovery of the types A to E, and in no other case** (PO-R4-04, PO-R5-01, **PO-R5-03**; types: SD7.4; how: SD7.10) | **The operator, through `approve-state`,** as superuser. Never `ppg_app` or `ppg_login` | Every session, at once | PPG is ended; no application connection; the recovery type fits; the record of your approval, for the types B to E with the actual incident and the reason; afterwards no session is left | **Three records with one reference** (PO-R4-11): the service record, your approval record, the server's log. **No event in the database's audit trail** | No; everyone signs in again | **Your approval to resume** (PO-R4-15) |
| **Ending one other person's valid session** | **Nobody** | — | Not built | — | — | Before real users (SD10) |

**What the list doesn't cover:**
- **The migration account during an open window.** It can switch to the owner accounts and change every row, session and function (ADR-001 §3.6). Approval, logs and the review after the window control it, not this list. `postgres` and `ppg_backup` are outside it too (D9, still OPEN; SD10.2).
- **Adding an FCP.** It isn't a function call: `ppg_app` inserts it directly under the tenant rules, and the trigger writes `unit.created` (D-100).
- **Reading the number of the last structure change** (SD7.2): a column right, not a function.
- **The read-only context functions** of §3.5, which stay as granted.

**Rights without a use today:** `ppg_app` may call the assignment functions, though Feature 01 has no route for them. I recommend leaving the approved grants (ADR-001 §3.5, A-2): each function checks the session and role itself, every change leaves a database record, and nothing can be approved yet.

**Ending other people's sessions needs a documented reason (D-080).** For all sessions in a recovery, PO-R4-04 and PO-R5-01 are that reason. The entry you approved with PO-R4-11 said "after a drift stop". The second issue widened it to every recovery by my own reading. You didn't approve that (EV11, E-04). **PO-R5-03 then decided it: the entry also holds for the recovery types B, C, D and E, for Feature 01 in development only, with the checks and the three records of SD7.4 and SD7.10, and for nothing else.** **For one other person** there are documented reasons too: account deactivation must be defined before the pilot (`SECURITY_GOVERNANCE.md` §10), and accounts of former staff stay active today (`OPEN_ISSUES.md` §5.1, candidate 20). Until that is built, it is possible only in an approved change window.

In B6, one list in the application names the functions each pool may call, without the assignment functions. A test compares that list with the rights actually granted in the database.

## SD7. The drift stop: record and recovery (D-056, §8.4)

**How to read this section:** SD7.1 to SD7.6 stand as in revision 3, with the additions that your decisions need. **SD7.7 says what B6 builds for development, and what only the pilot needs.** SD7.8 gives the evidence for H1 to H4. SD7.9 turns the rules of SD7.6 into a full protocol proposal. SD7.10 says how all sessions end in a recovery. SD7.11 says how the exception for this PC ends. **New in the third issue: SD7.12, a proposed rule for test databases that you didn't adopt (DP-10); SD7.13, the open risks that D-056 leaves on this PC; SD7.14, three unresolved requirements on the other databases of PPG's PostgreSQL installation; and SD7.15, the settings that PostgreSQL hides from `ppg_app`, an unresolved gap.**

**What is decided for development:** the approval after every stop and by whom (PO-R4-15), after every end that wasn't orderly (PO-R4-17) and after every reliably reported start of Windows (PO-R4-18); the stop on every new number (PO-R4-10); the end of all sessions (PO-R4-04, PO-R5-01), for the recovery types A to E only (PO-R5-03); the exception for the limits that SD7.5 names (PO-R4-19). **The way it is built stays a proposal until PO-R4-26.**

**What isn't decided, and blocks B6's acceptance:** the risks R1 to R4 (SD7.13), the false alarm of test databases (SD7.12), the three requirements of SD7.14 and the hidden-settings gap (SD7.15). **The three requirements and the hidden-settings gap block B6's start too.**

### SD7.1 The service record

**PPG keeps one file that says whether it may serve.** It works like the failure file, whose form Codex has already reviewed: one line per event, only ever added to, each line with the fingerprint of the line before. PPG asks Windows to write each line through to the disk before it goes on. **That request isn't a guarantee** (SD7.5). The file lies outside the database and the repository, and a setting names it.

Every line holds its time, **the time at which Windows says it was last started, and a fingerprint of its own contents.** The failure file has no such own fingerprint, so there a changed last line isn't noticed (`failure-record.test.ts` line 85). Here it would be: the last line decides. Also:

| Line | Written by | When | Contents |
|---|---|---|---|
| `approved` | The operator's command `approve-state`, **never PPG itself** | After a planned window, or after the recovery of SD7.4 | **Kind: `window` or `recovery`;** for `recovery`, the fingerprint of the line it answers; fingerprint of the expected structure; number of the last structure change; **reference to your written approval, and the SHA-256 of that approval record** (PO-R4-15, SD7.4). For `recovery` also: **the recovery type, A to E** (PO-R5-03, SD7.4), **how many sessions were ended, and that none was left** (SD7.10) |
| `started` | PPG | **Before its first check, and before it serves anyone** | Application version |
| `stopped` | PPG | When a check finds a difference, or when PPG finds at its start that it may not serve | Names of the failed checks, or `no_orderly_end`, `windows_restarted`, `approval_not_valid`, `clock_changed`, `sessions_remain` (SD7.10) or `exception_ended` (SD7.11); time of the last good check, if known; application version |
| `closed` | PPG | At an orderly end, **only if this run noticed no difference** and the last line is still its own `started`. **A run that began with a recovery approval also needs step 7 below to have passed** | Time of the last good check |

**PPG starts in this order. If a step fails, it doesn't serve:**
1. It takes its network port. A second PPG started by mistake ends here, before it can touch the record.
2. The file exists and can be read, all fingerprints are right, and its last line is complete.
3. **The last line permits a start** (next table).
4. PPG adds `started`, and Windows reports that the line is written.
5. The database structure matches the expected state of this release.
6. The number of the last structure change is the one in the latest `approved` line (SD7.2).
7. **Only if this start is permitted by a recovery approval:** no session exists in the database (SD7.10). *(New in revision 5, for PO-R4-04 and PO-R5-01. Until it has passed, PPG answers every request with `503`.)*

**One condition stands above all steps (PO-R4-19):** the exception for this PC hasn't ended. PPG checks it right after step 1 and again at every request (SD7.11).

| The last line | May PPG start? |
|---|---|
| `closed`, and Windows hasn't been started since | **Yes: an ordinary restart** |
| `approved`, kind `window`, directly after `closed` (or after another window approval that was valid), and Windows hasn't been started since that `closed` line | **Yes: a planned change** |
| `approved`, kind `recovery`, that names the fingerprint of the line directly before it, and Windows hasn't been started since it was written. In a new file it names the old file's fingerprint, or says that there was none | **Yes: an approved recovery** |
| `closed` or `approved`, but Windows **has** been started since | **No.** PPG adds `stopped` with `windows_restarted` |
| `started` | **No:** the last run had no orderly end. PPG adds `stopped` with `no_orderly_end` |
| `stopped` | **No.** PPG adds nothing, so automatic restarts don't fill the file |
| Any other `approved` line | **No.** PPG adds `stopped` with `approval_not_valid` |
| `closed` or `approved`, with a time that lies in the future | **No.** PPG adds `stopped` with `clock_changed` |

"No" means: PPG answers every request with `503 service_stopped`. If it can't add the line, it refuses all the same. **There is no switch to run PPG in spite of a stop.**

**How PPG tells an approved recovery from an ordinary restart:**
- A restart never writes `approved`, whether a person, a script or Windows starts PPG. Only `approve-state` does.
- A recovery approval names the exact line it answers. So an approval for an earlier stop doesn't fit a later one.
- A window's routine approval never clears a stop. **PPG checks this itself at every start.** It doesn't rely on `approve-state` having refused.
- An approval works once. As soon as PPG starts, `started` is the last line.
- PPG can't check that the approval is really yours. What `approve-state` can check, and the open question whether that is enough, are in SD7.4.

**What writing `started` first achieves, and what it doesn't:**
- The line is written *before* PPG serves, while it can still refuse. Only a good, orderly end changes it to `closed`, and a run that noticed a difference never writes `closed`. So after a crash of PPG, a forced end, an automatic restart or a full disk the next start refuses, **even if the `stopped` line was never saved.**
- **It doesn't guarantee that the line is still there after a power cut.** A disk can report a line as saved and lose it all the same (SD7.5). The file then ends with an older `closed` or `approved` line, its chain is whole, and nothing looks wrong. Without a further rule PPG would serve without the approval it needs.
- **The rule on the start of Windows is there for that case.** After a power cut, a crash of Windows or a forced switch-off, Windows normally has to start anew. **If it reports that,** PPG trusts no older line and waits for an approval. When PPG can't tell, for example because the clock was changed, it also waits.
- **If Windows doesn't report it, the rule does nothing.** So nobody can promise that PPG notices every power cut or forced switch-off.
- **This doesn't close every gap.** SD7.5 names what is left, and what the pilot needs.

**What counts as a new start of Windows, and what isn't settled:**

- **In this design it means:** Windows has loaded its core (the kernel) anew. PPG compares the start that Windows reports now with the one in the last line. If they differ in either direction, or if there is no answer, it waits for an approval.
- **"Shut down" with Fast Startup probably isn't one.** Microsoft describes that Windows then saves the running kernel to a file, and loads it back when the PC is switched on ([Fast Startup](https://learn.microsoft.com/en-us/windows-hardware/drivers/kernel/distinguishing-fast-startup-from-wake-from-hibernation)). Coming back from hibernation works alike. None of the pages I read says whether the reported start time changes then. Fast Startup is on here.
- **So after an orderly end of PPG,** "Shut down" and switching on again, PPG would probably serve without a new approval, as after an ordinary restart of PPG. If PPG had no orderly end, its last line is `started`, and it refuses, as long as the disk has kept that line.

**No source for the start time is chosen.** What I could read on this PC on 18 Dec 2026, without changing anything:

| Possible source | What it showed here | Why it isn't settled |
|---|---|---|
| The start time that Windows reports (`LastBootUpTime`) | 16 Dec, the same second as the last "started" entry in the event log, and unchanged two days later | Microsoft says only that it is when Windows was "last restarted". Nothing on Fast Startup or a corrected clock |
| The time now, minus how long Windows says it has been running (Node's `os.uptime()`) | **65 minutes later than the first source** | It moves with the clock, and time asleep seems to be missing from it. **Not usable alone** |
| Windows' event log: "started" entries, and the kind of each start | In the last 30 days: 11 full starts, each with a "started" entry. 3 starts by Fast Startup and 23 returns from hibernation, **all without one.** The running time wasn't set back to zero after the 3 | It lies on the same disk, can be cleared, and may miss a power cut (EV1.4). What the numbers for the kind of start mean, I haven't found in a Microsoft page |

Three of the 11 full starts followed an unexpected end of Windows. In those three, Windows did record a new start. **That speaks for the rule, but it isn't a test of it:** an end that Windows didn't record wouldn't show up there, and PPG's check doesn't exist yet. B6 proposes a source after T22.6.

**What PO-R4-18 asks for, and the state today:** the mechanism must be **selected** and **tested,** and nobody may call its detection reliable before that. **Neither has happened.** So B6 isn't complete without T22.6. If the mechanism gives no answer, or two sources disagree, PPG waits for an approval. If no mechanism passes the test, my proposal is an approval at **every** start of PPG (way 6 of EV1.4). Your words don't cover that case; it would be asked then.

**The price:** PPG can't tell a crash from a stop it had no time to save, or a planned start of Windows from a power cut. After each of them that it notices, it stays stopped until you approve (SD7.4, route D). **Decided for development: PO-R4-17 and PO-R4-18.** Other ways are compared in EV1.4.

**The state of the file, and what PPG does:**

| State | How PPG sees it | What PPG does |
|---|---|---|
| **Missing or empty** | There is no file, or no line in it | Doesn't serve, and doesn't create a file. It can't tell a first installation from a deleted record, so both need an approval by `approve-state`. **For a deleted record that is recovery type D. For a true first start none of the types A to E fits: OPEN, with a proposal in SD7.4** |
| **Incomplete:** the last line is cut | The line has no end, or can't be read as a line | Doesn't serve. It adds nothing to a damaged file, so the damage stays visible |
| **Corrupted:** a line was damaged, changed, removed, added or moved | Its own fingerprint is wrong, or the chain is broken. **Whoever changes the last line on purpose and works out a new fingerprint isn't noticed** (SD7.5, last row of the first table) | The same |
| **Unreadable or locked** | Reading fails | Doesn't serve. The next start looks again |
| **Stale or restored from an older copy:** whole, but not the newest. A file cut exactly between two lines looks the same | **PPG can't see this from the file alone.** It notices it only if the old last line is `started` or `stopped`, if Windows has been started since that line, or if the structure was changed in between, because the number then differs. While PPG runs, it notices that the last line isn't its own | In those cases it doesn't serve, or stops. **Otherwise it serves.** Only a copy of the last fingerprint kept elsewhere shows it (SD7.4, SD7.5) |

In revision 2 a missing stop file meant "all is well", so deleting it was enough to restart PPG.

**An orderly end is new.** Today Ctrl+C simply ends PPG ([server.ts](../app/src/server.ts) has no such step). B6 adds it: take no new requests, finish the running ones, check once more if the database can be reached, then write `closed`.

**Planned changes:** PPG is ended in an orderly way before the window opens (D-082). After it closes, `approve-state` runs `verify`, compares the fingerprint with the approved one and adds an `approved` line of kind `window`. Only then does PPG start. If Windows had to be started again in between, a recovery approval is needed instead.

### SD7.2 Noticing a change that was undone

The drift check compares what is there **now** (which settings it compares isn't settled: SD7.12; **24 settings of the server it can't read at all: SD7.15**). Suppose someone switches a protection off, reads data, and switches it on again between two checks. The comparison finds nothing. Revision 2 promised more than that in its test list (F-05).

**Decided for synthetic local development (PO-R4-10):** `ppg_app` gets the right to read the **numbers** (`id`) of `ppg_privileged.ddl_log`, and nothing else in it. Each covered structure change adds a row there, in the same transaction. If the highest number isn't the one in the latest `approved` line, PPG stops, even if the structure matches again, **and whoever caused the entry, PPG's own accounts included.** No entry is ignored.

"Between two checks" below includes the time while PPG isn't running.

| Change made and undone between two checks | Noticed? |
|---|---|
| Row-level security, policies, triggers, functions, tables, rights on objects, extensions | **Yes,** by the number |
| Accounts and memberships, account and server settings, the event triggers themselves, emptying a table, changed data | **No.** Event triggers don't fire for these ([§38.1](https://www.postgresql.org/docs/18/event-trigger-definition.html); ADR-001 §8.3). The server's log shows some of them, **not all** (SD7.13) |
| Anything by a superuser who also deletes the log rows or switches the log off | **No.** Nothing inside the database can stop a superuser (ADR-001 §8.3) |

**Accounts, memberships, settings and event triggers that are changed and put back are an OPEN risk, and so is the last row.** You haven't accepted either, and B6 can't be accepted while they are open. (An emptied table and changed data aren't changes of the structure. This check never looks for them.) What is affected, how an attack could go, what was tested and which mitigations you refused are in SD7.13.

**What this costs:** `USAGE` on the `ppg_privileged` schema and `SELECT (id)` for `ppg_app`, a change to ADR-001 §3.2b and §3.4. It shows how many structure changes there were, not what they were. Every function in that schema stays closed to `ppg_app`.

**A weakness this adds: an injected command could stop PPG on purpose.** PostgreSQL lets an account run a `GRANT` that has no effect, with only a warning ([`GRANT`](https://www.postgresql.org/docs/18/sql-grant.html)), and the log records that too. The number goes up and PPG stops. No data is exposed, and `ddl_log` names the account that did it. In development a stop is the right answer to an injected command. **You accepted this risk for synthetic local development only (PO-R4-10).** Its full size: the attacker can stop PPG again after every recovery, each recovery needs your approval, **and each one signs everyone out** (PO-R5-01). It is tested in T22.14. **Before the pilot this must be decided again,** because someone could use it to stop PPG during a tender deadline. The alternative is to ignore entries made by `ppg_app` and `ppg_login`. Then PPG would also have to read the account name of each entry.

**More on that number (new in revision 4):**
- **Who can raise it:** every account that can run a covered command, a `GRANT` without effect included. That is `ppg_app`, `ppg_login`, `ppg_migrator` in a window and the superuser.
- **The number isn't a count.** A command that was rolled back can use up a number too. PPG compares only for "the same or not".
- **How a stop is investigated:** the operator reads the new rows of `ddl_log` as superuser. Each names the account, the command and the object. PPG itself never runs such a command, so **a row by `ppg_app` or `ppg_login` is always treated as an attack:** route B of SD7.4 at least, and the request that caused it is looked for in the server's logs.
- **What it can't see** is in the table above: accounts, memberships, settings, changed data, and whoever is superuser.
- **For development: stop. For the pilot: open** (PO-R4-10 covers development only; you want to be asked again).
- **What this means for PPG's own tests (found in the second issue):** several tests force a fault with a trigger or a rule, for example T14.L3. Creating it adds a number and changes the structure, so a PPG that checks at that moment stops, rightly. **The check isn't switched off for them.** The fault is put in after PPG's check at its start, and the test ends before the next one. The time between two checks is a value that the test hands to the server function when it starts it. It isn't a setting, so nobody can change it for a PPG that serves. The T22 tests use the real time. If the time runs out or the connections were lost meanwhile, the test fails instead of passing.

### SD7.3 When PPG checks, and what can fail

PPG checks at start, at a fixed interval while it runs, again after it lost all connections to the database, and once more at an orderly end. Each time it also looks whether the last line of the record is still its own `started`. B6 proposes the interval after measuring it.

| What happens | What PPG does | The next start |
|---|---|---|
| A difference while running | Refuses new requests with `503 service_stopped`, closes its database connections so that running requests fail and save nothing more, writes the `stopped` line, and prints the kind of difference without data | Refuses |
| A difference at start | The same; it never begins to serve | Refuses |
| **The `stopped` line can't be written:** full disk, write error, right removed | Stays stopped, prints a `SECURITY` warning and tries again at intervals | **Refuses:** the last line is still `started`, or it is cut |
| **PPG crashes or is killed,** while serving or while stopped, and something may restart it | — | **Refuses, however often it is restarted** |
| **Windows is started again, and reports it,** planned or after a power cut, a crash or a forced switch-off | — | **Refuses until it is approved,** also after an orderly end, and also if the disk lost the `started` line |
| **Windows is started again, and doesn't report it.** "Shut down" with Fast Startup is probably such a case (SD7.1) | — | **As the last line says.** If the disk lost the `started` line: **may serve without the approval it needs** (SD7.5) |
| The disk reports an error while `started` is written | Doesn't serve | Tries again from the first step. Refuses if part of the line was written, because the record is then cut |
| **The disk loses the `started` line without reporting it, and Windows isn't started again** | Serves, and doesn't know | **May serve without the approval it needs** (SD7.5) |
| The record is missing, cut inside a line, or changed | Doesn't serve; if it was running, it stops | Refuses |
| **An older copy of the record is put back** | If it was running, it stops | **Not always noticed** (SD7.1, SD7.5) |
| The check can't finish for another reason, such as a missing right | Treated as a difference: PPG stops | Refuses |
| The database can't be reached | `503 busy`, a line in the server's log, no `stopped` line: this isn't drift (D-056). After it is back, a full check must pass first | As the last line says (SD7.1): an ordinary restart if PPG ended in an orderly way and had noticed no difference |

**It keeps only what PPG noticed.** A change of the second kind in SD7.2 that is made and undone between two checks leaves nothing to keep. **Nothing here controls that reliably:** the review of the privileged statement log, after each window and in every recovery, can miss it (SD7.13). **This risk is OPEN and blocks B6's acceptance.** Before the pilot: logs copied elsewhere. What can go wrong with the record itself is in SD7.5.

**The hidden settings are another matter (SD7.15).** By its source code, not tested on our server, PostgreSQL hides 24 settings of the server from `ppg_app`, and the check runs as `ppg_app`. If it asks for one of them by name, it gets an error, and by the row on a missing right PPG stops and never serves. If it reads the list of all settings, they are left out without an error, and **the check can pass without having looked.** A change can then stay in place unnoticed, not only between two checks. **OPEN: this design has no reliable way to notice it.**

### SD7.4 Recovery

**First keep the evidence, then repair.** Before anything is changed: copy the service record and the server logs, export `ddl_log`, and save the output of `verify` and `fingerprint`. **Also list the sessions** (person's ID, beginning, end; **never the token's fingerprint**), because they are ended later (SD7.10). That list is kept with the other evidence, outside Git.

**Service resumes only when all of these are on record:**

| # | Condition | Evidence kept |
|---|---|---|
| 1 | What differs is known, or it is shown that nothing differs | The service record; the output of `verify` **and** a comparison of two `fingerprint` files. `verify` alone misses a changed function body, an added extension and a changed statistics target (test history G-1 to G-3) |
| 2 | The cause is known, or stated as unknown | `ddl_log` and the privileged statement log, compared with the approved windows. Reviewed by someone other than the operator. ADR-001 §8.5.4 item 4 names two possible reviewers here: you or Codex. **Codex isn't authorized, so today only you are left,** and then only if you weren't the operator yourself. If nobody is left, the record says so; it never claims a review that didn't happen. Who reviews then is OPEN |
| 3 | The damage is judged for the whole time since the last good check: could data, sessions or audit events have been read or changed? | A written answer |
| 4 | The right route below was followed, and the structure is as approved again. The expected state changes only if you approve the difference | The migration's SHA-256, or the setup change |
| 5 | `verify` passes and the fingerprint is the approved one | Both outputs |
| 6 | **You approve resuming. In development, only you** (PO-R4-15) | Your words, the date, the reference, the recovery type and the fingerprint of the line that it answers, in a dated record in `06_EXECUTION_READINESS/`. For the types B to E also the actual incident and the reason why the sessions must end (PO-R5-03, below) |
| 7 | **All sessions are ended** (PO-R4-04, PO-R5-01) | The three records of SD7.10, point 6; PPG's own check at its start |

| Situation | Route |
|---|---|
| **A.** Cause known, no data, session or audit event affected | Restore the structure by an approved migration or setup change. **All sessions end here too** (SD7.10) |
| **B.** Data, sessions or audit events may have been affected | As A, the end of all sessions included. Also replace the passwords of `ppg_app` and `ppg_login`, and judge the affected data. **In the pilot:** compare it with the last verified backup. **In development there are no database backups** (ADR-001 §9), so compare it with what the seed and the known tests should have left. If that can't be shown, build a new instance as in route C |
| **C.** The cause of a difference is unknown, or the computer or the superuser may be compromised | **Don't repair in place.** Build a new instance: in development from the migrations, in the pilot from a verified backup. New passwords everywhere. Keep the old one for the investigation. (Development has no database backups, because its data is made up: ADR-001 §9) |
| **D.** PPG had no orderly end, or Windows was started again, and nothing differs. **Also when you know of a power cut or forced switch-off that PPG didn't notice:** then end PPG and treat it the same way | No repair. The privileged statement log must be complete since the last line that is certain, and show no unapproved change. If it shows one, route A, B or C applies. **If it has a gap, the cause counts as unknown: route C.** PROPOSED: so does a superuser login that belongs to no approved use. **A complete log doesn't prove that nothing was changed** (SD7.13, part 5). After a power cut the last moments of that log can be lost too, and nobody can prove that they weren't. Your approval then says that you accept this remainder; otherwise route C. **All sessions end here too** (PO-R5-01) |

**Then, in this order:**
1. PPG is ended. `approve-state` refuses to run while PPG's network port is in use, so only one program writes to the service record.
2. `approve-state` runs the checks again and asks for the reference to your record.
   - **It writes kind `window` only if the last line is a valid `closed` or window approval, and Windows hasn't been started since.** In every other case only kind `recovery` is possible.
   - For `recovery` it also asks for the fingerprint that your record names, and refuses if that isn't the last line's. So the record of an earlier stop doesn't work for a later one.
   - **For `recovery` it also asks for the recovery type, A to E,** and refuses if the type doesn't fit the service record (below; PO-R5-03).
   - **For `recovery` it then ends all sessions and confirms that none is left, before it writes the line** (SD7.10). If it can't confirm that, it writes no line. This holds for all four routes (PO-R5-01).
   - If it can't write the line, for example because the disk is full, PPG stays stopped.
3. PPG is started. It goes through all the steps of SD7.1 again, and checks the approval itself.

If the record itself was missing or damaged, the old file is kept for the investigation. A new file then begins with a recovery approval that holds the old file's fingerprint, or says that there was none.

**Which recoveries may end all sessions: the types A to E, and no others (PO-R5-03, Feature 01 in development only).** A **route** says how the damage is repaired. A **type** says what happened, and so why the sessions may be ended. They aren't the same letters, so this document always writes the word. The five types are decided. How `approve-state` recognises them is PROPOSED:

| Type | What happened | How the service record shows it | What your approval record must hold |
|---|---|---|---|
| **A** | PPG noticed a difference and recorded the drift stop | The last line is `stopped` with the names of failed checks | The reference and the fingerprint of that line |
| **B** | PPG crashed or was ended by force | The last line is `started`, or `stopped` with `no_orderly_end` | The reference, **the actual incident, and the reason why the sessions must end.** It says that no drift stop is on record |
| **C** | Windows reported a new start, or its detection gave no clear answer | `stopped` with `windows_restarted` or `clock_changed` | As B |
| **D** | The service record is missing, damaged or not valid | No file, a broken or cut file, or `stopped` with `approval_not_valid` | As B |
| **E** | A recovery must be repeated, because sessions were left or the records don't agree | `stopped` with `sessions_remain`, or a disagreement as in SD7.10, point 6 | As B, and the reference of the recovery that is repeated |

- **For the types B to E nobody may claim a drift stop.** Your words: "Do not invent or imply that a drift-stop record exists when it does not." PPG may have noticed one and lost the line (SD7.1). Then the record says exactly that: it isn't known.
- **Not permitted:** ordinary restarts, planned change windows, normal database outages and individual logouts. `approve-state` then deletes nothing (T22.32).
- **If the incident can't be established, the approval can't be verified, or the end of the sessions can't be confirmed, PPG stays stopped.**

**Two cases that none of the five types covers. Both are OPEN and need your decision:**
1. **PPG comes back after the end of the exception** (`exception_ended`, SD7.11). It needs a new decision from you in any case. That decision must also say how PPG comes back, and whether all sessions end.
2. **The very first start on a new installation.** There is no service record yet, so PPG asks for an approval (SD7.1), although nothing has gone wrong. PROPOSED: `approve-state` accepts the word `first` in the place of a type. **It then deletes nothing.** It only confirms that no session exists, and your approval record says that PPG has never served there. If a session does exist, it refuses, because then PPG must have served before: that is type D.

**What "approval verified" can mean on one PC (PROPOSED).** `approve-state` can check that the approval record exists, has the fixed form, names this reference, this type and the last line's fingerprint (or says that there is none), and that the reference was never used. **It can't check that you really approved.** Whoever runs the command on this PC can also write that record. Whether this is enough for development is your decision (A0). If it isn't, PPG must stay stopped after each such event until another way exists.

**How the evidence of your approval is kept (PO-R4-15; proposal):**
- Each recovery has **one reference,** for example `REC-2027-01-14-1`. It stands in your approval record. `approve-state` accepts only this form, and refuses a reference that the service record already holds.
- `approve-state` reads the approval record, checks that the reference, the recovery type and the fingerprint of the line it answers stand in it, and writes the record's SHA-256 into the `approved` line. **So a later change of the record shows.**
- The record isn't changed afterwards. What the recovery did goes into a second file beside it, with the same reference.
- Both files, the service record, the output of the checks and the copied logs are kept together. Nothing of it is deleted until `OI-011` is decided.
- **The limit:** whoever controls this PC can write all of it. The evidence shows what was recorded, not who typed it.

**Who approves is decided for development: only you,** for all four routes (PO-R4-15). There are no users, so a longer stop costs nothing. **Before the pilot this must change:** a stop during a tender deadline can't wait for one person, so a named approver and a deputy are needed (`EXECUTION_READINESS_GATES.md`, RG-9; PO-R4-16, open). Also before the pilot: the controls H1 to H4 of SD7.5, the logs copied away from PPG's computer, and one rehearsal of routes B and C.

**A note kept elsewhere:** PPG prints the last fingerprint at each start and at each orderly end. Your approval record contains it. Comparing the two by hand shows an older copy that PPG can't see. It works only if someone does it.

### SD7.5 What can still go wrong on this PC, and what the pilot needs

**What the sources say about a line that was "saved":**
- PostgreSQL's manual: once a write has been handed to the storage, the operating system can do little to make sure that it has really arrived, and many solid-state disks don't obey the command to empty their cache ([§28.1](https://www.postgresql.org/docs/18/wal-reliability.html)).
- Microsoft's page on the Windows function that writes a file through ([FlushFileBuffers](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-flushfilebuffers)) says that the data goes to the device. It doesn't say that the data survives a power cut.
- This PC has one internal solid-state disk. Asked without administrator rights, Windows gave no answer on whether its cache is on or protected against power loss. **So nothing here supports a claim that a saved line is certain to survive a power cut.**

**Can PPG serve without the approval it needs?**

| What happens | Can the `started` line be missing afterwards? | Can PPG then serve without approval? |
|---|---|---|
| PPG crashes or is ended by force | Not expected: the line was handed to Windows, which keeps running (T22.2 to T22.4) | **No** |
| Windows is restarted with "Restart", for example for an update | Not expected | **No,** if Windows reports the new start, as it has done here so far (T22.6) |
| "Shut down" with Fast Startup, then switched on again | Not expected, because Windows ends in an orderly way. **Not tested** | After an orderly end of PPG it serves, probably without a new approval (SD7.1). Otherwise no, as long as the `started` line is there |
| **Power cut, crash of Windows, forced switch-off** | **Yes** | **If Windows reports the new start: no. If it doesn't: yes.** T22.16 only imitates it |
| The power fails while the PC sleeps or hibernates | **Unknown** | **Unknown.** Coming back from hibernation isn't a new start. Not tested |
| The disk reports an error when `started` is written | PPG knows it | **No:** PPG doesn't serve |
| **The disk loses the line without reporting it, and Windows keeps running** | **Yes.** How often is unknown | Damaged: no, the chain is broken. **Lost from the end of the file: yes** |
| **An older copy of the file is put back,** by a person, a backup or a program that synchronises files | **Yes** | No in the cases that SD7.1 names. **Otherwise yes** |
| **The whole computer is put back to an earlier state** | **Yes,** together with the database | After an ordinary restore Windows starts again: no, if it reports that. **A snapshot of a running virtual machine: yes** |
| **Someone who controls the computer** changes the file, the clock or PPG itself | They decide | **Yes** |

**So the protection isn't complete on this PC, and no software on this PC alone can make it complete.** The last four rows stay open in development, and so do the two rows on power. D-056 and ADR-001's T22 ask that restarting the application alone never resumes service. In these rows this design can't guarantee that.

**Decided (PO-R4-19): a strict, temporary exception to the full protection of D-056,** for made-up data on this PC only. **D-056 is not satisfied by it.** The exception covers the limits named in this section and nothing else. It permits no real personal data, no real users, no production and no pilot. It ends by itself on the date, or earlier once you have confirmed B9 and the mark is in the code (SD7.11), and it can't be extended without your explicit approval.

**Not covered, because this section doesn't name it as a limit. Each point is OPEN and accepted by nobody:**
- changes that are made and put back between two checks, and what a superuser can do (SD7.13, R1 to R3), and the parts of R4 that go beyond the last row of the table above;
- the false alarm of test databases (SD7.12), and the three requirements of SD7.14;
- a change to one of the settings that `ppg_app` can't read (SD7.15);
- a saved logout, or the end of all sessions, that the disk loses afterwards (SD7.10);
- a clock that is corrected by hand (T22.6 (f)). It stands below only among the things that weren't tested.

**What is what:**

| | On this PC, with one disk |
|---|---|
| **What the design can notice, once it is built** | A crash or forced end of PPG; a full disk or a reported write error; a missing, cut or damaged record; a structure change that the number shows; an older copy in the cases of SD7.1; **a new start of Windows, only if Windows reports it** |
| **What is only proposed** | All of SD7: the service record, the rule on the start of Windows and its source, the recovery, H1 to H4 and the witness of SD7.6. None of it exists |
| **What hasn't been tested on this PC** | A power cut, a forced switch-off and a crash of Windows; "Restart", and "Shut down" with Fast Startup, with PPG's check in place; a power failure during sleep or hibernation; a corrected clock; whether the disk keeps what it confirmed; which source for the start time is reliable |
| **What can't be guaranteed here, whatever PPG does** | That every power cut or forced switch-off is noticed; that a confirmed line is still there; that every older copy of the record, or of the whole computer, is noticed; anything against someone who controls the computer |

T22.16 (b) and T22.17 (c) show two of these limits on purpose: **there PPG serves without the approval.** That is recorded as a known limit, never as a pass. **This concern isn't solved. It is accepted for a time.**

**Mandatory before any pilot use: H1 to H4.** H1 to H3 concern the host and its storage, H4 concerns people. "Mandatory" is my proposal; it becomes a rule when you adopt it, with the host (`OI-124`):

| # | Control of the host or storage | For which rows | How it is shown |
|---|---|---|---|
| **H1** | **Storage that keeps every write it has confirmed, also when the power fails.** It holds the service record, the failure file **and the database** | Power cut, silent loss | A test on the pilot host itself: the power is cut many times while lines are written, and no confirmed line is missing (T22.21). The maker's statement alone isn't enough |
| **H2** | **An outside witness.** PPG reports each line of the service record to another computer, and serves only after that computer has confirmed `started`. No answer or a difference: PPG doesn't serve. **This is a requirement, not a finished protocol.** What the protocol must do, and what isn't decided, is in SD7.6 | Silent loss, older copy, whole computer put back | T22.21 (b), after a review of the protocol |
| **H3** | PPG's account can add to the witness, but not change or delete. Whoever runs PPG's computer doesn't control the witness | Someone who controls the computer: the change becomes visible, not impossible | A check of the rights |
| **H4** | An alert to a named person; a named approver and a deputy | A stop at a bad moment | One rehearsal |

**H1 and H2 belong together.** H1 alone doesn't notice an older copy. H2 alone notices a loss, but doesn't prevent it. H2 without H3 protects against faults, not against the person who runs the computer. A battery makes a power cut less likely; it proves nothing about the disk. On the pilot host T22.6 is run again, because another computer may report its starts differently. **Until H1 and H2 exist and have been tested, this design is for development with made-up data only.**

### SD7.6 The outside witness (H2): what its protocol must do, and what isn't decided

**State: a proposal. Nothing here is built, tested, reviewed or chosen, and B6 builds none of it.** I can't pick a safe protocol from desk work: the pilot host isn't known (`OI-124`), and the outside specialist hasn't seen this. So this section says what any protocol must achieve, compares the ways, and lists the decisions and evidence that are missing.

**Why the chain of fingerprints isn't enough.** Anyone can work out a fingerprint. A chain shows that lines are in order and unchanged, if its newest line is known from elsewhere. **It doesn't show who wrote it, and not that it is the newest.** An older copy has a perfect chain. So the witness needs three more things: proof of who is speaking, a memory of the newest line, and an answer that can't be an old one.

**1. How PPG and the witness recognise each other**

| Way | PPG proves itself by | The witness proves itself by | Weakness | Assessment |
|---|---|---|---|---|
| A. One shared secret for both | The secret | The same secret | The witness could invent PPG's messages, and a leak on either side breaks both | Not recommended |
| B. An encrypted connection (TLS 1.3) with a certificate on both sides | Its own certificate. TLS leaves this optional, so the witness must demand it ([RFC 9846](https://www.rfc-editor.org/rfc/rfc9846), §1) | Its certificate, which PPG knows in advance | It proves who is connected, and leaves nothing that can be checked later. TLS keeps old data from being replayed, except its "early data" (RFC 9846, §2.3), which must stay off. It doesn't stop PPG's side from sending an old line again over a new connection | Good, not enough alone |
| C. Each message signed with a key that only this PPG instance has; each answer signed by the witness | The signature | The signature | More to build. A signature doesn't show when it was made, so an old message stays valid unless the rules below refuse it | Good, not enough alone |
| **D. B and C together** | Both | Both | The most work; two keys to look after on each side | **My proposal to the specialist. Not chosen** |
| E. A storage service that only allows adding | The service's password or key | The service's certificate | It stores, but refuses nothing: an older copy or a second PPG isn't noticed unless PPG itself looks for it. No confirmation bound to this start | Not enough alone |

**Who may write:** the witness keeps a list: one key, one instance, one environment. It refuses every message whose key isn't on the list, and records the attempt. Only the person who looks after the witness can change the list, never PPG and never PPG's operator (H3). The names in a message count only if they are those of the key.

**2. What each message holds, and why**

| Content | What it prevents |
|---|---|
| Instance and environment, for example "pilot" | A record of another PPG, or of the development PC, counting here |
| Registration number (part 5) | A record from before a recovery counting again |
| Number of the line, its kind, its fingerprint and that of the line before | A gap, a changed line, an older copy |
| Two run numbers: of the PPG that **wrote** the line, and of the PPG that **sends** it. Each is random and new at each start of PPG. The first also stands in the line itself, so the line's fingerprint covers it. An `approved` line has none | Two copies of PPG running as one. **The `started` of an earlier run counting as permission for a new one** |
| Count of the check-ins in this run | A running computer put back to an earlier moment |
| A random value, new for each message, also when the same line is sent again | **An old answer being used again.** The answer must repeat it. RFC 3161 uses such a value for the same reason ([§2.4.1](https://www.rfc-editor.org/rfc/rfc3161)) |

The answer, also a refusal, repeats all of this and adds the newest line that the witness knows, its time and its result. PPG accepts it only if it answers PPG's **last** message, every value is its own and the signature is right. Messages hold no names, emails or typed text.

**3. What the witness does with what arrives.** PPG sends one line at a time and waits for the answer. If more than one row fits, a row that refuses wins.

| What arrives | The witness | PPG |
|---|---|---|
| The next number, and its "line before" is the newest line known | Saves it, then confirms | Goes on. **Only a `started` that its own run has sent permits serving.** Every other line is history |
| **Duplicate:** exactly the newest line again, because the answer got lost or a delayed copy arrives | Confirms again, saves nothing new. Looking and saving are one step, so two copies at once leave one line. **A `started` is confirmed again only to the run that wrote it, and only until that run has checked in or another run has sent something.** After that it refuses and records the attempt | Goes on after a confirmation. After a refusal it compares (part 4) |
| **Older or delayed:** a line that the witness already holds and that isn't the newest | Refuses, and names its newest line | Doesn't count it as a confirmation. Compares (part 4) |
| **A number already used, with another fingerprint; or the next number, with another "line before". This is what a lost line or an older copy of PPG's file looks like,** because PPG then goes on writing from an old place | Refuses, records a conflict, alerts | Doesn't serve, or stops |
| A check-in whose count isn't the next one of that run | Refuses, records a conflict, alerts. Exactly the last check-in again is a duplicate | Stops |
| **Reordered or missing:** a number that is too high | Refuses, saves nothing, and names the number it waits for | Compares (part 4), then sends the missing lines in order. `closed`, `stopped`, `approved` **and the `started` of an earlier run** may be sent late. The witness marks them as late. **No late line permits serving.** Until all fit, it doesn't serve |
| `started` from another run, also a late one, while the witness knows of no `closed` or approval in between | Refuses, records a conflict, alerts | Doesn't serve |
| A wrong key, instance or environment, or a closed registration | Refuses, records, alerts | Doesn't serve |
| The witness no longer knows **a line** that it once confirmed. PPG has kept that answer | — | **Disagreement: the witness has lost its memory.** PPG doesn't serve, and doesn't send the line again (part 4) |

**The witness saves first and confirms afterwards,** in such a way that a power cut can't undo it. A confirmation that it may forget is worth nothing. So its own storage needs the proof of H1 as well.

**PPG's order at a start:** write `started` to its own file; send the earlier lines that the witness lacks, then `started`; check the answer; **keep it;** then the other steps of SD7.1; then serve. PPG keeps the newest signed confirmation in a small file of its own. The registration gives it the first one (part 5).

**While PPG runs, it must check in regularly.** Until the third round H2 spoke only of each start. That wouldn't notice a running virtual machine that is put back to an earlier moment, because no start follows. With check-ins, the witness sees a count that is too low or already used. The time between two check-ins is the time in which it can go unnoticed. **A copy made after the last check-in can't be told apart at all.**

**4. When the witness can't be reached, or disagrees**

| Case | What PPG does |
|---|---|
| Can't be reached at a start | Doesn't serve, and sends the same `started` again (below) |
| Can't be reached when PPG notices a drift | Stops at once, writes `stopped` to its own file, and sends it later |
| Can't be reached at an orderly end | Writes `closed` to its own file. The next start sends it first |
| **Can't be reached while PPG serves** | **Open, your decision:** (a) stop at once: safest, but every fault of the network stops PPG, also during a tender deadline; or (b) go on for a fixed time with an alert, then stop. I lean to (b); the length is open |
| PPG falls silent without `closed` | The witness alerts a person. It can't stop PPG |
| **They disagree** | PPG doesn't serve, or stops. Neither side corrects itself. Both records are kept, and SD7.4 applies |

**A `started` that the witness hasn't confirmed**

PPG writes `started` to its own file before it sends it. If no valid answer comes, the line exists but is unconfirmed. Until now this section said only that PPG doesn't serve then. It didn't say what becomes of the line, and `started` was missing among the lines that may be sent late. **So after one outage the witness could have waited forever for a line that PPG wasn't allowed to send,** even after an approved recovery.

**Proposal, for the specialist's review:**
- **While the PPG that wrote the line is running, it sends the same line again.**
- **If that PPG ends without an orderly end, nobody takes its line over.** The next PPG refuses, and only a recovery approval helps (SD7.4, route D).
- **PPG never writes a second `started` to replace an unconfirmed one.**

| Way | Result |
|---|---|
| **1. The same running PPG sends the same line again** | **Proposed.** It knows that it has served nobody, because it has had no answer. It writes nothing new, so nothing can be skipped or replaced |
| 2. A new `started` for each try | Rejected. The earlier one would be bypassed, and two `started` lines without an end in between look like two copies of PPG |
| 3. The next PPG takes over the old `started` | Rejected. It can't know whether the earlier PPG got the answer and served. A missing note proves nothing, because the disk may have lost it. That the witness doesn't know the line proves nothing either, because it may have been put back. SD7.1 refuses for the same reason |
| **4. A recovery approval** | **Proposed for every end that wasn't orderly.** If every short outage needed one, a person would have to act without anything becoming safer |
| 5. Ask the witness first, and write `started` only when it answers | Not adopted. It makes the case rarer, but doesn't remove it: the witness can still vanish before it confirms. It would also change the order of SD7.1. A question for the specialist |

**What happens in each case:**

| Case | What happens |
|---|---|
| **1. The witness can't be reached for a while** | PPG answers every request with `503 service_stopped`. It sends the same line again at intervals, alerts a person, and adds nothing to its file. It doesn't check the database yet. **After the confirmation it goes through the remaining steps of SD7.1, and only then serves** |
| **2. The same line or a new one** | Always the same one, as it stands in the file. One run writes one `started` |
| **3. What stays the same, and what is new** | The same: registration, line number, kind, the run that wrote it, and both fingerprints. New each time: the random value, and with it the signature. An answer to an earlier try doesn't count; PPG sends again |
| **4. Duplicates** | The witness knows the line by its registration, number and fingerprint. The same line again leaves one entry, not two (part 3) |
| **5. When it counts as confirmed** | **At the witness:** when it has saved the line so that a power cut can't undo it. **For PPG:** only when the valid answer has arrived and PPG has kept it. If the answer gets lost, the witness holds a `started` that PPG never used. That is no error, and it proves nothing about service. Only the first check-in shows the witness that its answer arrived |
| **6. PPG ends while the line is unconfirmed** | **In an orderly way:** it writes `closed`, if its last check finds no difference (SD7.1). After a recovery approval it may do so only if the session check has passed (SD7.10); otherwise the next PPG refuses. The next PPG first sends both lines late, then its own new `started`. That alone needs no approval, because nobody was served. The rule on a new start of Windows still applies. **In any other way,** also through a new start of Windows: the last line is `started`. The next PPG adds `stopped` with `no_orderly_end` and refuses, however often it is restarted. After a recovery approval PPG sends the old `started`, the `stopped` and the approval, in that order, and then its own new `started` |
| **7. An old, replayed, conflicting or out-of-order line** | Part 3 decides, for late lines too. None of them permits serving |
| **8. The witness was put back, or has lost its memory** | PPG notices it by comparing, as follows |

**What PPG compares.** Every answer names the newest line that the witness knows. PPG compares it with its own file and with the confirmation it has kept. The first row that fits counts:

| What PPG finds | Meaning | PPG |
|---|---|---|
| The kept confirmation is missing, or names a line that isn't in PPG's file | PPG can't tell who is right, or its file is too old | **Disagreement.** A new registration is needed (part 5) |
| The witness's newest line isn't in PPG's file | PPG's file is too old, or another PPG has written | **Disagreement.** The same |
| The witness's newest line is **older** than the line of the kept confirmation | **The witness was put back or has lost lines** | **Disagreement.** The same. PPG sends nothing more, because filling the gap would hide it |
| The witness refuses PPG's **own** `started`, although it is the newest line | That run has already checked in, or another run has come since. So this computer was put back, or there is a second copy | **Disagreement.** SD7.4 |
| None of these | Only later lines are missing | Sends them in order |

**A disagreement, or a conflict of part 3, counts as a difference that PPG noticed** (SD7.1). PPG doesn't serve, alerts a person and adds `stopped`. So an orderly end can't clear it.

If a witness is put back and forgets only a line whose confirmation never reached PPG, PPG sends that line again. That is harmless, because nobody was served on it.

**Why this is safe, and fits the rest:**
- PPG serves only after a valid answer to its own `started` and after all checks. An outage, a restart or a late line changes nothing about that.
- The rules of part 3 on numbers, fingerprints, runs and old answers also hold for late lines. **One rule is looser than before:** the `started` of an earlier run may now arrive late. It is marked as late and permits nothing, so a person can see that a run began without a confirmation.
- It follows SD7.1: a run without an orderly end needs an approval. For development that is decided (PO-R4-17). For the pilot it is decided again.
- **Whether a `window` approval needs an acknowledgement or a release of its own stays OPEN** (parts 5 and 7). Nothing here answers it.

**What stays possible all the same:**
- **The witness and PPG are both put back to the same earlier state.** Then they agree, and neither notices. Only a note kept elsewhere shows it (SD7.4).
- **A copy of the whole running computer, made while it waits,** holds the same line and run, and the key too if it lies in a file. The witness can't tell the two apart at first. That is the limit of part 3.
- **A witness put back to before a new registration** would accept the old key again. So after any restore it mustn't answer until its keeper has closed the old registrations. PPG can't enforce that.
- Whoever controls PPG's computer can make it serve without asking (part 6).

**All of this is desk work: not built, not tested, and not reviewed by the specialist or by Codex.**

**5. Recovery and a new registration**

- **The record is whole, and you approve resuming:** `approve-state` writes the recovery approval as in SD7.4. The witness accepts that line only after its own keeper has released it there, with the fingerprint of the line that it answers. So whoever controls only PPG's computer can't get a recovery confirmed there. `approve-state` alone can't check that (SD7.4). A window approval is accepted only directly after `closed` or another window approval; whether it needs a release too is open.
- **The record is missing, damaged or too old, or the witness has lost its memory:** a new registration is needed.
  1. The keeper closes the old registration **for good.** Its newest line stays as evidence.
  2. The keeper creates a new registration number and a code that works once and for a short time.
  3. PPG makes a **new key.** The registration is bound to that key, the instance, the environment and the first line of the new file, which holds the old file's fingerprint (SD7.4). The witness's signed answer to it is the first confirmation that PPG keeps.
- **Why an old record can't come back:** every message carries its registration number and is signed with that registration's key. Both are refused from then on.
- **No part of this happens by itself.** An ordinary change of a key or certificate takes the same way, planned in advance. An expired certificate stops PPG at its next start.

**6. If one side is taken over**

| | PPG's computer is taken over | The witness is taken over |
|---|---|---|
| The attacker can | Use PPG's key: send valid **new** lines and check-ins. Change PPG so that it no longer asks the witness and serves anyway | Refuse everything, so PPG stops. Confirm what is false, for example an older copy. Delete its own memory |
| The attacker can't | Change or remove what the witness already holds, return to an older line there, or release an approval | Sign as PPG (not true for way A). Read PPG's data. Make PPG serve while PPG's **own** file forbids it |
| What is left of the protection | **It doesn't prevent the damage.** It keeps evidence that the attacker can't reach | As without a witness: SD7.5's other rules only |
| How it is noticed | Only by a person who looks at the witness's list and alerts | Its answers contradict the signed ones that PPG has kept, if PPG has kept them |
| What follows | Route C of SD7.4, new key, new registration | A new witness and a new registration. PPG stays stopped until you approve |

Someone who controls only the network between the two can delay or drop messages, so PPG doesn't start. The encrypted connection and the signatures should keep them from changing one, and the rules above refuse an old one.

**If one person controls both, the witness protects against nothing that this person does.** And a witness can show different people different things. RFC 9162 warns of exactly that for public logs, and concludes that such a log must be trusted ([§1](https://www.rfc-editor.org/rfc/rfc9162)). So the choice of its keeper is part of the protection.

**7. What is missing before H2 can be called a design**

| # | Missing | Who |
|---|---|---|
| 1 | Where the witness runs, and who keeps it. It must not be PPG's operator | You, with the host (`OI-124`) |
| 2 | The way of part 1, the kind of key, the exact form of the messages, and the rules for an unconfirmed `started` (part 4). An existing, reviewed product is better than a home-made one; I haven't looked for one | The specialist (D-095) reviews, you approve |
| 3 | **Where PPG's key lies.** In a file, a copy of the computer can speak as PPG. In a hardware module it can't be copied out. Which of them the pilot host offers is unknown | Engineering, with the host |
| 4 | What PPG does without the witness while it serves, and for how long (part 4) | You |
| 5 | The time between check-ins, the time between two tries of an unconfirmed `started`, and when a person is alerted | Engineering proposes, you approve |
| 6 | Who releases a recovery approval or a new registration at the witness, whether a window approval needs a release too, and who is the deputy | You (RG-9) |
| 7 | How long the witness keeps its lines (`OI-011`) | You |
| 8 | **Evidence:** H1's power-cut test for the witness's own storage; a test of every row in parts 3 and 4; a rehearsal of part 5; the specialist's review of the protocol | Before the pilot |

Until these exist, H2 is **not designed, not built and not proven.** Node's built-in modules say they can demand a client certificate ([`tls`](https://nodejs.org/api/tls.html)) and make and check signatures ([`crypto`](https://nodejs.org/api/crypto.html)). I haven't tried either for this.

### SD7.7 What B6 builds, and what only the pilot needs

**A. For B6: development with made-up data, on this PC**

| Part | Built in B6 | What may be said about it |
|---|---|---|
| The service record, `started` first, refusal whenever something is unclear (SD7.1) | Yes | "Built and tested against T22.1 to T22.20, T22.23 to T22.30 and T22.32, with the known limits of SD7.5, the open risks of SD7.13, the open requirements of SD7.14 and the open gap of SD7.15." **Never "crash-safe" or "power-safe"** |
| The rule on the start of Windows (PO-R4-18) | Yes, after T22.6 has shown which source works. **If none does, I propose an approval at every start** (way 6 of EV1.4); that would be asked then | "Works for the starts that were tested." **Never "reliable" before that evidence exists** |
| The number of the last structure change (SD7.2) | Yes | "Shows covered changes" |
| `approve-state`, the four recovery routes and the five recovery types (SD7.4) | Yes | "A rule for people, supported by a command" |
| The end of all sessions in every recovery of the types A to E, and PPG's own check (SD7.10) | Yes | "Old sessions are refused after a recovery, as tested." Not: "nobody can open a new one without a password" (F-02) |
| The end of the exception (SD7.11) | Yes | "PPG stops serving at the end date, as tested." **Not: "PPG knows when B9 is finished"** |
| Which settings the drift check compares, and test databases beside PPG (SD7.12) | **Not settled.** You didn't adopt DP-10 | Nothing |
| The three requirements of SD7.14 | **Nothing. No mechanism is selected** | "Open and unresolved." Never "covered" |
| Changes to the 24 settings that `ppg_app` can't read (SD7.15) | **Nothing. No solution is selected** | "Open and unresolved." Never "covered", **and never "the drift check compares all settings"** |
| The open risks R1 to R4 (SD7.13) | **Nothing is built against them** | "Open, and accepted by nobody." Never "covered" |
| A witness, H1 to H4 | **No.** Not even a trial form, so that nobody takes it for protection | Nothing |

Two conditions hold for all of A: every printed start message says "development profile, not protected against power loss" **and the date on which the exception ends;** and T22.16 (b) and T22.17 (c) are recorded as known limits under PO-R4-19. **T22.9 (b) isn't one of them. It shows an open risk that nobody has accepted, and it blocks B6's acceptance (SD7.13).**

**B. Mandatory before any pilot:** H1 to H4 of SD7.5 with the evidence of SD7.8; a source for the start of Windows that was tested **on the pilot host**; the decisions PO-R4-16 and PO-R4-20 to PO-R4-23; **a record of failed logouts outside PPG's computer, which PO-R4-01 demands and which isn't designed yet;** the decision on the number and injected commands (SD7.2); copies of the logs on another computer; one rehearsal of routes B and C. **None of this is done. Writing it down completes none of it.**

**The source for the start of Windows is UNRESOLVED.** Three candidates were read on this PC (SD7.1), and none was tested with PPG's check. I name none as reliable.

**The failure cases that the review asked about, and where they are answered:**

| Case | In B6 | For the pilot |
|---|---|---|
| The service record is damaged, missing or cut | SD7.1, T22.11 | The same, and the witness shows which copy is right |
| Confirmed lines are lost in a power cut | Only through the start of Windows; otherwise **not noticed** (SD7.5) | H1 prevents, H2 notices |
| An older file or an older virtual machine is put back | Partly (SD7.1, T22.17) | H2, with check-ins |
| Fast Startup and hibernation | Unknown until T22.6 | T22.6 again on that host |
| A `GRANT` without effect stops PPG | Accepted for development: PPG stops, also for its own accounts (PO-R4-10) | Open |
| Duplicate, delayed, missing or mixed-up messages | There are no messages in B6 | SD7.9 |
| A `started` that isn't confirmed | There is no witness in B6 | SD7.6 part 4, SD7.9 |
| PPG is started again while the first still runs | Refused: the network port is in use (SD7.1, step 1) | The witness refuses a second run |
| Recovery after a disorderly end | Route D (SD7.4) | Route D, and a release at the witness |
| The witness can't be reached | — | PO-R4-22 |
| PPG's computer or the witness is taken over | Route C (SD7.4). **Not prevented** | SD7.6 part 6 |

### SD7.8 H1 to H4: the evidence that each needs

**State of all four: NOT MET.** Each passes only when every point is on record, checked by someone other than the person who did the test, and accepted by you.

| Gate | Evidence required |
|---|---|
| **H1** Storage keeps what it confirmed | 1. The storage is named: maker, model, firmware, cache settings, and any layer of a virtual machine in between. 2. The power is cut on the pilot host and on the witness while lines are written, at random moments. The specialist sets how often; a small number proves little. 3. Each confirmed line is also reported to another computer **at that moment,** so the comparison doesn't rest on the disk under test. 4. Nothing confirmed is missing: service record, failure file, database, witness. 5. PostgreSQL's settings `fsync`, `full_page_writes` and `synchronous_commit` are on, and the drift check watches them. 6. It is recorded whether Windows reported a new start each time. 7. The test is repeated after every change of storage, firmware or virtual machine |
| **H2** An outside witness | 1. The specialist has reviewed the protocol in writing. 2. PO-R4-21, PO-R4-22 and PO-R4-23 are decided. 3. Every row of SD7.6 parts 3 and 4 and of SD7.9 has a test that passed, with lost, delayed, doubled, mixed-up and repeated messages. 4. A running virtual machine was put back to an earlier moment, and the witness noticed. 5. H1 holds for the witness's storage |
| **H3** Separation | 1. The witness's list of rights, signed by its keeper. 2. PPG's operator tried to change, delete and release a line there, and was refused each time. 3. PPG's operator and the keeper are two people, and neither has the other's keys. 4. The place of every key, and who can reach it. 5. Attempts are logged at the witness |
| **H4** People | 1. Names: who is alerted, who approves, who is the deputy. 2. Each kind of alert was sent as a test and reached that person, also outside working hours. 3. One full rehearsal of a stop and a recovery, with the time it took. 4. One rehearsal with the approver away, so that the deputy acts |

**Whoever builds a gate doesn't judge it.** The outside specialist reviews H1 to H3 (D-095).

### SD7.9 The outside witness (H2): a full protocol proposal

**State: PROPOSED. Not built, not tested, not reviewed. A specialist's review is still required,** and four things can't be settled by desk work: the host and so the place of the keys, the kind of keys, the times, and whether a finished product should be used instead. It puts way D of SD7.6 and the rules of its parts 1 to 5 in one place, and adds the messages for approvals. Where the two differ, SD7.6 counts.

**1. Who takes part**

| Party | Holds | May |
|---|---|---|
| PPG (one instance) | Its signing key for this registration; the witness's public key | Send messages. Never change or release anything |
| The witness | Its signing key; its list of registrations; all lines | Confirm, hold, refuse, alert |
| The keeper of the witness | Access to the witness only | Open and close registrations; release or reject approvals |
| PPG's operator | Access to PPG's computer only | Run `approve-state`. Nothing at the witness |

**2. The messages**

| Message | Sent by | Contents besides those of SD7.6 part 2 | Answers |
|---|---|---|---|
| `register` | PPG | The one-time code, the new public key, the first line of the file | `confirmed`, `refused` |
| `line` | PPG | One line of the service record, whole. A mark if it is sent late | `confirmed`, `held` (approvals only), `refused`, `conflict` |
| `check-in` | PPG | The count, and the number and fingerprint of PPG's newest line | `confirmed`, `refused`, `conflict` |
| `status` | PPG | Nothing more | The newest line known and the state below. **It never permits serving** |

Every message and every answer is signed over **all** its contents, protocol version and kind of message included, so one kind can't pass for another. An unknown version or an extra field is refused.

**3. The states of a registration at the witness**

| State | Meaning | Accepts next |
|---|---|---|
| **Resting** | The newest line is `closed`, or a confirmed approval | `started` of a new run; after `closed` or a window approval also a window approval |
| **Begun** | A `started` is confirmed, no check-in yet | The same `started` again from the same run; a check-in or `closed` of that run; `stopped`, also from a later run that found no orderly end |
| **Active** | At least one check-in | The next check-in or `closed` of that run; `stopped`, also from a later run |
| **Stopped** | The newest line is `stopped` | A recovery approval that names this line |
| **Held** | An approval has arrived and waits for the keeper | The keeper's answer. From PPG only the same approval again, or `status` |
| **Conflict** | Something didn't fit | Only the keeper, who closes the registration |
| **Closed for good** | Replaced by a new registration | Nothing, ever |

A `started` that a crash left behind stays **Begun** or **Active** until the next PPG sends `stopped` with `no_orderly_end`. A `started` from another run in these two states is a conflict.

**4. When PPG may serve**

All of these together: its own `started` was confirmed; that answer repeats the random value of PPG's **last** message; the state is **Begun** or **Active** for its own run; every check of SD7.1 passed. `held`, `refused`, `conflict`, `status` and silence never permit it.

**5. Order, doubles and delays**

- PPG has **one** message on the way at a time. It sends the next only after a valid answer, or repeats the same line with a new random value.
- The witness works through the messages of one registration one after another. Looking and saving are one step.
- A double changes nothing and gets the same answer as before, with the new random value. **The exception is a `started` after its first check-in** (SD7.6 part 3).
- A message that comes too late finds its number used: the same fingerprint is refused as old, another fingerprint is a conflict.
- A gap is answered with the number that is expected. PPG then sends the missing lines in order, marked as late. They move the state like any other line, but **no late line permits serving** (SD7.6 part 3).

**6. Approvals**

| | Recovery approval | Window approval |
|---|---|---|
| Accepted when | The state is **Stopped**, and it names that line | The newest line is `closed` or a confirmed window approval |
| What happens then | **Held** until the keeper releases it | **OPEN (PO-R4-23): W1 or W2** |
| What the release holds | Registration, number and fingerprint of the approval, the keeper's name, time, reference to your written record, time at which it runs out | With W2 the same |

- **W1: an ordinary confirmation.** The witness confirms the window approval like any line. Nobody has to act. Whoever controls PPG's computer can then also get a changed structure confirmed, if PPG was ended in an orderly way before.
- **W2: the keeper releases it,** as for a recovery. A changed structure then always needs a second person. The price: each planned change also waits for the keeper.
- **Nothing in this document chooses.** Until it is decided, the protocol is incomplete and can't be built. If B6's order ever made a choice necessary, the stricter W2 would be the safe assumption, but B6 has no witness.

**What goes wrong with an approval message, and what then happens.** "Confirmed" stands for W1, "released" for W2 and for every recovery:

| Case | Witness | PPG |
|---|---|---|
| **Lost** on the way to the witness | Knows nothing | Doesn't serve. Sends the same line again |
| **The answer is lost** | Has saved it. Answers the repeated line the same way | Doesn't serve until a valid answer arrives |
| **Delayed:** it arrives after PPG has sent it again | A double: no second entry, no second release | Ignores the answer to the older random value |
| **Late:** a newer line already stands behind it | Refused as old | Compares (SD7.6 part 4) |
| **Doubled** | One entry, one release | — |
| **Mixed up:** before the `closed` or `stopped` that it follows | Refused: names the number it expects | Sends the missing line first |
| **Repeated on purpose,** for example an approval from last month | Refused: its number is used, and it names an old line | — |
| **The release gets lost** | It is saved at the witness before the keeper sees "released" | Asks again with the same line, and then gets `confirmed` |
| **The release runs out** before `started` | Back to **Held**. The keeper decides again | Doesn't serve |
| **Rejected** | The line stays as rejected. The state goes back to what it was | Doesn't serve. A new approval needs a new written record and a new line |
| **PPG or Windows ends after the release,** before `started` | The release stays valid until it runs out, for this one line | The next start follows SD7.1. If Windows was started anew, PPG refuses the approval, writes `stopped`, and a new one is needed |
| **The witness can't be reached during the release** | The keeper can't release | PPG stays stopped. There is no way around it on PPG's side |
| **Two approvals** for the same stop | The second has a wrong "line before": conflict | Doesn't serve |

A release permits **one** confirmed `started`. After that it is used up.

**7. Times, all open (PO-R4-22 and the specialist):** between check-ins; between two tries; how long PPG may serve without the witness; how long a release is valid; when a person is alerted. Every time is measured by the party that decides with it. No rule relies on both clocks agreeing.

**8. Alerts:** every conflict, every refused key, a missing check-in, a **Held** approval older than the agreed time, and a new registration. They go from the witness to the person of H4, not through PPG's computer.

**9. Tests, before the pilot (T22.22):** each row of the table in point 6, for a recovery and, once decided, for a window; each state with each message it doesn't accept; two runs at once; an answer with a wrong random value, wrong registration, wrong version or a changed byte.

**What the specialist is asked:** Is an existing product better than this? Which way does it miss for PPG to serve on an old or foreign confirmation? Is way D right, and where do the keys lie? Is W1 or W2 advisable?

### SD7.10 Ending all sessions before PPG serves again (PO-R4-04, PO-R5-01, PO-R5-03)

**The rule is decided. How it is done is PROPOSED: not built, not tested, and not reviewed by anyone but Claude.**

**1. What your decisions say**

| | |
|---|---|
| **Decided** | After every drift stop: investigation, then your approval, then **all** sessions from before the stop are ended, then PPG may serve. Everyone signs in again |
| **Follows from the order** | PPG serves nobody between the stop and the recovery. So every session that exists then is from before the stop, and "all" means the whole table |
| **Decided: every recovery** (PO-R5-01; the next row limits it) | The same after a crash, a forced end, a new start of Windows that was reported, or with a missing or damaged record. PPG can't tell whether a drift stop came first and its line was lost (SD7.1), so all recoveries are treated alike |
| **Decided: only the recovery types A to E** (PO-R5-03, Feature 01 in development only) | "The operation is permitted only for the defined recovery types A–E. It is not permitted for ordinary restarts, planned change windows, normal database outages or individual logout operations." The types are in SD7.4 |
| **Decided: no confirmation, no service** (PO-R5-01, PO-R5-03) | "If the recovery incident cannot be established, approval cannot be verified, or session invalidation cannot be confirmed, PPG must remain stopped." |

**2. The steps of `approve-state`, kind `recovery`.** Each step needs the one before. If one fails, the command ends, and **no `approved` line is written, so PPG stays stopped.**

| # | Step | If it fails or is unclear |
|---|---|---|
| 1 | PPG is ended: its network port is free. **The recovery type is one of A to E and fits the service record (PO-R5-03).** The last line, its fingerprint, the reference and your approval record fit together (SD7.4). The exception hasn't ended (SD7.11) | Nothing is changed |
| 2 | `verify` passes, and the fingerprint of the structure is the approved one. No change window is open | Nothing is changed |
| 3 | **No connection of `ppg_app` or `ppg_login` exists.** Otherwise a sign-in that isn't saved yet could appear after step 4 | Nothing is changed. The command lists the connections and ends. The operator finds out whose they are |
| 4 | As superuser, in one transaction, with a time limit: name the reference, delete every row of `ppg_identity.sessions`, then name the number that was deleted. The server's log gets all of it (point 6) | An error: nothing is deleted. No answer to the save: unclear, so the command ends. Running it again is safe |
| 5 | **On a new connection:** the table is empty, and step 3 still holds. **The server's log holds the reference and the number** (point 6) | The command ends. PPG stays stopped |
| 6 | Write the `approved` line with the number and "none left" | The sessions are gone, and PPG stays stopped. Running it again deletes 0 and tries the line again |

**Why the sessions end before the line is written:** the other way round, a crash between the two would leave an approval without the end of the sessions.

**3. PPG checks it again by itself (step 7 of SD7.1).** It doesn't rely on the command, as with the approval itself. After a recovery approval, and before it serves anyone, PPG asks `sessions_exist()` through `ppg_login`:

| Answer | PPG |
|---|---|
| No session | Goes on |
| There is one | Never serves. It adds `stopped` with `sessions_remain`. A new recovery approval is needed |
| No answer, or an error | Doesn't serve, and asks again. `503`, no `stopped` line if only the database is away (D-056) |

This notices a command that had a fault, an `approved` line written by hand, a deletion that the disk lost, and an older copy of the database.

**4. A gap that had to be closed:** PPG starts on a recovery approval, can't reach the database, and is ended in an orderly way. With the rules of revision 4 it could have written `closed`. The next start would then have been an ordinary restart, **without any session check.** So a run that began with a recovery approval writes `closed` only after its session check has passed. Otherwise its last line stays `started`, and the next start refuses.

**5. What ends sessions, and what doesn't**

| Event | Sessions |
|---|---|
| Type A: a drift stop that PPG recorded, any route of SD7.4 | **All end** (PO-R4-04) |
| Type B: a crash or a forced end. Type C: a reported new start of Windows, or no clear answer about one. Type D: a missing, damaged or invalid record. Type E: a recovery that must be repeated | **All end** (PO-R5-01, PO-R5-03) |
| An ordinary restart after an orderly end | Stay. **The operation isn't permitted** (PO-R5-03) |
| A planned change window, with PPG ended in an orderly way before | Stay. **Not permitted** |
| The database was away for a while, without a difference | Stay. **Not permitted** |
| One person's logout, also a failed one | Only that person's session, by the steps of SD4. **Not permitted** |
| The end of the exception; the very first start on a new installation | **OPEN:** neither is a type A to E (SD7.4) |

**6. What is recorded**
- **Three records that belong together (PO-R4-11).** The reference of SD7.4 ties them to each other:

| Record | What it holds about the end of the sessions |
|---|---|
| **The service record,** line `approved` | The reference, the recovery type, the SHA-256 of your approval record, the fingerprint of the line it answers, the number of sessions ended, "none left", the time |
| **Your approval record,** and the result file beside it | Your words, the reference, the recovery type, the fingerprint of that line. **For the types B to E also the actual incident and the reason why the sessions must end, and that no drift stop is on record** (PO-R5-03). In the result file: the number, the times, the fingerprint of the new `approved` line, and the passage copied from the server's log |
| **The server's log** | The reference, the `DELETE`, the number, the request to save, all with the same process number, the account and the time |

- **How the reference gets into the server's log (proposal):** the server logs the text of every statement of the superuser (`01_cluster.sql` line 43), but never the values that are sent beside it (line 52). So `approve-state` writes the reference and the number into the text itself, as two `SET LOCAL` statements around the `DELETE`. Both values have a fixed form, so nothing else can slip into the statement. In step 5 it reads the log file back. **If the passage isn't there, it writes no `approved` line.**
- **What the log doesn't prove:** it shows that the save was asked for. That the sessions are gone is shown by step 5 and by PPG's own check.
- **If the three don't agree,** that is treated like a difference: PPG is ended, and SD7.4 applies. Comparing them is part of every recovery's result file.
- Also kept: the list of sessions from before (SD7.4).
- **No event in `audit_events`.** `write_event` takes the person from a session (SD3.2), and here nobody is signed in. A special case for the superuser would be one more exception in the most sensitive function. **So the database's own audit trail shows `auth.login.succeeded` and no end for these sessions, and no report may say otherwise** (PO-R4-11). A missing end never proved anything (SD4.3). Whether that is enough for a pilot is open (SD11).
- The deletion changes data, not structure. So it isn't in `ddl_log`, and neither the number of SD7.2 nor the fingerprint changes.

**7. What you decided against:** ending sessions only after a difference that PPG had written down. A drift stop whose line was lost would then have left old sessions alive.

**8. What this doesn't do**
- **It doesn't keep an attacker out.** Whoever holds `ppg_login`'s password can open a new session afterwards (F-02). That is why routes B and C also replace the passwords.
- Whoever holds that password can also keep PPG stopped, by adding a session between the approval and the start. In development that is the right result: something is wrong.
- **If the disk loses the deletion after PPG has passed its check,** old sessions could live again until they expire, after at most 8 hours. If Windows reports a new start, the next recovery ends them (PO-R5-01). Otherwise nothing does. **OPEN, and accepted by nobody:** the second issue counted this under PO-R4-19, but SD7.5 doesn't name it (EV11, E-12). The same holds for one person's saved logout that the disk loses. H1 covers both before the pilot.
- **A stop that PPG doesn't notice leads to no recovery, so no session ends** (SD7.5). PO-R5-01 can't reach that case.
- Whoever controls the computer can do anything (SD7.5).

**What a person notices:** the next request gets `401`, and the browser shows the sign-in page, as for any ended session today (`app/public/app.js` line 20).

**The rights it needs:** no new right for `ppg_app`. `ppg_login` gets `sessions_exist` only. `approve-state` uses the superuser, as `verify` and the window commands do today (`pg-dev.ts` line 170). ADR-001 §8.5.4 item 5 asks for a written reason, an approver, a time limit, a log and a review for such use. Your approval record for the recovery must hold them. Other ways are compared in EV1.7. The tests are T22.23 to T22.28, T22.30 and T22.32.

### SD7.11 The exception for this PC, and how it ends (PO-R4-19)

**The exception, its end, the exact moment and the place of the mark are decided. How PPG enforces the end is PROPOSED: not built, not tested, not reviewed.**

**1. What ends, and when**

| | |
|---|---|
| **What** | The exception to D-056 for the limits of SD7.5 (PO-R4-19). **At the same moment the acceptance of F-02 ends** (PO-R4-05) |
| **When** | When B9 is finished **or** on 31 March 2027, whichever comes first |
| **The exact moment (confirmed by you on 19 Dec 2026, A9)** | "The exception expires at 00:00 UTC on 31 March 2027, which is 02:00 Rwanda time." B9 counts as finished only when you have formally confirmed it (point 3). **"The exception must not be extended without my explicit approval."** |
| **After that** | PPG on PostgreSQL serves nobody on this PC until you decide anew |

**2. How PPG enforces it**
- The end date and the mark "B9 is finished" stand in PPG's code, not in a setting. Changing either needs a commit, and so your approval.
- PPG checks both right after it has taken its port, and again at every request. The check needs no database.
- **At a start after the end:** PPG answers every request with `503 service_stopped` and adds nothing to its record.
- **If the end comes while PPG runs:** it stops as at a difference, and writes `stopped` with `exception_ended`. **How PPG may come back after a new decision of yours is OPEN.** The second issue called it "an ordinary recovery, with the end of all sessions". But this reason is none of the recovery types A to E, so PO-R5-03 doesn't permit the operation there. Your new decision must also say how PPG comes back (SD7.4; EV11, E-11).
- `approve-state` refuses after the end too.
- Every start message names the end date.

**3. What PPG can't know: that B9 is finished.** The date comes by itself. The end of B9 is a decision of people. **The order, as you confirmed it on 19 Dec 2026 (A9):**
1. **You formally confirm that B9 is complete.** Nobody else can, and no program can work it out.
2. The mark enters PPG's code through an approved code change. "The mark remains in PPG's code, not in a mutable settings file."
3. PPG stops serving when the mark takes effect.

**Between 1 and 2 the exception has ended, but the program doesn't know it yet.** PROPOSED: at step 1 every running PPG is ended in an orderly way, and nobody starts it again to serve before the mark is in the code and T22.29 has passed. If someone forgets it, the date is the backstop. That rule belongs in the build plan, which isn't changed here.

*The second issue made the mark and T22.29 "the last part of B9 itself". That went in a circle: B9 couldn't be complete before the mark, and the mark couldn't come before you had confirmed B9 (EV11, E-07).*

**4. What can get around it:** whoever changes the code; and a computer whose clock is set back. At a start PPG refuses if a line of its record lies in the future (SD7.1), but not if the clock is set back while the record is new or replaced. Both belong to "someone who controls the computer".

**5. What follows from the end, so that it surprises nobody**
- **Every test that starts PPG's server also fails after the end.** There is no exemption for tests, because an exemption would be a way around the end. Only T22.29 itself uses a moved clock, and only a clock that is too fast. So a test can bring the end nearer, never put it off.
- **Work that comes after B9 needs PPG to run:** the outside specialist's review and the fixes after it (D-097), the final password method (D-096), the closing evidence for `OI-017` (D-101), and any further feature on PostgreSQL. **So a new decision from you will be needed before that work.** Nothing here assumes it.

### SD7.12 Test databases beside a running PPG (DP-10: PROPOSED, NOT APPROVED, UNRESOLVED)

**State: OPEN (unresolved). On 24 Dec 2026 you didn't adopt DP-10, neither in the original nor in the corrected wording below. It stays PROPOSED, NOT APPROVED.** This isn't an acceptance of the risk. The false alarm stays OPEN and blocks B6's acceptance. What must be detected in other databases is in SD7.14. **On 25 Dec 2026 you wrote that you don't approve this section yet** (A9, part 8). *(New in the third issue. The second issue didn't mention the problem: EV11, E-10.)*

**1. The problem**
- The 109 test groups need 109 fresh databases on the PostgreSQL installation where PPG's own database `ppg` lies (D-089, PO-R5-02).
- The test tools write a mark into each new database. PostgreSQL keeps it as a setting of that database (`pg-lifecycle.ts` line 155). VERIFIED.
- In the first experiment, mitigations 2 and 3 both took this for a forbidden change: a false alarm, 2 of 2 (test 7c). REPORTED. **That result stays a FAIL.** You asked that it isn't reinterpreted (A9).
- B6's own drift check is something else, and it doesn't exist yet. The second issue never said which settings it compares. So nobody could say whether a test database would stop PPG, or whether a real change could hide behind one.

**2. The proposed rule, DP-10: not adopted.** The original wording, word for word as prepared for you on 23 Dec 2026:

> "For B6, the test-database false alarm is settled inside the existing decisions. This doesn't change the result of test 7c. B6's drift check compares only server-wide settings and those of the `ppg` database. B6's tests must show that (a) creating and dropping a Tier P test database while PPG runs doesn't stop PPG, and (b) a covered change made in `ppg` at the same time still stops it. Until both pass, the false alarm stays OPEN and blocks B6's acceptance. D-073 and D-089 stay unchanged. The separate test installation stays PROPOSED, NOT APPROVED."

The corrected wording, word for word as proposed to you on 24 Dec 2026. The original could be read as leaving out accounts, tables and triggers. It didn't say that extra databases go unreported. And it spoke of "Tier P", although the planned test runs on a throwaway installation:

> "For B6, the test-database false alarm is settled inside the existing decisions. This doesn't change the result of test 7c. B6's drift check leaves out other databases only: that they exist, their settings, owners, access lists and contents. It takes nothing off the list in ADR-001 §8.4 for the server, the accounts and `ppg`. B6's tests must show that (a) creating and dropping a test database while PPG runs doesn't stop PPG, and (b) a covered change made in `ppg` or for the whole server at the same time still stops it. Until both pass, the false alarm stays OPEN and blocks B6's acceptance. That PPG doesn't report a change in another database, or an extra database, is a known limit. Adopting this rule doesn't accept that limit. The rule holds for development only. D-073 and D-089 stay unchanged. The separate test installation stays PROPOSED, NOT APPROVED."

**Your reason for adopting neither:** "ignoring all other databases could leave an unauthorized, unexpected, or overly accessible database undetected. The fact that only a superuser can create databases does not remove this governance concern."

**3. What the check would compare under DP-10 (PROPOSED, NOT APPROVED)**

| What | Compared? | Does making or dropping a test database change it? |
|---|---|---|
| Accounts, their rights and their memberships | Yes, for the whole server | No. The tools make no account |
| Settings of one account that hold in every database, and settings for all accounts at once | Yes, if `ppg_app` can read their list. That isn't confirmed (part 4) | No |
| Settings of `ppg` itself, for everybody or for one account there | Yes, on the same condition. None is allowed today | No |
| Owner and access list of `ppg` | Yes | No |
| Settings of the server that `ppg_app` can read | Yes, against an approved list. It would see the value that holds in its own connection, not always the server-wide one (SD7.15, part 4) | No |
| **The 24 settings of the server that PostgreSQL hides from `ppg_app`** | **No. The check can't read them** (SD7.15) | No |
| Tables, functions, rights, policies and triggers in `ppg`, and its change-log triggers | Yes, with the number of SD7.2 | No. Event triggers don't fire when a database is made (documented by PostgreSQL) |
| The connection rules (`pg_hba`) | Only in the superuser's checks, as ADR-001 §8.4 says | No |
| **Settings, owner and access list of another database** | **No** | **Yes** |
| **Which other databases exist** | **No** | **Yes** |

**The last two rows are what your reason is about:** the rule ignores all other databases. What must be detected there is unresolved (SD7.14).

**In a test, PPG serves a test database that stands in for `ppg`.** Then that database is compared in the place of `ppg`. Its own marks are its only expected settings, and they are set before PPG starts on it.

**4. What today's code shows.** VERIFIED on 24 Dec 2026 by reading, **not by a run:**
- In `checks.sql` no condition on accounts, settings or databases looks at another database than `ppg` (lines 38 to 110). So today's `verify` shouldn't fail because of a test database.
- **A gap found while reading:** `verify` compares the settings of single accounts, but leaves out settings made for all accounts at once (line 91, `setrole <> 0`). It would pass with such a change in place. B6's check must compare them too, if `ppg_app` can read them (last point of this part). The script isn't changed here.
- `verify` compares nine named server settings, and whether `auto_explain` is loaded (lines 279 to 290). It runs as superuser. **As `ppg_app` the same questions couldn't be asked:** the server-wide values stand in a view that by default only a superuser can read, and the question about `auto_explain` uses two hidden settings (SD7.15). **Which server settings belong on the approved list is OPEN.** B6 must propose the list. A hidden setting on it couldn't be compared by `ppg_app`.
- The fingerprint takes the accounts and the structure of `ppg` only (`pg-dev.ts` lines 243 to 246). **ASSUMPTION:** its list of accounts leaves out the settings of other databases, so a test database doesn't change it.
- **`ppg_app` can't read all of this** (corrected on 25 Dec 2026). By PostgreSQL's source code, 24 settings of the server are hidden from it. That is a gap of its own, **OPEN** (SD7.15).
- **ASSUMPTION, for the rest only:** `ppg_app` can read the catalogs on ADR-001's list, and the list of settings made for accounts and databases. ADR-001 §8.4 says that the first is still to be confirmed, and I found no confirmation of the second.

**5. What the rule wouldn't do**
- It wouldn't notice a change that is made and put back between two checks. That is R1 (SD7.13), and it stays open.
- It wouldn't notice a changed setting in another database. Such a setting has no effect in `ppg`, but PPG wouldn't report it.
- **It wouldn't notice an unexpected database, such as a copy of `ppg`, or one that too many accounts may open.** The first version of this issue didn't say so plainly (EV11).
- **It wouldn't notice a change to one of the 24 settings that `ppg_app` can't read** (SD7.15). Both wordings of DP-10 speak of server-wide settings or of "the server" without that limit.
- It accepts no risk and closes nothing. Test 7c, D-073 and D-089 stay as they are.

**6. Its test,** T22.31, isn't written and has never run, because you didn't adopt the rule. A separate test installation would need an exception to D-073 ("No new installation is authorized") and a change to D-089. **It stays PROPOSED, NOT APPROVED, too.**

**7. Your decision of 24 Dec 2026: not adopted.** My recommendation to adopt the rule is withdrawn. **How a test database can stand beside a running PPG without a false alarm, and without hiding a real problem, is unresolved.** B6 isn't authorized and stays BLOCKED.

### SD7.13 The open D-056 risks: changes that PPG doesn't notice, and the superuser

**State: OPEN. Nobody has accepted any of them, and B6 can't be accepted while they are open.** Your words of 19 Dec 2026 (A9): "Do not include it within the temporary exception by interpretation. Keep it OPEN and explain its technical implications, affected setting, attack path, and possible mitigations. It must remain a blocker to B6 acceptance until separately resolved." *(New in the third issue. The second issue spoke only of "an account's setting" and made it a part of PO-R4-26: EV11, E-05.)*

**1. The four risks**

| | What | Who can do it |
|---|---|---|
| **R1** | An account, a membership, a setting of an account or of the server, or a change-log trigger is changed and put back between two checks. PPG finds everything as approved | Nearly always only a superuser. An ordinary PPG account can change some defaults of its own, and its own password |
| **R2** | The safeguards are switched off first, or their answers are falsified | A superuser |
| **R3** | Data is only read. Nothing changes, so there is nothing to compare. D-056's words don't cover it; it also belongs to `OI-021` and D9 | A superuser |
| **R4** | Files, logs, the clock, PostgreSQL or PPG itself are changed | The computer's administrator |

**On this PC the last three belong to one person:** every password and every data folder lies under one Windows account (ADR-001 §14.1).

**2. What is affected, and what follows from it**

| Affected | What could follow |
|---|---|
| The right to ignore Organization separation (`BYPASSRLS`) | Data of every Organization can be read or changed |
| Membership of a powerful account, such as `ppg_owner` | Tables, functions and rights can be changed |
| Defaults of `ppg_app` or `ppg_login`, such as the time limits of D-103 | Statements run longer. By itself no access to another Organization |
| The password of `ppg_app` or `ppg_login` | Whoever set the new one can sign in to the database as that account until it is put back. Today's `verify` checks only whether a password exists, not whether it changed (`checks.sql` line 63). Whether B6's check can see it is OPEN |
| A server setting, such as `log_statement` | Commands are missing from the server's log |
| A change-log trigger | Structure changes leave no number (SD7.2) |

**3. How an attack could go**
- **By the superuser.** Someone gets the superuser's password, which lies in a file that the operator's Windows account can read. They give `ppg_app` the right to ignore Organization separation, read or change data, and take the right away before the next check. PPG sees no difference. So it doesn't stop, and there is no recovery, no approval and no end of sessions.
- **By an injected command** that runs as `ppg_app`. It changes that account's defaults or password and puts them back. By itself this opens no other Organization.
- A superuser who only wants to read needs none of this (R3).

**4. What was tested.** REPORTED: two runs of my own on 19 Dec 2026, with made-up data on throwaway installations. The evidence is kept. **Nobody independent has checked it.**

| What was done | PostgreSQL's change counters ("mitigation 2") | Reading the server's log ("mitigation 3") |
|---|---|---|
| A right, a membership, an account's own setting, a server setting or a change-log trigger, changed and put back | 20 of 20 each. The server setting only through the reload time | 20 of 20 each |
| The same by `ppg_app`, hidden in a code block | 20 of 20 | **0 of 20** |
| The changing connection stays open | Up to about 10 seconds late, 30 of 30 | At once, where it noticed |
| A test database is made | **False alarm, 2 of 2** | **False alarm, 2 of 2** |
| PostgreSQL is crashed by force | Alarm | **No alarm** |
| `ppg_app` tries to reset or switch off either one | All 19 tries refused. No alarm, because nothing had changed | The same 19. An alarm for 6 of them |
| A new log line is damaged before it is read | — | **Trusted** |
| **A superuser connects with both switched off, gives `ppg_app` the right and takes it back** | **Not noticed** | **Not noticed** |
| A superuser only reads | **Not noticed** | **Not noticed** |

- **A comparison of the present state alone, which is what B6's check makes, would have seen nothing in any of the 140 repetitions.** The number of SD7.2 helps only for changes of the structure.
- **The superuser and log cases were run once each.** They show what can happen, not how often. In other superuser cases at least one of the two noticed something; the table shows the cases where neither did.
- Not tested: a second crash after the first; a code block that runs for a long time; a setting that is changed and followed by a full restart; a log file that is changed while the server is stopped, or by PPG's own Windows account.

**5. What the server's log can't show.** The second issue said of such changes "Only the privileged statement log shows them", and called its review the control. That promised too much (EV11, E-03):
- For `ppg_app` the log leaves out commands inside a code block.
- A superuser can connect with the log switched off. Then only the login line is left.
- **So a log without a gap doesn't prove that nothing was changed.**

**PROPOSED for the review by hand,** in every recovery and after every window: each superuser login in the log must belong to an approved use. One that can't be explained counts as an unknown cause: route C of SD7.4. This is a person's work. It isn't mitigation 3, it runs only when somebody does it, and it closes none of the four risks.

**6. Possible mitigations, and where each stands**

| | What it would do | State |
|---|---|---|
| 1. Check more often | Makes the time for R1 shorter, never zero | Not decided |
| 2. Compare PostgreSQL's change counters | Part 4 | **NOT APPROVED** |
| 3. Read the server's log automatically | Part 4 | **NOT APPROVED** |
| 4. Keep the superuser's password away from the everyday Windows account | Makes R1 to R3 harder. On one PC only partly effective | Not decided |
| 5. Copy the logs to another computer | Shows more afterwards. Prevents nothing | Planned before a pilot; not decided |
| Separated control: the protected system, its evidence and its stop in different hands ("option 7" of the options report) | Aims at R1 to R4. Untested | **PROPOSED, NOT APPROVED** |

You wrote: "Do not describe either mitigation as sufficient for D-056. Do not convert any of these limitations into accepted risks." **Nothing in this design stands in the place of mitigations 2 and 3.**

**7. What follows**
- **PO-R4-19 doesn't cover these risks.** It covers only the limits that SD7.5 names. One of those touches R4: someone who controls the computer can change the service record, the clock or PPG itself. The rest of R4 and all of R1 to R3 aren't named there.
- **PO-R4-05 doesn't cover them either.** It is about F-02 only.
- **D-104 doesn't settle them.** It closed `OI-125` and left open whether this PC was compromised. What that means for the risks is your decision alone (SD2.8). This section doesn't use it in either direction.
- **PO-R4-26, the approval of the design, wouldn't accept them.** They need a decision of their own.
- How development may go on while they are open (DP-2) is deferred by you, and the limited acceptance called P2 is **NOT APPROVED.** You asked me not to recommend or presume an acceptance, so there is none here.
- **The hidden-settings gap isn't one of the four** (SD7.15). R1 is about a change that is put back between two checks. A changed hidden setting can stay in place, and the check still can't see it. It is tracked by itself, and an answer to R1 to R4 doesn't settle it.

### SD7.14 Other databases on PPG's PostgreSQL installation: three UNRESOLVED security requirements

**State: all three are OPEN (unresolved). No mechanism is selected, designed or approved, and nobody has accepted the risk.** They are recorded on your instructions of 24 Dec 2026 (A9, part 7), after you didn't adopt DP-10. You confirmed the scope: the PostgreSQL installation that PPG uses. **On 25 Dec 2026 you wrote that you don't approve this section yet** (A9, part 8). *(New in the third issue.)*

**1. The requirements**

| | What is required | State |
|---|---|---|
| **Requirement 1: unexpected databases** | An unauthorized or unexpected database on this installation must be detected, whoever made it, a superuser included | **OPEN** |
| **Requirement 2: unauthorized database permissions** | It must be detected when a database grants access to accounts or roles that aren't on its approved access list | **OPEN** |
| **Requirement 3: unauthorized database connections** | It must be defined how unauthorized connection attempts, and unauthorized connections that succeed, are detected, recorded and reviewed | **OPEN** |

- **Each is tracked by itself:** here, in A0 (no. 10 to 12), in SD8.6 and in EV3 (no. 22 to 24). Settling one settles neither of the others.
- **Requirement 2 can't stand in for requirement 3.** Permissions show who may connect. They don't show who tried, or who did. Your words: "Do not assume that checking permissions alone detects actual connections."
- This document always writes the word "requirement", because R1 to R4 are the risks of SD7.13.

**2. What is undecided**

| Requirement | Open questions |
|---|---|
| **1** | Which databases are expected, and who approves that list? How is an approved test database told apart from another one? Its name isn't enough: a copy of `ppg` could be given such a name, and the connection rules let PPG's own account into databases with such names (ADR-001 §3.2c). What about a database that is made and dropped between two checks? |
| **2** | Which accounts and roles stand on the approved access list of each database, and who approves it? ADR-001 gives one for `ppg` (§3.2a) and for test databases (§14.1). I found none for the databases that PostgreSQL makes itself, such as `postgres`. Do ownership, memberships and the connection rules count as access too? |
| **3** | What makes a connection unauthorized: the account, the database, the time, the purpose? What is recorded, where, and for how long (`OI-011`)? Who reviews it, how often, and what must the review show? |
| **Each of them** | Is a finding a deviation under D-056, so that PPG stops, or is somebody told? How is it noticed when a superuser does it or hides it, and who controls that check? A superuser passes every permission check (documented). Does the answer also hold for a pilot? `SECURITY_GOVERNANCE.md` §10 asks for access review, monitoring and alerting before one. None is defined yet, and SD10 holds only proposals |

**3. What exists today.** VERIFIED on 24 Dec 2026 by reading, **not by a run. None of it meets a requirement:**

| Requirement | What today's tools do | What is missing |
|---|---|---|
| **1** | The test tool lists databases whose names begin with `ppg_test_`, when somebody runs it (`pg-test-db.ts` lines 101 and 158 to 162) | It doesn't show other names and raises no alarm. There is no list of expected databases |
| **2** | `verify` compares the owner and access list of `ppg`, when somebody runs it (`checks.sql` lines 98 to 114). The test tool checks a test database once, right after making it (`pg-test-db.ts` line 111) | Nothing looks at the other databases, or at a test database later. PostgreSQL gives every account the right to connect to a new database until somebody takes it away (documented) |
| **3** | The connection rules say who may connect from where, and `verify` compares them with the approved list (`checks.sql` lines 27 to 36 and 267 to 274). The setup makes PostgreSQL write connections into the server's log (`01_cluster.sql` lines 55 and 56) | **A log is a record, not a detection.** Nothing compares it with what is authorized, and no review for unauthorized connections is decided. A superuser can switch it off (documented) |

**4. What this section doesn't do**
- **It selects no mechanism.** Reading the server's log automatically is mitigation 3, and it stays NOT APPROVED. The review by hand of SD7.13, part 5, is only PROPOSED.
- **It accepts nothing.** Your temporary exception (PO-R4-19) doesn't cover these requirements, because SD7.5 doesn't name them as limits.
- **It changes no decision.** D-056, D-073, D-089, F-02 and every other decision stay as they are. Nothing is entered in `DECISION_LOG.md`, `OPEN_ISSUES.md` or another authoritative record yet.
- **It replaces none of the risks R1 to R4** (SD7.13). They touch: a superuser can hide an unexpected database (R2), or connect and only read (R3). Each stays OPEN by itself.
- **The hidden-settings gap is separate too** (SD7.15). It touches requirement 3: which file holds the connection rules and where the log is written are settings that `ppg_app` can't read.

**5. What follows**
- **Each of the three blocks B6's start and its acceptance.** You confirmed this on 24 Dec 2026. B6 isn't authorized and stays BLOCKED.
- **DP-10 stays PROPOSED, NOT APPROVED** (SD7.12). It wouldn't meet any of the three: it leaves out every other database, and it says nothing about connections.
- **Test 7c stays a FAIL, and the false alarm stays OPEN.** A later proposal has to do both: notice an unexpected database, and raise no false alarm for an approved test database.
- **No test exists for any of the three.** One can be written only when you have decided how the requirement is met.

### SD7.15 PostgreSQL settings that `ppg_app` can't read: an UNRESOLVED security gap

**State: OPEN (unresolved). B6 start: BLOCKED. B6 acceptance: BLOCKED** (your decision of 25 Dec 2026, A9, part 9). **Nobody has accepted the gap. No solution is selected, designed or approved, and no additional privileges are approved.** It is recorded on your instructions of 25 Dec 2026 (A9, part 8). **It is a gap of its own,** not a part of the risks R1 to R4 (SD7.13) or of the three requirements of SD7.14. This document calls it **the hidden-settings gap.** **The wording of this section waits for your review.** *(New in the third issue.)*

**1. The gap**
- ADR-001 §8.4 lets the drift check run as `ppg_app`.
- PostgreSQL 18.7 hides 24 of its settings from an ordinary account, and `ppg_app` is one.
- **So the planned check can't see that one of them was changed. Nothing else in this design shows it reliably either** (part 5).
- Until 25 Dec 2026 this document assumed that `ppg_app` can read everything the check has to compare. **For these 24 settings that assumption is wrong,** by PostgreSQL's source code.

**2. The 24 settings.** The names come from PostgreSQL 18.7's source code (part 3). The groups and the last column are my own reading:

| Group | Settings | Why a change could matter |
|---|---|---|
| Extra program code that the server loads (5) | `shared_preload_libraries`, `session_preload_libraries`, `output_plugin_libraries`, `oauth_validator_libraries`, `jit_provider` | Somebody else's code could run inside the database server |
| Where the server looks for such code (2) | `dynamic_library_path`, `extension_control_path` | The same, by another way |
| Which files count (5) | `config_file`, `hba_file`, `ident_file`, `data_directory`, `external_pid_file` | `hba_file` names the file with the connection rules. Another file means other rules |
| Where the server's log goes (2) | `log_directory`, `log_filename` | The log is evidence in every recovery (SD7.4). It could be written somewhere else |
| Local connections (1) | `unix_socket_directories` | PPG's setup leaves it empty (`pg-dev.ts` line 159). A value would open another way to connect |
| Encryption and keys (8) | `ssl_ciphers`, `ssl_tls13_ciphers`, `ssl_groups`, `ssl_dh_params_file`, `ssl_min_protocol_version`, `ssl_max_protocol_version`, `ssl_passphrase_command`, `krb_server_keyfile` | Weaker encryption could be allowed. `ssl_passphrase_command` names a command that the server runs |
| Copying from another server (1) | `primary_conninfo` | It says which server a standby copy follows |

By the same source, 16 of the 24 can be changed while the server runs. The other eight count only from the next start of the server: `shared_preload_libraries`, `jit_provider`, `unix_socket_directories` and the five of "Which files count".

**3. The evidence, and what wasn't tested**

| What | Where it stands | How sure |
|---|---|---|
| These 24 settings carry the mark `GUC_SUPERUSER_ONLY`, and no other setting in that file does | PostgreSQL's source, [`guc_tables.c` of 18.7](https://raw.githubusercontent.com/postgres/postgres/REL_18_7/src/backend/utils/misc/guc_tables.c) | **Source code,** the whole file read word for word on 25 Dec 2026 with a web reading tool. **Not tested on our server** |
| A setting with that mark is shown only to an account with the rights of the role `pg_read_all_settings` | [`guc_funcs.c` of 18.7](https://raw.githubusercontent.com/postgres/postgres/REL_18_7/src/backend/utils/misc/guc_funcs.c) | The same. **Not tested on our server** |
| What such an account gets when it asks (part 4) | `guc_funcs.c`, and the two functions in [`guc.c` of 18.7](https://raw.githubusercontent.com/postgres/postgres/REL_18_7/src/backend/utils/misc/guc.c) that look up one setting | The same. **Not tested on our server** |
| `ppg_app` is no member of `pg_read_all_settings` | PPG's setup files. `01_cluster.sql` makes `ppg_app` without any membership (line 26). Its only grant of such a role goes to `ppg_backup`, and it is `pg_read_all_data` (line 32). `verify` accepts that one membership and no other (`checks.sql` lines 67 to 72). No file in `app/db/`, `app/scripts/` or `app/src/` names `pg_read_all_settings` | **VERIFIED by reading the files.** The server itself wasn't asked |

**Not tested:** no PostgreSQL server was started, and nobody has asked for these settings as `ppg_app`. So this section says what PostgreSQL 18.7 is written to do, and what PPG's files set up. It doesn't show how PPG's own server answers. PPG's setup uses 18.7 (`pg-dev.ts` line 36); another version may hide other settings. Settings that an extension brings along aren't in the count. **Nobody independent has checked any of this.**

**4. What `ppg_app` would get, and why the difference matters**

| How the check asks | What PostgreSQL answers, by its source | What would follow in PPG |
|---|---|---|
| For one hidden setting by its name (`SHOW`, `current_setting`) | **An error:** "permission denied to examine", and the name | By SD7.3 a missing right counts as a difference. PPG would stop, and it could never serve, although nothing was changed |
| For the list of all settings (`pg_settings`, `SHOW ALL`) | The hidden ones are **left out, without an error or a note** | **The check could pass although one of them was changed,** and nobody would be told that it hadn't looked |

B6's check isn't written, so nobody has decided how it asks. **This document chooses neither.**

**More that an ordinary account can't read, or that isn't clear:**
- **The server's settings files** (`pg_file_settings`). By default only a superuser can read that view ([documentation](https://www.postgresql.org/docs/18/view-pg-file-settings.html)). `verify` takes the server-wide values of its nine settings from there (`checks.sql` lines 277 to 285). None of the nine is among the 24. But `ppg_app` would see only the value that holds in its own connection, and a setting of its account can cover the server-wide one.
- **The connection rules** (`pg_hba_file_rules`) and **the stored passwords.** ADR-001 §8.4 leaves the rules to the superuser's checks. The passwords are in SD7.13, part 2.
- **The list of settings made for accounts and databases** (`pg_db_role_setting`). Whether `ppg_app` can read it isn't confirmed. It stays an ASSUMPTION (SD7.12, EV12).
- SD7.8 (H1, point 5) asks the drift check to watch three settings. None of them is among the 24.

**5. What would show a change today: nothing reliably**

| What exists or is planned | Why it isn't enough |
|---|---|
| B6's drift check | It isn't built. As `ppg_app` it can't read the 24 settings |
| The number of the last structure change (SD7.2) | It doesn't change when a setting of the server is changed |
| `verify`, as superuser | It could read them, but it runs only when somebody runs it. It looks at two of the 24, `shared_preload_libraries` and `session_preload_libraries`, and only for the word `auto_explain` (`checks.sql` lines 287 to 290). **Any other library there would pass** |
| The server's log, reviewed by hand | Only PROPOSED, and it can miss changes (SD7.13, part 5). Where the log goes is itself one of the hidden settings |
| Mitigations 2 and 3 (SD7.13) | **NOT APPROVED,** so nothing may rest on them |

**Who can make such a change:** a superuser, an account to which a superuser gave that right, or whoever can change the server's files. As with other databases (your reason in A9, part 7), I don't take that as an answer to the concern.

**6. Why it is tracked by itself**

| Beside | What is different |
|---|---|
| **R1** | R1 is a change that is put back before PPG looks again. **A changed hidden setting can stay in place, and every later check would still miss it** |
| **R2** | There somebody switches a safeguard off or falsifies its answer. Here PostgreSQL itself doesn't show the value, and nobody has to falsify anything |
| **R3** | There nothing is changed. Here something is |
| **R4** | There the computer's administrator changes files, logs or programs. Such a change can lead to this gap, but a superuser can cause it without touching a file by hand |
| **The requirements of SD7.14** | They are about other databases, rights and connections. `hba_file`, `ident_file` and the two log settings touch requirement 3. Meeting it wouldn't close this gap |

**Settling one of them settles none of the others.** It is listed by itself here, in A0 (no. 13), in SD8.6 and in EV3 (no. 25).

**7. What is undecided**
- How a change to one of the 24 settings is noticed, recorded and reviewed.
- Which of the 24 must be watched, and which values are approved. No approved list of server settings exists yet (SD7.12, part 4).
- What PPG does when its check can't read a value it needs, and how it says so.
- Whether the answer also holds for a pilot.

**8. What this section doesn't do, and what follows**
- **It selects no solution.** It gives `ppg_app` no further right, and it doesn't recommend one.
- **It changes no decision and no other document.** ADR-001 stays as it is. Its §8.4 names only "Effective settings readable by `ppg_app`", and calls it "to be confirmed" whether `ppg_app` can read the catalogs. So the 24 settings aren't on ADR-001's list, **and T22.1, which tests that list, wouldn't show the gap.** No test for it exists.
- **It accepts nothing.** Your temporary exception (PO-R4-19) doesn't cover it, because SD7.5 doesn't name it as a limit.
- **It blocks B6's start and its acceptance.** Your words of 25 Dec 2026: "The hidden-settings gap blocks both B6 start and B6 acceptance" (A9, part 9). B6 isn't authorized and stays BLOCKED.
- **DP-10 stays PROPOSED, NOT APPROVED, and test 7c stays a FAIL.** Neither would be changed by an answer here.

## SD8. What build step B6 would build, and the tests

### SD8.1 Setup change (superuser, your approval)

- `app/db/install/`:
  - `01_cluster.sql`: the account `ppg_login`, its `CONNECT` right and its defaults.
  - `02_ppg.sql`: `USAGE` on `ppg_api` for `ppg_login`; `USAGE` on `ppg_privileged` and `SELECT (id)` on `ddl_log` for `ppg_app`.
  - `window_open.sql`, `window_close.sql`: the `create_user` right.
  - `checks.sql`, `checks_schema.sql`: the new account, rights, functions, table and policy. Today's check `T1.no_passwords` expects that no PPG account has a password; B6 must set two.
- `app/scripts/`:
  - `pg-dev.ts`: the connection rules (14 become 16, also in `status`), the two passwords and `approve-state` with its two kinds of approval, the recovery types A to E and the check of your approval record (SD7.4), the end of all sessions with its passage in the server's log (SD7.10), and the refusal after the end of the exception (SD7.11).
  - `pg-cluster.ts`, `pg-lifecycle.ts`: their own lists of accounts. All scripts, with what each needs, are in SD8.8.
- The setup scripts run only once per instance. So the existing development instance needs a small separate change with the same content, as for D-103. It holds no data.

### SD8.2 Migration `0006` (your approval of its SHA-256)

**It isn't written yet.** Its contents, in this order, in one transaction:

1. As `ppg_owner`: the table of SD4.4 with its checks, row-level security, guards, policy, insert right and its row in `table_classification`.
2. As `ppg_owner`: lend `CREATE` on `ppg_audit`, and `USAGE` and `CREATE` on `ppg_api` and `ppg_admin`, to the function owners that need them (§7.3).
3. As `ppg_audit_writer`: **replace `write_event` first,** then create `write_failure`.
4. As `ppg_provisioner`: replace `remove_unit_assignment` and create its fallback.
5. As `ppg_security`: the ten functions of SD1 that it owns.
6. Each owner revokes `PUBLIC` and grants exactly the "callable by" column of SD1. `create_user` is granted to nobody.
7. As `ppg_owner`: take back what step 2 lent.

Replacing a function keeps its owner and its grants ([`CREATE FUNCTION`](https://www.postgresql.org/docs/18/sql-createfunction.html)). `0001` to `0005` stay unchanged.

**Conditions before it is used:**
- **It stays one migration** (PO-R4-07) and includes the removal as decided in PO-R4-06. **Its content is still a draft:** PO-R4-08, PO-R4-10 and PO-R4-11 are decided, but the design itself (PO-R4-26) isn't approved.
- `ppg_login` must exist first (SD8.1).
- **Its complete SQL, its rollback behaviour, its privileges and its tests get a separate review,** and you approve its exact SHA-256 **before it is applied** (PO-R4-07). That holds for the development instance too.
- If it fails, everything is undone, because it is one transaction. The development instance holds no data, so a wrong result can be rebuilt from the approved files.

**What the separate review must look at (PO-R4-07):**

| Point | What must be shown |
|---|---|
| **The complete SQL** | Every statement, compared with SD1, SD3.2, SD4 and SD6. Nothing that isn't described here |
| **All or nothing** | The whole file runs in one transaction, with the registry row (`pg-dev.ts` line 317). Nothing in it ends the transaction or can't run inside one. Within PPG: event and end of the session together, event and removal together, failure row and end together |
| **Rollback** | **Before it is saved:** an error at any point undoes everything, also the replaced functions, the lent rights and the registry row. Shown by forcing an error at each step on a disposable instance, and comparing the fingerprint before and after. **After it is saved:** there is no way back by itself. A fault is corrected by a new, approved migration, or in development by building a new instance from the approved files |
| **Privileges** | Every `GRANT` and `REVOKE` against SD1. What step 2 lends is gone afterwards. `PUBLIC` has nothing. `create_user` is granted to nobody |
| **Audit** | No function has a handler around an audit or log write. T16.1 to T16.3 and T35.1 to T35.4 |
| **The tests** | T14, T16, T17, T22.23 to T22.28, T22.30, T22.32 and T35 on a disposable instance, before you are asked for the SHA-256 |

**Why it isn't split:** the new `write_event` and the new `remove_unit_assignment` belong together. With only the first, the old handler of `0004` would catch the new refusal, and a removal could stand without an event and without a name. Revision 4 described a safe split; since PO-R4-07 it isn't needed.

### SD8.3 Application files

| File | Change |
|---|---|
| `app/src/db.ts` | Two pools, `withTenant` and `withAnonymous`, the unclear save (SD3.1 rule 5) |
| `app/src/app.ts` | Sign-in, the logout steps 0 to 3, reading the body first, error answers and logging; the logout's own text while PPG is stopped (SD4.3) |
| `app/src/auth.ts` | Asynchronous `scrypt`; the session functions move into the database |
| `app/src/store.ts`, `app/src/tenancy.ts` | Calls to the database functions instead of direct SQL |
| `app/src/failure-record.ts` | The new fields, the four new event names, the line without a person, the count for 10 minutes and at an orderly end, and the line before step 3 (SD4.5). Today it accepts one event name only and demands a person |
| `app/src/config.ts`, `app/src/server.ts` | Settings for two connections and the service record; the start order and the orderly end (SD7.1); **the safeguards of SD2.8:** only a development or disposable database, only `127.0.0.1` |
| `app/src/errors.ts`, `app/src/validation.ts` | `PPG01`, `PPG02`, `service_stopped`; the form of every ID |
| A new file in `app/src/` | The drift check (what it compares isn't settled: SD7.12, SD7.14; 24 settings of the server it can't read as `ppg_app`: SD7.15); the service record with its check at each start, the start time of Windows included (SD7.1); **the session check after a recovery (SD7.10); the end of the exception, with its date and the mark for B9 in the code, not in a setting (SD7.11)** |
| `app/public/app.js` | **New in revision 5:** shows the server's own text for `service_stopped` at a logout (line 238), because PO-R4-04 asks PPG to say that the logout wasn't performed |
| `app/scripts/seed-dev.ts` | Creates users through `create_user` in a window |
| `app/README.md` | Settings, limits and operating rules |

**The last two rows belong to B8 in the build plan** (line 668). They are in this list because the change reaches them; the list doesn't move them to B6.

**The rest of `app/public/` isn't affected.** The browser already shows the server's own text for `logout_audit_failed`, and a "did not confirm" text for every other error (`app/public/app.js` lines 236 to 240). Revision 4 said that nothing there changes. With PO-R4-04 one line does.

### SD8.4 Tests and acceptance criteria

**B6 is accepted only if every row below that belongs to it passes, and only after B7 has moved the existing Feature 01 tests and they have passed too** (PO-R4-14, SD8.6). Until then B6 is "built, not accepted". **A test that didn't run or was skipped is never counted as passed. One that shows a known limit isn't either:** it must have run, be listed by itself, and rest on a decision of yours that accepts that limit (SD8.6). Tests that stop the database or sign in as `ppg_migrator` belong to Tier C, on a disposable instance (ADR-001 §14.1). The numbers after the dot are new and belong to this document. ADR-001's own parts of T14, T16, T17, T22 and T35 stay required, **except one sentence of T35** (its note R13-01): there the first function itself saves the removal and reports the failed audit write. T35.1 replaces it, because that handler goes (SD4.6, SD9).

| Test | What it must show |
|---|---|
| **T14.L1 to T14.L16** | One test per row of SD4.3, listed below |
| **T16.1** | A failed audit write at sign-in leaves no session |
| **T16.2** (SD3.2) | **A logout saved in the middle of another request's function: the action is undone, and no event without a person exists.** For each function that changes something, and for adding an FCP. The same when the role disappears (`PPG02`) |
| **T16.3** (SD3.2) | `auth.login.failed` and `user.created` are refused from a wrong account, and refused when a person is signed in |
| **T17.1** | Sign-in, both failures and user creation as in SD2 and SD5. An existing user stays unchanged. A raw password is refused as a hash. A 1-millisecond session can be created and then ends |
| **T17.2** | **`ppg_app` is refused all six functions of `ppg_login`, `sessions_exist` included. `ppg_login` is refused every table and every other function.** Its rights are compared with SD2.4 as a whole: one right more or less fails (PO-R4-08). It starts with the three time limits of D-103, and a statement of 6 seconds is ended (PO-R4-09) |
| **T17.3** (SD2.7) | The clean-up removes expired rows of several people and no valid one; two at once don't disturb each other; when it fails, the sign-in stands; a request whose session just expired leaves no event without a person. **More in revision 4:** a session that ends exactly at the limit, one millisecond before and after it; 20 sign-ins at once, each followed by a clean-up, and all 20 sessions are valid; a logout of a session that the clean-up removes at that moment ends in `204` or `401`, never in an error and never with an event without a person; more than 1,000 expired rows need several calls; the database's clock decides, also when the application's is an hour wrong |
| **T17.4** (SD2.8, new) | PPG doesn't start on a database without the development or disposable mark, and not on another address than `127.0.0.1`. `create_user` refuses an email that isn't at `@example.test`, also if the name only contains that text, or has a space after it. **New in revision 5:** the two passwords lie in two files, and no other ordinary Windows account has a right to read either (safeguard 5, which had no test) |
| **T22.1 to T22.20, T22.23 to T22.30, T22.32** | The drift stop, the recovery and the end of the exception, listed below. T22.21 and T22.22 (SD7.9, point 9) belong to the pilot, not to B6. **T22.31 (test databases) isn't written, because you didn't adopt DP-10.** The false alarm stays OPEN, and B6 can't be accepted (SD7.12). **No test exists for the three requirements of SD7.14 or for the hidden-settings gap (SD7.15) either** |
| **T35.1** (SD4.6, case 1) | With the audit write failing, and with it timing out: after the second call the assignment is gone, and exactly one failure row names the administrator, the person, the FCP and the role |
| **T35.2** (SD4.6, case 2; **decided,** PO-R4-06) | Both writes fail: the assignment is still there, the person still has access, and no row or event exists. Then the fault is removed, and the same call works: removal and event together. **And:** the second call's answer is cut when it is saved: the result is "couldn't confirm", never "still has access" |
| **T35.3** | With a 1-millisecond time limit set on purpose by an injected command as `ppg_app`: no removal exists without an event or a failure row |
| **T35.4** | The second call after a removal that was saved answers `gone` and adds nothing. A caller without the role is refused, as in the first call |
| T1, T3a, T3b, T12, T13, T2, T4 | Updated lists of accounts, connection rules, rights, functions and policies. `ppg_app` reads only the numbers of `ddl_log` |
| T18, T26 (b) | No password, token, hash or typed text in the server log, including after a malformed ID |
| T20 | The token setting is empty after each transaction, on both pools |
| T26 (d) | Other requests keep answering while many sign-ins are hashed |
| T28 | Between windows, `ppg_migrator` has no right on `create_user` |
| T11 (b), (d), (h); T15; T19b; T21 (e), (j); T24; T26 (a), (c), (e); T27 (d); T5 | Missing from this list until the second round. What each needs is in SD8.5 |
| T23 | Feature 01's tests pass with unchanged answers to the user, except the named cases below and in SD8.5. **They run in B7, and B6 isn't accepted before they have passed** (PO-R4-14). ADR-001's T23 says 108 tests; today there are 377, the base you confirmed (A9), less the exclusions named in SD8.5 |
| **T23.1** (SD8.7, PO-R5-02) | **Each of the 109 groups has its own fresh database.** Two groups that use the same emails, Organization names and FCP codes both pass, in either order. Each finds exactly its declared starting state (S1 to S6) and no other row. A group whose database differs from it fails before its first case |
| **T23.2** (SD8.7) | **The runner refuses** a database that was already used, one with another run's mark, one that isn't named `ppg_test_…`, and `ppg` itself; a second database for the same group; a second run at the same time. Each refusal comes before the first statement of a test |
| **T23.3** (SD8.7) | **Nothing that didn't run counts as passed.** A group without a database, a group that isn't on the list or is missing from the run, a skipped case, a case marked as "to do", a file that is missing from the list, and a failed export each make the whole result "not passed". The numbers equal the inventory: 109 groups, and 377 cases less the SQLite-only ones named in SD8.5 |
| **T23.4** (SD8.7) | **No expectation was weakened.** Every changed expectation is listed with its old and new text. One that SD8.4 or SD8.5 doesn't name fails the acceptance, until you have approved it by itself |

**T14: the logout rows.** The expected session, records, file line and answer are those of the same row in SD4.3. "Cut" means: a small relay between PPG and the database drops the server's answer.

| Test | How it is forced | Also checked |
|---|---|---|
| T14.L1 | An ordinary logout | One event, no line |
| T14.L2 | (a) Two logouts at once, many times. (b) A session that has expired. (c) `current_user_profile()`, `logout()` and `revoke_session()` are called with another isolation level, and these three and `end_session()` without a token | (a) Exactly one event for two logouts. (b) No event. **(c) An ordinary error, never "no session":** the step counts as failed |
| T14.L3 | (a) A rule refuses the event. (b) `audit_events` is locked, so step 1 times out. (c) The connection is cut before the save | The row and the line carry the same ID |
| T14.L4 | As L3, and the failure table refuses or is locked as well | **The session still ends (F-01).** Both causes are in the line |
| T14.L5 | Step 1 fails, and a second logout ends the session (a) before step 2, (b) after step 2 failed as well | The second cause: (a) `already_ended`, (b) why step 2 failed. Two logouts at once whose step 1 fails leave two lines and one row |
| T14.L6 | PPG asks to save step 1, and that request is cut before it reaches the database | The line never says `unknown` |
| T14.L7 | Step 1 is saved, and its answer is cut. Then step 2 (a) finds no session, (b) fails | The answer says "could not confirm" |
| T14.L8 | Step 2 is saved, and its answer is cut; with step 1 failed, and with step 1 unclear | In both, the event is `missing` and the answer says "could not be saved" |
| T14.L9 | PPG asks to save step 2, and that request is cut before it reaches the database | Row `none` |
| T14.L10a | (a) The database is stopped after step 1 failed. (b) The session's row is locked, so every step times out. (c) A rule refuses every `DELETE` of a session | The line names the person and says `not_ended`. The answer never says "signed out". **The session is still valid afterwards** |
| T14.L10b | (a) The answer to step 3 is cut. (b) Step 1 is saved, its answer is cut, and the database is stopped. (c) As (b), but the request to save is cut before it reaches the database | The line says `unknown` in all three. Afterwards the test shows that the session had ended in (a) and (b), and is still valid in (c). **PPG gives the same answer in all three, because it can't know** |
| T14.L11 | (a) The database is stopped before the logout. (b) All connections are in use. (c) The connection is cut twice during step 0. (d) 100 requests with made-up tokens. (e) Still within 10 minutes of the first line, one more real person's logout fails. (f) Another one fails after the 10 minutes. (g) PPG ends in an orderly way within the 10 minutes. (h) It is killed instead | **No line names anybody.** (a) to (e) leave one line at once and, after 10 minutes, one line with the exact number and the causes. (f) starts anew. (g) writes the number. **(h) loses the number: recorded as a known limit, N2 of SD4.7.** Both lines hold nothing from a request. **In (a) to (c), (e) and (f) the session is still valid afterwards, and the browser says that the server didn't confirm, never "Signed out."** |
| T14.L12a | The drift check has stopped PPG before the logout arrives, twice | One line with the cause `service_stopped`, without a person, and then a count. **The database isn't asked.** The answer and the browser say that the logout **wasn't carried out,** never "Signed out." Until the recovery the session's row is still there. **After the approved recovery it is gone, in every route, and the old token gets `401`** (PO-R4-04, T22.23) |
| T14.L12b | The stop comes (a) during step 0, (b) between steps 1 and 2, (c) after PPG asked to save step 1 | (a) as L11, (b) as L10a, (c) as L10b |
| T14.L13 | The file can't be written, for L3, L4, L10a, L10b and L11; also only for the line before step 3 | The answer is the same as with the file. A `SECURITY` warning. **After L4 neither place holds a record.** After L11 the next failure tries again. **Step 3 runs although its first line couldn't be written** |
| T14.L14a | PPG is killed (a) after step 1 failed and before step 2, (b) after the line before step 3 and before step 3 | The session is still valid. (a) Nothing is recorded. (b) The attempt line, without a result. The browser doesn't say that the server confirmed it. The next start refuses (T22.4) |
| T14.L14b | PPG is killed after the save and before the line and the answer: (a) step 1, (b) step 2, (c) step 3 | The session has ended. (a) An event. (b) A row without a line. **(c) The attempt line, without a result** |
| T14.L15 | The same token again after L3, L4, L8 and L14b | `401`. No new line, row or event |
| T14.L16 | The same token again after L10a, L10b (a) and (c), L11 and L12a, once the database answers | `204` with one event where the session was still valid, `401` where it had ended. **After L12a: always `401`,** because the recovery ended all sessions. The first line is unchanged |

**T22: the drift stop.** "Refuses" means: every request gets `503 service_stopped`, and nothing is read or changed for a user.

| Test | What is done | What must happen |
|---|---|---|
| T22.1 | Each difference in ADR-001's list; also any right gained by `ppg_login`. **Of the server's settings, that list names only those that `ppg_app` can read.** So a change to one of the 24 hidden settings isn't tested here (SD7.15) | PPG stops and writes `stopped`. It refuses after a restart too. **A pass says nothing about the hidden settings** |
| T22.2 | A difference, while the `stopped` line **can't be written** (full disk, write error) | PPG stays stopped. The last line is `started` or is cut. **After a restart it refuses** |
| T22.3 | PPG is killed while it is stopped, with and without a saved `stopped` line | The next start refuses |
| T22.4 | PPG is killed while it serves, without any difference | The next start refuses and adds one `no_orderly_end` line |
| T22.5 | **Automatic restart:** a script starts PPG again ten times after T22.2, T22.3, T22.4 and T22.16 (a) | It never serves. The ten starts together add at most one line in each case, and never an `approved` line |
| T22.6 | **Real starts of Windows,** by hand, at a time you agree to: (a) a restart while PPG serves, (b) while it is stopped as in T22.2, (c) after an orderly end, (d) "Shut down" and switching on again after an orderly end, (e) the same after hibernation, (f) the clock is corrected by hand, without a start | (a) to (c): it refuses until you approve (PO-R4-18). (d) to (f): the result is recorded, also what each source of SD7.1 says. **I expect that Windows reports no new start in (d) and (e), so PPG would serve there without a new approval: a limit, not a pass.** No source is chosen before this test, **and until its result is on record nobody may call the detection reliable** (PO-R4-18). **It proves nothing about a power cut or a forced switch-off.** Those aren't tried on this PC, because they could damage other data on it |
| T22.7 | **The difference is repaired,** then PPG is started without an approval | Refuses, although all checks pass |
| T22.8 | **A covered change is made and undone:** between two checks; while PPG is off after an orderly end; and before a restart | Refuses: the number differs |
| T22.9 | A change that the number doesn't show: an account, a membership, a setting of an account or of the server that `ppg_app` can read, or a change-log trigger. (The hidden settings are a gap of their own: SD7.15.) **(a)** PPG notices it, the `stopped` line can't be written, the change is undone, PPG restarts. **(b)** It is made and undone between two checks | **(a) Refuses. (b) PPG doesn't notice it.** (b) is never a pass, **and nobody has accepted this limit: it is OPEN and blocks B6's acceptance (SD7.13)** |
| T22.10 | The `started` line can't be written, and the disk reports the error | PPG never serves |
| T22.11 | The record is (a) missing, (b) empty, (c) cut inside its last line, (d) changed in a middle line and in the last line, with the old fingerprints left in place, (e) locked or unreadable; each before a start and while PPG runs | Refuses or stops. PPG adds nothing to a damaged file and creates no new one |
| T22.12 | An orderly end: without a difference; after a stop; with a foreign last line | Only the first writes `closed`, and only then the next start serves |
| T22.13 | The database can't be reached, at start and while PPG runs | `503`, no `stopped` line. PPG serves again only after a full check |
| T22.14 | **The accepted risk of PO-R4-10:** a `GRANT` without effect (a) by `ppg_app`, (b) by `ppg_login`, (c) by the superuser, (d) by `ppg_app`, rolled back; (e) as (a), and again right after the recovery | (a) to (c): PPG stops, whoever did it, and `ddl_log` names the account. (d): the result is recorded, because a rolled-back command can use up a number without leaving a row. **(e): it stops a second time, a second approval is needed, and everyone who had signed in again is signed out again.** (e) shows the size of the risk. It isn't a protection |
| T22.15 | `approve-state` while PPG runs, with a failing check, without a reference, as a window approval after a stop or after a new start of Windows, as a recovery with the fingerprint of another stop, and on a full disk | It adds no `approved` line. With everything in order it adds one, and the next start serves |
| T22.16 | **A lost `started` line, imitated:** after a stop that PPG noticed and whose change was undone, the test removes the lines back to the last `closed` or `approved` line. The chain is whole. (a) With a newer start time of Windows, (b) without | (a) Refuses, with `windows_restarted`. **(b) PPG serves without the approval.** (b) is recorded as a known limit of SD7.5, not as a pass |
| T22.17 | **An older copy is put back,** ending with `closed`: (a) from before a structure change, (b) with a new start of Windows since, (c) with neither, (d) while PPG runs | (a) Refuses: the number differs. (b) Refuses. **(c) PPG serves: a known limit.** The test shows that the printed fingerprint differs from the noted one. (d) PPG stops |
| T22.18 | **Approvals that don't fit are written into the record by the test,** past `approve-state`: a window approval after `started`, after `stopped` and after a new start of Windows; a recovery approval with another fingerprint; one that was already used | PPG's own start refuses each of them |
| T22.19 | The last line lies in the future; the clock was set back after it | Refuses |
| T22.20 | **A whole recovery:** a stop, ten restarts, a recovery approval, a start, a crash, another start | Refuses until the approval; then serves once, **and no session from before the stop works;** after the crash it refuses again, **and the second recovery ends all sessions again** (PO-R5-01). The first approval isn't accepted a second time |
| T22.21 | **Before the pilot, on the pilot host. Not part of B6:** (a) the power is cut many times while lines are written, on PPG's computer and on the witness; (b) each row of parts 3 and 4 of SD7.6, every case of an unconfirmed `started` included, and a recovery and a new registration (part 5). **(b) can be written only when the protocol is decided** | (a) No confirmed line is missing, in the files, in the database and at the witness. Also recorded: whether Windows reported a new start each time. (b) What that row says. An old message, an old answer and an old registration are refused. **PPG never serves on an unconfirmed `started`.** The same line sent ten times leaves one entry at the witness, and ten restarts after a crash write no second `started` |
| T22.23 | **The end of all sessions (SD7.10):** three people with five sessions, one expired, and one whose logout was refused during the stop. Then a recovery by route A, and again by routes B, C and D. **Route D three times: after a crash, after a reported new start of Windows, and with a missing or damaged record** (PO-R5-01). Between them these cover the recovery types A to D; type E is a recovery that must be repeated because a session was left (SD7.4) | Before the approval the rows are still there. Afterwards none is, in every route. Each of the five old tokens gets `401`. New sign-ins work. The `approved` line holds the right number |
| T22.24 | Ending them fails: (a) a rule refuses the deletion, (b) it runs into its time limit, (c) the connection is cut before the save, (d) the save happens and its answer is cut | No `approved` line in any of them. PPG refuses. (a) to (c): all rows are still there. (d): none is, and running the command again works with the number 0 |
| T22.25 | The sessions are ended, but the `approved` line can't be written (full disk) | PPG stays stopped. After space is made, the command works |
| T22.26 | **PPG's own check:** (a) a session is added after the approval and before the start, (b) an `approved` line is written by hand, with and without a number, while sessions exist, (c) the database is away at the first start, and PPG is then ended in an orderly way, (d) `sessions_exist` gives an error | (a), (b): PPG never serves, and adds `stopped` with `sessions_remain` or `approval_not_valid`. **(c): no `closed` line, and the next start refuses.** (d): doesn't serve |
| T22.27 | A connection of `ppg_login` with a sign-in that isn't saved yet is open while `approve-state` runs; the same for `ppg_app` | The command lists it and ends. Nothing is deleted. After the connection is gone it works |
| T22.28 | **What doesn't end sessions:** an ordinary restart after `closed`, a window approval, the database away for a while | The sessions still work, until they expire |
| T22.29 | **The end of the exception (SD7.11, PO-R4-19):** (a) one minute before 31 March 2027, 00:00 UTC; (b) a start one minute after it; (c) the end comes while PPG runs; (d) the mark "B9 is finished" is set, long before the date; (e) `approve-state` after the end; (f) every setting and environment variable that PPG reads is changed | (a) PPG serves, and its start message names the date. (b), (d): every request gets `503 service_stopped`, nothing is read, and no line is added. (c): it stops and writes `exception_ended`. (e): refused, no line, no session is deleted. **(f): none of them moves the end** |
| T22.30 | **Three records, one reference (SD7.10, PO-R4-11, PO-R4-15):** a recovery that works; then (a) without an approval record, (b) with a reference that was already used, (c) with a record that names another line, (d) with the superuser's statement log switched off, (e) the approval record is changed afterwards, (f) `sessions_exist` is asked after the deletion and after one new session | The service record, the approval and its result file, and the server's log name the same reference and the same number. **`audit_events` holds no row for it, and the result file says so.** (a) to (c): nothing is deleted. (d): no `approved` line; PPG stays stopped. (e): the SHA-256 in the service record no longer fits. (f): no, then yes |
| T22.31 | **Not written. It would test DP-10, which you didn't adopt on 24 Dec 2026 (SD7.12).** As planned: on a disposable instance, where `ppg` holds only made-up data and PPG serves `ppg`: (a) a test database is made and dropped ten times with the steps of the shared library, its marks included; (b) while one is being made, each kind of covered change is made in `ppg` or for the whole server, one at a time: an account, a membership, a setting of one account, of all accounts, of `ppg` and of the server, a right, a function, a change-log trigger; (c) my addition: the mark of a test database is set on `ppg` itself | (a) PPG goes on serving. (b) PPG stops every time. **As planned, (b) couldn't hold for the 24 settings of the server that `ppg_app` can't read** (SD7.15). (c) PPG stops. **None of this has ever run. The false alarm is OPEN, and B6 can't be accepted** |
| T22.32 | **Only the recovery types A to E end sessions (SD7.4, PO-R5-03).** `approve-state` is asked for a recovery: (a) without a type, or with one that isn't on the list; (b) as type A, although the service record holds no `stopped` line for a noticed difference; (c) as type B, C, D or E without the actual incident or without the reason, or with a type that doesn't fit the service record; (d) after an orderly end and an ordinary restart, after a planned window, after a time without the database, and after one person's failed logout | **Nothing is deleted and no `approved` line is written in any of them,** and the message names what is missing. For the types B to E, no record and no message names a drift stop. With the right type and a complete record, each of the five types works once |

**Not testable here:** whether this PC's disk loses a line it reported as saved. T22.16 and T22.17 imitate the result of a loss. They show what PPG does then, not how often it happens, and not that it can't happen. Nor is it testable here whether Windows reports a new start after **every** power cut. On this PC both stay stated limits. T22.21 tests them on the pilot host.

**Existing tests that change:**
- **Three tests get a new expected result for the failure file,** all in `app/test/logout-failure-record.test.ts`. ADR-001's T23 (b) provides for this: a test that depends on the failure record gets its new expectation once you have decided how that record works. Your answers to PO-R4-02 and PO-R4-03 are that decision for line 126. For lines 142 and 157 it would be your approval of this design. **Until then their old expectations stand, and nobody may change them to make the tests pass** (PO-R4-12):
  - **line 126, a busy database.** On PostgreSQL this means that no connection is free: one line without a person (L11), because it is the first failure of its 10 minutes. The answer stays `503 busy`.
  - **line 142, a failed change that couldn't be undone.** PostgreSQL has no such state: PPG closes a connection that is in doubt, and the server undoes the change. So the fault that this test forces leads to step 2, and **its answer changes** from `internal_error` to `logout_audit_failed` (L3): the session has really ended, with a row and a line. What the test protects, never saying "signed out" without proof, is shown by T14.L10a and T14.L10b.
  - **line 157, a session that couldn't be ended:** one line with session `not_ended` (L10a). The answer stays `internal_error`. The warning text says "still open" and would become "may still be open".
- **All 29 files in `app/test/`,** with each affected test, are in SD8.5.
- `app/scripts/pg-api-test.ts`: lines 492 to 510 expect `removed_audit_failed`, and line 586 lists the failure record as not run.
- `app/scripts/pg-window-test.ts`: the `create_user` right. `app/scripts/pg-access-test.ts`: accounts and rights. More scripts are in SD8.5.
- T17 runs `create_user` with `SET ROLE ppg_migrator` in the ordinary test tier. `session_user` would then be the test superuser, and the event would be refused (SD3.2). These cases need a real login or `SET SESSION AUTHORIZATION`.

### SD8.5 The existing tests, file by file

**How this was checked on 18 Dec 2026:** the folder `app/test/` was listed, all its files were read, and text searches were compared with the reading. No test was run. Counted in the source, loops included, the files hold **377 test cases.** That is also the number of the last recorded run (`OI-017_BUILD_PLAN_2026-12-16.md` line 622). On 24 Dec 2026 the code was still the same (SD8.7, point 8).

- **29 files: 27 test files and 2 helper files** (`helpers.ts`, `browser-page.ts`).
- **The count of 22 is right, for what it says:** 22 files use the SQLite connection directly, namely 21 test files and `helpers.ts`. "Directly" means that the file imports `node:sqlite`, calls `openDatabase`, or uses the test server's open connection.
- **But those 22 aren't exactly the files that need a PostgreSQL version.** In all, 24 files are affected:
  - **20 of the 22 need adapting.** The other two, `audit-schema-upgrade.test.ts` and `organization-name-upgrade.test.ts`, test only the upgrade of older SQLite files, so they get no PostgreSQL version.
  - **Two more need adapting:** `failure-record.test.ts` and `startup-safeguard.test.ts` hold no SQLite connection, yet they expect SQLite's error numbers, setting or file form. Earlier versions of this document left that out.
- **5 files need no change of their own:** `auth.test.ts`, `browser-navigation.test.ts`, `browser-page.ts`, `harness-interlocks.test.ts` and `temp-cleanup.test.ts`.

**The tables say what each file needs on PostgreSQL. It is done in B7** (SD8.6).

In the tables, a number is the line where a test begins. **"Superuser"** means: the test prepares or reads rows through a superuser connection to the test database, because `ppg_app` has no right to. Names such as `F01.audit.no_update` or `T13.create_organization` are existing checks in `pg-schema-test.ts`, `pg-access-test.ts` and `pg-api-test.ts`. They cover the database rule; the test through the application is still needed.

**The 22 files that use SQLite directly:**

| # | File (test cases) | Affected tests | On PostgreSQL |
|---|---|---|---|
| 1 | `helpers.ts` (none; every server test uses it) | `startTestServer` opens an in-memory database and adds four users | A test database instead, and the users through the superuser or `create_user`. One fresh database for each test group (SD8.7) |
| 2 | `admin-email-rules.test.ts` (19) | 63, 93, 106, 131, 140, 151 | Users and counts: superuser. 131 and 140: `T13.create_organization_refused`, and the membership trigger of `0003` line 131 |
| 3 | `audit-append-only.test.ts` (13) | All: 47 (nine cases), 63, 74, 85, 97 | Change and delete: `F01.audit.no_update`, `F01.audit.no_delete`, and `42501` for `ppg_app`. A chosen number: `F01.audit.no_chosen_id`. The `REPLACE` forms and 97: SQLite only |
| 4 | `audit-auth-events.test.ts` (22) | Nearly all read audit rows; 340, 353, 370, 384 and 401 also force a fault | Superuser. **Three expected records change** (below). 197 to 268: the functions of `0006`. 307: `42501` and `P0001`. 384: L3. 401: L10a |
| 5 | `audit-schema-upgrade.test.ts` (1) | 18 | SQLite only |
| 6 | `browser-fcp-details.test.ts` (7) | 59 deletes an FCP, 67 deletes memberships | Superuser |
| 7 | `browser-logout.test.ts` (5) | 44, 52, 72 (two cases), 87 | 44: L1. 52: L3. 72, the session can't be deleted: L10a. 72, no connection to the server: the request never reaches PPG. 87: L2. **A new case is needed:** `service_stopped` (L12a, SD4.3) |
| 8 | `country-approval.test.ts` (6) | 36, 94, 112, 133 | 94: `F01.organizations.country_approved`; its `REPLACE` forms are SQLite only. 112: SQLite only. 36 and 133: superuser; 133 must first drop the country rule in the test database |
| 9 | `database-lock.test.ts` (5) | All: 68, 76, 83, 105, 125 | 68 and 76: a short lock held by a second session. 83: a lock or no free connection gives `503 busy`; its logout is L11 if step 0 gets no answer, otherwise L10a. 105: two sessions write at once. 125: SQLite only |
| 10 | `fcp-code.test.ts` (71) | Row counts in most; 124 adds an older FCP; 169 (nine cases); 223, 237 | Superuser. 169: `F01.units.code_fixed` and the other fixed columns, `F01.units.code_required`, and the missing `DELETE` right. Its `REPLACE` form, 223 and 237: SQLite only |
| 11 | `fcp-name-correction.test.ts` (20) | Row comparisons in most; the setup adds a member (line 27); 133 forces a fault; 178 changes a row (line 186) | Superuser; `T33.correct_unit_name`; D-102 for the denials in 103 and 115. 133: a test rule refuses the event |
| 12 | `input-encoding.test.ts` (8) | Row counts in 46 (five cases), 59, 67 | Superuser |
| 13 | `logout-failure-record.test.ts` (9) | All | 52: L1. 58: L3, then L15. 75: L13. 95: a forced "disk full" error instead of a full file. 113: L3 or L6, depending on the fault. **126, 142 and 157 change** (SD8.4). 88: SQLite only |
| 14 | `malformed-address.test.ts` (15) | Audit count in 38 (twelve cases) | Superuser |
| 15 | `name-rules.test.ts` (22) | 96 | `F01.organizations.name_key_unique`; a missing name key is refused by the column itself (`0002` line 41) |
| 16 | `organization-country.test.ts` (37) | All but 53 start from an older SQLite file; direct statements in 288, 295, 300, 318 | An Organization without a country: superuser, with the trigger `organizations_fixed` switched off for a moment, as `pg-schema-test.ts` lines 220 to 222 do. 180 to 256: `T13.set_organization_country_and_format`. 300 and 318: `F01.organizations.*`. The upgrade in 170 and the `REPLACE` form in 300: SQLite only |
| 17 | `organization-name-upgrade.test.ts` (2) | 41, 70 | SQLite only |
| 18 | `organizations.test.ts` (10) | 103, 119, 135 | Superuser; `T13.create_organization` for the events |
| 19 | `record-replacement.test.ts` (17) | 83 (thirteen cases), 92, 108 (two cases), 132 | `REPLACE` and SQLite's row numbers don't exist in PostgreSQL. The rules behind them are the unique and fixed columns of `F01`. 132 stays, with a superuser for its older Organization |
| 20 | `seed-dev.test.ts` (4) | All: 44, 57, 81, 97 | The seed runs through `create_user` in a window. The rules of D-058 stay: existing users, passwords and sessions don't change |
| 21 | `tenant-isolation.test.ts` (21) | 96, 104, 116, 123, 128, 134, 141, 199, 216 | T7 to T10 for the database; superuser for reading audit rows. 128 tests the application's own check and stays |
| 22 | `validation-and-safety.test.ts` (18) | 90, 95 | 90: `F01.audit.no_update` and `F01.audit.no_delete`. 95: superuser |

**The other 7 files:**

| # | File (test cases) | On PostgreSQL |
|---|---|---|
| 23 | `auth.test.ts` (6) | No change of its own. It runs on PostgreSQL through `helpers.ts`, as two groups. 55 needs the 1-millisecond session of SD2.2 and a database of its own (SD8.7, G14) |
| 24 | `browser-navigation.test.ts` (8) | No change of its own; through `helpers.ts` |
| 25 | `browser-page.ts` (none; helper) | No change |
| 26 | **`failure-record.test.ts` (11)** | **Changes.** 27: the new fields. 40: groups of PostgreSQL codes instead of SQLite's numbers. 47: a line without a person is allowed for `logout_unidentified` only. The others stay, with old lines still valid |
| 27 | `harness-interlocks.test.ts` (8) | No change. Its test in line 96 allows only `pg-lifecycle.ts`, `pg-test-db.ts` and `pg-cluster.ts` to create or drop a database, so new test helpers must go through them |
| 28 | **`startup-safeguard.test.ts` (11)** | **Changes.** 34 (six cases): the connection settings instead of `PPG_DB_PATH`. 51 (three cases) stays, and the same is added for the service record. 65: "the failure record is the database itself" has no equivalent; "is another kind of file" stays. 78: needs a database and an approved service record |
| 29 | `temp-cleanup.test.ts` (1) | No change |

**Three expected audit records change, all in `audit-auth-events.test.ts`.** D-102 and §8.1 decided them, and `0005` already writes them so:
- 118, a malformed Organization address: the details are empty today, and then hold the operation and the reason.
- 134, an Organization that doesn't exist: the Organization column holds the unknown ID today, and is empty then. The target still holds it.
- 153, an FCP that isn't visible: the target holds the ID today, and is empty then. The details then hold the operation and the reason.

**The 30 whole test cases that are left out, by name.** You asked that each exclusion is named and justified here (reading 3, A9). VERIFIED on 24 Dec 2026 by reading them; the count is mine and must be confirmed by the runner:

| File | Line, and what the test says it shows | Cases | Reason |
|---|---|---|---|
| `audit-schema-upgrade` | 18: adds a column to an older audit table and keeps old rows unchanged | 1 | (a) |
| `organization-name-upgrade` | 41: keeps every name and then refuses one that differs only in letter case. 70: stops when two existing names clash | 2 | (a) |
| `fcp-code` | 223: opens an older database without changing a record. 237: doesn't open one in which two Organizations use one code | 2 | (a) |
| `fcp-code` | 169: only its case with `REPLACE` | 1 | (b) |
| `audit-append-only` | 97: protects a database from an earlier build as soon as it is opened | 1 | (a) |
| `audit-append-only` | 47: only its four cases with `REPLACE` | 4 | (b) |
| `country-approval` | 112: upgrades again and again without changing a record, and restores a removed rule | 1 | (a) |
| `record-replacement` | 83: refuses to replace a record (thirteen cases). 92: refuses the whole statement when one row would replace a record | 14 | (b) |
| `record-replacement` | 108: upgrades a database from an earlier build again and again (two cases) | 2 | (a) |
| `logout-failure-record` | 88: keeps the real cause when SQLite has already undone the transaction by itself | 1 | (c) |
| `database-lock` | 125: opens a database file while another program writes to it | 1 | (d) |
| | **Together** | **30** | |

- **(a)** It tests the upgrade of an older SQLite file. On PostgreSQL the structure comes only from approved migrations.
- **(b)** It tests SQLite's `REPLACE` command, which PostgreSQL doesn't have. The rules behind it are shown by the checks named in the tables above.
- **(c)** Only SQLite has a trigger that undoes the whole transaction by itself.
- **(d)** PPG doesn't open a database file any more. The start with a busy or missing database is T22.13.

**In four more tests only a part is left out; the test itself is required:** the `REPLACE` forms in `country-approval` 94 and `organization-country` 300, the upgrade in `organization-country` 170, and the way the fault is made in `logout-failure-record` 95.

**What stays SQLite-specific, and why** (the same tests, with the fuller reasons):

| Tests | Why PostgreSQL needs no equivalent |
|---|---|
| `audit-schema-upgrade` 18; `organization-name-upgrade` 41, 70; `fcp-code` 223, 237; `audit-append-only` 97; `country-approval` 112; `record-replacement` 108; the upgrade in `organization-country` 170 | They upgrade an older SQLite file when PPG opens it. On PostgreSQL the structure comes only from approved migrations, and the data from a controlled reseed (D-058) |
| Every `REPLACE` form in `audit-append-only`, `country-approval`, `fcp-code`, `organization-country` and `record-replacement` | The command doesn't exist there. Its nearest form, `INSERT … ON CONFLICT DO UPDATE`, needs an `UPDATE` right that `ppg_app` doesn't have, and the triggers refuse the rest. **I found no existing check that tries this form. I recommend adding one** |
| `logout-failure-record` 88 | A trigger that undoes the whole transaction by itself is an SQLite feature |
| `logout-failure-record` 95: the way the fault is made | Only the way. The result, `disk_full`, is tested with a forced error |
| `database-lock` 125 | PPG doesn't open a file any more. The start with a busy or missing database is T22.13 |

**They can be removed only together with the SQLite code they protect,** which the build plan does in B8. Until then, those that don't need a running server must keep passing. A test that goes through the server can't run any more once B6 has moved the application to PostgreSQL, until B7 has ported it (SD8.6).

**What this document's own lists left out until now:**

| What | What it needs |
|---|---|
| **ADR-001 T19b** (errors seen from outside) | The build plan names it for B6. No script covers it |
| **T11 (b), (d), (h)** | (b) and (d) ran, but ended the session by a direct `DELETE` as superuser. They must run again through `logout()`. (h), logout of an expired session, is "not run" (`pg-access-test.ts` line 403) |
| **T15** through the application | `pg-denial-test.ts` line 291 leaves it to B6 |
| **T26 (a), (c), (e)** | No script covers them. Nor does one cover T18, T20 and T26 (b) and (d), which SD8.4 already named, apart from two checks of log settings in `checks.sql` (lines 279 and 287) |
| **T19, T27** | No script covers them. They aren't sign-in tests, but §16 needs them before `OI-017` can close. T27 (d) concerns the failure table: without its backup grant the dump must fail |
| **T21 (e), (j)** | No script covers them. (j) aims at `current_user_profile`, which exists only from `0006` on |
| **T24** | `pg-cluster.ts` covers it. The restored copy must now also hold the failure table, its guards and `ppg_login` |
| **T5** | Its `pgcrypto` part falls away (SD9, §6.1). The rest has run |
| `pg-api-test.ts` | Line 207 expects exactly eight functions in `ppg_api`; after `0006` there are more. Lines 586, 588 and 589 list T35, T14 and T17 as not run. **Every script, with all its gaps, is in SD8.8** |
| `pg-access-test.ts` | Lines 403 and 709 to 711 list logout, denials and sign-in as not run |
| `pg-cluster.ts` | Its list of accounts (line 30) has no `ppg_login`. Its T22 covers the database half only |
| `pg-denial-test.ts` | It needs an instance with exactly `0001` to `0004`, so it can't run after `0006` |
| `pg-schema-test.ts` | It runs on an instance with `0001` and `0002` only. The changed `checks_schema.sql` must still pass there |
| `pg-test-db.ts` | It refuses to make test databases until the template is rebuilt, which needs your approval |
| `check.ts` | It runs every test without a database, and loads every file in `app/src/` except `server.ts`. So no module may connect while it is being loaded, and the check needs the provisioning steps of §12 step 9 |
| `app/package.json`, `app/README.md` | The `test` and `check` commands; in the README at least lines 40, 48, 56, 57, 67 to 76, 98 and 110 |
| ADR-001 §12 steps 5 to 9, §14.1 | The steps and the test tiers that B6 and B7 must follow |
| ADR-001 §16 | Beyond the tests: the T18 log inspection, the T26 benchmark and memory measurements recorded, and the README stating §15 |

**Not checked:** whether a rule that PostgreSQL enforces has the same wording in the answer to the user. Only a run can show that.

**Three points were open here. Two are decided:**

| Point | What I found | State |
|---|---|---|
| **1. In which step are the existing tests ported?** | The approved order says B7. Earlier versions of this document recommended B6, and in SD8.4 read as if that were settled | **Decided: in B7, and B6 isn't accepted before** (PO-R4-14, A2; SD8.6) |
| **2. How are the tests kept apart?** | Today each test server has its own empty database, with the same four emails, and files run at the same time. On PostgreSQL emails, FCP codes and Organization names exist once per database, and one run gets one database (§14.1). ADR-001 doesn't say how Feature 01's tests are separated in it | **Decided: one fresh database for each isolated test group** (PO-R5-02; SD8.7). No audit event is deleted to clean up |
| **3. Which number of tests counts?** | ADR-001 T23 says 108, its §12 step 6 says about 215, the build plan's B7 says 369, and today it is 377 | **377 is the base you confirmed** (reading 3, A9), less the exclusions above. The inventory is in SD8.7. Open: correcting the other documents, with your approval (PO-R4-25) |

### SD8.6 The order of the work: B7 moves the existing tests, and B6 waits for them (PO-R4-14)

**Decided on 19 Dec 2026: option A2.** The approved order stays. "However, B6 cannot be accepted as complete until B7 has migrated and successfully run the required existing tests. No known test gap may be treated as an accepted pass."

**What follows, step by step:**

| Moment | State of B6 | What may be said |
|---|---|---|
| The code of B6 is finished; T19b, T20 and the new tests of SD8.4 have passed | **Built, not accepted** | "The new tests have passed." Never "B6 is done" or "every Feature 01 route works" |
| B7 has moved the required existing tests, and all have passed on PostgreSQL (T23, T23.1 to T23.4) | **Can be accepted by you,** once nothing listed below blocks it any more | The numbers, the date, and every test that didn't run |
| One required test fails, is skipped or can't run | **Not accepted** | The gap, by name |

**"The required existing tests" (confirmed by you on 19 Dec 2026, reading 3, A9):** "all 377 existing test cases that have a PostgreSQL equivalent. Tests that specifically test SQLite itself may be excluded, but each exclusion must be named and justified in SD8.5." **By my count 30 cases are SQLite only and 347 are required** (SD8.5). The runner must confirm these numbers.

**Three things that this brings with it:**
- **The four cases of `seed-dev.test.ts` are a known gap.** The plan moves the tests in B7, but the seed itself only in B8. They can't pass on PostgreSQL before the seed does. So with your rule, B6 can't be accepted at the end of B7 unless the seed moves in B7 as well. That would be a small change of the build plan, for you to decide when B7 is planned. **You confirmed that these four cases are required** (reading 3, A9). So until then the rule holds, and B6 waits for them too. **When the seed moves is OPEN.**
- **B7 starts while B6 isn't accepted.** The build plan says that each step ends with its tests passing. Here B6 ends with its new tests passing, and its acceptance follows.
- **Known limits aren't passes.** Some tests show a limit on purpose. In every result they stand in a list of their own. **You confirmed this on 19 Dec 2026** (reading 7, A9): "A known limitation can only be treated as an explicitly accepted exception if I separately and expressly accept it with defined scope and conditions. An unaccepted limitation remains a blocker." Today:

| Test | The limit | Your decision |
|---|---|---|
| T14.L11 (h) | The number of failed logouts is lost when PPG crashes | PO-R4-03 |
| T22.16 (b), T22.17 (c) | A lost line of the service record, or an older copy of it, isn't noticed | PO-R4-19 |
| T22.6 (d) | Windows reports no new start after "Shut down" with Fast Startup | PO-R4-19 only as far as SD7.5 names the case. **The result must be seen first; until then it isn't an accepted limit** |
| **T22.6 (e)** | The same after hibernation | **Only partly named by SD7.5,** which speaks of a power failure during hibernation. Not accepted until you have seen the result and decided |
| **T22.6 (f)** | The clock is corrected by hand, without a start | **None. SD7.5 lists it only among the things that weren't tested, not among the limits.** If the test shows a limit, it blocks B6's acceptance. The second issue counted it under PO-R4-19 (EV11, E-08) |
| **T22.9 (b), and every change of SD7.13** | An account, a membership, a server setting or a change-log trigger is changed and put back between two checks, and PPG doesn't notice it | **None. "I have not accepted it" (A9). It blocks B6's acceptance.** It is a question of its own (SD7.13), not a part of PO-R4-26 |
| **T22.31** (not written) | A test database stops PPG, or hides a real change | **DP-10 not adopted on 24 Dec 2026. The false alarm is OPEN and blocks B6's acceptance** (SD7.12) |
| **Requirement 1 of SD7.14** (no test exists) | An unexpected database isn't detected | **Not accepted: OPEN. It blocks B6's start and acceptance** (your words, A9) |
| **Requirement 2 of SD7.14** (no test exists) | It isn't detected when a database grants access to accounts or roles that aren't on its approved access list | **Not accepted: OPEN. It blocks B6's start and acceptance** (your words, A9) |
| **Requirement 3 of SD7.14** (no test exists) | Nobody has defined how unauthorized connection attempts and connections are detected, recorded and reviewed | **Not accepted: OPEN. It blocks B6's start and acceptance** (your words, A9) |
| **The hidden-settings gap, SD7.15** (no test exists) | A change to one of the 24 settings that `ppg_app` can't read isn't noticed, also when it stays in place | **Not accepted: OPEN. It blocks B6's start and acceptance** (your words, A9). **It is no part of R1 to R4** |

**What the decision rested on** is kept below: the sources, and the two positions as they stood in the first issue.

**What the sources say today:**

| Source | What it says |
|---|---|
| Build plan, line 666 (B6) | Done when "Every Feature 01 route works on PostgreSQL". Tests: T19b, T20, **T23** |
| Build plan, line 667 (B7) | "Port the tests": all existing tests on PostgreSQL, plus T1 to T36 by tier |
| Build plan, line 668 (B8) | The seed, the removal of `node:sqlite`, the README |
| ADR-001 §12 | The same order: step 5 the application, step 6 the tests |
| ADR-001, T23 | T23 **is** the existing Feature 01 tests, passing on PostgreSQL |

**So the plan names T23 for B6, but ports the tests that T23 consists of only in B7.** With A2 that fits together: T23 counts for B6, and runs in B7. The plan's own header calls it a working plan that approves nothing by itself. ADR-001 §12 is approved, and your decision keeps its order.

| | **Position A: the approved order. B7 ports all existing tests (chosen, as A2)** | **Position B: B6 ports each test file together with the code it tests (not chosen)** |
|---|---|---|
| **What moves** | Nothing. `seed-dev.test.ts` would be ported in B7, before the seed itself changes in B8 | 21 of the 24 affected files go from B7 to B6. `seed-dev.test.ts` goes with the seed to B8. The other two are SQLite only and leave in B8, in both positions |
| **Technical: the tests** | From the moment B6 changes the database code until B7, at least 19 of the 27 test files can't run, because they start the test server. The full `check` can't pass in that time | The same files stop when the database code changes, but come back one by one within B6 |
| **Technical: proof that B6 works** | T19b, T20 and the new tests of SD8.4. **They don't show that every answer stayed the same as today.** That comes in B7 | Also the existing tests, so "every route works" is shown within B6 |
| **Technical: faults** | Found in B7, after the code that caused them was finished | Found while the code is being moved |
| **Technical: risk** | B6 could be accepted with a fault that only B7 shows | The same step changes a program and its test. A wrong expectation could be fitted to a wrong result. So only the changed expectations named in SD8.4 and SD8.5 may be made, and the review must look for others |
| **Delivery: size** | B6 smaller; two steps that can be reviewed one after the other | B6 clearly larger and reviewed later; B7 gets smaller (everything by tier, and the rest of T1 to T36) |
| **Delivery: start** | How the existing tests are kept apart (SD8.5, point 2) must be answered by B7. The new tests of SD8.4 need a simple answer in B6 | It must be answered fully early in B6 |
| **Delivery: documents** | Two clarifications in the build plan: where T23 counts, and when `seed-dev.test.ts` is ported | Your approved change of lines 666 and 667, **before** B6 starts, and a line on ADR-001 §12 in the addendum |

In both positions the SQLite version on its own branch stays as it is (D-076).

**What stays of the disadvantages of position A:** between B6 and B7 at least 19 of the 27 test files can't run, and a fault in B6 may show only in B7. A2 doesn't prevent that. It prevents that such a fault is accepted.

**The build plan isn't changed here.** It needs two clarifications when you permit it: that T23 counts for B6 but runs in B7, and when the seed and its test move.

### SD8.7 How test databases are made, kept apart and removed

**State: one fresh database for each isolated test group, used once, is decided (PO-R5-02, for D-091). When the template is rebuilt stays open (PO-R4-13). Whether a test database makes a running PPG stop is open, because you didn't adopt DP-10 (SD7.12). How an approved test database is told apart from an unexpected one is open too (SD7.14). The way all this is done is PROPOSED. No script was changed or run for this.** It keeps ADR-001 §14.1 and D-089 to D-092: one lifecycle library, evidence before removal, no automatic deletion in Tier C, no reused database.

**1. Three places, and what runs where**

| Place | Made from | Used for | Who may change it |
|---|---|---|---|
| **A disposable instance** (Tier C), port 55433, its own folder | Nothing: `initdb`, the setup scripts, then `0001` to `0006` in a change window | Migrations, accounts, windows, sign-in as `ppg_migrator`, stopping the database, restore. Every new migration is tried here first | The Tier C entry |
| **A test database** on the development instance (Tier P), `ppg_test_` and 16 hex digits | A copy of `ppg_test_template` | Feature 01's tests and the application tests of SD8.4 | `pg-test-db.ts` |
| **No database** | — | Tests of text rules, the failure file and the interlocks | — |

`ppg` itself, the database of the development instance, is never a test target.

**2. One test group, one fresh database (decided: PO-R5-02)**

**Your words:** "Under D-091, a test run is one isolated test group with its own fresh database, used once. A test file may contain multiple groups. Every place that currently receives a clean database must receive one on PostgreSQL." This replaces the second issue's "one database for each test file" and its plan to split four files (EV11, E-01).

**A test group** is a set of test cases that share one clean database today: the cases after one common setup, or a single case whose setup is made again before every case. From this follows:
- Each group has its own number, its own database, its own mark and its own evidence. The whole suite is a series of such runs. Its result is "passed" only if every group on the list has passed.
- **One group, one database, used once.** A group never gets a second one, and no two groups ever share one.
- A group that is run again is a new run with a new database. The earlier result stays in the evidence. A failure isn't erased by a later pass.
- **No file is split, and no test is moved or changed to save databases.** 27 test files stay 27, and 377 test cases stay 377.
- On a disposable instance (Tier C) the run is the instance, as before.

**How the runner enforces it (PROPOSED).** It doesn't rely on the test files behaving well:
1. Only the shared library can make a database (D-092). The runner makes one for each group, and hands the group only its name and mark.
2. Before the first statement the harness compares name, number and mark with what it was handed, **and the rows with the group's declared starting state** (S1 to S6 below): users, Organizations, memberships, FCPs, sessions, audit events and failure rows. If anything differs, the group fails.
3. It sets a second mark, "used", before PPG starts on the database. A database that has it already is refused.
4. A group that asks for a second database, or tries to reach another one, fails. A second connection to its own database is allowed, because some tests need one.
5. The groups run one after another, under the lock (point 3 below).
6. The list of files comes from the folder `app/test/` itself, so a new file can't be forgotten. **The list of groups is the table below.** A group that runs without being on it, or one on it that doesn't run, makes the result "not passed".

T23.1 to T23.3 show all of this.

**No test is made weaker to pass** (PO-R4-12, PO-R5-02). Moving a test may change how it prepares and reads its rows. What it expects may change only where SD8.4 or SD8.5 names it. Every other change of an expectation is a finding, and stops until you decide (T23.4).

**All 109 groups, file by file.** VERIFIED on 24 Dec 2026 by reading the test files; no test was run. A number is a line of the file. "From" is where the group gets its clean database today. The groups are numbered in the order of this table.

| File (test cases) | SQLite only | Groups | Which cases share one database | Start |
|---|---|---|---|---|
| `admin-email-rules` (19) | 0 | 2: G1, G2 | From 17: 34 (eight cases), 43, 50, 56, 63, 74. From 86: 93, 106, 121, 131, 140, 151 | S1 |
| `audit-append-only` (13) | 5 | 8: G3 to G10 | From 22, for each case by itself: 47 (five of its nine), 63, 74, 85 | S3; 74: S4 |
| `audit-auth-events` (22) | 0 | 2: G11, G12 | From 38: the 17 cases before line 330. From 330: 340, 353, 370, 384, 401 | S1 |
| `auth` (6) | 0 | 2: G13, G14 | From 9: 15, 23, 31, 43, 48. From 56: 55 | S1 |
| `browser-fcp-details` (7) | 0 | 7: G15 to G21 | From 14, for each case by itself | S1 |
| `browser-logout` (5) | 0 | 1: G22 | From 14: all | S1 |
| `browser-navigation` (8) | 0 | 8: G23 to G30 | From 16, for each case by itself | S1 |
| `country-approval` (6) | 1 | 3: G31 to G33 | 36; 94; 133. Without a database: 18, 30 | S1; 94: S6 |
| `database-lock` (5) | 1 | 1: G34 | From 28: 68, 76, 83, 105 | S1 |
| `fcp-code` (71) | 3 | 1: G35 | From 31: the other 68 | S1 |
| `fcp-name-correction` (20) | 0 | 17: G36 to G52 | From 41, for each case by itself: 53, 79, 96 (ten cases), 103, 115, 133, 140. From 151, together: 166, 170, 178, 189 | S1 |
| `input-encoding` (8) | 0 | 1: G53 | From 15: all | S1 |
| `logout-failure-record` (9) | 1 | 8: G54 to G61 | From 23, for each case by itself: 52, 58, 75, 95, 113, 126, 142, 157 | S1 |
| `malformed-address` (15) | 0 | 1: G62 | From 14: all | S1 |
| `name-rules` (22) | 0 | 1: G63 | From 15: all | S1 |
| `organization-country` (37) | 0 | 36: G64 to G99 | From 71, for each case by itself. Without a database: 53 | S2 |
| `organizations` (10) | 0 | 1: G100 | From 13: all | S1 |
| `record-replacement` (17) | 16 | 1: G101 | 132 | S1 |
| `seed-dev` (4) | 0 | 4: G102 to G105 | 44; 57; 81; 97. The last one also names a database that doesn't exist and must not be created | S4; 81: S5 |
| `startup-safeguard` (11) | 0 | 1: G106 | 78. The other ten need no database | S4 |
| `tenant-isolation` (21) | 0 | 2: G107, G108 | From 21: the 15 cases before line 168. From 168: 181, 187, 193, 199, 209, 216 | S1 |
| `validation-and-safety` (18) | 0 | 1: G109 | From 13: all | S1 |
| `audit-schema-upgrade` (1), `organization-name-upgrade` (2) | 3 | None | — | — |
| `failure-record` (11), `harness-interlocks` (8), `temp-cleanup` (1) | 0 | None | They use no database, today either | — |
| **Together: 27 files, 377 cases** | **30** | **109** | 22 files need a database; 12 of them need more than one | |

**The six starting states.** This is what a group finds when it gets its database, before its own preparation. The harness checks it (rule 2 above).

| | Rows | Groups |
|---|---|---|
| **S1** | The four made-up users, and nothing else | 59 |
| **S2** | S1, and an older user, an older Organization without a country and four older FCPs. The Organization is made with one trigger switched off for a moment, before PPG starts on this database (SD8.5, no. 16) | 36 |
| **S3** | No user; three audit events | 7 |
| **S4** | No row at all | 5 |
| **S5** | One user, Alice, with a changed name and her own password | 1 |
| **S6** | One older user, three Organizations (one without a country, one in Rwanda, one in Uganda), one membership, two FCPs and one audit event | 1 |
| | **Together** | **109** |

**The three ways compared:**

| | One database for the whole suite | One for each test file (the second issue) | **One for each test group (decided: PO-R5-02)** |
|---|---|---|---|
| Databases | 1 | 22; 26 after the split it planned | **109** |
| Fits D-091, "one database per run" | Literally | Only if a file counts as a run | **A group counts as a run. You decided so** |
| Clean state | Only for the first file | Only for a file's first group. In 12 files later cases would find the rows of earlier ones | Every group starts from its declared state |
| What the existing tests expect | Most row counts must be rewritten as "before and after" | Must be rewritten in those 12 files, or the files be taken apart | Stays, except what SD8.4 and SD8.5 name |
| Risk | A wrong expectation fitted to a wrong result, the danger named in SD8.6 | The same, in those 12 files | Lower |
| A test fails | Later files may fail because of it | Later cases of that file may fail because of it | Only that group is affected |
| Cost | One copy, one export | Not measured | 109 copies and 109 exports. **The time and the load on this PC haven't been measured. Nothing in this document states them as known** |

**What the second issue got wrong here:** it looked only for files that start two test servers and found five. It overlooked the files that make a clean database again before every case, seven in all. And it wanted `auth.test.ts` (line 56) to use the first group's database. By your words that place gets its own (G14).

**3. The life of a test database**

| Step | What happens | If it fails |
|---|---|---|
| 1. Check | The fixed profile: development mark, port 55432, not disposable. The template is the one last built, and has the same migrations as `ppg` | Nothing is made |
| 2. Make | A copy of the template, owned by `postgres`, with a random name and the mark of this run. Then the rights of §3.2a, now with `ppg_login`, and the database checks | The tests don't start. The database is listed for the operator |
| 3. Fill | The group's declared starting state, S1 to S6, through the superuser. No password of a real account | As step 2 |
| 4. Run | The application signs in as `ppg_app` and `ppg_login`, with their real rights. A superuser connection only prepares and reads rows. Before the first statement the harness checks name, mark and starting state | That group counts as failed |
| 5. Export | Results, catalog and hashes go to the evidence folder, read-only, with a SHA-256 list (D-090) | **No removal.** The database stays. **On this PC this step fails today** (below) |
| 6. Remove | Only the database with this name, number and mark, never by force, and only after a verified export | It stays and is listed |

- **The export is blocked on this PC today. VERIFIED on 24 Dec 2026** by reading the folder's rights and the code, not by a run. A second Windows group, `CodexSandboxUsers`, may read `PPG_Dev_Evidence`. PPG's own safeguard then refuses to save there (`pg-lifecycle.ts` lines 216 to 238), and without a verified export it refuses to remove a test database (lines 68 to 75). **So a full run would leave all 109 databases behind.** The safeguard is right, and this design doesn't weaken it or go around it. Whether the folder's rights are changed is your decision. The second issue described the export as if it worked (EV11, E-16).
- **Clean state** comes from the fresh copy alone. **No row is deleted to clean up, and no audit trigger is switched off.**
- **An interrupted run** leaves a database and an open run file. The next run lists them and doesn't use them. Only the operator removes them, through `teardown`, after an export.
- **At the same time:** test groups run one after another, and there is one test run on the computer at a time. The accounts, their passwords and the limit of 20 connections belong to the whole instance, so two runs would disturb each other. A lock file with the run's ID refuses the second run.
- **The template** is rebuilt only by a separate command, with your approval each time (PO-R4-13). It is out of date: it holds `0001` to `0004`, `ppg` has five. The right moment is after `0006` is on the development instance, so that it is done once.

**4. How `0001` to `0006` are applied and checked, on a new disposable instance**

1. Build the instance with the new setup scripts. Compare the checks.
2. Open a window, apply `0001` to `0006` in order as `ppg_migrator`, close it. Each file's SHA-256 must be on the list of approved files. **For a migration that you haven't approved yet, the list lies in the test folder, never in `approved.sha256`.**
3. Run `migrate` again: "Nothing to apply".
4. `verify` passes. The registry holds six names with their SHA-256.
5. The same on a second new instance: both fingerprints are equal.
6. A third instance takes the way of the development instance: `0001` to `0005` with the **old** setup, then the small setup change, then `0006`. **Its fingerprint must equal the other two.** Otherwise the development instance would differ from a new one.
7. Run the test scripts in their order (SD8.8). Export. The instance is listed for the operator.

**5. How a script finds its target.** Today four rules exist side by side (SD8.8). Proposal: **one rule.** A script names only its tier. The shared library then checks all of these, or stops before the first statement: port, the mark for development or disposable, the folder of the data directory, the time the server was started, and the name of the database. No script takes a host, port or database name from a setting.

**6. Protection against the wrong database**

| Danger | What stops it |
|---|---|
| The SQLite file with real records | No test names a file. `app/.data` is never read by a test, also today |
| The Preview database | The same |
| `ppg` on the development instance | The name must be `ppg_test_…` with this run's mark. **Only the runner and the harness check that.** PostgreSQL itself doesn't stop a test from reaching `ppg`, because the accounts and their passwords belong to the whole installation (SD2.4) |
| A pilot or production instance | It never carries the development or disposable mark (§14.1). The library refuses everything without one of them. **No test database may ever exist there** (your limit to reading 4, A9) |
| A foreign server on the same port | Folder and start time must match the instance that this run started |

**7. Evidence of each run:** commit, changed files, run ID, database name and number, the migrations with SHA-256, the fingerprint, start and end, every test with its result, what was not run, and the SHA-256 list. Printed results alone don't count any more; five scripts only print today.

**8. The inventory of tests (M-04), 19 Dec 2026, counted in the source:** 27 test files and 2 helper files; 223 test definitions; **377 test cases** with the loops. The last recorded run had 377 (`OI-017_BUILD_PLAN_2026-12-16.md` line 622). To repeat it: count `test(` for the first number, run the suite for the second, and write down date and commit with both. Every other number in older documents belongs to an older day.

**Looked at again on 24 Dec 2026:** the code is unchanged since 18 Dec 2026 (commit `69fd1bc`). The cases of the table in point 2 add up to 377. In 21 files I counted them again; in six files with loops (`browser-logout`, `fcp-code`, `input-encoding`, `malformed-address`, `name-rules`, `validation-and-safety`) I took over the earlier number. **No test was run.**

### SD8.8 Every script and setup file: what is missing

Read on 19 Dec 2026, not run. "Disposable" means: only on a throwaway instance.

| File | Today | Missing or wrong for `0006` | Change in B6 |
|---|---|---|---|
| `pg-dev.ts` | Builds an instance; windows; `migrate`, `verify`, `fingerprint` | Connection rules with fixed account names; `status` expects 14 of them; no `ppg_login`, no `approve-state` | 16 rules, the second account, `approve-state` with your approval record, the end of all sessions and the reading of the server's log (SD7.4, SD7.10), the `create_user` right in the window |
| `pg-lifecycle.ts` | The shared library | **The accounts with `CONNECT` are fixed as `ppg_app`, `ppg_migrator`, `ppg_backup`, in the grant and in the check (line 205).** `ppg_login` couldn't connect to a test database. The evidence takes ADR-001's SHA-256 from the file, but "revision 14" is fixed text (line 289). **Its safeguard refuses every evidence export on this PC today** (SD8.7, point 3) | Add `ppg_login`; name the addendum and its SHA-256 as well; the one target rule of SD8.7. **The safeguard isn't weakened:** the folder's rights are what needs your decision |
| `pg-test-db.ts` | Tier P | Refuses, because the template is out of date. No application test uses it yet | One fresh database per test group (PO-R5-02); the marks "this run" and "used"; the six starting states; the lock file; refusal as in SD8.7, point 2 |
| `pg-cluster.ts` | Tier C | Asks only for `0004`, so **`0005` and `0006` could be missing unnoticed** (line 265). Accounts without `ppg_login` (line 30). Patterns for the connection rules with the old accounts. T22 only for the database's half. **T24's test data names no Organization (line 406) and would be refused** | The exact list of migrations; the new account; the Organization in T24; the failure table in the restored copy |
| `pg-schema-test.ts` | `0001` and `0002` on a new disposable instance | Stops at `0002` on purpose. Must still pass with the new checks | The target rule; export |
| `pg-access-test.ts` | `0001` to `0003`; `--again` later | Test data without an Organization (lines 245, 248): refused with `--again` after `0006`. T14, T15, T17 and T11 (h) "not run". **Deletes audit rows with the trigger off (lines 723 to 725)** | Name the Organization; no deletion, the instance is thrown away instead; target rule; export |
| `pg-api-test.ts` | Adds `0004`; `--again` later | Lines 258, 261, 341 as above. Expects exactly 8 functions (line 207), and `removed_audit_failed` (lines 492 to 510). Deletes audit rows as above (lines 601 to 603) | New expectations once `0006` is there; the rest as above |
| `pg-denial-test.ts` | Adds `0005`, needs exactly `0001` to `0004` | **Can't be repeated after `0006`.** Lines 194 and 197 as above | An `--again` form, so that D-102 is tested after `0006` too |
| `pg-window-test.ts` | Windows, with trial migrations of its own | Nothing on `create_user` | T28: the right exists only in a window, also in the window that creates the function |
| **New: a script for `0006`** | Doesn't exist | T14, T16.1 to T16.3, T17.1 to T17.4, T20, T35 in the database; the relay that cuts connections | Written in B6 |
| `checks.sql`, `checks_schema.sql` | Accept the states from `0002` to `0005` | No `ppg_login`, 14 rules, `T1.no_passwords`, the failure table | A step for `0006`, as there is for `0005` |
| `01_cluster.sql`, `02_ppg.sql`, `window_open.sql`, `window_close.sql` | The setup | SD8.1 | SD8.1 |
| `t25.sql` | Event triggers | Reads `ddl_log` as superuser. Nothing found that breaks | Run again |
| `check.ts` | The gate: form, loading, all tests **without a database** | **Would pass or fail without ever naming a database.** Runs the files at the same time. Doesn't make, export or remove a test database, which §12 step 9 asks for | Calls the steps of SD8.7, one group after another; takes the list of files from the folder and compares the groups with the list in SD8.7; says clearly if there is no database. **It must never report "passed" for tests that didn't run** (T23.3) |
| `seed-dev.ts` | Writes to SQLite | No way to PostgreSQL | B8: `create_user` in a window |
| `package.json` | `test`, `check`, the Tier P commands | `test` runs the suite without a database; of the disposable scripts only `pg-cluster.ts` has a command | Names for each; no new package |
| `app/README.md` | Describes SQLite | Line 40 says there are no npm packages (there is `pg`); lines 48, 56, 57, 67 to 76, 98, 110 | Corrected with B6 and B8 |
| `app/test/helpers.ts` | An in-memory database per test server | Needs the group's own test database, two accounts and a superuser connection. Checks name, mark and the group's declared starting state before the first statement | SD8.7 |
| Twelve test files with more than one group | Each gets a clean database at several places: 2 to 36 per file (SD8.7) | One database for each file would mix their rows | Each group asks for its own fresh database, in B7. **No file is split** (PO-R5-02) |
| The other 28 files in `app/test/` | — | SD8.5, file by file | SD8.5 |

**Found across the six scripts for disposable instances** (`schema`, `access`, `api`, `denial`, `window`, `cluster`): all but `pg-cluster.ts` check only the mark and "not port 55432", not the folder or the start time. They use the fixed port 55433, so only one instance can run at a time. An interrupted run leaves its rows behind; that instance must not be used again.

**No script covers today:** T18, T19, T19b, T20, T26, T27, T21 (e) and (j). T17.4, T22.1 to T22.20, T22.23 to T22.30, T22.32, T23.1 to T23.4 and the rows of T14 don't exist yet. T22.31 isn't written, because you didn't adopt DP-10, and no test exists for the three requirements of SD7.14 or for the hidden-settings gap (SD7.15). **These are known gaps. None counts as a pass** (PO-R4-14).

## SD9. Changes ADR-001 would need, as an addendum

| Place | Change |
|---|---|
| §3.1 to §3.3, §7.4 | The account `ppg_login` with exactly the rights of SD2.4 (PO-R4-08); it is a member of nothing |
| §3.2b, §3.4 | `ppg_app` reads the numbers of `ddl_log`, and PPG stops on each new one (PO-R4-10, development only; SD7.2); the failure table |
| §3.5, §7.2 | The functions of SD1 in place of `login`; `create_user` takes a hash |
| §3.6, §8.5.3 | The migration account's right on `create_user` exists only in a window, as M2 already says |
| §4.6.9 item 7 | How a removal survives a failed audit write (SD4.6, case 1). D-098 (5) itself doesn't change. Case 2 as decided in PO-R4-06 |
| §5, §5.1, §10 | `withAnonymous` uses the `ppg_login` pool; the body is read before the transaction. The three time limits of D-103 also apply to `ppg_login` (PO-R4-09) |
| §5.1, §17 | The isolation check: `login_succeed` applies it through `session_user_id()`. **`current_user_profile`, `logout` and `revoke_session` check the level themselves, so a wrong level is an error and never "no session"** (SD4.2). `end_session` doesn't need it, because its `DELETE` doesn't use that function |
| §6.1 | The application makes the token, as today; `pgcrypto` isn't needed |
| §6.2 | The open questions, answered in SD2.6; the clean-up of expired sessions |
| §7.5 | The order of the steps (SD4.1), the three transactions and the failure record; what D-054 covers (PO-R4-01 to PO-R4-04) |
| §8.2 | `write_event` reads person and role together and refuses an incomplete event (SD3.2) |
| §8.4 | The service record, what a crash and a new start of Windows mean, the undone changes, the recovery, who approves (PO-R4-15, PO-R4-17, PO-R4-18), **the end of all sessions in every recovery of the types A to E (PO-R4-04, PO-R5-01, PO-R5-03, SD7.4, SD7.10),** and the limits on one PC (SD7). **The risks R1 to R4 as OPEN, not as limits that were accepted** (SD7.13). **The three requirements of SD7.14 as OPEN too.** **The hidden-settings gap as OPEN, by itself** (SD7.15). Which settings the check compares isn't settled, because you didn't adopt DP-10 (SD7.12). **ADR-001 itself isn't changed, and no change of its §8.4 is proposed for the hidden settings** |
| §8.4, §14.2 (T22), §16 | **The temporary exception of PO-R4-19:** in the cases of SD7.5, a restart alone can resume service on this PC. The addendum must say that T22's sentence isn't fully met there, until when, and that it isn't a pass |
| §8.5.4 | Item 2: the startup check accepts `ppg_login` for its own pool. Item 3: closing a window ends with `approve-state`. Item 5: the superuser ends all sessions in a recovery of the types A to E, and in no other case (PO-R5-03) |
| §12, steps 5 and 6 | The order stays. Step 5 is accepted only after step 6 has passed (PO-R4-14, SD8.6) |
| §14.1 | What a run is: one isolated test group with a fresh database of its own, used once (PO-R5-02); the single target rule; one run at a time (SD8.7). When the template is rebuilt stays open (PO-R4-13) |
| §14.2, §16 | The tests of SD8.4. T35.1 replaces T35's note R13-01. T23's number of tests is out of date (SD8.5) |
| §15 | The remaining risks of EV3, each with its state: an open risk stays marked as open. The acceptance of SD2.8 (PO-R4-05), with its end date and its beginning |
| §16, pilot | The controls H1 to H4 of SD7.5, if you adopt them |

**§7.1 needs no change.** Revision 2 asked for one more exception handler. Revision 3 needs none, and the one in `0004` goes.

**Form:** a separate file in `03_ARCHITECTURE_DECISIONS/` with its own SHA-256 and its own decision entry. The next free ID on 24 Dec 2026 is D-105, because D-104 is the closure of `OI-125`; it must be looked up again on the day. ADR-001's header gets one dated line that points to it, as was done for D-102. The text below the header keeps its SHA-256 `46AE9FB5…8160`.

## SD10. Before real users: sign-in protection and powerful accounts (`OI-021`)

**None of this is built in B6, and no number is set here** (D-079 and D-088 leave numbers and limits to a later proposal, before the pilot). Everything below is a proposal; `OI-021` stays OPEN. Until all of it is designed, approved, built and tested:
- the server keeps listening on `127.0.0.1` only ([config.ts](../app/src/config.ts) line 33);
- only synthetic users exist.

`OI-021` already blocks gate RG-8 (pilot readiness) and ADR-001 §16.

### SD10.1 What must be designed

| # | Must be designed | Decided by | Must be shown by test |
|---|---|---|---|
| 1 | **Attempts per account.** A counter in the database, inside `login_lookup`, so a restart doesn't reset it and it counts before any hashing. Growing delays rather than a fixed lock, so that nobody can lock a person out on purpose. Unknown emails are treated alike; the counter stores a keyed fingerprint of the email, never the email | Engineering proposes the numbers after measuring; you approve (D-079) | The limit holds with many attempts at once and after a restart. The answer and time are the same for known and unknown emails. The real owner gets back in without help |
| 2 | **Attempts per network address and in total,** in the application (§6.3). How many hashes may wait in line. Which address to trust behind the host's proxy | Engineering, with the host (`OI-124`) | Other requests stay usable during a flood. Many accounts tried from one address are limited |
| 3 | **Audit growth.** Each failed attempt adds a permanent event, so a flood could fill the audit trail | Engineering and you (D-079, `OI-011`) | A flood adds a bounded number of events, and the total number of attempts is still known |
| 4 | **A second sign-in step.** Which roles must use it; at least platform administrators, I recommend | **You** (policy); specialist reviews | A password alone gives no session for those roles. A used code can't be used again |
| 5 | **Password rules, change and reset** (D-058, D-085) | Specialist (D-096) and you | A change ends that person's other sessions. A sign-in running at that moment gets no session with the old password |
| 6 | **Disabling an account and ending its sessions,** with who may do it | **You** (who); engineering | The next statement of a disabled user gets nothing, and the user can't sign in. Old audit events stay |
| 7 | **Session rules.** Total time, time without use, several sessions at once, confirming the password again before an action that can't be undone, and how long an expired session is kept | **You** (times); engineering | The database enforces them with its own clock |
| 8 | **Alerts.** Who is told about repeated failures, failed logout records, a drift stop and the use of a powerful account, and how fast | **You** (who) | A test attack reaches the named person |
| 9 | **Transport and token storage.** TLS from browser to application and to the database. Today the browser keeps the token where page scripts can read it (`sessionStorage`); whether to move it to a protected cookie | Engineering, with the host | No sign-in over an unencrypted connection |
| 10 | **The final password method,** measured on the pilot host (§6.3) | Specialist (D-095, D-096) | T26 |
| 11 | **Giving someone a powerful role.** One personal account per person, never shared (`SECURITY_GOVERNANCE.md` §5). One person asks, another approves, and both are recorded. At least two platform administrators, and no more than needed | **You** (who approves); engineering | Nobody can make themselves or a partner account an administrator alone. Each grant names both people |
| 12 | **Regular access review.** A list of all administrators, members, FCP assignments and database accounts, confirmed by a named person. Access that is no longer needed is removed (`SECURITY_GOVERNANCE.md` §10; candidate 20) | **You** (how often, who) | The list matches the database. A removed right is gone at the next request |
| 13 | **Recovery.** A lost phone or password of an administrator, and the case that no administrator can sign in. The second needs an approved change window | **You** (who confirms the person); specialist | Recovery needs a second person, ends old sessions and leaves an audit event. It can't be used to skip the second step |

**How this design prepares for it:** every sign-in passes through `login_lookup`, so the per-account counter can be added there without changing the flow or the application's rights.

### SD10.2 The powerful accounts

| Account | What it can do | Today, in development | Before real users (proposal) | State |
|---|---|---|---|---|
| Platform administrators (people) | Create Organizations and their first administrator; set country and code format once | Made-up users from the seed script; a password only | Items 4, 6 and 11 to 13 above | `OI-021`, OPEN |
| `postgres` (superuser) | **Everything,** including switching protections and logs off | This PC only; every statement logged; its password lies in a file of the operator's Windows account | No routine use. Each use needs a written reason, an approver, a time limit and a review afterwards (§8.5.4 item 5). Password kept away from PPG's computer, and replaced after each use and when a person leaves | D9, OPEN |
| `ppg_migrator` | All of PPG's data and security code, during a window | No login between windows (D-082); a new password for each window | Someone other than the operator reviews both logs after every window (§8.5.4 item 4) | D-082 CONFIRMED; the review hasn't been recorded for the five windows so far |
| `ppg_backup` | **Reads everything,** password hashes and sessions included, past row-level security | Has no password, so it can't sign in | D-083 built (no session data) and T27 passed; its own custody; encrypted copies; use from the backup computer only | D-083 CONFIRMED, not built; the rest of D9 and D10 OPEN |
| `ppg_login` | Stored hashes by email; sessions for known users | Doesn't exist yet | Its password readable only by the account PPG runs under, and replaced at any suspicion. Item 1 above limits misuse | Proposed here |
| `ppg_app` | What the signed-in person may do | Has no password yet | As `ppg_login` | Approved design |
| `ppg_owner` and the function owners | Own tables and functions | No login; the drift check watches them | The same | Approved design |
| Administrator of the computer | Read every password above and change every file and log | The operator's Windows account | Named people, a second step, not used for daily work, and logs copied elsewhere | With the host (`OI-124`) |

**`ppg_backup`: five things that must not be mixed up (M-05):**

| | What it is | Today | Needed |
|---|---|---|---|
| 1. The database right | What the account **may** read | **Everything,** through `pg_read_all_data` and past row-level security (`01_cluster.sql` lines 31 and 32) | Rights table by table, without `sessions` (D-083), with the failure table |
| 2. The job | What one backup **asks for** | No job exists | A fixed list. A shorter list doesn't make the right smaller |
| 3. The file | What **lies in** the backup | — | Encrypted; T27 shows that it holds no session data |
| 4. The restore | What **comes back,** and that it works | T24 on a disposable instance, with made-up data | A rehearsal before the pilot; old sessions must not live again |
| 5. The people | Who may start the job, read the file and hold the key | Nobody decided | Named people (D-083, OPEN) |

**D-083 is met only when 1, 3 and 5 are shown.** A job that leaves out the sessions, with an account that could read them, doesn't meet it.

**These controls must exist before real users,** because most of these accounts can go around sign-in protection completely. The tests:
- PPG's own settings hold no password of `postgres`, `ppg_migrator` or `ppg_backup`, and PPG refuses to start under any of them.
- A use without a matching approval is found in the review.
- After a password change, the old password fails.
- T27 and T28 pass.

### SD10.3 Policy questions for you, not now

1. Which roles must use a second sign-in step?
2. How long may a session last, with and without use?
3. Who may give, disable and recover a powerful account, and who is the second person?
4. How often is access reviewed, and by whom?
5. Who gets the alerts?
6. Is `OI-021` raised from P2 to P1?

**Reference for the specialist, not adopted here:** NIST SP 800-63B (Aug 2025) asks for at least 15 characters when a password is the only step, and at least 8 when a second step is used. It also caps consecutive failed attempts at 100; I have that figure from a summary of the page, not from its exact text.

## SD11. Still open after this design

- **What only you can decide now stands in A0.** The Decision Pack of the second issue is older than those points and doesn't hold them. Decided: PO-R4-01 to PO-R4-12, 14, 15, 17 to 19, PO-R5-01 to PO-R5-03, and the readings you confirmed (A7 to A9). Before B6: the three requirements of SD7.14, the hidden-settings gap (SD7.15), the Codex check (PO-R4-27, **not authorized**) and then the design as a whole (PO-R4-26). **Open on purpose for later stages:** PO-R4-13, 16, 20 to 25.
- **The false alarm of test databases.** You didn't adopt DP-10 on 24 Dec 2026. It stays PROPOSED, NOT APPROVED, and nothing stands in its place (SD7.12).
- **Requirement 1, unexpected databases:** how they are detected (SD7.14). It blocks B6's start and acceptance.
- **Requirement 2, unauthorized database permissions:** how they are detected (SD7.14). It blocks B6's start and acceptance.
- **Requirement 3, unauthorized database connections:** how attempts and successful connections are detected, recorded and reviewed (SD7.14). It blocks B6's start and acceptance.
- **The hidden-settings gap:** how a change to one of the 24 settings is noticed that `ppg_app` can't read (SD7.15). It blocks B6's start and acceptance. It is tracked by itself, beside the three requirements and R1 to R4.
- **The open D-056 risks R1 to R4** (SD7.13). They are a question of their own, not a part of PO-R4-26. **None is accepted, and B6 can't be accepted while they are open.** How development may go on meanwhile (DP-2) is deferred by you.
- **Whether D-104 counts as "a takeover is suspected"** (SD2.8): your interpretation of the risk, not made here.
- **How PPG may come back after the end of the exception, and what applies if a first start finds sessions** (SD7.4). Neither fits the types A to E of PO-R5-03.
- **What "approval verified" means on one PC, and who reviews** when the operator may not be the reviewer (SD7.4).
- **The rights on the evidence folder.** While a second Windows group can read it, PPG's own safeguard refuses to save evidence there, and so no test database can be removed (SD8.7). A change needs your approval.
- **Recording the twenty decisions, the confirmed readings and your words on DP-10** in `DECISION_LOG.md`. That needs your separate permission. Until then they stand only in this proposal and in the conversation. The messages of 19 Dec 2026 that A9 quotes are also saved outside this repository.
- **After you have confirmed B9 and the mark is in the code, or at 00:00 UTC on 31 March 2027:** PPG on PostgreSQL stops serving on this PC. Work that comes later, such as the specialist's review, needs a new decision from you (SD7.11).
- **When B7 is planned:** whether the seed and its test move in B7, because B6 can't be accepted without those four cases (SD8.6). You confirmed that they are required (A9).
- **Before the pilot:** a record of failed logouts outside PPG's computer, which PO-R4-01 demands. Where it lies, how it gets there and who reads it isn't designed (SD4.7).
- **Before the pilot:** whether the end of all sessions needs an event in the database's audit trail (SD7.10, point 6).
- **Before the acceptance of F-02 has any effect:** the five safeguards, built and tested (SD2.8).
- **Before the pilot:** who approves resuming service then, with a deputy (PO-R4-16). For development it is decided: only you.
- **Your decision, before the pilot:** the controls H1 to H4 of SD7.5, with the host (`OI-124`). **Until H1 and H2 exist and are tested, a stop can still get lost in the cases that SD7.5 names.** No text can settle that; it needs a test of the real storage.
- **Your decisions, before the pilot, for the outside witness:** who keeps it and who releases a recovery there, what PPG does while it can't be reached, how long its lines are kept, and the protocol itself after the specialist's review (SD7.6, part 7). Until then H2 is a requirement only.
- **Evidence from B6:** which source tells the start of Windows, and what it says after "Shut down", hibernation and a corrected clock (T22.6). **For a real power cut that evidence comes only from the pilot host** (T22.21).
- **The acceptance of B6** waits for B7 (PO-R4-14, SD8.6).
- How Feature 01's tests are kept apart is decided (PO-R5-02). That the runner enforces it must be shown by T23.1 to T23.3. **How long 109 fresh databases take, and what they cost this PC, hasn't been measured** (SD8.7).
- **Five log reviews are missing (M-03).** ADR-001 §8.5.4 item 4 asks for a review of both logs after each window. The windows for `0001` to `0005` on the development instance have none on record. Either they are done now, by someone other than the operator, from the logs that still exist, or you record why not (PO-R4-24). The ADR names only you or Codex as that person, and Codex isn't authorized. From B6 on, each window gets one line in a register: number, date, migration and SHA-256, your approval, who reviewed which logs, the result.
- **Before the pilot:** whether an injected command may stop PPG (SD7.2), and the five points on `ppg_backup` (SD10.2).
- **The source for the start of Windows: UNRESOLVED** (SD7.7). PO-R4-18 asks for a test before anybody calls it reliable.
- The final password method, its input limit and its upgrade rule (D-096; A-5).
- Everything in SD10.
- D-054's questions: who investigates a failure, who may read the record, how long it is kept, how it is deleted and who is alerted. Not needed now, but needed before real data. D-054 isn't complete until the mechanism is independently verified (D-078).
- Password change, password reset and disabling a user (D-085).
- The controls of `postgres` and `ppg_backup` (D9).
- How long the service record, the failure file and the copied logs are kept (`OI-011`).

## SD12. Scope for the follow-up Codex check

**NOT AUTHORIZED.** On 24 Dec 2026 you wrote: "Do not start Codex or any external review." This section only says what such a check would need. **No package for this issue exists, and nothing was sent.**

**Purpose:** an independent, read-only check of revision 5, third issue (D-097). Codex hasn't seen this design in revision 3, 4 or 5. Findings only: Codex changes nothing, and its answer permits no code change. **Needs your separate approval** (PO-R4-27).

**How it would run:** as the first review ended up: one text file, no project folder, no file or command tool, no database. The file goes to OpenAI's service. You see the file list first.

**What must be true before anything is sent.** The second issue said here that the package holds no secrets and no real data. **The second part was wrong:** files of the package hold the real code of an FCP (EV11, E-13). This document doesn't repeat that code.

| Needed | State on 24 Dec 2026 |
|---|---|
| In copies, a placeholder stands in the place of the real code, of codes made from it, of other codes that could be real, of the partner organization's name and of personal Windows paths. The project's own files don't change | **VERIFIED by counting, without showing the code:** it stands in three test files (`fcp-code`, `organization-country`, `country-approval`), in `code-formats.ts` and in `app/README.md`; also in `DECISION_LOG.md`. The 15 cleaned copies of 20 Dec 2026 were made for another package and leave out `app/src/` |
| Codex is told that such copies are for reading only and prove no test result | To be written into the package |
| The operating system itself shows Codex only the package. A read-only mode or an instruction isn't enough (your instruction of 20 Dec 2026) | **Not shown on this PC. OPEN** |
| A new list of the files, with the SHA-256 of each | **Doesn't exist.** `OI-017_REV5_ISSUE2_D_CODEX_PACKAGE_MANIFEST_2026-12-19.md` belongs to the second issue and doesn't fit this one |
| Your approval of this one run and of the exact files | **Not given** |

**The package was too small once (H-06),** so the new list must name every file with its reason and its finding. Because the package is larger now, it may have to go in several parts. Each part then names the others.

**What the files would hold:**

| Area | Contents |
|---|---|
| The design | This issue; the second issue with its Decision Pack and remediation matrix; the first issue of revision 5 with its Decision Pack; revisions 3 and 4 for comparison; the reports of both experiments |
| Earlier reviews | Both Codex answers on revision 2, unedited; the independent review of revision 3 |
| Rules | ADR-001 §3 to §3.6, §4.6.9 item 7, §5 to §5.2, §7, §8.2 to §8.5.4, §10, §12, §14.1, §14.2 (the tests in SD8.4 and SD8.5), §16; the decisions in EV5; `OI-021`; `SECURITY_GOVERNANCE.md` §2, §5, §10 |
| Database, as built | `app/db/migrations/0001` to `0005` and `approved.sha256`; `app/db/install/*.sql`. **`0006` doesn't exist** |
| Application and tests | All of `app/src/` except `countries.ts`; `app/public/app.js`; **all 29 files of `app/test/` with their contents**; all eleven scripts, `check.ts` and `seed-dev.ts` included; `package.json`, `README.md`; the build plan, the test history and the readiness gates |

**Questions:**
1. F-01 to F-09 and the points of the second answer: is each one solved, partly solved or not solved? With the place in the text.
2. SD4.3: is there any order of errors, timeouts, lost connections and failed saves in which PPG says "signed out" while the session is valid, or stays silent about a failure that the table doesn't name? Do SD4.3, SD4.5, T14 and EV3 agree in every row? Can a line name someone the database hasn't confirmed? Can "no session" still be a false answer (SD4.2, point 1)?
3. Is `end_session` acceptable, with no database record and only for `ppg_login`?
4. SD4.6: do the two calls keep D-098 (5) for case 1? Does case 2 do what PO-R4-06 says? Can a removal still be saved without a database record?
5. SD3.2: are both lists of exceptions right for every caller in `0003` to `0005`? Can any function still hide the refusal?
6. SD2.7: can the clean-up end a valid session, or delay or undo a sign-in or a logout?
7. SD7: can a stop that PPG noticed get lost in a way that SD7.5 doesn't name? Does the rule on the start of Windows do what SD7.1 says, and which source for that time is reliable? Are H1 to H4 enough for a pilot? SD7.6: which attack, or which order of messages, do its rules miss, and is a decision or a piece of evidence missing from part 7? Do the rules for an unconfirmed `started` (part 4) hold in every order of lost answer, crash, late line and a witness that was put back? Can PPG serve after an unapproved change in a way that SD7.2 and SD7.3 don't admit? Is the right to read the numbers of `ddl_log` harmless, and is it acceptable for development that a `GRANT` without effect stops PPG?
8. SD8 to SD10: is a file, a test, an ADR section or a powerful account still missing? Is the order of `0006` right? Does SD8.5 lose the protection of any existing test? Does SD8.6 follow PO-R4-14 and your confirmed reading of "the required existing tests" (A9)?
9. Does anything new conflict with a CONFIRMED decision, or present a proposal as decided?
10. H-01 to H-06: is each one resolved, partly resolved or not, in the design? Does the matrix of the second issue claim too much?
11. SD4.7: is any failed logout missing from the four results? SD2.8: can PPG reach a real person in spite of the safeguards? SD7.9: which order of messages breaks a state? SD8.7 and SD8.8: can a test reach the wrong database, or pass without having run?
12. A7 to A9 and SD7.10: does the text do what each decision and each confirmed reading says, no more and no less? Is there an order of events in which PPG serves after a noticed drift stop while a session from before it still works? Can `approve-state` report success although sessions are left? Is it right that the superuser ends them, without an event in the database's audit trail? Does `sessions_exist` tell an attacker anything useful?

13. **The second issue:** SD7.11: can PPG serve on PostgreSQL after the end of the exception, or can anything but a change of the code move that end? SD7.10 point 6: can the three records agree although sessions are left, or name a recovery that didn't happen? Can a value slip into the statement that is logged? SD8.7: can two test groups share a database, or a group count as passed without its own? Does the contradiction list in EV10, with the changes in EV11, leave one out?
14. **The third issue:** EV11: is an error of the second issue missing, or corrected wrongly? SD7.4: can `approve-state` end all sessions outside the types A to E, or name a drift stop that didn't happen? SD7.12: is the false alarm described rightly, now that DP-10 isn't adopted? SD7.14: is one of the three requirements incomplete, or does the text present a mechanism as selected? SD7.15: is the list of hidden settings complete and right for PostgreSQL 18.7, and does any passage still assume that `ppg_app` can read them? SD7.13: is an attack path or an affected setting missing? SD8.7: do the 109 groups match the test files, one by one?

**Outside the scope:** the parts that didn't change, the password method and numbers, writing code, choosing a host (`OI-124`). The SQL of `0006` gets its own review when it exists.

**Expected answer:** one line per question 1 item; new findings as Critical, High, Medium or Low, each with the place and how it goes wrong; then one verdict: FIT, FIT WITH CONDITIONS or NOT FIT to build in B6. Saved as a separate review record. No finding is fixed before you have seen it.

---

# Part C: technical evaluation (18 Dec 2026)

Claude's own evaluation. It can't replace a Codex check.

## EV1. Alternatives compared

"Migration risk" means the risk of adding or changing it later.

### EV1.1 Who may ask for a session (question 1)

| Option | Security | Reliability and speed | Upkeep | Migration risk | Result |
|---|---|---|---|---|---|
| 1. One account for everything | An injected command on any page signs in as anyone | Simplest | None | Low | Rejected: it defeats database-level isolation |
| 1b. One account, and the sign-in functions ask for an application secret | Stops injection while the secret is unknown | Good | A home-made password check beside PostgreSQL's own | Low | Rejected: an account with a password does the same, better tested |
| **2. A separate account, `ppg_login`** | Stops injection on ordinary pages. Doesn't stop a takeover of the server | One or two more connections; no measurable delay expected | One more account in the setup, checks and tests | Low: no user data changes | **Recommended** |
| 2b. Option 2 in a separate program | Also protects when the main application is taken over | One more program that can fail | Medium | Low: the same database design | Later, with the pilot host |
| 3. The database makes the final comparison | Strongest: a takeover reaches only people who sign in or are signed in meanwhile, and no stored hash leaves the database | Good | One more secret; a value as good as a password travels to the database | Medium, without password resets | Not now: it conflicts with D-053. Ask the specialist by name |

### EV1.2 A failed logout (question 2, F-01)

**How the session ends although recording fails:**

| Option | A timeout of the failure row | Lost connection, failed save | Who it names | Result |
|---|---|---|---|---|
| Catch all ordinary errors inside the function (revision 2) | **Undoes the logout** | Undoes the logout | The session's person | Rejected: F-01 |
| Catch the timeout by name as well | The logout stands | Still undone | The same | Rejected. PostgreSQL calls it "often unwise", and doesn't say whether the time limit still works afterwards. It also breaks §7.1 |
| End the session first, record afterwards | The logout stands | The logout stands | **Nobody:** the session is gone, so the application would have to name the person, and could name anyone | Rejected |
| Record first, end afterwards, separately | The logout stands | The logout stands | The session's person | Rejected: rows could exist for sessions that never ended, and injected commands could add any number of them |
| **Record and end together; if that isn't confirmed, end alone** | The logout stands, in step 3 | The logout stands, in step 3 | The session's person | **Recommended** |

**Where the record is kept:**

| Option | Works when the database is the problem | The application can't change it | Weakness | Result |
|---|---|---|---|---|
| File only (today) | Yes | No | Whoever controls the application can rewrite it. One process per file | Not enough alone |
| Database only | **No** | Yes | Fails exactly when it is needed most. D-078 asks for a database version, not for a replacement | Not enough alone |
| The database server's own log | Partly | Yes | No structure, replaced over time, read only by the superuser | Rejected |
| **Both, linked by an ID** | Yes | The database copy: yes | One incident is in two places; the ID and the rules in SD4.4 settle that | **Recommended** |

**What is written when PPG couldn't find out who asked (L11):**

| Option | Result |
|---|---|
| Nothing | Rejected: the failure leaves no lasting trace (F-03) |
| One line per request, without a person | Rejected: while the database is down, anyone can fill the file with made-up tokens |
| The person from the request, the browser or PPG's memory | Rejected: nobody has confirmed it at that moment |
| The token's fingerprint, to look it up later | Rejected: session data in a file, possible for made-up tokens too, and useless once the session has been cleaned up |
| End the session through `ppg_login` anyway | Rejected: whenever PPG is overloaded, sessions would end without a database record. It would also change today's answer, after which the session is still valid |
| One line without a person, at most one in 10 minutes (revision 3) | Replaced: it shows that such a failure happened, but further ones are silent (H-01) |
| **One line at once, then a number for the rest of the 10 minutes** (revision 4) | **Decided: PO-R4-03.** It names nobody, can't be used to fill the file, and leaves no failure silent while PPG lives. Its price: the number is lost if PPG ends without an orderly end |

**What the file says when no step confirmed the end (L10a, L10b):**

| Option | Result |
|---|---|
| One value, `unknown`, for both | Rejected. If every step certainly failed, PPG knows that it ended nothing. "Unknown" would hide that the session is probably still open |
| "Still open" when every step failed | Rejected: another logout or the end time may have ended it meanwhile. PPG knows only what it did itself |
| **`not_ended` for what this logout certainly didn't do, `unknown` for a step without an answer** | **Recommended** |

**A logout while the drift check has stopped PPG (L12a):**

| Option | Result |
|---|---|
| Let logouts through | Rejected: PPG would write to a database it no longer trusts. D-056 stops affected operations |
| A line in the failure file that names the person | Rejected: PPG asks the database nothing while it is stopped, so it could name nobody |
| **Counted as in L11, without a person** (revision 4) | **Decided: PO-R4-04,** with the next row. It needs no database |
| **Refuse, and say that the logout wasn't carried out** | **Decided: PO-R4-04.** The session then ends in the recovery (SD7.10) |

### EV1.3 How the allow-list is enforced (question 3)

| Option | Result |
|---|---|
| A document only | Rejected: nothing would stop a mistake |
| A table of allowed operations that the functions read at run time | Rejected: a second copy of PostgreSQL's own rights, and the two can disagree |
| **Database rights, one list in the application, and a test that compares them** | **Recommended** |

### EV1.4 The drift stop (question 4, F-05)

| Option | Security | Availability | Result |
|---|---|---|---|
| Resume by itself when the structure matches again | A protection switched off and on again goes unnoticed | Best | Rejected: D-056 requires a resolution process |
| Your approval, as a written procedure only (the first version) | The same gap: technically PPG would resume anyway | Good | Rejected |
| A stop file that must be absent (revision 2) | Deleting it, or failing to write it, restarts PPG | Good | Rejected: F-05 |
| A stop row in the database | It lies in the place that has just lost its trust, and `ppg_app` would need a right to write it | Good | Rejected |
| **A service record that must be present and must show that the last run ended well** | A missing or damaged record stops PPG, and so does a run without an orderly end. Limits: SD7.5 | One more step after each window, each crash and each reported start of Windows | **Recommended for development.** Before the pilot: H1 to H4 of SD7.5 |

**How a stop survives the end of PPG, a power cut or an older copy.** No way on this PC covers all of them:

| Way | Helps with | Doesn't help with, or fails when | Result |
|---|---|---|---|
| Write the stop only when it is noticed (first version of this revision) | A stop whose line could be written | PPG ends, or the disk is full, before the line is written | Rejected |
| A rule for people: no restart before the investigation | People who know it | An automatic restart doesn't know it | Rejected as the only way |
| A permit that runs out and is renewed after each good check | A long stop | A restart before it runs out still serves | Rejected |
| **1. Write `started` before serving; only an orderly end without a difference clears it** | A crash of PPG, a forced end, an automatic restart, a full disk, a reported write error | The disk loses a line it reported as saved; an older copy is put back | **Proposed. Needed, but not enough alone** |
| 2. Read the line back before serving | An error that shows at once | The answer can come from memory instead of the disk. It proves nothing about a power cut | Not used as proof |
| 3. Reserve disk space for the line in advance | A full disk | Everything else | Not needed beside 1 |
| 4. Switch off the disk's write cache in Windows | Fewer lost lines, if the disk obeys | Many disks don't show whether they obey. Slower for the whole PC, and a Windows setting that needs your approval | Not now. Part of H1 |
| **5. Trust no older line after a new start of Windows** | A loss that comes with a new start of Windows, **if Windows reports that start:** normally after a power cut, a crash of Windows or a forced switch-off | Windows keeps running; its start time is missing, wrong or was changed; "Shut down" with Fast Startup and hibernation probably don't count. No source is chosen (SD7.1). Price: an approval after each reported start of Windows | **Proposed, together with 1** |
| 6. An approval for every start of PPG | As 5, and some more cases | An older copy that ends with an approval. Ordinary restarts would need you each time | Not proposed: little gain over 5 |
| 7. Windows' own event log | It may show that Windows ended unexpectedly | It lies on the same disk and can be cleared. Microsoft says that after a power loss the entry may be missing ([Event 41](https://learn.microsoft.com/en-us/troubleshoot/windows-client/performance/event-id-41-restart)) | Evidence for the recovery, not a condition |
| 8. A counter in PPG's database | An older copy of the file alone | It lies on the same disk and is lost in the same power cut. A new write right for `ppg_app`, in the place that has just lost its trust | Not proposed |
| 9. A second file on another disk | Loss or an older copy of one of the two | This PC has one disk. The same person controls both | Not possible here |
| **10. Storage that keeps confirmed writes, shown by a test (H1)** | Power cut | An older copy; whoever controls the computer | **Needed before the pilot** |
| **11. An outside witness (H2, H3)** | Lost line, older copy, whole computer put back; shows most changes by whoever controls the computer | That computer or the network is down: PPG doesn't start. Whoever controls the witness too. A copy made after the last check-in. **Its protocol isn't decided (SD7.6)** | **Needed before the pilot** |

| How an undone change is noticed | Result |
|---|---|
| Check more often | Makes the gap smaller, never closes it. Not decided |
| A superuser-owned function that reports on `ddl_log` | Rejected: `ppg_app` would call code that runs with full rights |
| Only the operator's `verify` | Rejected as the only way: it depends on someone running it |
| **`ppg_app` reads only the numbers of `ddl_log`** | **Recommended:** no new function, and nothing about the contents. It sees structure changes only, so it doesn't close SD7.13 |
| Compare PostgreSQL's own change counters ("mitigation 2") | Tested on 19 Dec 2026. **You did NOT approve it** (A9), and nothing here uses it. Results: SD7.13 |
| Read the server's log automatically ("mitigation 3") | Tested on 19 Dec 2026. **You did NOT approve it** (A9), and nothing here uses it. Results: SD7.13 |

### EV1.5 Joining ADR-001 (question 5)

| Option | Result |
|---|---|
| Change ADR-001's text | Rejected: the approved text and its SHA-256 would change |
| A full new revision of ADR-001 | Rejected: about 370 KB would need a new review and approval for a few sections |
| A separate ADR-002 | Possible, but D-097 places the login redesign in **the** ADR, and two records would then govern the same accounts and functions |
| Leave it in the research folder | Rejected: `README.md` describes that folder as evidence, not decisions |
| **An addendum with its own SHA-256 and decision** | **Recommended:** the approved text stays intact, and the header note for D-102 is an existing example |

### EV1.6 Other engineering points

| Point | Alternatives | Choice |
|---|---|---|
| Events without a person or role (SD3.2) | Lock the session row: PostgreSQL asks for an `UPDATE` right for that ([`SELECT`](https://www.postgresql.org/docs/18/sql-select.html)), which §3.4 refuses. Make logout wait for running requests: a slow request could delay a logout. Pass the person as a parameter: a faulty function could then name anyone | **`write_event` refuses** |
| Removing an assignment (SD4.6) | Catch the timeout by name: allows a removal without any record. Remove alone as a last step, as for logout: this is option (b) of case 2 | **Two calls** for case 1. **Case 2 is decided:** without any record, no removal (PO-R4-06) |
| Expired sessions (SD2.7) | Inside the sign-in transaction: a clash between two clean-ups would make a sign-in fail. Only in change windows: rows stay for weeks. A scheduled job: needs its own identity (§4.7), not worth it yet | **After each sign-in, in its own transaction** |
| Password hashing | Keep `scryptSync`: every other request waits. A separate hashing program: more to run, no need yet | **Asynchronous `scrypt`**, part of Node |

### EV1.7 Who ends all sessions in a recovery (PO-R4-04, PO-R5-01)

| Way | For | Against | Result |
|---|---|---|---|
| PPG does it itself, at its first start after the approval | No extra step for the operator | PPG would need a standing right to sign everyone out, which a takeover or an injected command could use at any time. An approval would exist before the sessions are gone | Rejected |
| The operator deletes them by hand | Nothing to build | Easily forgotten, and nothing stops PPG from serving | Rejected |
| The migration account, in a change window | No superuser | Opens the most powerful window for a routine step, and each recovery would need one | Rejected |
| A time limit: PPG ignores sessions older than the recovery | No deletion | The check would have to go into `session_user_id()`, which every request uses. It trusts two clocks | Rejected |
| A function in the database that deletes them and writes one audit event | The audit trail shows it | `write_event` needs one more exception, for an event without a person, made by a superuser. Deletion and event would share one transaction, which is an advantage | **Not chosen for development. Asked again before the pilot** (SD11) |
| **`approve-state` deletes them as superuser, confirms it, and PPG checks again** | No new right that could be misused; the order is fixed; PPG can't serve if it fails | One more use of the superuser. No event in the database's audit trail, only the service record, the approval record and the server's log, tied together by one reference | **Approved as an entry of SD6 for development (PO-R4-11), for the recovery types A to E only (PO-R5-03).** The steps are a proposal |

### EV1.8 How the exception ends by itself (PO-R4-19)

| Way | For | Against | Result |
|---|---|---|---|
| A date in a document | Nothing to build | Nothing happens on that day. You asked for an automatic end | Rejected |
| A date in PPG's settings | Easy to change | Whoever runs PPG could put it off without you | Rejected |
| A date in the database | One place | `ppg_app` would read it from the place that has lost its trust in a stop, and each copy could differ | Rejected |
| **A date and a mark in PPG's code, checked at the start and at every request** | Can't be changed without a commit. Needs no database. Works while PPG runs | Whoever changes the code or the clock can get around it. The mark for B9 must be set by a person | **The date and the mark in the code are decided** (your words, A9). How PPG checks them is a proposal (SD7.11) |

## EV2. Defects found in the first version

All were corrected in revision 2, in this document only. No. 1 also concerns an approved migration, so its real fix needs `0006`. The defects of revision 2 are in EV6.

| # | Weight | Found | Evidence | Corrected in |
|---|---|---|---|---|
| 1 | **High** (revision 2 said Medium) | An action can be saved with an audit event that names nobody, if its session ends at that moment. **This exists in `0003` already**, and the first version missed it | `0003` lines 160 to 175; `0004` lines 66 to 94; PostgreSQL §36.7. Read, not run | SD3.2 |
| 2 | Medium | SD6 said everything outside the list is refused, also for the migration account. Wrong: in a window it can change all of PPG's data and security code | ADR-001 §3.6 | SD6, A3 |
| 3 | Medium | The right to call `create_user` would have stayed in place between windows | ADR-001 §8.5.3, option M2 (D-082) | SD5, SD8 |
| 4 | Medium | `OI-021` was one line, without what must be designed or tested | D-088; RG-8; ADR-001 §16 | SD10, A4 |
| 5 | Medium | Nothing said that hashing must not block the application | `auth.ts` line 20; measured (EV4) | SD2.1 |
| 6 | Medium | After a drift stop PPG would have resumed by itself once the structure matched, and nobody had to judge the damage | D-056; the first version's own "limit" | SD7 |
| 7 | Low | The clock for a session's end wasn't named. With the wrong one, very short sessions fail at sign-in | `auth.test.ts` line 56; ADR-001 §5.1 | SD2.2 |
| 8 | Low | Two transactions per request didn't fit ADR-001 §5 | §5, steps 1 to 6 | SD3.1 |
| 9 | Low | "No documented need" to end another person's session was wrong | `SECURITY_GOVERNANCE.md` §10; candidate 20 | SD6, A3 |
| 10 | Low | The log rule covered only the application's log and the detail field, not the message or the database server's log | `pg`'s error type; `01_cluster.sql` | SD3.1 |
| 11 | Low | The failure row accepted any action name, and the two records could be matched only by time | — | SD4.4 |
| 12 | Low | `verify` alone was named as evidence, but it misses three kinds of change | Test history G-1 to G-3 | SD7 |
| 13 | Low | Creating a platform administrator left no audit event | `seed-dev.ts`; `SECURITY_GOVERNANCE.md` §5 | SD5 |
| 14 | Low | The options table said "blocked" without saying that an attacked page can still act as its own user | ADR-001 §5.2 | SD2.4 |
| 15 | Low | The lists of files and ADR sections to change were incomplete | The setup scripts and checks | SD8, SD9 |

## EV3. Risks that remain

**Four of them can't be removed under your approved decisions, or by any design. They are marked "No".**

**The last column says where each risk stands. "Accepted" stands there only where you accepted that risk by name.** The second issue called the column "Accepted for", which made open risks look accepted (EV11, E-06).

| # | Risk | Limited by | Can it be removed? | State |
|---|---|---|---|---|
| 1 | A takeover of the application server allows signing in as anyone whose email is known | `ppg_login`; an audit event per sign-in; the safeguards of SD2.8 | **No,** under D-053. SD2.5 can limit it further | **Accepted by the Product Owner for synthetic local development only** (PO-R4-05), until B9 is finished or 31 March 2027. **No effect before the five safeguards are built and tested.** Not for a pilot or real users |
| 2 | Stored hashes can be read through `ppg_login` without a trace | Only known emails; only on this PC | Partly: the attempt counter leaves a trace. The application must get the hash (D-053) | It follows from D-053. **I found no decision that accepts it by name:** PO-R4-05 covers F-02 only. Development only. SD10.1 item 1 |
| 3 | No limit on sign-in attempts, no second step, no way to disable an account | `127.0.0.1` and synthetic users only | Yes, later (D-079, D-088, D-085) | Left for later by those decisions, **not accepted as a risk.** Development only. SD10 |
| 4 | If the database can't be reached or can save nothing, a logout can't end the session (L10a, L11), or PPG can't tell whether it did (L10b). While the drift check has stopped PPG, no logout runs at all (L12a). The browser has forgotten the session, so the person can't try again there | Its end after at most 8 hours; the person is told that the server didn't confirm; a line or a number in the file, except in the cases N1 to N4 of SD4.7 | **No,** by any design, while the database doesn't answer. The drift stop follows from D-056. **After a drift stop the session is ended before PPG serves again** (SD7.10) | Development (PO-R4-02, PO-R4-04). For a pilot it must be looked at again |
| 5 | The last logout step leaves no database record (L4, L9, and L6 after a failed step 2). If the file fails too (L13), nothing lasting shows that logout. If PPG ends just then (L14b), the attempt line shows only that it tried | Only `ppg_login`, only with the token; the attempt line and the result line; the `SECURITY` warning | **No,** if a record must never keep a session open (D-054) | Development only (PO-R4-01). **Before a pilot a record outside PPG's computer is required** |
| 6 | If neither record of removing an FCP assignment can be saved, the person keeps access until a later try succeeds | The administrator is told that it failed and that trying again is safe | Not while both records must be possible | **Decided: PO-R4-06** |
| 7 | A request already running when its session ends may still finish | Its event names the person; D-086, D-087 | Only by ending running work, which D-087 doesn't adopt | As decided |
| 8 | The migration account during a window, the superuser and the computer's administrator can do everything | Approval, logs, review after each window | **No,** at the database level | The migration account in a window: as decided (D-082, D-093). **The superuser and the computer's administrator: OPEN, accepted by nobody** (your words, A9; D9; SD7.13, R2 to R4). **I found no record of the log review that §8.5.4 item 4 asks for after the five windows so far** |
| 9 | Some changes made and undone between two checks, or while PPG is off, go unnoticed (SD7.2). What PPG never noticed, it can't remember | The server's log and its review, **but not reliably:** it misses a change hidden in a code block of `ppg_app`, and a superuser can connect with the log switched off (SD7.13) | Not inside the database | **OPEN. Accepted by nobody, and it blocks B6's acceptance** (your words, A9; SD7.13, R1). Before the pilot: logs copied elsewhere |
| 10 | Whoever controls the application's computer can rewrite the failure file and the service record. **Anyone or anything that puts back an older copy of the service record can make PPG serve without the approval it needs** (SD7.5, T22.17 (c)) | The number of the last structure change; the rule on the start of Windows; the fingerprint noted elsewhere, if someone compares it | Not on this PC. Later partly by the outside witness (H2, H3), once its protocol is decided, built and tested (SD7.6) | **Accepted as a temporary exception** for made-up data on this PC, until B9 is finished or 31 March 2027 (PO-R4-19). Not for a pilot |
| 11 | An injected command can stop PPG on purpose (SD7.2), and again after every recovery. **Each time everyone is signed out,** because the recovery ends all sessions | No data is exposed; the log names the account; T22.14 shows it | Yes, by ignoring entries of PPG's own accounts | **Accepted for synthetic local development only** (PO-R4-10). Asked again before any pilot |
| 12 | After every crash of PPG and every new start of Windows that Windows reports, also a planned one, PPG stays stopped until you approve, and everyone signs in again (SD7.1, SD7.10) | Route D is short if the logs are complete; in development nobody waits | Yes, at the price that a stop could be lost | **Decided for development** (PO-R4-17, PO-R4-18, PO-R5-01). Decide again before the pilot |
| 13 | **The disk can lose a line it reported as saved** (SD7.5). If that is `started`, PPG can serve without the approval it needs. The same can happen to the failure file and to a saved logout (SD4.3) | After a power cut: the rule on the start of Windows, for the service record only, and only if Windows reports the start. T22.6 tests ordinary starts; for a real power cut it stays unproven until T22.21. If Windows keeps running: nothing | Not by PPG. By H1 and H2, once they exist and are tested | **For the service record: accepted as a temporary exception** for made-up data on this PC, until B9 is finished or 31 March 2027 (PO-R4-19). For the failure file: N3, development only (PO-R4-01). **For a saved logout, or the deletion of all sessions, that the disk loses: OPEN,** because SD7.5 doesn't name it (SD7.10). **H1 and H2 are needed before the pilot** (`OI-124`) |
| 14 | **A failed logout doesn't always leave a lasting record, or one with a name:** nobody could be identified (L11, L12a: a line and a number, no name), the file failed and there is no failure row (N1), PPG ended first (N2), the disk lost the line (N3), or the request never arrived (N4). **So a missing record never proves a successful logout** | The number; the attempt line; the server's `SECURITY` warning; the stop at the next start; the rule in SD4.3 on what counts as proof | Not completely, by any design on one computer | Development only (PO-R4-01 to PO-R4-04). You accepted the lost times and the lost number by name (PO-R4-03) |
| 15 | Nothing here has run on PostgreSQL | The tests of SD8.4 | Yes, in B6 | — |
| 16 | **A drift stop that PPG noticed but couldn't write down looks like a crash** (SD7.1) | All sessions end in every recovery, so old ones don't survive it | Yes, through PO-R5-01, except in the cases of no. 10 and no. 13, where PPG serves without any recovery | **Decided** (PO-R5-01). The rest falls under PO-R4-19 |
| 17 | The database's audit trail doesn't show that the sessions ended in a recovery (SD7.10, point 6) | The service record, your approval record and the server's log, with one reference; T22.30 | Yes, with a function and an event of its own (EV1.7) | **Accepted for Feature 01 in development** (PO-R4-11). Open for a pilot |
| 18 | **PPG can't know that B9 is finished** (SD7.11). Between your confirmation of B9 and the mark in the code, the program itself would go on serving until the date | You confirm B9 first; then the mark comes by an approved code change; the date comes by itself. Proposed: nobody starts PPG between the two | Not by PPG | The order is **decided** (your words, A9). That PPG isn't started in between is a proposal |
| 19 | Whether PPG can tell at all when Windows was started is unknown. If no source works, the rule of PO-R4-18 has nothing to rest on | T22.6; then an approval at every start, as a proposal | By a test | Open until T22.6 |
| 20 | **Creating a test database while PPG runs could stop PPG, or could be allowed so widely that it hides a real change** (SD7.12) | Nothing. You didn't adopt DP-10, the rule proposed for it | Not known: no way is approved | **OPEN. Accepted by nobody. Blocks B6's acceptance.** DP-10 stays PROPOSED, NOT APPROVED |
| 21 | **Nothing in PPG can show who wrote an approval.** Whoever runs `approve-state` on this PC can also write the approval record (SD7.4) | The reference, the fingerprints and your own look at the three records | Not on one PC with one Windows account | **OPEN.** Whether this counts as "approval verified" in development is your question (A0) |
| 22 | **An unexpected database on PPG's PostgreSQL installation isn't detected,** for example a copy of `ppg` (SD7.14, requirement 1) | In the approved setup only the superuser can make a database. **That doesn't remove the concern** (your words, A9) | Not known: no mechanism is selected | **OPEN. Accepted by nobody. Blocks B6's start and acceptance** |
| 23 | **A database can grant access to accounts or roles that aren't on its approved access list, and nobody notices** (SD7.14, requirement 2) | `verify` compares the list of `ppg`, when somebody runs it. A test database is checked once, when it is made. Nothing looks at the others | Not known: no mechanism is selected | **OPEN. Accepted by nobody. Blocks B6's start and acceptance** |
| 24 | **Unauthorized connection attempts, and unauthorized connections that succeed, can go unnoticed** (SD7.14, requirement 3) | The connection rules refuse what they don't allow. The server's log records connections, but nothing compares it with what is authorized, and no review for this is decided | Not known: no mechanism is selected | **OPEN. Accepted by nobody. Blocks B6's start and acceptance** |
| 25 | **A change to one of the 24 PostgreSQL settings that `ppg_app` can't read isn't noticed, also when it stays in place** (SD7.15, the hidden-settings gap). By PostgreSQL's source code; not tested on our server. **It is a gap of its own, not a part of no. 8 or 9** | Nothing reliable. `verify` looks at two of the 24, for one word, when somebody runs it as superuser | Not known: no solution is selected | **OPEN. Accepted by nobody. Blocks B6's start and acceptance** |

## EV4. What was checked

**Confirmed in the sources:**
- The grants in SD1 exist as stated; no sign-in, logout, profile or user-creation function exists in `0001` to `0005`.
- `ppg_app` is a member of nothing and has no right on `users` or `sessions`, so option 2 closes the injection path as described.
- `write_event` takes the actor only from the session (SD4.1). All its callers were checked against the new refusals (SD3.2).
- No PPG function removes a membership or changes the platform-administrator flag (`0003` lines 209 to 214).
- The decisions named at the top say what this document says they say. Their IDs, the migration numbers, the ADR sections and the code lines cited were looked up.
- PostgreSQL 18's documentation was read on 18 Dec 2026 for: function snapshots, error handlers, own error codes, the four timeouts, client checks, event-trigger coverage, `GRANT` without the right to grant, replacing a function, row locks and `session_user`.

**Not stated in PostgreSQL's documentation, so not relied on:** whether the statement time limit works again after a cancelled statement was caught. That the two kinds of advisory-lock numbers don't overlap comes from a summary of the page, not from its exact text; B6 checks it.

**Unverified, so B6 must test it:**
- What PostgreSQL answers when PPG asks to save a transaction that had already failed. Its page on [`COMMIT`](https://www.postgresql.org/docs/18/sql-commit.html) doesn't say. PPG must accept only a confirmed save (SD4.3).
- Whether Windows leaves PPG time for an orderly end at a restart. I found no statement on it. Node's documentation, which I have only from a summary, speaks of about 10 seconds after the console window is closed. Nothing in SD7 relies on either.
- Which source tells reliably when Windows was started, and whether "Shut down" with Fast Startup, sleep and hibernation count as a new start. Microsoft's pages on the start time, on the time since the start and on Fast Startup don't say. What this PC's own log shows is in SD7.1. SD7.1 relies on the answer, so T22.6 must show it for ordinary starts and T22.21 for power cuts.

**Read for the third round (18 Dec 2026):**
- Microsoft's pages on Fast Startup, on `LastBootUpTime` and on updates with Fast Startup. I have these from a summary with short quotations, not from their full text.
- This PC's event log of the last 30 days, two reported start times and the Fast Startup setting, read only (SD7.1).
- RFC 9846 (TLS 1.3), the passages named in SD7.6, and RFC 9162 §1, from their text. RFC 3161 and Node's pages from a summary with short quotations.
- The decisions D-054 and D-056, ADR-001 §12, T22 and T23, and the build plan's steps B5 to B9, from their text.

**Read for the drift stop in the second round (18 Dec 2026):** PostgreSQL 18 §28.1 on disks that lose confirmed writes; Microsoft's pages on writing a file through, on file caching, on the time since Windows was started, and on Event 41.

**Looked up on this PC, without changing anything:** one internal solid-state disk (NVMe), no second disk; Fast Startup is on. Windows gave no answer about the disk's write cache and its protection against power loss. **So whether this disk keeps confirmed writes is unknown.** No power cut, restart or write test was made.

**The inventory of the second round:** see SD8.5 for how the 29 test files were counted and read. In the third round the files were counted and searched again: 29 files, 22 with a direct SQLite connection, and the same 24 affected. The scripts in `app/scripts/` were searched for the numbers of ADR-001's tests; no script was run.

**Checked again in the first round:** what the browser shows and that it forgets the session in every case (`app/public/app.js` lines 227 to 245); that PPG has no orderly end today (`app/src/server.ts`); the wording of D-054, D-056 and D-098 (5), of Codex's findings F-01 to F-09, and of ADR-001's tests T14, T16, T17, T22, T23 and T35.

**Measured on this PC, in memory, with the provisional settings:** one password check takes about 49 ms and 16 MB. Twenty in a row with `scryptSync` made other work wait up to 1,043 ms. Twenty at once with the asynchronous form finished in 345 ms, and other work waited up to 13 ms. One run; only the size of the difference matters.

**Not checked:** nothing in SD1 to SD7 has been run on PostgreSQL. The problems in `0003` (SD3.2) and `0004` (SD4.6) are shown by reading, not by reproducing them.

**Read for revision 4 (19 Dec 2026), nothing run:** the independent review of revision 3; D-051, D-053, D-054, D-056, D-078 to D-092, D-098, D-101 to D-103 in full; all eleven scripts and the setup SQL; `0003` to `0005` for every caller of `write_event`; the 29 test files for their test servers and databases; `failure-record.ts`, `config.ts`, `server.ts`, `app.ts`. **No Windows setting was read again, no source for its start was tested, and no product for a witness was looked for.**

**Read for the first issue of revision 5 (19 Dec 2026), nothing run:** revision 4 in full; your seven decisions as given in the conversation; `0002` and `0003` for the table `sessions` and who has rights on it; `01_cluster.sql`, `window_open.sql` and `window_close.sql`; `pg-dev.ts` in full; the logout part of `app.js`; `failure-record.ts`; D-054, D-056, D-078, D-080, D-083, D-091, D-097, D-103; ADR-001 §7.5, §8.4, §8.5.4, §14.1 and its tests T14, T22, T23, T24 and T35. **The steps of SD7.10 were thought through against each order of failures, not tried out.**

**Read for the second issue (19 Dec 2026), nothing run:** the first issue in full; your eleven answers; D-054, D-056, D-076, D-080, D-089, D-091, D-095, D-097, D-098, D-101 and D-103; ADR-001 §14.1, T17, T21, T22 and T23; the build plan's steps B1 to B9; the logging settings in `01_cluster.sql` (lines 37 to 59) and where `pg-dev.ts` lets the server write its log (line 176); the five test files with two test servers. **Not tried out:** whether the server's log shows the passage of SD7.10 point 6 as described, whether `approve-state` can read it back at once, and how long 26 copies take. (The number 26 was wrong: EV11, E-01.)

**Read for the third issue (24 Dec 2026), nothing run:** the second issue in full; your later words (A9), word for word; the reports of both experiments; the parts of the options report and its clarification on the open risks and on test databases; D-040, D-056, D-073, D-074, D-079, D-080, D-082, D-083, D-085, D-088 to D-093 and D-104; ADR-001 §8.4, §8.5.4 and §14.1; the test files, for every place that gets a clean database today; `checks.sql`; the parts of `pg-lifecycle.ts` and `pg-dev.ts` that make, drop and compare databases. **The code hasn't changed since commit `69fd1bc`** (18 Dec 2026), so the line numbers of the second issue still fit. **Which of these are verified, reported, assumed or open: EV12.**

**Read for the change after your decision on DP-10 (24 Dec 2026), nothing run:** `checks.sql`, `01_cluster.sql` and `pg-test-db.ts`; the parts of `pg-lifecycle.ts` and `pg-cluster.ts` on databases and connections; ADR-001 §3.2a, §3.2c and §8.4, and what §14.1 says on database rights; `SECURITY_GOVERNANCE.md` §10; the text of D-056. Also PostgreSQL 18's pages on [privileges](https://www.postgresql.org/docs/18/ddl-priv.html), [role attributes](https://www.postgresql.org/docs/18/role-attributes.html) and [logging](https://www.postgresql.org/docs/18/runtime-config-logging.html). I have these pages from a summary, not from their full text.

**Read for the hidden settings (25 Dec 2026), nothing run:** three files of PostgreSQL 18.7's source code, named in SD7.15, through a web reading tool that returned their text: `guc_tables.c` and `guc_funcs.c` whole, and of `guc.c` the two functions that look up one setting. In a first reading the tool had only summarised a part of `guc_tables.c`; that part was then read word for word, and the 24 settings were the same. Also PostgreSQL 18's page on `pg_file_settings`; `01_cluster.sql`, and in `checks.sql` lines 58 to 93 and 264 to 293; ADR-001 §8.4 and its §18, item 44. **Not read:** PostgreSQL's page on the predefined roles, which didn't load that day. **Not tested on PPG's server:** any of it.

## EV5. Approved decisions and proposals

**This design means to change no approved decision.** The first two columns are decided. Everything in the third is a proposal until you approve it, **except where it names one of your decisions of 19 Dec 2026 (A7 to A9).** Those aren't in `DECISION_LOG.md` yet (looked up on 24 Dec 2026). **D-056 isn't fully met on this PC;** you made a temporary exception for the cases of SD7.5, and for nothing else. The contradictions that remain are listed in EV10, with the changes in EV11.

| Decision | What is decided | What this design proposes under it | Still open |
|---|---|---|---|
| D-053 | Passwords are hashed and checked in the application | `ppg_login` and the split sign-in (SD2) | The final method. Risk 1 in EV3 follows from this decision. **Accepted for development only** (PO-R4-05), without effect until the safeguards are built and tested (SD2.8) |
| D-054 | A logout ends the session even if its audit write fails; a separate attempt records the failure; the user is told the truth | Up to three saving steps, table and file, a line before the last step, honest wording; a line and a number when nobody could be identified (SD4). **In four cases there is no lasting record** (SD4.7) | **What the decision covers is ruled** (PO-R4-01 to PO-R4-04, SD4.7). Open: the outside record before a pilot; the independent check of the mechanism (D-078); who investigates, reads, keeps and deletes the record, and who is alerted |
| D-055 | Denials are recorded without typed text or secrets | No change. The new table holds IDs only | — |
| D-056 | Drift stops PPG, and service resumes only through an approved process | The service record; a run without an orderly end and a reported new start of Windows count as a stop (PO-R4-17, PO-R4-18); the number of the last change (PO-R4-10); only you approve (PO-R4-15); all sessions end in every recovery of the types A to E (PO-R4-04, PO-R5-01, PO-R5-03). The way is a proposal (SD7) | **Not fully met on this PC** (SD7.5). **PO-R4-19 makes a temporary exception, which doesn't satisfy D-056** and ends as SD7.11 says. **Open and blocking B6's acceptance: the risks R1 to R4 (SD7.13) and the test-database false alarm (SD7.12). Open and blocking B6's start and acceptance: the three requirements of SD7.14.** Whether those fall under D-056 is open too. **Open by itself, and blocking B6's start and acceptance: the hidden-settings gap (SD7.15).** Also open: the source for the start of Windows; the interval; H1 to H4 before the pilot |
| D-058, D-085 | The reseed never changes existing users; accounts and resets come with their own feature | `create_user` for the reseed only (SD5) | The accounts and roles feature |
| D-078 | The failure record gets a database version, checked by the outside reviewer | `audit_failures` (SD4.4) | **The outside review. Until then D-054 isn't complete** |
| D-079, D-088 | No limits or numbers yet | None set. The 1,000 rows of SD2.7 and the 10 minutes of SD4.5 protect a table and a file; they aren't sign-in limits | The numbers, with `OI-021` |
| D-080 | Privileged operations follow a strict list; ending other people's sessions needs a documented reason | The entries of SD6. The clean-up touches only sessions that give no access any more. Ending one other person's valid session isn't on the list. **Ending all sessions in a recovery is a new entry:** its reasons are PO-R4-04 and PO-R5-01, **its limit is PO-R5-03: only the recovery types A to E,** its audit record is three records with one reference, outside the database's audit trail | For Feature 01 in development: two cases that fit none of the types A to E (SD7.4). For a pilot the list is looked at again |
| D-082 | The migration account has no rights between windows; each window is downtime | The `create_user` right follows the window; `approve-state` after closing | Controls of `postgres` and `ppg_backup` (D9) |
| D-083, D-084 | Backups hold no session data; no reading of audit events without a role matrix | The failure table gets its own backup grant and no read path | The matrix; building D-083 |
| D-086, D-087 | Access ends at the next statement; running work isn't ended | The same. An action whose event isn't written yet is undone (SD3.2) | — |
| D-089 to D-092 | Test arrangement; one test database per run; evidence outside Git; one shared library | One fresh database for each isolated test group, used once (PO-R5-02, which replaces the reading of PO-R4-12 "one for each file"); one target rule; a runner that enforces it (SD8.7) | The reading isn't recorded beside D-091 yet. PO-R4-13: the template. **Whether a test database makes PPG stop: OPEN, because you didn't adopt DP-10 (SD7.12)** |
| D-095 to D-097 | One outside review after the build; the password method waits for it; Codex reviews the sign-in design first | The questions for the specialist in SD2.5; SD12 | A-5 |
| D-098 (5) | Removing an FCP assignment stands when its audit write fails; the failure goes to the failure record | Case 1: two calls instead of a handler (SD4.6) | Nothing here. Case 2, when the failure record fails too, isn't covered by this decision. **PO-R4-06 decides it: no removal.** D-098 (5) is unchanged |
| D-100, D-102 | Adding an FCP writes its event by a trigger; Feature 01's denials | No change. Both pass through the new `write_event` | — |
| D-101 | `OI-017` closes only with your explicit approval | Nothing here closes it | All seven conditions |
| D-103 | Timeouts for `ppg_app`: defaults, not limits | The same values for `ppg_login` (PO-R4-09) | The wider use isn't recorded beside D-103 yet. Checked again in B7 |
| D-104 | `OI-125` is closed administratively. "CONFIRMED covers the closure only. It says nothing about whether the PC was compromised" | Nothing. This design draws no conclusion from it | **Yours, and not decided here:** whether it counts as a suspected takeover in the sense of PO-R4-05 (SD2.8). F-02's status doesn't change, and the open question permits nothing in B6 |

## EV6. From each finding to its correction

"Report" is the consolidated review report of 18 Dec 2026, §6 (kept outside this repository, with both Codex answers and revision 2). All corrections are in this document only: **designed, not built, not tested.**

| Report | Codex finding | Correction | Where | Test |
|---|---|---|---|---|
| 1 | F-01 (High): a timeout undoes the logout | Three transactions. The last one holds no record. No handler | SD4.3, EV1.2 | T14.L3, T14.L4 |
| 2 | Claude's own: the same weakness in `0004` | Case 1: two calls. Case 2: no removal (PO-R4-06) | SD4.6, EV1.6 | T35.1 to T35.4 |
| 3 | F-03 (High; Claude: Medium), second answer: unclear logouts leave no record, and the message may be untrue | A line in every failed or unclear case, or a number where nobody could be identified; the cases without either are N1 to N4 (revision 4); a message that says "could not confirm" | SD4.3, SD4.5, SD4.7 | T14.L3 to T14.L16; three changed tests |
| 4 | Second answer: the reason of a failed failure record is lost | The field `failureRowCause` | SD4.5 | T14.L4 |
| 5 | F-04 (Medium): role not checked, exceptions not tied to a caller | One query for both; `PPG02`; each exception bound to one account | SD3.2 | T16.2, T16.3 |
| 6 | Second answer: the weight of the `0003` gap | High; its fix and logout are in one migration | SD3.2, SD8.2, EV2 | T16.2 |
| 7 | F-05 (Medium): the stop file can fail, be deleted or miss an undone change | A record that must exist and show a good end; the rule on the start of Windows; the number of the last change; the limits are named, with what the pilot needs | SD7, EV1.4 | T22.1 to T22.20, T22.23 to T22.30, T22.32; T22.21 before the pilot. T22.31 isn't written (SD7.12) |
| 8 | F-06 (Medium), F-08 (Medium): missing files, tests and ADR sections; `0006` not described | Longer lists, with every test file by name; contents and order of `0006`; its own SQL review | SD8, SD9 | All of SD8.4 and SD8.5 |
| 9 | F-07 (Medium), F-09 (Low): powerful accounts, access reviews, expired sessions | SD10.1 items 11 to 13, the account table, the clean-up | SD10, SD2.7 | SD10; T17.3 |
| — | F-02 (High): `ppg_login` can open a session without proof of a password | **Not removable under D-053.** It stays a risk. You accepted it for development only, with the limits of SD2.8 (PO-R4-05) | A2, SD2.8, EV3 no. 1 | T17.2, T17.4 |
| — | Second answer: the seed script prints passwords | Made-up users only, now stated | SD5 | — |
| — | Second answer: a person can type a secret into a name or a reason | Accepted: names and reasons are recorded on purpose | — | — |

**State of each Codex finding. None of them is marked as solved.** A finding counts as solved only when its correction has been built, its tests have passed, and Codex has confirmed it. "Answered" means only: this text now says how. Earlier versions of this table said "solved in the design"; that claimed too much.

| Finding | State | What is left |
|---|---|---|
| F-01 | **Answered, not proven** | The forced-timeout tests in B6 (T14.L3, T14.L4). Codex hasn't checked the answer |
| F-02 | **Open as a finding. Risk accepted for development only** (PO-R4-05) | It can't be removed under D-053. The acceptance has no effect until the five safeguards are built and tested, and ends when B9 is finished or on 31 March 2027. Real users: `OI-021` |
| F-03 | **Answered with limits, not proven.** What D-054 covers is ruled (PO-R4-01 to PO-R4-04) | Each failure outcome has its own row with the session, the records, the answer and how certain they are. **In four cases no lasting record is left** (SD4.7). For a pilot an outside record is required, and none is designed |
| F-04 | **Answered, not proven** | The race tests in B6 (T16.2, T16.3) |
| F-05 | **Partly answered. Open on this PC; the rest accepted for a time only** (PO-R4-19) | A crash or forced end of PPG, a full disk and a new start of Windows that Windows reports are answered, not proven. **Still possible:** a power cut or forced switch-off after which Windows reports no new start, a line that the disk loses while Windows runs, an older copy of the record, a snapshot of the whole computer, whoever controls the computer, and some undone changes (SD7.2, SD7.5; EV3 no. 9, 10, 13). **PO-R4-19 doesn't cover the undone changes: they are OPEN and block B6's acceptance (SD7.13).** No source for the start of Windows is chosen. It can close only with H1 and H2, tested on the pilot host, **and the protocol of H2 isn't decided** (SD7.6). What PPG does with a `started` that the witness hasn't confirmed is described there (part 4), as a proposal: not reviewed, built or tested |
| F-06 | **Answered in the document, not confirmed** | The second round still found omissions (SD8.5), so I don't claim that the lists are complete. The order of B6 and B7 and the separation of the tests are decided (PO-R4-14, PO-R5-02). You confirmed 377 cases as the base (A9); which of them test only SQLite is my own count and has to be confirmed (PO-R4-25, SD8.5) |
| F-07 | **Partly answered** | The controls and tests are listed. `OI-021` and the rest of D9 stay OPEN until you decide and they are built |
| F-08 | **Open** | `0006` isn't written, and nothing has run on PostgreSQL. Its content is described, and it stays one migration (PO-R4-07). Its SQL, rollback behaviour, privileges and tests need their own review, and you approve its SHA-256 |
| F-09 | **Answered, not proven** | Tests in B6 (T17.3). How long an expired session may stay belongs to `OI-021` and `OI-011` |

**New defects of revision 2, found by Claude while correcting it:**

| Weight | Found | Corrected in |
|---|---|---|
| High | The handler in `0004` would have hidden the new refusal of SD3.2, so a removal could stand with no name | SD4.6 |
| Medium | Naming the timeout in that handler, the correction the report suggested, would let injected commands remove a person's access without a record | SD4.6 |
| Medium | A missing stop file counted as permission to serve | SD7.1 |
| Low | `revoke_session` would have passed the person as a parameter. Now the failure row takes the person from the session | SD4.4 |
| Low | A user's failed-logout line could have been missing its ID, or made-up tokens could have filled the file | SD4.5 |
| Low | The window script would have failed when opening the window for `0006`, because `create_user` doesn't exist yet | SD5 |
| Low | Test T17's present form would be refused by the account check of SD3.2 | SD8.4 |

## EV7. Corrections after the Product Owner's four reviews of revision 3

### First review: "Targeted Corrections and Verification"

The letters A to F are those of the Product Owner's instruction of 18 Dec 2026. Row and test numbers are those of that round; L10, L12 and L14 have since been split, and T22 has grown.

| Point | What was wrong in the first version of revision 3 | Correction | Where |
|---|---|---|---|
| A | With the database stopped, SD4.3 and SD4.5 wrote no line, but T14 expected one | Step 0 is the dividing line. Before its answer: a line without a person, at most one in 10 minutes. After it: always a line with the person | SD4.3 (L11), SD4.5, EV1.2, T14.L11 |
| A, E | "The person can try again" was untrue: the browser forgets the session in every case | Said as it is | SD4.3, EV3 no. 4 |
| E | An unclear step was called "probably saved" even when a later step still found the session | If a later step still finds the session, the earlier one wasn't saved. The fields follow from that | SD4.3 (L6, L8, L9), SD4.5 |
| E | Step 3 also ran after step 2 had answered "no session". If it then failed, PPG would have called a confirmed end "unknown" | "No session" is final in every step | SD4.3 |
| E | Four cases were missing: another logout after a failed step, a step 2 that really failed although it looked unclear, a logout during a drift stop, and PPG ending midway | Own rows | SD4.3 (L5, L9, L12, L14) |
| B | A noticed stop could be lost if its line wasn't saved and PPG restarted. Only a rule for people stood against it | `started` is written before PPG serves. Only an orderly end without a difference clears it | SD7.1, SD7.3, EV1.4 |
| B | A window's routine approval could have cleared an earlier stop | `approve-state` asks for the record of the recovery | SD7.4, T22.15 |
| C | T22 was one row that mixed several cases, and it hid the gap of point B | Fifteen tests, with the known limits marked as limits | SD8.4 |
| D | The case that both records fail was presented as if it only needed a nod | Case 1 is decided, case 2 is **open**, with two options | A3, SD4.6, SD11, EV3 no. 6, EV5 |
| D | `gone` was said to prove that the first call had been saved | It proves only that the assignment doesn't exist | SD4.6 |
| F | Several tests shared one name, and T35 tested an undecided result | Own numbers; T35.2 waits for your decision | SD8.4 |
| F | A third existing test changes its expected result, not only two. And ADR-001's rule for it is T23 (b), not T23 (a) | Named; rule corrected | SD8.4 |
| F | Nothing said that one sentence of ADR-001's T35 no longer fits, because it expects the handler that goes | Named as replaced by T35.1 | SD8.4, SD9 |
| F | The number, owners and callers of the functions (SD1, SD6, SD8.2) were checked again | They agree. No correction needed | SD1, SD6, SD8.2 |

### Second review: "Targeted Corrections to WP-3 Revision 3"

The numbers 1 to 3 are the three concerns of that instruction, also of 18 Dec 2026.

| Point | What was wrong | Correction | Where |
|---|---|---|---|
| 1 | "A stop that PPG noticed can't disappear" claimed too much. The `started` line can be lost in a power cut although it was reported as saved. The file then looks whole, and PPG would have served without approval. The limits table played this down | Said plainly. A new rule: no line from before the last start of Windows permits a start | SD7.1, SD7.3, EV1.4 |
| 1 | An older copy of the record was only a side remark | Every state of the file is named, with what PPG does, and where it would serve although it shouldn't | SD7.1, SD7.5 |
| 1 | Only `approve-state` kept a routine approval from clearing a stop. PPG's own start accepted any `approved` line | Two kinds of approval. A recovery approval names the line it answers, and PPG checks that at each start | SD7.1, SD7.4, T22.18 |
| 1 | A damaged or changed **last** line wouldn't have been noticed, because only the next line holds its fingerprint | Each line holds its own fingerprint too | SD7.1, T22.11 |
| 1 | What the pilot needs was one sentence | Four controls with the test for each. They stay open, with `OI-124` | SD7.5, SD11 |
| 2 | One row covered "certainly not ended" and "not known" | L10a and L10b, and three values in the file | SD4.3, SD4.5, EV1.2 |
| 2 | The table didn't say what is confirmed and what isn't, and had no row for a second attempt | A column for it; L15 and L16; the stop and the end of PPG split in two each; your nine cases with their rows | SD4.3, T14 |
| 2 | Nothing said that a missing record proves nothing | Said, with what does count as proof | SD4.3, SD4.4, EV3 no. 14 |
| 2 | **New gap:** "no session" could be a false answer, because `session_user_id()` is also `NULL` at a wrong isolation level | The functions check that first and raise an ordinary error | SD3.1, SD4.2, T14.L2 |
| 2 | For `logout-failure-record.test.ts` line 142 this document said: the result is "unknown", and the answer to the user stays | Wrong. On PostgreSQL that fault leads to a confirmed end, and the answer changes | SD8.4 |
| 3 | "22 of 29 files" was right as a count of direct SQLite use, but no file was named. Two of the 22 need no PostgreSQL version, and two files outside the 22 need one | All 29 by name, with the tests and their PostgreSQL form | SD8.5 |
| 3 | Tests of ADR-001, scripts and sections were missing from the lists | Named, with what each needs | SD8.5, SD9 |
| 3 | B6's condition "plus all existing suites" doesn't fit the build plan | Left open for your decision, with a recommendation. The third round gave it a section of its own | SD8.4, SD8.6, SD11 |
| All | The word "solved" in EV6, and "complete lists" in A6 | Replaced by what is really known | A6, EV6 |

### Third review: "Final Targeted Consistency Corrections"

The numbers 1 to 4 are those of that instruction, also of 18 Dec 2026. **None of these corrections solves a finding.** They make the text agree with itself and say what is open.

| Point | What was wrong | Correction | Where |
|---|---|---|---|
| 1 | The summary said that a failed logout gets a line "unless" three things happen. It left out that further failures within the 10 minutes of L11 leave none | The summary, the rules, the tests and the risks now say the same: at most one such line, no promise of a record, the session may stay open, and no "Signed out." without confirmation | A1, A3, A6, SD4.3, SD4.4, SD4.5, T14.L11, EV1.2, EV3 no. 4 and 14, EV5 |
| 1 | Nothing said when the 10 minutes begin, that made-up tokens can use up the one line, or how the limit relates to D-054 | Said. The limit is a proposal. D-054 and the steps of the logout are unchanged | SD4.5 |
| 2 | H2 was one sentence. It read as if sending a number and a fingerprint were enough | What a protocol must do, the ways compared, the cases, recovery, both kinds of takeover, and what is missing. **No protocol is chosen** | SD7.6, SD7.5, T22.21, SD11, SD12 |
| 2 | **New gap:** comparing only at each start wouldn't notice a running virtual machine that is put back | Regular check-ins, with the limit that stays | SD7.6, part 3 |
| 3 | "All end with a new start of Windows" and "a few rare cases" claimed more than is known | The rule works only if Windows reports the start. What this PC's log shows, which source might serve, and that none is chosen | A1, A3, SD7.1, SD7.3, SD7.5, T22.6, EV1.4, EV3 no. 12 and 13, EV4, EV6 |
| 3 | What can be noticed, what is proposed, what is untested and what can't be guaranteed stood mixed together | One table that keeps the four apart. H1 to H4 named as mandatory before a pilot, as a proposal | SD7.5 |
| 4 | My recommendation to port the tests in B6 stood in the technical text as if it were settled | The approved order applies. Both positions and the exact decision have a section of their own | SD8.6, SD8.3, SD8.4, SD8.5, A3, SD9, SD11 |
| 4 | **New:** the plan ports the seed's test in B7, but changes the seed only in B8 | Named. Not changed | SD8.6 |

### Fourth review: "Unconfirmed `started` Record"

One point, also of 18 Dec 2026. **It solves no finding, and H2's protocol stays undecided.** No new source was read for it.

| What was wrong | Correction | Where |
|---|---|---|
| Nothing said what becomes of a `started` that the witness hasn't confirmed. It wasn't among the lines that may be sent late, so the witness could have waited for it forever | The same running PPG sends the same line again. After an end that wasn't orderly, only a recovery approval helps. An earlier run's `started` may arrive late, as history only | SD7.6, parts 2 to 5 and 7; T22.21; SD12; EV6, F-05 |
| **New gap:** a `started` could have been confirmed again after its run had already checked in, for example to a computer that was put back | Refused from the first check-in on | SD7.6, part 3 |
| **New gap:** no rule for a line with the right number but another "line before". An older copy that goes on writing while the witness is away looks like that | Counts as a conflict | SD7.6, part 3 |
| **New gap:** PPG would have filled the gap of a witness that was put back, and so hidden it. Only a forgotten `started` was named | PPG compares first, and never sends a line again whose confirmation it has kept. A disagreement counts as a noticed difference | SD7.6, parts 3 and 4 |
| Whether a `window` approval needs an acknowledgement or a release of its own | **Not touched. It stays OPEN** | SD7.6, parts 5 and 7 |

## EV8. Corrections in revision 4

**Source:** the independent review of revision 3, 19 Dec 2026 (`PPG_OI-017_Revision_3_Independent_Design_Review_2026-12-19.docx`, SHA-256 `C50CB3BFA91D27D6DCA078C1ECAC929C3A2E22F032E185F9E1C03EBC2911226D`). Verdict: NOT FIT TO BUILD IN B6. It wasn't a Codex review and isn't a certification. **No finding is called solved here:** nothing is built or tested. **The states in this section are those of revision 4, before your seven decisions.** Later states of H-01 to H-06 are in the remediation matrix of the second issue. This issue has no matrix of its own; what changed since then is in EV11.

### The six High findings

| Finding | What was wrong in revision 3 | Correction | Where | State |
|---|---|---|---|---|
| **H-01** | Several failed logouts left nothing, while the text said that D-054 was kept | Every case sorted into four results. Failures without a person are counted instead of silent. A line before step 3. The rest is named as N1 to N4 and needs a ruling | A1, A3, SD4.3, SD4.4, SD4.5, **SD4.7**, SD8.3, SD8.4, EV1.2, EV3, EV5, EV6 | Awaiting the Product Owner |
| **H-02** | The text could be read as if naming the risk were accepting it | The rights and the boundary; an acceptance text with scope, forbidden uses, safeguards, end and conditions | A2, **SD2.8**, SD5, SD6, SD8.3, T17.4, EV3 no. 1 | Awaiting the Product Owner |
| **H-03** | Two options in a few lines, and no word on what each does to `0006` | Full comparison; tests under each option; how to split `0006`, with a danger that a split would bring | SD4.6, SD8.2, T35.2 | Awaiting the Product Owner |
| **H-04** | "B6 proposes a way" for keeping tests apart; the scripts' gaps were named only in part | One strategy from making to removing; every script and setup file with its gaps | **SD8.7, SD8.8**, SD8.5, SD9 | Resolved in the proposed design, except PO-R4-12 and PO-R4-13 |
| **H-05** | Development and pilot stood mixed together; H1 to H4 had no list of evidence; approvals had no message rules | What B6 builds and what not; evidence for each gate; a protocol with states, messages, approvals and tests | SD7.2, **SD7.7, SD7.8, SD7.9** | Partly resolved. H1 to H4 not met |
| **H-06** | The package left out most scripts, `config.ts`, `seed-dev.ts`, `package.json`, the README and most tests | A manifest with reason, finding and SHA-256 for each file | SD12, manifest | Resolved in the proposed design |

### The six Medium findings

| Finding | Correction | Where | State |
|---|---|---|---|
| **M-01** The 10 minutes | Counted instead of silent. An alert must not take one line for one failure | SD4.5, PO-R4-03 | Awaiting the Product Owner |
| **M-02** The number of `ddl_log` | Who can raise it, how a stop is investigated, what it can't see | SD7.2, PO-R4-10 | For development proposed; for the pilot open |
| **M-03** Five log reviews missing | Either done now or recorded as missing; a register from B6 on | SD11, PO-R4-24 | Open |
| **M-04** Different numbers of tests | One dated inventory, with how to repeat it | SD8.7, PO-R4-25 | Proposed |
| **M-05** `ppg_backup` | Right, job, file, restore and people kept apart | SD10.2 | Open, before the pilot |
| **M-06** Messages for a window approval | Lost, delayed, doubled, mixed up, repeated, run out | SD7.9 | Proposed. **Whether a release is needed stays OPEN** (PO-R4-23) |

### Found by Claude while preparing and re-reading revision 4

| Weight | Found | Corrected in |
|---|---|---|
| Medium | If `0006` were split without care, the old handler of `0004` would hide the new refusal, and a removal could stand without a name | SD8.2 |
| Medium | The test data of four scripts adds FCPs without naming the Organization. After `0006` it would be refused, T24 of the restore test included | SD3.2, SD8.8 |
| Medium | `pg-cluster.ts` asks only for `0004`. A run without `0005` or `0006` could count as a full one | SD8.8 |
| Medium | `pg-lifecycle.ts` names the accounts with `CONNECT` as fixed text, so `ppg_login` couldn't reach any test database | SD8.8 |
| Medium | A new instance gets the accounts from the changed setup, the development instance from a separate change. Nothing compared the two ways | SD8.7, point 4 |
| Low | Two scripts delete audit rows to clean up, on disposable instances | SD8.8 |
| Low | `pg-denial-test.ts` can't run after `0006`, so D-102 would stay untested then | SD8.8 |
| Medium | A3 said that one yes to the design also covers several other points. Now each is asked by itself | A3, Decision Pack |

**Sections without any change,** compared line by line with revision 3: A4, A5, SD1, SD2.1 to SD2.3, SD2.5 to SD2.7, SD3.1, SD4.1, SD4.2, SD7.1, SD7.3, SD7.6, SD8.6, SD10.1, SD10.3, EV1.1, EV1.3 to EV1.6, EV2, EV7. In SD2.4 and SD7.5 only a reference to the Decision Pack was corrected.

**Not done:** no code, script, database, migration, decision or register was changed. Codex hasn't seen revision 3 or 4.

## EV9. Corrections in the first issue of revision 5

**Source:** your seven decisions of 19 Dec 2026 (A7), and your instruction of the same day. **Nothing here is built, tested or independently reviewed, and no finding is called solved. This section shows the state before your eleven answers;** what it calls open is settled in EV10.

### The seven decisions

| Decision | What it replaced | Where |
|---|---|---|
| **PO-R4-01** | "Needs your ruling on D-054" | A3, SD4.7, SD7.7, EV3 no. 5 and 14, EV5, EV6 |
| **PO-R4-02** | L11 had no approved rule | SD4.3, SD4.7, SD8.4 |
| **PO-R4-03** | The counting was a proposal. The two accepted losses are now named as yours | A3, SD4.5, EV1.2, EV3 no. 14 |
| **PO-R4-04** | The session could be valid again after a drift stop. The browser said only "did not confirm" | A1, A3, SD4.3 (L12a, L16), SD6, SD7.1, SD7.4, SD7.6 part 4, SD7.7, **SD7.10 (new)**, SD8.1, SD8.3, SD8.4 (T14.L12a, T14.L16, T22.20, T22.23 to T22.28), SD9, **EV1.7 (new)** |
| **PO-R4-05** | "Nobody has accepted it" | A2, SD2.8, SD8.4 (T17.4), EV3 no. 1, EV6 (F-02) |
| **PO-R4-06** | Two options for case 2 | A3, SD4.6, SD6, SD8.4 (T35.2), EV1.6, EV3 no. 6, EV5 |
| **PO-R4-07** | The description of a split | SD8.2 |

### Found by Claude while working them in

| Weight | Found | What was done |
|---|---|---|
| Medium | **A drift stop whose line was lost looks like a crash.** "After every drift stop" can't be kept by looking for a `stopped` line | Asked as PO-R5-01. The text is written for "all recoveries", and SD7.10 point 7 says what a no changes |
| Medium | After a recovery approval, a start without the database and an orderly end could have written `closed`. The next start would have skipped the session check | Closed in the rules (SD7.1, SD7.10 point 4, T22.26 (c)) |
| Medium | A sign-in that isn't saved yet could have left a session just after the deletion | `approve-state` refuses while a connection of PPG's accounts exists (SD7.10, T22.27) |
| Medium | **The end of all sessions leaves no event in the database's audit trail** | Not hidden: SD6, SD7.10 point 6, EV3 no. 17. Part of PO-R4-11; open for the pilot |
| Low | Revision 4 said that nothing in `app/public/` changes. With PO-R4-04 one line must | SD4.3, SD8.3, SD8.5 |
| Low | Safeguard (5) of SD2.8, separate password files, had no test. PO-R4-05 makes a missing safeguard fatal to the acceptance | T17.4 |
| Low | PO-R4-06 says "the person still has access". If the answer to the save is lost, that could be untrue | PPG then says "couldn't confirm" (SD4.6, T35.2). Told to you before |
| Low | An injected command that stops PPG now also signs everyone out | EV3 no. 11. Part of PO-R4-10 |

### Compared with revision 4

**Identical, compared line by line:** A4, A5, SD2.1 to SD2.3, SD2.5 to SD2.7, SD3.1, SD3.2, SD4.1, SD4.2, SD4.4, SD5, SD7.2, SD7.3, SD7.5, SD7.8, SD7.9, SD8.6, SD8.7, SD10.1 to SD10.3, EV1.1, EV1.3 to EV1.5, EV2, EV7. In EV8 only a note on its states was added.

**Not done:** no code, script, database, migration, decision or register was changed. `0006` doesn't exist. The seven decisions aren't recorded in `DECISION_LOG.md`. Codex hasn't seen revision 3, 4 or 5. **Nothing here permits B6, a migration, real users or a pilot.**

## EV10. Corrections in the second issue of revision 5

**Source:** your eleven answers of 19 Dec 2026 (A8). **Nothing here is built, tested or independently reviewed, and no finding is called solved.**

**Kept as history (note of 24 Dec 2026).** This section shows the state of the second issue, with its errors. They are corrected in the text and listed in EV11. **Where EV10 and EV11 differ, EV11 counts.** Here that concerns:
- the answer PO-R4-12;
- the contradictions no. 2, 5, 7 and 11;
- the points on split files, on the end of B9, on "my reading", on B6 and on the widened entry of SD6.

### The eleven answers

| Answer | What it replaced | Where | Test |
|---|---|---|---|
| **PO-R4-08** A | "Your approval is needed because it adds an account" | A3, SD1, SD2.4, SD9 | T17.2 |
| **PO-R4-09** A | "This needs your own yes" | SD2.4, SD9, EV5 | T17.2 |
| **PO-R4-10** A, development only | "Proposal" | A3, SD7.2, SD7.7, SD9, EV3 no. 11 | T22.8, T22.14 |
| **PO-R4-11** A, Feature 01 in development | "Draft entries" | SD1, SD6, **SD7.10 point 6**, EV1.7, EV3 no. 17 | T17.2, T22.26, **T22.30** |
| **PO-R4-12** B | "That reading needs your yes" | SD8.5, **SD8.7 point 2**, SD8.8, SD9 | **T23.1 to T23.4** |
| **PO-R4-14** A2 | Two positions, and my recommendation for B | A3, SD8.4, SD8.5, **SD8.6**, SD9 | T23 |
| **PO-R4-15** A | "I propose you" | A3, SD7.1, **SD7.4** | T22.15, T22.30 |
| **PO-R4-17** A | Question 2 in A3 | A3, SD7.1, SD7.6 part 4, EV3 no. 12 | T22.4, T22.5, T22.20 |
| **PO-R4-18** A | Question 2 in A3 | A3, SD7.1, SD7.7, EV3 no. 12 and 19 | T22.6, T22.16 |
| **PO-R5-01** A | The open question, and the text for a "no" | A1, A3, SD6, SD7.4, **SD7.10**, EV3 no. 16 | T22.20, T22.23, T22.24, T22.26 |
| **PO-R4-19** A, strict and temporary | "For you to decide" | A1, A3, SD2.8, SD7.5, SD7.7, **SD7.11 (new)**, EV1.8 (new), EV3 no. 10, 13 and 18 | T22.16, T22.17, **T22.29** |

### Contradictions with confirmed decisions that remain

**None of them is hidden by your answers, and none is solved by this text.** "Recording" means: the decision stands in A7 or A8, but not yet beside the confirmed one.

| # | With | What doesn't fit | State |
|---|---|---|---|
| 1 | **D-056**, ADR-001 §8.4 and T22 | On this PC a restart alone can resume service in the cases of SD7.5. **D-056 isn't satisfied there** | A temporary exception (PO-R4-19). It ends by itself. Recording, and a line in the addendum |
| 2 | **D-056** | A change of the second kind in SD7.2, made and undone between two checks, isn't noticed. SD7.5, and so your exception, doesn't name it | **Open.** Part of PO-R4-26 |
| 3 | **D-056** with PO-R4-18 | No mechanism that tells the start of Windows is chosen or tested | **Open until T22.6** |
| 4 | **D-080** | It asks for an audit record of each entry. For the end of all sessions that record lies outside the database's audit trail | Accepted for Feature 01 in development (PO-R4-11). Open for a pilot. Recording: D-080 still says "entries OPEN" |
| 5 | **D-091**, ADR-001 §14.1 | "One database per run" now means one for each test file | Decided (PO-R4-12). Recording, and a line in the addendum |
| 6 | **D-097** | Codex must review the sign-in design before it is built. It hasn't seen revision 3, 4 or 5 | **Open:** PO-R4-27 |
| 7 | **D-097, D-101** with PO-R4-19 | The specialist's review and the closing evidence come after the build. At the end of B9 PPG stops serving on this PC, so that work needs a new decision first | **Not a contradiction today.** It becomes one at the end of B9 (SD7.11) |
| 8 | **D-103** | Names only `ppg_app` | Decided (PO-R4-09). Recording |
| 9 | **ADR-001** §3, §5, §6.1, §6.2, §7.2, §7.5, §8.2, §8.4, §8.5.4, §14.1, T35 | The design differs from the approved text in the places that SD9 lists | Only an addendum can settle it, after PO-R4-26. **ADR-001 is unchanged** |
| 10 | **ADR-001 §6.2** with D-053 | "Application code can't create sessions" can't be reached | Accepted for development (PO-R4-05), without effect before the safeguards exist |
| 11 | **The build plan** | T23 is named for B6 and runs in B7. "Each step ends with its tests passing." The seed moves in B8, but its tests in B7. It says 369 tests. It doesn't say that the mark of SD7.11 is part of B9 | Decided in principle (PO-R4-14). **The build plan isn't changed;** that needs your permission |

### Found by Claude while working them in

| Weight | Found | What was done |
|---|---|---|
| **Medium** | **B6 can't be accepted at the end of B7 as the plan stands:** the four cases of `seed-dev.test.ts` need the new seed, and that comes in B8 | Named as a known gap (SD8.6, SD11). Your decision when B7 is planned |
| **Medium** | **The end of B9 can't be noticed by a program.** Only the date is fully automatic | The mark is made part of B9, with the date as backstop (SD7.11, EV3 no. 18) |
| **Medium** | After the end of the exception the outside specialist couldn't run PPG here either | Named (SD7.11 point 5, SD11) |
| Medium | Several tests force a fault by changing the structure. With "stop on every new number", PPG would stop in the middle of them | The check stays on. The order of such tests is fixed (SD7.2) |
| Medium | Four test files start two servers that each expect an empty database. With one database for each file they would disturb themselves | Split, with every test unchanged (SD8.7) |
| Medium | The server's log doesn't hold values that are sent beside a statement, so the reference would have been missing there | The reference goes into the text, and `approve-state` reads it back before it writes its line (SD7.10 point 6) |
| Low | An approval record could have been changed after the recovery | Its SHA-256 stands in the service record (SD7.4) |
| Low | SD2.4 gives `CONNECT` on `ppg` only. Without the same right on a test database no test could sign in | Named as my reading (SD2.4) |
| Low | "Until 31 March 2027" can mean the beginning or the end of that day | The beginning, named as my reading (SD7.11) |
| Low | The entry of SD6 spoke of a drift stop only | Widened to every recovery, as PO-R5-01 says (SD6) |

### Compared with the first issue

**Unchanged:** the twelve functions of SD1 with their owners and callers, the rights of SD2.4, the rows L1 to L16 of SD4.3, the four cases N1 to N4, the order of `0006` in SD8.2, the protocol proposals SD7.6 and SD7.9, the evidence for H1 to H4 in SD7.8, and SD10. **The open question on `window` approvals (PO-R4-23) wasn't touched.**

**Not done:** no code, script, database, migration, decision, build plan or register was changed, and no test was run. `0006` doesn't exist. The eighteen decisions aren't recorded in `DECISION_LOG.md`. Nothing was sent to Codex. **Nothing here permits B6, a migration, real users or a pilot.**

## EV11. Corrections in the third issue of revision 5

**Source:** my own list of the second issue's errors, made on 19 Dec 2026 after your confirmations; your later words (A9); and a new reading on 24 Dec 2026. That list stood only in our conversation, never in a file of the project. **Nothing here is built, tested or independently reviewed, and no finding is called solved.** "Corrected" means: the text now says it right.

### The twenty known errors of the second issue

"Lines" are the line numbers of the second issue, so that you can look them up there.

| # | What stood there | Why it was wrong | What this issue says, and where | State |
|---|---|---|---|---|
| **E-01** | Each test file gets one database. Four files are split, so 27 become 31. About 26 copies. (Lines 140, 1581–1582, 1674, 1701, 1756, 1818, 1830–1867, 1882, 1919, 1930, 1934–1935, 1961, 2055, 2098, 2344, 2363, 2594, 2610) | Twelve files need more than one clean database. The second issue had found only five of them. In the others, later cases would have found the rows of earlier ones | One fresh database for each of 109 test groups. Every group is listed. No file is split. Time and load aren't measured (SD8.7, SD8.8, T23.1 to T23.3) | **Decided:** PO-R5-02. The list is verified by reading, not by a run |
| **E-02** | Every test database starts with exactly the four made-up users. (Lines 1580, 1840, 1875, 1876, 1934) | 50 of the 109 groups start with something else | Six declared starting states, S1 to S6, which the runner checks (SD8.7) | **Decided** that a state must be declared (PO-R5-02). The six states are my reading of the tests |
| **E-03** | "Only the privileged statement log shows" undone changes, and its review is the control. (Lines 952, 986, 1009, 2293) | The log missed a change hidden in a code block 20 of 20 times. A superuser can connect with the log switched off | The log shows some, not all. A log without a gap proves nothing (SD7.2 to SD7.4, SD7.13 part 5, EV3 no. 9) | Corrected. The risk itself is **OPEN** |
| **E-04** | The operation that ends all sessions is allowed in every recovery. (Lines 98, 833, 844, 1391, 1957, 1959, 2355, 2359) | You had approved it only after a drift stop. I widened it by my own reading | Only the recovery types A to E, with your conditions (SD6, SD7.4, SD7.10, T22.32) | **Decided:** PO-R5-03. How a type is recognised is proposed |
| **E-05** | The change that nobody notices is "an account's setting", and it is asked with the approval of the design. In one place your exception is said to cover "what this PC can't notice". (Lines 72, 852, 1256, 1621, 1783, 2046, 2397, 2591) | It is a whole group: accounts, memberships, settings of accounts and of the server, change-log triggers, and whatever a superuser does. A yes to the design would have looked like a yes to the risk | A question of its own, with what is affected, how an attack could go, what was tested and which mitigations you refused (SD7.13, SD8.6, T22.9, EV3 no. 8 and 9) | **OPEN. Blocks B6's acceptance** |
| **E-06** | The last column of the risk table is called "Accepted for". Risks that nobody accepted have "Development only" or "As decided" there. (Lines 2283, 2286, 2287, 2292, 2293) | It made risks look accepted that nobody had accepted | The column is called "State". "Accepted" stands only where you accepted that risk by name (EV3) | Corrected |
| **E-07** | The mark "B9 is finished" is the last part of B9 itself. (Lines 1479, 2302, 2607) | A circle: neither could come first | You confirm B9. Then the mark comes by an approved code change. Then PPG stops (SD7.11, EV1.8, EV3 no. 18) | **Decided** (A9). That nobody starts PPG in between is proposed |
| **E-08** | The cases (d) to (f) of T22.6 fall under your exception of PO-R4-19. (Line 1781) | The exception covers only the limits that SD7.5 names. A corrected clock isn't one of them, and hibernation only partly | Each case by itself. None counts as accepted before you have seen its result (SD7.5, SD8.6) | **OPEN** |
| **E-09** | `ppg_login` may connect to test databases: "my reading", without limits. The right name of the database is said to protect `ppg`. (Lines 356, 1903, 1904) | You confirmed it only with limits. And the same account can reach `ppg` too: only the test tools keep a test away from it, not PostgreSQL | Your limits word for word, and what they mean (SD2.4, SD8.7 point 6) | **Decided** (A9). What follows from the limits is proposed |
| **E-10** | Nothing on whether a test database makes a running PPG stop. Nowhere was said which settings the drift check compares. (SD7.2, SD7.3, SD8.7) | In the first experiment, made after that issue, mitigations 2 and 3 both gave a false alarm, 2 of 2 times. Without knowing what B6's own check compares, nobody can say whether it would do the same | The false alarm, and a rule proposed for it, DP-10 (SD7.12, EV3 no. 20). What must be detected in other databases: three requirements (SD7.14, EV3 no. 22 to 24) | **DP-10 not adopted on 24 Dec 2026: PROPOSED, NOT APPROVED.** The false alarm is **OPEN** and blocks B6's acceptance. The three requirements are **OPEN** and block B6's start and acceptance |
| **E-11** | PPG comes back after the end of the exception by "an ordinary recovery". A very first start needs a recovery approval. (Lines 1475, 929) | Neither is one of the types A to E, so the operation isn't permitted there | Both are named as open. For the first start there is a proposal that ends no session (SD7.1, SD7.4, SD7.10, SD7.11) | **OPEN** |
| **E-12** | If the disk loses the deletion of the sessions, that falls under your exception. (Lines 1450, 2297) | SD7.5 doesn't name that case | Named as open, together with one person's saved logout (SD7.5, SD7.10 point 8, EV3 no. 13) | **OPEN** |
| **E-13** | The package for Codex holds no secrets and no real data. (Line 2070) | The real code of an FCP stands in three test files, in `code-formats.ts` and in `app/README.md` | What must be true before anything is sent (SD12) | **OPEN. Not authorized** |
| **E-14** | The next free Decision ID is D-104. (Line 1968) | D-104 records the closure of `OI-125` since 24 Dec 2026 | D-105 (SD9) | Corrected |
| **E-15** | "Nothing else has to be decided before the Codex check." (Line 69) | Several points are open | A0 lists them; also A3 and SD11 | Corrected |
| **E-16** | The export of the test evidence is described as if it worked. (Lines 1877, 1918) | PPG's own safeguard refuses the evidence folder while a second Windows group may read it. Then no test database can be removed either | It is blocked today, and the safeguard isn't weakened (SD8.7 point 3, SD8.8) | **OPEN:** the folder's rights are your decision |
| **E-17** | Route B compares the affected data "with the last verified backup". (Line 1007) | In development there are no database backups (ADR-001 §9) | Another comparison for development, or a new instance (SD7.4) | Proposed |
| **E-18** | Someone other than the operator reviews the logs. Who that is wasn't said. (Lines 997, 2056) | ADR-001 names only you or Codex. Codex isn't authorized. If you run the command yourself, nobody is left | Said openly. The record must never claim a review that didn't happen (SD7.4, SD11) | **OPEN** |
| **E-19** | `approve-state` can't check that you really approved. (Lines 896, 1022) | By PO-R5-03 PPG must stay stopped if the approval "cannot be verified". The text didn't say what that can mean on one PC | What the command can check, and what it can't (SD7.4, EV3 no. 21) | The check is proposed. Whether it is enough is **OPEN** |
| **E-20** | Wording that your later words overtook: "my reading" (356, 1468, 1771, 1776, 2092, 2613–2614), 377 tests as "open" (1579, 1757, 2398), the end of B9 without your formal confirmation (47, 2044), "eighteen decisions" (11, 69, 2042–2043, 2096, 2621), companion files (8–9, 15, 2042, 2072, 2078, 2094, 2488), ranges of tests (1248, 1456, 1530, 1568, 1940, 2382) | Your confirmations came after that issue, and this one has no companion files | Brought up to date: header, A1, A3, SD2.4, SD7.7, SD7.10, SD7.11, SD8, SD9, SD11, SD12, EV1.8, EV3 to EV6, EV8. What stands in EV10 is kept as history | Corrected |

**Are there more?** On 24 Dec 2026 I looked at every line of the second issue that this issue changes or leaves out. Each belongs to one of these twenty, to your later words, or to the new sections SD7.12 to SD7.14, or was only made more exact. (SD7.15 came on 25 Dec 2026. It corrects an assumption of this third issue.) I know of no further error. That isn't proof: nobody but me has looked for errors in the second issue.

### Found on 24 Dec 2026 while writing this issue

| Weight | Found | What was done |
|---|---|---|
| **Medium** | Today's `verify` doesn't notice a setting made for **all** accounts at once (`checks.sql` line 91). This is a gap in an existing script, not an error of the second issue | Named (SD7.12 part 4). B6's check must compare it, if `ppg_app` can read it, which isn't confirmed. T22.31, which would have tested that, isn't written. **The script wasn't changed** |
| Low | `verify` sees whether an account has a password, not whether the password was changed (`checks.sql` line 63) | Named (SD7.13 part 2). Whether B6's check can see it is OPEN |
| Low | The review of the logs didn't look at superuser logins that nobody can explain | A proposal for the review by hand (SD7.13 part 5, route D of SD7.4) |
| Low | You asked for each left-out test case by name. The second issue listed kinds of tests | All 30 are named with a reason (SD8.5) |

### Changed on 24 Dec 2026, after your decision on DP-10

On your two messages in A9, part 7. The version before had 401,161 bytes and 3,155 lines. Its SHA-256 stands in the row "Changed" at the top of this document.

| Subject | Before | Now | Where |
|---|---|---|---|
| **DP-10** | Proposed, waiting for your decision. I recommended it as worded | **Not adopted: PROPOSED, NOT APPROVED, UNRESOLVED.** My recommendation is withdrawn. The corrected wording, which you declined too, stands beside the original | SD7.12, and every place that names DP-10 |
| **Other databases** | The table in SD7.12 said that other databases aren't compared. The text named only a changed setting there as something that goes unreported. It didn't say the same of an unexpected database, or of one that too many accounts may open, and the list of known limits in SD8.6 left all of it out. **That was my omission** | Three requirements, each **OPEN** and tracked by itself. Each blocks B6's start and acceptance | SD7.14; A0 no. 10 to 12, A3, A6, A9; SD7, SD7.5, SD7.7, SD8.3, SD8.4, SD8.6 to SD8.8, SD9, SD11, SD12; EV3 no. 22 to 24; EV4, EV5, EV11, EV12 |
| **T22.31** | To be written if you decide DP-10 | Not written | SD7.12, SD8.4, SD8.6, SD8.8, EV6, EV12 |

**Not changed:** test 7c stays a FAIL, and the false alarm stays OPEN. D-056, D-073, D-089, F-02 and every other decision stay as they are, and so do R1 to R4, DP-2 and the state of mitigations 2 and 3. No mechanism was selected, nothing was run, and no other file was changed.

### Changed on 25 Dec 2026: the hidden-settings gap

On your two messages in A9, part 8. The version before had 418,921 bytes and 3,269 lines. Its SHA-256 stands in the row "Changed" at the top of this document.

| Subject | Before | Now | Where |
|---|---|---|---|
| **What `ppg_app` can read** | "`ppg_app` can read all of this" (SD7.12) and "`ppg_app` can read everything that the drift check has to compare" (EV12), both marked as assumptions. Other places relied on it without saying so. **That was my error:** I hadn't looked up whether PostgreSQL hides settings | By PostgreSQL 18.7's source code, 24 settings are hidden from `ppg_app`. The assumption stands only for the catalogs and for the list of settings made for accounts and databases | SD7.12 parts 3 to 5; SD7.2, SD7.3, SD8.3, T22.1, T22.9, T22.31, EV12 |
| **The gap itself** | Not named | **OPEN, tracked by itself.** The evidence is kept apart from what wasn't tested. No solution is selected, and no right is given or recommended | SD7.15; A0 no. 13, A3, A6, A9; SD7, SD7.3, SD7.5, SD7.7, SD7.13, SD7.14, SD8.4, SD8.6, SD8.8, SD9, SD11, SD12; EV3 no. 25; EV4, EV5, EV12 |
| **T22.1** | EV12 said that it would show whether `ppg_app` can read everything | It tests ADR-001's list, which names only settings that `ppg_app` can read. **It can't show the gap** | SD8.4, EV12 |
| **SD7.12 and SD7.14** | Waiting for your review | You wrote that you don't approve them yet | Header, SD7.12, SD7.14, A9 |
| **What the gap blocks** (later the same day, on your message in A9, part 9) | B6's acceptance. Whether also its start was OPEN | **Decided by you: B6's start and its acceptance are both BLOCKED.** SD7.15 stays OPEN | Header; A0, A3, A6, A9; SD7, SD7.15, SD8.6, SD11; EV3 no. 25; EV5, EV12 |

**Not changed:** both wordings of DP-10, which stays PROPOSED, NOT APPROVED. Test 7c stays a FAIL. R1 to R4, the three requirements of SD7.14, DP-2, mitigations 2 and 3, D-056, F-02 and every other decision stay as they are. ADR-001, the second issue and every other file weren't touched, and nothing was run.

### The contradictions of EV10 that changed, and four new ones

The numbers 1, 3, 4, 6 and 8 to 10 of EV10 stand as they were.

| # | With | What doesn't fit | State |
|---|---|---|---|
| 2 | **D-056** | An account, a membership, a setting or a change-log trigger that is changed and put back isn't noticed. A superuser can switch off any safeguard inside the database (SD7.13) | **OPEN.** A question of its own, not a part of PO-R4-26. It blocks B6's acceptance |
| 5 | **D-091**, ADR-001 §14.1 | "One database per run" now means one for each isolated test group | Decided (PO-R5-02). Recording, and a line in the addendum |
| 7 | **D-097, D-101** with PO-R4-19 | The specialist's review and the closing evidence come after the build. PPG stops serving on this PC once you have confirmed B9 and the mark is in the code, so that work needs a new decision first | **Not a contradiction today.** It becomes one at that moment (SD7.11) |
| 11 | **The build plan** | As in EV10. It also doesn't say that your confirmation of B9 comes first and the mark afterwards | Decided in principle (PO-R4-14, A9). **The build plan isn't changed;** that needs your permission |
| 12 (new) | **D-056** with D-073 and D-089 | Test databases lie on the installation that PPG uses. A check that looks at them would stop PPG. A check that leaves out too much could hide a change | **OPEN.** You didn't adopt DP-10 (SD7.12). What must be detected in other databases is unresolved (SD7.14). None of the three decisions changes |
| 13 (new) | **D-089, D-090**, ADR-001 §14.1 | A test database may be removed only after its evidence was saved. Today PPG's safeguard refuses the evidence folder | **OPEN:** the folder's rights (SD8.7 point 3) |
| 14 (new) | **ADR-001 §8.5.4,** item 4 | It asks for a reviewer who isn't the operator, "in this project, you or Codex". Codex isn't authorized | **OPEN** (SD7.4) |
| 15 (new, 25 Dec) | **D-056** with ADR-001 §8.4 | PPG must stop when the protected structure deviates. The check that should notice it runs as `ppg_app`, and PostgreSQL hides 24 settings from that account. ADR-001 limits its list to the settings that `ppg_app` can read, so the two texts don't contradict each other in words. **But a change to a hidden setting goes unnoticed.** Whether such a change falls under D-056 is open too | **OPEN** (SD7.15). Neither text changes |

### Compared with the second issue

**Identical, compared section by section on 24 Dec 2026:** A4, A5, A7, the older tables of A6, SD1, SD2.1 to SD2.3, SD2.5 to SD2.7, SD3, SD4, SD5, SD7.6, SD7.8, SD7.9, SD10, EV1.1 to EV1.3, EV1.5, EV1.6, EV2, EV7 and EV9. In A8 your words are identical, and one note was added. In EV8 only the pointer to the remediation matrix was corrected. In EV10 only the note at its beginning was added.

**So the core of the design is the same:** the twelve functions with their owners and callers, the rights of `ppg_login`, the logout rows L1 to L16, the refusal of events without a name, the order of `0006`, and the proposals for the outside witness.

**Not done:** no code, script, setting, database, migration, decision, build plan or register was changed, and no test was run. Nothing was installed, and nothing was sent anywhere. The second issue and its companion files weren't touched. `0006` doesn't exist. The twenty decisions and your words on DP-10 aren't recorded in `DECISION_LOG.md`. **Nothing here permits B6, a migration, real users, a pilot or a Codex check.**

## EV12. What is verified, reported, assumed and open

The labels are explained at the top of this document. **None of these four lists says that the design works. Nothing of it has been built.**

### VERIFIED: read or counted by me on 24 Dec 2026, and for SD7.15 on 25 Dec 2026

| What | How |
|---|---|
| The second issue is unchanged: 2,621 lines, 327,219 bytes, the SHA-256 at the top of this document | Its fingerprint was worked out again |
| The code in `app/` hasn't changed since commit `69fd1bc` of 18 Dec 2026 | Git's history and status |
| The 109 places where a test group gets a clean database, and the starting state of each (SD8.7) | The test files were read |
| 30 test cases are SQLite only, and 347 are left (SD8.5) | The same. **For six files with loops I took over the earlier number of cases,** so that part is reported |
| What today's `verify` and fingerprint compare (SD7.12) | `checks.sql` and `pg-dev.ts` were read |
| The test tools write a mark into each test database, and refuse a folder that others can read (SD7.12, SD8.7) | `pg-lifecycle.ts` was read |
| A second Windows group, `CodexSandboxUsers`, may read `PPG_Dev_Evidence` | The folder's rights were read, not changed |
| No PostgreSQL server was running on this PC when I looked, so the development instance is stopped | The list of running programs was read |
| None of the twenty decisions stands in `DECISION_LOG.md`. D-104 says what SD2.8 quotes. The next free ID is D-105 | The log was read and searched |
| The files that hold the real code of an FCP (SD12). **Neither the second issue nor this one holds it** | Counted, without showing the code |
| What today's tools show about other databases, their rights and connections (SD7.14) | `checks.sql`, `01_cluster.sql`, `pg-test-db.ts` and `pg-lifecycle.ts` were read |
| PPG's setup files give `ppg_app` no membership in `pg_read_all_settings` (SD7.15) | `01_cluster.sql` and `checks.sql` were read, and `app/db/`, `app/scripts/` and `app/src/` were searched for the name. **The server wasn't asked** |
| PostgreSQL 18.7's source code marks 24 settings as hidden, and says what an account without that role gets (SD7.15) | The source code was read with a web reading tool. **This shows what PostgreSQL is written to do. It wasn't tested on PPG's server** |
| Your words in A9 | Compared with the saved messages, and for 24 and 25 Dec with your messages |

### REPORTED: written down earlier, checked by nobody independent

| What | Source |
|---|---|
| B1 to B5 were built and tested, and you accepted them. 73 recorded runs up to 17 Dec 2026, 12 of them before B1: 60 passed, 5 failed, 4 interrupted, 2 partial, 1 blocked, 1 not verified | `OI-017_TEST_EXECUTION_HISTORY_B1-B5_2026-12-17.md`, section A |
| 377 of 377 of Feature 01's tests passed, on SQLite | `OI-017_BUILD_PLAN_2026-12-16.md` line 622 |
| `0005` is applied to the development instance | The record of that step. **The instance wasn't started to look** |
| Both experiments on mitigations 2 and 3 (SD7.13, part 4) | Their two result files of 19 Dec 2026, with the evidence beside them |
| The times for password hashing (EV4), and what Windows' event log showed on 18 Dec 2026 (SD7.1) | My own measurements, made once |

### ASSUMPTIONS: the design relies on them, and nobody has shown them

| What | What would show it |
|---|---|
| Some source tells reliably when Windows was started | T22.6. If none does: an approval at every start, as a proposal |
| `ppg_app` can read the catalogs on ADR-001's list, and the list of settings made for accounts and databases. **For 24 settings of the server this isn't assumed any more:** by PostgreSQL's source code it can't read them (SD7.15) | T22.1, for ADR-001's list only. No test exists for the 24 |
| PPG's own server treats the 24 settings as PostgreSQL 18.7's source code says (SD7.15) | Asking the server as `ppg_app`. Nobody has done that, and no test for it is written |
| A later query in one function sees the row that an earlier one added (SD2.2, SD3.2) | T17.1, T16.2 |
| The server's log shows the passage of SD7.10 point 6, and `approve-state` can read it back at once | T22.30 |
| Making a test database changes neither `verify` nor the fingerprint | T22.31 would have shown it. It isn't written |
| The rules of SD4.3, SD7.4 and SD7.10 hold in every order of failures. They were thought through, not tried | T14, T22, T35 |
| This PC can make, export and remove 109 databases in a reasonable time | The first full run in B7 |

### OPEN

- **Questions for you:** the thirteen points of A0.
- **What blocks the start of B6:** the three requirements of SD7.14 (no. 10 to 12 of A0; your words, A9); the hidden-settings gap (SD7.15; no. 13 of A0; your words, A9); your answers to no. 1, 4 and 5 of A0; the Codex check that D-097 asks for, which isn't authorized; your approval of the design (PO-R4-26); and your express permission to start. How development may go on while R1 to R4 are open is DP-2, which you deferred. Within B6, `0006` and the setup change each need your approval before they are applied.
- **What blocks the acceptance of B6:** the risks R1 to R4 (SD7.13); the false alarm of test databases (SD7.12); the three requirements of SD7.14; the hidden-settings gap (SD7.15); every known limit without a decision of yours (SD8.6); the existing tests that B7 must move, with the four `seed-dev` cases (SD8.6).
- **What nobody knows yet:** which source tells the start of Windows; whether this PC's disk keeps what it has confirmed; which server settings belong on the approved list; how a change to a hidden setting could be noticed; how PPG's own server answers `ppg_app` about the 24 settings; whether B6's check can see a changed password; how long 109 test databases take.
- **Everything else:** SD11.
