# PF feature, slice 1: people and assignments — detailed scope

**Date:** 14 December 2026
**Status: PROPOSED SCOPE. Not a feature approval, and no code exists.** The Product Owner asked for this scope and its tests on 14 December 2026. Building it needs a separate approval, after the conditions in §9.
**Profile:** Compassion/FCP only. Nothing here is a rule for other organizations.

A **PF** is a Partner Facilitator: a person, directly under Compassion Rwanda (D-069).

| Label | Meaning |
|---|---|
| **APPROVED** | A confirmed decision or rule already says so. The source is named |
| **PROPOSED** | My suggestion. It becomes a rule only if you approve it |
| **NEEDED** | Cannot be built until you decide. The questions are in §8 |

## 1. What slice 1 delivers

1. A person can be a PF in Compassion Rwanda.
2. FCPs are assigned to PFs, with start and end dates.
3. A PF sees a list of exactly their own FCPs.
4. An Organization administrator asks to place a staff member in an FCP. The PF approves or refuses. Only then does it count (D-064).

**What it does not prove.** PPG has no plan, tender, proforma or award yet. Slice 1 tests identity, assignment, separation and audit. It does not test procurement oversight and must not be presented as such.

**Not in slice 1:** any procurement data, progress views, advice, award approval, reports to higher levels, offline approval, notifications, inviting users, password recovery, and any screen for reading the audit trail.

## 2. Roles

