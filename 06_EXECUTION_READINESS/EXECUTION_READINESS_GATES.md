# Execution Readiness Gates — Partnership Procurement Governance (PPG)

**Date:** 12 December 2026, brought up to date on 30 December 2026 | **Status:** Working record of gate status. It approves nothing and opens no gate.

This file is the one home for gate status and for the state of `OI-017`. Since 30 Dec 2026 it also replaces the `OI-017` master execution plan and the closure plan of 15 Dec 2026 (both in `90_ARCHIVE/06_EXECUTION_READINESS/`). Update it when evidence changes. Decisions stay in `DECISION_LOG.md`, and open questions stay in `OPEN_ISSUES.md`.

## 1. Verdict

**PPG is not ready for a pilot or production. None of the nine gates is complete.** Development of Feature 01 is authorized and under way.

The main reasons:
1. PPG itself still runs on SQLite, which can't enforce tenant isolation. The PostgreSQL database that can enforce it is built and tested (B1 to B5). Since 30 Dec 2026 PPG's Organizations and FCPs also work on it, but only in disposable test installations and without signing in (milestone M1, accepted on 30 Dec 2026 within that scope). The rest is build step B6, which is **BLOCKED**.
2. The sign-in design and the D-056 stop and recovery design are proposals. They are not approved, and PPG has none of that behaviour.
3. Core procurement rules still conflict (K1 to K7), and seven P0 issues are open: `OI-001` to `OI-004`, `OI-104`, `OI-105`, and `OI-018` (P0 for the sealed-bid module only).
4. No outside security review and no written pilot authorization exist. Codex has reviewed the ADR and part of Feature 01, not the PostgreSQL work.

## 2. Rules for using the gates

- A gate closes only when its evidence exists and the approval authority has approved it. Edited documents alone never close a gate.
- No gate opens the next one automatically.
- **RG-1 and RG-3 can be passed for one feature at a time.** Only the rules and controls that feature uses must be ready. For example, the sealed-bid design does not hold back the move of Feature 01 to the approved database.
- An AI agent may prepare evidence. It may not approve a gate.
- "Product Owner" approves product and project decisions. Compassion/FCP officers approve procurement policy and the pilot (`PROJECT_CONSTITUTION.md` §4).
- The IDs RG-1 to RG-9 are labels for this file. They are not decision or issue IDs, and they are not the Blueprint's Gates 0 to 7.

## 3. The nine gates

| Gate | Name | Status (30 Dec 2026) | Next step |
|---|---|---|---|
| RG-1 | Requirements baseline approval | PARTLY COMPLETE | Working baseline accepted 12 Dec 2026. Independent review (A-19) and formal sign-off are still to come |
| RG-2 | Architecture and ADR approval | PARTLY COMPLETE | ADR-001 approved 16 Dec 2026 (A-6). Open: the sign-in and drift-stop addendum, and hosting (`OI-124`) |
| RG-3 | Security design approval | STARTED (designs proposed for Feature 01, none approved) | Product Owner decisions in `B6_DESIGN/README.md` |
| RG-4 | Development environment readiness | PARTLY COMPLETE | Permanent type check, lint and secret scan |
| RG-5 | Database and tenant-isolation validation | Part 1 DONE. Part 2 PARTLY COMPLETE (the database half) | Build steps B6 and B7 |
| RG-6 | Feature implementation authorization | PARTLY COMPLETE (Feature 01 only) | One approval per feature |
| RG-7 | Automated testing and independent review | PARTLY COMPLETE (Feature 01 only) | Independent review after the move (B9). Codex isn't authorized now |
| RG-8 | Pilot readiness | NOT STARTED | Written authorization (`OI-004`) |
| RG-9 | Deployment authorization | NOT STARTED | — |

### RG-1 — Requirements baseline approval

