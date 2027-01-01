# Build step B6: open design and open decisions

**State on 1 January 2027: B6 is BLOCKED.** That blocks its start and its acceptance, not the technical work on its blockers, which you asked for on 1 January 2027 (disposable installations, made-up data). Decision 1 is approved with four changes, and question 2 with seven conditions; you declared its condition 3 met on 1 January 2027, for disposable installations with made-up data only. **PPG itself stops and stays stopped (M3 part 1), and PostgreSQL refuses saves that weren't checked (the guard). You accepted both on 1 January 2027, for disposable installations only. There is no way back after a stop.** Everything else in this folder is a proposal. What is decided and what is open, in detail: `B6_PO_DECISIONS_AND_M3_READINESS.md`. (Milestones M1 and M2 built Organizations, FCPs, sign-in, sign-out and accounts on PostgreSQL, in disposable test installations only. The M2 report, section 6, lists which details come from the unapproved sign-in design.) This index is the one list of what blocks B6. Decisions are recorded in `DECISION_LOG.md`, never here.

B6 connects PPG to the PostgreSQL database that B1 to B5 built. ADR-001 (`03_ARCHITECTURE_DECISIONS/`) is approved and governs. These documents propose what ADR-001 leaves to B6: sign-in, logout, the D-056 stop, and the way back after a stop.

## Documents

| Document | What it is | Status |
|---|---|---|
| `B6_PO_DECISIONS_AND_M3_READINESS.md` | Your answers since 30 Dec 2026, word for word, and the questions that are open | Decision 1, question 2 and its condition 3, question 3 and the guard are answered |
| `PRODUCT_OWNER_DECISIONS_2026-12-19.md` | Your twenty decisions of 19 Dec 2026, word for word | Given; not yet in `DECISION_LOG.md` |
| `PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_3_PROPOSED_2026-12-24.md` | Sign-in, logout, drift stop, recovery, tests. The current issue | PROPOSED |
| `PPG_DECISION_1_CONSOLIDATED_2026-12-27.md` | What D-056 watches and when PPG stops: the words of Decisions 1, 7 and 9, with tests on throwaway installations | PROPOSED |
| `PPG_RECOVERY_DESIGN_REVIEW_AND_NEXT_MILESTONE.md` | How PPG comes back after a stop: gaps and decisions RVD-01 to RVD-09 | PROPOSED. Its RVD-01 as first proposed was REJECTED on 30 Dec 2026 |
| `PPG_RECOVERY_DESIGN_ADDENDUM_2026-12-30.md` | The separate recovery account instead: RVD-10 to RVD-12 | PROPOSED |
| `PPG_OI-017_B6_BLOCKERS_ENGINEERING_REPORT_2026-12-25.md` | The 32 blockers BL-01 to BL-32, their causes and evidence | Report. Its Request 1 was refused as a bundle |

These files keep their original text, so they name each other by their old folders. Their evidence (all run outputs) and earlier versions are in `90_ARCHIVE/04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/`.

**The tests named in these documents ran on throwaway installations, with a small stand-in in place of PPG.** They don't show that PPG behaves that way. The tests with PPG itself are in `06_EXECUTION_READINESS/M3_PART_1_IMPLEMENTATION_REPORT_2027-01-01.md`.

## What blocks the start of B6 (your words of 24 and 25 Dec 2026)

| Blocker | State |
|---|---|
| Unexpected databases are detected (SD7.14, BL-02) | **Technically solved,** tested with PPG itself on throwaway installations only. Closes only on your word |
| Unauthorized database permissions are detected (SD7.14, BL-03) | The same |
| Unauthorized connections are detected, recorded and reviewed (SD7.14, BL-04) | Open connections only. Refused and very short ones are not seen: OPEN, your decision (question 9). For the account `ppg_watch` a second connection is impossible since 1 Jan 2027 |
| A change to one of the 24 hidden settings is noticed (SD7.15, BL-05) | **Technically solved:** a change to each of the 24 stopped PPG itself, on throwaway installations only. The approved values are yours to decide (Decision 3) |
| The sign-in design is approved (PO-R4-26), after an independent check (D-097). Codex isn't authorized | OPEN |
| Your explicit permission to start B6 (BL-12) | Not given. **Only** milestone M1 was allowed, on 30 Dec 2026: Organizations and FCPs on PostgreSQL in disposable test installations. You accepted M1 the same day; it closes no blocker (`06_EXECUTION_READINESS/M1_IMPLEMENTATION_REPORT_2026-12-30.md`). You also allowed and accepted M2 (sign-in, sign-out and accounts) on 30 Dec 2026, again in disposable installations only (`06_EXECUTION_READINESS/M2_IMPLEMENTATION_REPORT_2026-12-30.md`). It closes no blocker either |