| Role | Can do in slice 1 | Cannot do | Label |
|---|---|---|---|
| Platform administrator | Nothing new | See or change any PF or staff assignment | Follows from `SECURITY_GOVERNANCE.md` §2 (no routine access to an Organization's data). Feature 01 already works this way |
| Organization administrator | Propose a PF assignment, confirm one that another administrator proposed, ask for a staff assignment, end an assignment | Approve a staff assignment, be a PF, be FCP staff | Not approving: APPROVED (D-064). The rest: PROPOSED; who assigns PFs is NEEDED (Q1) |
| PF | See their own FCPs and the staff requests for them, approve or refuse a request, end a staff assignment | See other FCPs, ask for staff, change an FCP, be an administrator or FCP staff | Own FCPs and approval: APPROVED (`BR-PF-11`, D-064). The rest: PROPOSED (`BR-ROLE-04` says it too) |
| FCP staff member | See their own FCP and their own assignments | Anything else. The role gives no procurement rights yet | PROPOSED |

**One person, one role in an Organization (PROPOSED).** A user has one membership in an Organization: administrator, PF or member. FCP staff are members. A PF therefore cannot also be an administrator or FCP staff, by structure and not only by a check.

## 3. Rules

### 3.1 PF assignments

| # | Rule | Label |
|---|---|---|
| A1 | A PF has access only to FCPs assigned to them, or covered by a recorded temporary assignment | APPROVED: `BR-PF-11` |
| A2 | Temporary cover has an end time, a reason and an approval, and is logged | APPROVED: `BR-PF-11` |
| A3 | Cover uses the same steps as a normal assignment, with a required end time. The covering PF acts under their own name | PROPOSED |
| A4 | An FCP has at most one responsible PF at any moment, and may have one covering PF beside them | NEEDED: Q2 |
| A5 | **Two different administrators are needed: one proposes, another confirms.** Neither may be the PF concerned | NEEDED: Q1 |
| A6 | An assignment is never edited or deleted. It is ended with a date and a reason, and a new one is made | PROPOSED |
| A7 | An assignment counts only between its start and its end. PPG checks this at every request, not only at sign-in | PROPOSED |
| A8 | When an FCP gets another PF, old approvals keep the name of the PF who made them. The new PF sees the FCP's approval history; the old PF loses access at the end date | NEEDED: Q6 |

**Why A5 matters.** D-064 makes the PF the check on the administrator. If one administrator alone could choose the PF, that administrator could name an account they control and then approve their own requests. The check would exist only on paper.

### 3.2 Staff assignments

| # | Rule | Label |
|---|---|---|
| S1 | The PF approves every FCP staff assignment before it takes effect | APPROVED: D-064 |
| S2 | Nothing is approved automatically, even after a long wait | PROPOSED |
| S3 | The person who asks, the person who approves and the person concerned are three different people | PROPOSED |
| S4 | Only a PF with a current assignment or current cover for that FCP can decide | Follows from D-064 and `BR-PF-11` |
| S5 | A decision is made once: approved or refused, with the time. A refusal needs a reason | PROPOSED |
| S6 | A change of role or FCP is a new request | PROPOSED |
| S7 | A request names the person, the FCP and the role. Roles in slice 1: PD and Accountant | NEEDED: Q4 |
| S8 | Ending a staff assignment takes effect at once and needs a reason, but no approval | NEEDED: Q3 |
| S9 | If no PF is responsible for an FCP, requests for it wait. The administrator sees why | PROPOSED |

### 3.3 For both

| # | Rule | Label |
|---|---|---|
| B1 | Each step and its audit event are saved together, or not at all | Existing PPG behaviour |
| B2 | A refused attempt is recorded without any typed text | APPROVED: D-055 |
| B3 | An FCP outside the PF's assignments gives exactly the same answer as an FCP that does not exist | Existing PPG behaviour for Organizations, extended |
| B4 | The database itself refuses what these rules forbid, so a mistake in PPG's code is not enough | APPROVED in principle: D-062. Design in §5 |
| B5 | Being a PF or an administrator gives no access to FCP procurement data | Administrators: APPROVED (D-063). PFs: there is no such data in slice 1 |

## 4. Screens

Plain words, no new design system. The full UI/UX work stays deferred.

| Screen | Who | Shows | Actions |
|---|---|---|---|
| **PF assignments** | Administrator | FCP code and name, responsible PF, start, end, cover, proposals that wait | Propose, confirm, end. Filter "FCPs without a PF" |
| **My FCPs** | PF | Code and name of own FCPs, how many requests wait, "cover until" where it applies | Open an FCP |
| **FCP staff** | PF, administrator | Person, role, state, who asked, who decided, dates | PF: approve, refuse, end. Administrator: ask, end |
| **My access** | Every user | Own role, own FCPs, and requests about them that wait | None |

Messages say what really happened, for example: "Waiting for the Partner Facilitator. This person has no access yet."

## 5. Data and protection (PROPOSED; depends on `OI-017`)

| Record | Holds | Protected by |
|---|---|---|
| Membership (exists) | Person, Organization, role. New value: PF | One row for each person in an Organization |
| PF assignment | Organization, FCP, PF, kind (responsible or cover), start, end, reason; who proposed and confirmed, and when; who ended it, when and why | Changed only through checked database functions. No overlap of two responsible PFs. Cover without an end is refused |
| Staff assignment | Organization, FCP, person, role; who asked, who decided, and when; result and reason; who ended it, when and why | The same. Three different people. A decision is filled once |

- Every record carries its Organization **and** its FCP. A link to an FCP of another Organization is impossible.
- The PF does not use the rule that protects FCP working data (`unit_guard`). A separate rule admits only FCPs in the PF's current assignments (package §7.3).
- Personal data: name and work e-mail of PFs and staff, role and dates. No identity numbers, phone numbers or reasons about health or conduct. The reason field says so on the screen.
- **Audit events:** PF assignment proposed, confirmed, rejected, ended; staff assignment requested, approved, refused, ended; every refused attempt. Each with actor, Organization, FCP and time.
- How long the records are kept is open (`OI-011`). Until then nothing is deleted.

## 6. Acceptance tests (synthetic data only)

Each test runs through the web interface. Tests marked **DB** are repeated directly in the database as PPG's own database role, without PPG's code.

| # | Test | Expected | Rule |
|---|---|---|---|
| 1 **DB** | A PF with FCPs 1 and 2 asks for the list | Exactly 1 and 2 | A1 |
| 2 **DB** | The same PF asks for FCP 3, and for an FCP that does not exist | The same answer, word for word | B3 |
| 3 **DB** | The same for an FCP of another Organization | The same answer again | B3 |
| 4 **DB** | An assignment starts tomorrow, or ended a second ago | No access at the next request, without a new sign-in | A7 |
| 5 **DB** | Cover without an end time | Refused | A2 |
| 6 | Cover ends while the PF is signed in | Access stops at the next request. The responsible PF keeps theirs | A2, A7 |
| 7 **DB** | One administrator proposes and confirms the same PF assignment | Refused and recorded | A5 |
| 8 **DB** | Two responsible PFs for one FCP at overlapping times, also when saved at the same moment | One is refused | A4 |
| 9 **DB** | An administrator, a platform administrator, a staff member, or a PF of another FCP approves a staff request | Refused and recorded. Nothing changes | S1, S4 |
| 10 **DB** | Someone approves a request about themselves, or one that they made | Refused and recorded | S3 |
| 11 | A staff request waits for a long time | Still waiting. No access | S2 |
| 12 | Before approval, the person signs in | The FCP is not in their list | S1 |
| 13 **DB** | A decision is changed, or made twice, also by two PFs at the same moment | The first one stays | S5 |
| 14 **DB** | A PF is made administrator or FCP staff, and the reverse | Refused | §2 |
| 15 | The PF of an FCP changes | Old approvals keep their author. The new PF sees the history. The old PF sees nothing | A8 |
| 16 | The audit event cannot be saved during each step | The step does not take effect, and the user is told | B1 |
| 17 | Each kind of refusal is read back | No typed text, name or e-mail in it | B2 |
| 18 **DB** | An assignment record is edited, deleted or replaced | Refused | A6 |
| 19 **DB** | Each protective database rule is removed in turn, in a test copy | At least one test fails each time, so every rule is really tested | B4 |
| 20 | An administrator or a PF looks for procurement data of an FCP | None is shown or reachable | B5 |
| 21 | 462 synthetic FCPs and 40 synthetic PFs | The lists open within 2 seconds on this PC and can be searched. **Both numbers of PFs and seconds are my assumptions** | §4 |
| 22 | Keyboard only, small phone screen, and text pasted as code into every field | Usable, readable, and shown as plain text | §4 |
| 23 | All existing Feature 01 tests | Pass, with changes only where an approved decision asks for one | — |

**Slice 1 is done when** all tests pass, the type-check passes, an independent Codex review has no open Critical or High finding, and you have tried it yourself with made-up data.

## 7. Effects on what exists

- **Feature 01:** today every member of an Organization can list all its FCPs, with code and name. D-062 says that belonging to an Organization does not give access to the **data** of every FCP. Whether the bare list counts as such data is not decided (Q5).
- **`BR-ORG-06` (PROPOSED)** still says that a PF belongs to a separate oversight organization with an Oversight Agreement. D-069 ranks above it. The rule needs new wording before this feature is built (Q7).
- **Draft ADR:** revision 11 must include the PF path and these two tables (package §3.4, points 7 and 8).

## 8. Decisions needed before building

They are **not urgent**: §9 comes first. I recommend the first option each time.

| # | Question | Recommendation | Reason |
|---|---|---|---|
| Q1 | Who assigns FCPs to PFs? | An Organization administrator proposes and **a second administrator confirms** | `SECURITY_GOVERNANCE.md` §2 gives users and roles to the Organization administrator, but one person alone could defeat D-064. Compassion Rwanda then needs at least two administrators |
| Q2 | May an FCP have more than one responsible PF at a time? | No: one, plus temporary cover | It stays clear who decides |
| Q3 | Who may end a staff assignment, and does it need approval? | Administrator or PF, at once, with a reason, without approval | Removing access should never wait. D-064 covers assignment; it left removal open (§2.11) |
| Q4 | Which staff roles can be requested in slice 1? | PD and Accountant only | These are the two FCP roles named in `SECURITY_GOVERNANCE.md` §2. The committee and others are open |
| Q5 | Should a staff member see only their own FCP in the list? | Yes | It fits D-062. It changes Feature 01, so it needs your word |
| Q6 | Does a new PF see the FCP's earlier approvals? | Yes | Otherwise nobody responsible can answer for them |
| Q7 | Replace the first sentence of `BR-ORG-06`? | Yes: a PF belongs to the Organization itself, and the assignment record takes the place of the Oversight Agreement inside one Organization | Removes a known conflict with D-069 |

Still open and **not needed** for slice 1: the PF's exact authority (`OI-027`), what a PF sees of a procurement (`OI-103`), above-budget and award authority (`OI-105`, K5).

## 9. Conditions before any code

| # | Condition | State on 14 December 2026 |
|---|---|---|
| 1 | Database isolation is decided and works (`OI-017`) | Open. The trial scripts are corrected, not reviewed and not run *(15 Dec 2026: reviewed and run once; D-071 to D-074 decided; `OI-017` still OPEN)* |
| 2 | Feature 01 is merged (D-051) | Open, waits for 1 |
| 3 | Accounts: invite, deactivate, password recovery, sign-in limits, extra sign-in step (`OI-021`, candidate 20) | No scope. Today users come only from a script |
| 4 | Your answers in §8, and your approval of this scope as a feature | Open |

Use by **real** people also needs the written authorization (`OI-004`) and the data-protection review (`OI-034`).

> **State on 30 Dec 2026:** all four conditions are still open. For condition 1, the database half is built, with the functions for asking, approving and removing an assignment (migrations `0003` to `0005`), but PPG isn't connected to it (B6 is BLOCKED). This scope is still not approved. The remediation package that this scope came from is archived.

**Main risks:** an administrator asks access for an account they control, which only the PF can notice; a PF approves without looking; an FCP has no PF and work stops. Slice 1 shows the facts needed to notice each one. It cannot prevent all of them.