| Item | Content |
|---|---|
| Required evidence | v0.3 core documents; `REQUIREMENTS_COMPLETENESS_MATRIX.md`; decisions on K1 to K7, on the 14 rules pending confirmation (A-08) and on the candidate issues |
| Reviewer | Codex (A-19); a Compassion/FCP procurement officer for policy. **No officer is named yet** |
| Approval authority | Product Owner for the baseline; authorized Compassion/FCP officers for policy |
| Entry criteria | Documents consolidated and conflicts listed. *Met 12 Dec 2026* |
| Exit criteria | Signed-off baseline; every P0 issue has an owner and a plan; each first-release rule is confirmed or kept out of scope |
| Blocking issues | `OI-001`, `OI-002`, `OI-003`, `OI-104`, `OI-105`; K1 to K7 |
| Evidence today | Accepted as the working baseline for execution on 12 Dec 2026 (`DECISION_LOG.md` §2.12). No independent review and no formal sign-off |

### RG-2 — Architecture and ADR approval

| Item | Content |
|---|---|
| Required evidence | Final ADR; trial results (RG-5 Part 1); decisions on ADR D1 to D18; FCP separation included in the design (D-062, D-063); proof that the design can support PF, supplier, public and scheduled-job access, and offline records (D-061) |
| Reviewer | Codex, for the development design (Product Owner, 12 Dec 2026) |
| Approval authority | Product Owner |
| Entry criteria | Preferred design basis agreed. *Met: D-060* |
| Exit criteria | ADR formally approved and recorded in `DECISION_LOG.md`; no open Critical or High finding; `SYSTEM_ARCHITECTURE.md` updated |
| Blocking issues | Hosting, storage and authentication providers (`OI-124`); the addendum for sign-in and the drift stop (`B6_DESIGN/`); candidates 18, 19 and 23 |
| Evidence today | `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md`, approved 16 Dec 2026 (A-6, `DECISION_LOG.md` §2.27). It covers the database and tenant isolation |

### RG-3 — Security design approval

| Item | Content |
|---|---|
| Required evidence | Threat model; role and permission matrix; authentication and session design; login redesign (D-053); logout failure record (D-054); audit protection; key management; data-protection review; sealed-bid design before that module |
| Reviewer | Codex for the development design; an outside specialist before the pilot. **No specialist is engaged** (A-5 is open) |
| Approval authority | Product Owner |
| Entry criteria | Role list and data classes agreed |
| Exit criteria | For a feature: every control in Part B of the matrix that it uses has an approved design, an owner and a test. For the pilot: every control in Part B |
| Blocking issues | `OI-018`, `OI-021`, `OI-034`, `OI-103`; candidates 10, 11, 18, 19 and 20 |
| Evidence today | Principles (D-052 to D-059, D-062 to D-064). Proposed designs for sign-in, logout, drift stop and recovery in `B6_DESIGN/`, not approved |

### RG-4 — Development environment readiness

The authoritative detail is `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` §15 and §16.

| Item | Content |
|---|---|
| Required evidence | Blueprint §16 checklist |
| Reviewer | Product Owner |
| Approval authority | Product Owner |
| Entry criteria | Workstation verified. *Met 29 Nov 2026* |
| Exit criteria | Every §16 line ticked with evidence |
| Blocking issues | Repository ownership and MFA not verified; Claude Code permission scope (Gate 2); no permanent type check, lint, CI or scanning; `OI-026` (8 GB RAM) |
| Evidence today | Blueprint Gate 0 complete; Gates 1, 2, 3, 4 and 6 partly complete; Gate 5 passed (optional); Gate 7 not complete. Backups up to 24 Dec 2026 (`BACKUP_PROCEDURE.md`) |

### RG-5 — Database and tenant-isolation validation

- **Part 1, trial:** ran before the ADR was approved. **Done 15 Dec 2026.**
- **Part 2, full validation:** runs while Feature 01 moves to the approved database (step G in §4).