B6's **acceptance** also waits for: BL-06 (the recorded test 7c is FAIL; with the real watcher there was no false alarm on 1 Jan 2027, and question 11 asks you what follows), the risks R1 to R4, the recovery with PPG itself (not authorized; the stop is built and tested), the start of Windows (PO-R4-18, not built), and B7 (PO-R4-14).

## Decisions that only you can make

Each stands by itself. A yes to one is never a yes to another, and none of them starts B6.

| | Question | Words | Ready to ask? |
|---|---|---|---|
| **Decision 1** | What D-056 watches, and when PPG stops | `B6_PO_DECISIONS_AND_M3_READINESS.md`, annex | **Answered on 30 Dec 2026:** approved with four changes, for development only |
| **Decision 2** | Install the watcher on the development installation | Not written | No. The final programs need a review. The number of connections (U11) is settled: PPG 7 and the watcher 6, of 17 |
| **Decision 3** | The approved values of the hidden settings, each by its own number | Archived plan of 25 Dec, part 5 | Partly |
| **Decision 4** | Test reading connection lines in the server's log, on a throwaway only | Archived plan of 25 Dec | Yes |
| **Decision 5** | Remove the read right of `CodexSandboxUsers` on three PPG folders | Engineering report, Request 4 | **Answered for one folder on 30 Dec 2026:** removed from `PPG_Dev_Evidence`. You kept `PPG_Dev` and `PPG_TierC` as they are, so the group can still read those two |
| **Decision 6** | The closed door: no superuser sign-in while PPG serves | Below | Yes |
| **Decision 7** | Your approvals are signed with your own key | Consolidated document, 7.6 | Yes, the rule only |
| **Decision 8** | How PPG starts the very first time | Engineering report, Request 6 a | Yes |
| **Decision 9** | The guard in the database, as an approved migration | Consolidated document, 7.4, with the two changes under question 5 of `B6_PO_DECISIONS_AND_M3_READINESS.md` | Yes. In disposable installations the guard is accepted since 1 Jan 2027 |
| **RVD-01, -10, -11, -12** | Who ends all sessions in a recovery, and with which rights | Recovery addendum, section 9 | Yes |
| **RVD-02 to RVD-08** | Which stops count as type A; the way back after a normal outage; test users and the guard | Recovery review, section 6 | Yes, except RVD-06 to RVD-08, which depend on Decision 9 |
| **BL-06, DP-10** | May DP-10 be closed as not needed, and does the result of 1 Jan 2027 settle the false alarm for disposable installations? | `B6_PO_DECISIONS_AND_M3_READINESS.md`, question 11 | Yes |
| **R1 to R4** | How the known limits are handled | Engineering report, Request 3 | Open. Nobody has accepted them |
| **D-104** | Does it mean that a takeover is suspected? It decides whether your acceptance of F-02 is valid | Engineering report, Request 6 c | Only you can say |
| **Commit `ee97471`** | **Answered on 30 Dec 2026:** PPG uses `app/src/pg.ts`, unchanged, as its one path to PostgreSQL. All three files of the commit stay exactly as they are. This accepts neither the commit nor B6 | M1 report, section 4 | Nothing left to answer for M1 |

Your directions so far, **not approvals:** a detected superuser connection stops PPG (Option B, 25 Dec), and the guard is never switched off (29 Dec). Refused: PPG itself signs everybody out (30 Dec); Mitigation 3, reading the server's log into PPG (19 Dec). Not adopted: DP-10. Deferred: DP-2.

## Decision 6, the exact proposed words

Copied from the report of 26 Dec 2026 (archived), part 4. **Not approved.**

> **Decision 6. The closed door (development only)**
>
> 1. While PPG may serve, PostgreSQL's connection rules hold no line that lets a superuser, or an account that can become one, sign in.
> 2. The check isn't clean while such a line exists, or while the running server doesn't refuse such an account.
> 3. The door is opened only while PPG is ended: in a maintenance window I signed, or in an emergency. It is closed again before PPG starts.
> 4. The two `postgres` lines in section 4 of ADR-001 §3.2c then apply to maintenance only. This needs an addendum to ADR-001 that I approve by itself. Until then ADR-001 stays as it is.
> 5. This decision doesn't replace Decision 1. A superuser connection that is detected in spite of the closed door still stops PPG.
> 6. Whoever may change the server's files, or controls this Windows account, can open the door. R4 stays OPEN.