| Item | Content |
|---|---|
| Required evidence | Executed ADR tests with saved results. Part 1: T19 and T25(6). Part 2: T1 to T22, T23(a) and T25 to T28 (ADR §16), and the FCP tests T29 to T36 |
| Reviewer | Codex |
| Approval authority | Product Owner, separately for installation and for accepting results |
| Entry criteria | Part 1: trial plan and written installation authorization. *Met.* Part 2: ADR approved and implementation authorized. *Met 16 Dec 2026 (A-6, A-7, A-8)* |
| Exit criteria | Isolation proven in the database for Organizations, and for FCPs (D-062) before any feature stores FCP data; evidence kept; no open Critical or High finding |
| Blocking issues | B6 is BLOCKED (§4) |
| Evidence today | B1 to B5 accepted 16 and 17 Dec 2026: roles, change window, migrations `0001` to `0005`, row-level security, the FCP boundary, the test harness. Runs: `OI-017_TEST_EXECUTION_HISTORY_B1-B5_2026-12-17.md`. **These tests ran against the database, not through PPG.** No independent verification |

### RG-6 — Feature implementation authorization

One approval per feature (D-050). Feature 01 does not open this gate for other features.

| Item | Content |
|---|---|
| Required evidence | Feature scope; rule IDs; acceptance criteria; affected P0 issues resolved or kept out of scope |
| Reviewer | Codex after implementation |
| Approval authority | Product Owner |
| Entry criteria | RG-1 for the rules used; RG-2 and RG-3 for any feature that stores tenant data |
| Exit criteria | Gate decision in `DECISION_LOG.md` |
| Blocking issues | `OI-017` for tenant data; `OI-001` for method selection; `OI-018` for sealed bids; `OI-101` to `OI-106` for fees, opening and evaluation |
| Evidence today | D-051 for Feature 01 only. Proposed scope for the next feature: `PF_SLICE_1_SCOPE_2026-12-14.md`, not approved |

### RG-7 — Automated testing and independent review

| Item | Content |
|---|---|
| Required evidence | Test results on the current commit; Codex findings and their fixes; completed `MERGE_CHECKLIST.md` |
| Reviewer | Codex, read-only |
| Approval authority | Product Owner, for each merge (D-023) |
| Entry criteria | Feature complete within its approved scope |
| Exit criteria | Checks pass; no open Critical or High finding; merge approved |
| Blocking issues | Database-level isolation (Codex High finding of 2 Dec 2026); commits `c5472b2` and `64bb570` and all PostgreSQL work not independently reviewed; no permanent type check, lint or CI |
| Evidence today | 30 Dec 2026, after M1, uncommitted: on SQLite 400 of 400, on PostgreSQL 305 passed, 42 not run, 0 failed; a type check by hand found no error in M1's files and 11 in older ones (`M1_IMPLEMENTATION_REPORT_2026-12-30.md`). Before M1: 400 of 400 on 27 Dec 2026, on SQLite and with uncommitted files present (`90_ARCHIVE/04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_B6_BLOCKERS_2026-12-25/EXISTING_SUITE_2026-12-27B.txt`). Last recorded run on committed B5 code: 377 of 377 |

### RG-8 — Pilot readiness

| Item | Content |
|---|---|
| Required evidence | Written authorization; validated policy profile; outside security review; production restore test; incident, support and rollback plans; training; success targets |
| Reviewer | Outside security specialist; Compassion/FCP officers |
| Approval authority | Authorized Compassion/FCP officers **and** the Product Owner |
| Entry criteria | RG-1 to RG-7 complete for the pilot scope |
| Exit criteria | Roadmap Phase 6 and Phase 7 exit criteria |
| Blocking issues | `OI-004`, `OI-011`, `OI-017`, `OI-021`, `OI-022`, `OI-034`, `OI-124`; every P0 and P1 issue in the pilot scope; candidates 21, 23, 24 and 25 |
| Evidence today | None |

### RG-9 — Deployment authorization

| Item | Content |
|---|---|
| Required evidence | RG-8 complete; release record; tested rollback; named operator and deputy |
| Reviewer | Codex and the outside specialist, for the release difference |
| Approval authority | Product Owner, with organizational go-live approval. Pilot and production are two separate approvals |
| Entry criteria | RG-8 complete; hosting selected |
| Exit criteria | Signed go-live decision |
| Blocking issues | All of RG-8; `OI-124` (hosting) |
| Evidence today | None |

## 4. `OI-017`: where it stands

`OI-017` is **OPEN**. It closes only under the closure rule D-101 (`DECISION_LOG.md` §2.26), ending with the Product Owner's explicit approval (A-9). Each step needs its own approval.

| Step | Status on 30 Dec 2026 | Where |
|---|---|---|
| A. Technical design | **Done** for the database and the FCP boundary. The sign-in, logout-record and drift-stop designs are proposed, not approved | ADR-001; `B6_DESIGN/` |
| B, C, D. Trial plan, installation authorization, trial | **Done 15 Dec 2026,** one run, COMPLETE | `90_ARCHIVE/04_RESEARCH_AND_AUDITS/OI-017_TRIAL_RESULTS_2026-12-15.md` |
| E. Remaining ADR decisions | **Done:** D-071 to D-101 | `DECISION_LOG.md` §2.18 to §2.26 |
| F. Final ADR approval | **Done 16 Dec 2026** (A-6) | `DECISION_LOG.md` §2.27 |
| G. Implementation | **In progress:** authorized 16 Dec 2026 (A-4, A-7, A-8, `DECISION_LOG.md` §2.28) | Build steps below |
| H. Pilot and production | Waits for G, RG-8 and RG-9 | — |

**Build steps of G** (detail: `OI-017_BUILD_PLAN_2026-12-16.md`):

| Step | What | Status |
|---|---|---|
| B1 to B5 | Installation, change window, migrations `0001` to `0005`, security objects, test harness | **ACCEPTED** 16 and 17 Dec 2026 |
| B6 | PPG itself runs on PostgreSQL | **BLOCKED,** start and acceptance (Product Owner, 24 and 25 Dec 2026). One piece was allowed and built on 30 Dec 2026: Organizations and FCPs, in disposable test installations only (M1, `M1_IMPLEMENTATION_REPORT_2026-12-30.md`). M1 is accepted; that doesn't accept or unblock B6. PPG uses `app/src/pg.ts` of commit `ee97471`, unchanged, as its one path to PostgreSQL, by decision of the Product Owner |
| B7 | The existing tests run on PostgreSQL | Partly, through M1: 282 of the 324 tests in the 109 groups pass; 41 wait for signing in on PostgreSQL and 1 has no equivalent. Not complete. B6 can't be accepted before B7's tests pass (PO-R4-14) |
| B8 | Controlled reseed; SQLite removed from this branch | Not started |
| B9 | Independent review of everything after `2b0cf23` | Not started. Codex isn't authorized |
| Merge | Feature 01 into `main` | Not before the database enforces isolation, FCP boundary included (`DECISION_LOG.md` §2.7; W6-6, D-098). Separate decision |

**Still open for closure:** T1 to T36 through the application, driver integration (B6), the outside specialist (**A-5**, not approved; one review after implementation, D-097), and closure itself (**A-9**).

**What blocks B6** is listed once, in `B6_DESIGN/README.md`.

## 5. How these gates connect to the Blueprint and the Roadmap

| This file | Blueprint gate | Roadmap phase |
|---|---|---|
| RG-1 | Gate 4 | Phases 0 and 3 |
| RG-2 | Gate 7 | Phase 4 |
| RG-3 | Gate 7 | Phase 4 |
| RG-4 | Gates 0 to 6 | Phase 2 |
| RG-5 | — | Phase 4 |
| RG-6 | Gate 7 (per feature) | Phase 5 |
| RG-7 | Gate 6 | Phases 5 and 6 |
| RG-8 | — | Phases 6 and 7 |
| RG-9 | — | Phases 7 and 8 |

## Changes of 30 December 2026

Statuses brought up to date with ADR-001, B1 to B5 and the B6 block. §4 was shortened, and what was still open in the master plan and the closure plan moved into it. No exit criterion, reviewer or approval authority was changed. The earlier text is in Git, commit `ee97471`.
