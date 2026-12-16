# Execution Readiness Gates — Partnership Procurement Governance (PPG)

**Date:** 12 December 2026 | **Status:** Working draft for Product Owner review. It approves nothing and opens no gate.

This file is the one home for gate status outside the workstation setup. Update it when evidence changes. Decisions stay in `DECISION_LOG.md`, and open questions stay in `OPEN_ISSUES.md`.

## 1. Verdict

**PPG is not ready for broad implementation, a pilot or production. None of the nine gates is complete.**

The four main reasons:
1. The database does not enforce tenant isolation yet, and the design (`OI-017`) is not approved or tested.
2. Separation between FCPs inside one Organization is decided in principle (12 Dec 2026). A draft design exists, but it is not reviewed, approved or tested.
3. Core procurement rules still conflict (K1 to K7), and seven P0 issues are open: `OI-001` to `OI-004`, `OI-104`, `OI-105`, and `OI-018` (P0 for the sealed-bid module only).
4. No independent review, outside security review or written pilot authorization exists.

Work that can continue now: documentation, policy confirmation, `OI-017` design and the trial plan.

## 2. Rules for using the gates

- A gate closes only when its evidence exists and the approval authority has approved it. Edited documents alone never close a gate.
- No gate opens the next one automatically.
- **RG-1 and RG-3 can be passed for one feature at a time.** Only the rules and controls that feature uses must be ready. For example, the sealed-bid design does not hold back the move of Feature 01 to the approved database.
- An AI agent may prepare evidence. It may not approve a gate.
- "Product Owner" approves product and project decisions. Compassion/FCP officers approve procurement policy and the pilot (`PROJECT_CONSTITUTION.md` §4).
- The IDs RG-1 to RG-9 are labels for this file. They are not decision or issue IDs, and they are not the Blueprint's Gates 0 to 7.

## 3. The nine gates

| Gate | Name | Status (12 Dec 2026) | Next step |
|---|---|---|---|
| RG-1 | Requirements baseline approval | PARTLY COMPLETE | Working baseline accepted 12 Dec 2026. Codex reviews the v0.3 documents (A-19), then formal sign-off |
| RG-2 | Architecture and ADR approval | PARTLY COMPLETE (design only) | Codex design review, including the FCP separation draft; prepare the trial plan |
| RG-3 | Security design approval | NOT STARTED | Login redesign and role matrix |
| RG-4 | Development environment readiness | PARTLY COMPLETE | Make a fresh backup; verify repository ownership and MFA |
| RG-5 | Database and tenant-isolation validation | NOT STARTED | Trial plan, then installation authorization |
| RG-6 | Feature implementation authorization | PARTLY COMPLETE (Feature 01 only) | None until RG-2 and RG-5 progress |
| RG-7 | Automated testing and independent review | PARTLY COMPLETE (Feature 01 only) | Codex reviews `c5472b2` and `64bb570` |
| RG-8 | Pilot readiness | NOT STARTED | Ask for written authorization (`OI-004`) |
| RG-9 | Deployment authorization | NOT STARTED | — |

### RG-1 — Requirements baseline approval

| Item | Content |
|---|---|
| Required evidence | v0.3 core documents; `REQUIREMENTS_COMPLETENESS_MATRIX.md`; decisions on K1 to K7, on the 14 rules pending confirmation (A-08) and on the candidate issues |
| Reviewer | Codex (A-19); a Compassion/FCP procurement officer for policy. **No officer is named yet** |
| Approval authority | Product Owner for the baseline; authorized Compassion/FCP officers for policy |
| Entry criteria | Documents consolidated and conflicts listed. *Met 12 Dec 2026, waiting for review* |
| Exit criteria | Signed-off baseline; every P0 issue has an owner and a plan; each first-release rule is confirmed or kept out of scope |
| Blocking issues | `OI-001`, `OI-002`, `OI-003`, `OI-104`, `OI-105`; K1 to K7 |
| Evidence today | Consolidation done. Accepted as the working baseline for execution on 12 Dec 2026 (`DECISION_LOG.md` §2.12). No independent review and no formal sign-off |

### RG-2 — Architecture and ADR approval

| Item | Content |
|---|---|
| Required evidence | Final ADR; trial results (RG-5 Part 1); decisions on ADR D1 to D18; FCP separation included in the design (D-062, D-063); proof that the design can support PF, supplier, public and scheduled-job access, and offline records (D-061) |
| Reviewer | Codex, for the development design (Product Owner, 12 Dec 2026) |
| Approval authority | Product Owner |
| Entry criteria | Preferred design basis agreed. *Met: D-060* |
| Exit criteria | ADR formally approved and recorded in `DECISION_LOG.md`; no open Critical or High finding; `SYSTEM_ARCHITECTURE.md` updated |
| Blocking issues | `OI-017`; candidates 18, 19 and 23 |
| Evidence today | Draft revision 10. Nothing tested. Hosting, storage, authentication provider and background jobs have no draft |

### RG-3 — Security design approval

| Item | Content |
|---|---|
| Required evidence | Threat model; role and permission matrix; authentication and session design; login redesign (D-053); logout failure record (D-054); audit protection; key management; data-protection review; sealed-bid design before that module |
| Reviewer | Codex for the development design; an outside specialist before the pilot. **No specialist is engaged** |
| Approval authority | Product Owner |
| Entry criteria | Role list and data classes agreed |
| Exit criteria | For a feature: every control in Part B of the matrix that it uses has an approved design, an owner and a test. For the pilot: every control in Part B |
| Blocking issues | `OI-018`, `OI-021`, `OI-034`, `OI-103`; candidates 10, 11, 18, 19 and 20 |
| Evidence today | Principles only (D-052 to D-059, D-062 to D-064) |

### RG-4 — Development environment readiness

The authoritative detail is `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` §15 and §16.

| Item | Content |
|---|---|
| Required evidence | Blueprint §16 checklist |
| Reviewer | Product Owner |
| Approval authority | Product Owner |
| Entry criteria | Workstation verified. *Met 29 Nov 2026* |
| Exit criteria | Every §16 line ticked with evidence. Lint, type checking and CI depend on the stack (RG-2), so this gate cannot fully close before RG-2. It does not block RG-5 Part 1 |
| Blocking issues | Overdue backup; repository ownership and MFA not verified; Claude Code permission scope (Gate 2); security plan for `.claude/settings.json`; no lint, type check, CI or scanning; `OI-026` (8 GB RAM) |
| Evidence today | Blueprint Gate 0 complete; Gates 1, 2, 3, 4 and 6 partly complete; Gate 5 optional; Gate 7 not complete |

### RG-5 — Database and tenant-isolation validation

This gate has two parts, so that it does not wait for RG-2 while RG-2 waits for it:
- **Part 1, trial:** runs **before** RG-2 closes (steps B to D in §4).
- **Part 2, full validation:** runs **after** RG-2 closes, when Feature 01 moves to the approved database (step G in §4).

| Item | Content |
|---|---|
| Required evidence | Executed ADR tests with saved results. Part 1: T19 and T25(6). Part 2: T1 to T22, T23(a) and T25 to T28 (ADR §16), and the FCP tests T29 to T36 before any feature stores FCP data |
| Reviewer | Codex |
| Approval authority | Product Owner, separately for installation and for accepting results |
| Entry criteria | Part 1: trial plan presented (version, method, tests, test arrangement) and **written installation authorization**. Part 2: ADR approved and implementation authorized |
| Exit criteria | Isolation proven in the database for Organizations, and for FCPs (D-062) before any feature stores FCP data; evidence kept; no open Critical or High finding |
| Blocking issues | `OI-017`; ADR D5 to D11 and D18; test arrangement (ADR blocker 7a) |
| Evidence today | None. PostgreSQL is not downloaded or installed |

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
| Evidence today | D-051 for Feature 01 only |

### RG-7 — Automated testing and independent review

| Item | Content |
|---|---|
| Required evidence | Test results on the current commit; Codex findings and their fixes; completed `MERGE_CHECKLIST.md` |
| Reviewer | Codex, read-only |
| Approval authority | Product Owner, for each merge (D-023) |
| Entry criteria | Feature complete within its approved scope |
| Exit criteria | Checks pass; no open Critical or High finding; merge approved |
| Blocking issues | Database-level isolation (Codex High finding); commits `c5472b2` and `64bb570` not reviewed; no type checking, lint or CI |
| Evidence today | 108 of 108 tests passed on 10 Dec 2026. Not rerun on 12 Dec, because no code changed. **14 Dec 2026:** 345 of 345 tests and a strict type-check with a temporary compiler pass on commit `b6db5bd` (`DECISION_LOG.md` §2.16, criterion 7). With the D-054 record added: 369 of 369, type-check passed |

### RG-8 — Pilot readiness

| Item | Content |
|---|---|
| Required evidence | Written authorization; validated policy profile; outside security review; production restore test; incident, support and rollback plans; training; success targets |
| Reviewer | Outside security specialist; Compassion/FCP officers |
| Approval authority | Authorized Compassion/FCP officers **and** the Product Owner |
| Entry criteria | RG-1 to RG-7 complete for the pilot scope |
| Exit criteria | Roadmap Phase 6 and Phase 7 exit criteria |
| Blocking issues | `OI-004`, `OI-011`, `OI-017`, `OI-021`, `OI-022`, `OI-034`; every P0 and P1 issue in the pilot scope; candidates 21, 23, 24 and 25 |
| Evidence today | None |

### RG-9 — Deployment authorization

| Item | Content |
|---|---|
| Required evidence | RG-8 complete; release record; tested rollback; named operator and deputy |
| Reviewer | Codex and the outside specialist, for the release difference |
| Approval authority | Product Owner, with organizational go-live approval. Pilot and production are two separate approvals |
| Entry criteria | RG-8 complete; hosting selected |
| Exit criteria | Signed go-live decision |
| Blocking issues | All of RG-8; `OI-017` (hosting) |
| Evidence today | None |

## 4. `OI-017`: the order of steps

**The problem.** The draft ADR and the decision package wanted every decision closed and the ADR approved before installation. But ADR D18 needs the results of test T19, and the D8 owner choice needs test T25(6). Both tests need an installed database. Followed word for word, the work could never start.

**The fix.** A small local trial comes before the final decisions. The Product Owner approved this in principle on 12 Dec 2026 (`DECISION_LOG.md` §2.9). Each step needs its own approval.

| Step | What happens | Finished when | Approval needed | Status |
|---|---|---|---|---|
| A. Technical design | Close the design questions that need no database: FCP separation (draft written 12 Dec 2026), login redesign, logout failure record, ADR D5 to D11 as planning assumptions. Codex reviews the design | No open Critical or High design finding | Product Owner answers the open questions in §8 of `PPG_OI-017_FCP_SEPARATION_rev11_INPUT_DRAFT.md` (now ADR revision 11 §4.6.8) | **In progress.** 15 Dec 2026: the FCP separation draft is in ADR revision 11 (§4.6), with the other access groups in §4.7. Codex reviewed revision 11: READY WITH CONDITIONS; its one Medium finding (R11-01) was fixed and checked. Still open: the login redesign, the logout failure record's database design and D5 to D11 (closure plan §8, P-7 to P-11). *(Later that day: D5 to D11 answered, D-075 to D-096. The login redesign and the failure record's database design stay design work, D-078 and D-096)* |
| B. Trial plan | Present the PostgreSQL version, source and checksum, installation method, tests, evidence location and removal steps | The plan is complete | Product Owner approves the plan and the test arrangement (ADR blocker 7a) | **Plan accepted 14 Dec 2026** as the reference for the scripts (`PPG_OI-017_LOCAL_TRIAL_PLAN_v1.0.md`, approvals 1 and 2). Scripts corrected and reviewed: the fifth Codex review (15 Dec 2026) said READY WITH CONDITIONS. Commit, download, installation and run not approved *(later on 15 Dec 2026: the commit was approved as trial approval 4, commit `e91f6a1`, and the download, installation and run as trial approval 5; see D)* |
| C. Installation authorization | Decision on a local installation, synthetic data only | Written approval | **Product Owner, separate approval** | **Given 15 Dec 2026** for the one-off trial only (trial approval 5; synthetic data). An installation for implementation needs its own approval (closure plan P-13) |
| D. Trial and tests | Install as approved. Run T19 (i), (ii), (iii) if needed and (v), and T25(6), which needs T25(1) to (4). Save the evidence | Results recorded, whether good or bad | None beyond B and C | **Done 15 Dec 2026**, one run, COMPLETE (`04_RESEARCH_AND_AUDITS/OI-017_TRIAL_RESULTS_2026-12-15.md`) |
| E. Remaining decisions | Decide D8, D18 and the other open ADR items with the evidence | Each decision recorded | Product Owner | **Done 15 Dec 2026**, except the ADR's identifier and location (the rest of D13; decided 16 Dec 2026, `DECISION_LOG.md` §2.22): D-071 to D-074 after the trial, then D-075 to D-096 (closure plan §8). The detailed values named in their qualifications stay open |
| F. Final ADR approval | Update the ADR and have it reviewed | ADR approved in `DECISION_LOG.md` | **Product Owner, separate approval** | **Done 16 Dec 2026: approved by the Product Owner (A-6, `DECISION_LOG.md` §2.27); the approved copy is `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md`.** Before that, 16 Dec 2026: revision 14, the candidate final ADR, drafted; Codex review NOT READY (1 High, 2 Medium, 1 Low; `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev14_2026-12-16.md`); corrections C1 to C4 approved and applied, Codex's follow-up check RESOLVED; how `unit.created` is written decided the same day (D7, option T, the trigger, `DECISION_LOG.md` §2.25, D-100); Codex's check of that recording NOT READY, one Medium finding, correction C5 approved and applied; Codex's recheck: that finding RESOLVED, three new ones fixed, not rechecked; no open Critical or High finding. ADR revision 12 records D-071 to D-096 (15 Dec 2026). Codex reviewed it the same day (NOT READY, 4 High); the findings were corrected and the third follow-up check found no open finding (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev12_2026-12-15.md`). Done since: the FCP design (written in revision 13, `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev13_DRAFT.md` §4.6.9; Codex review RESOLVED after 21 approved corrections, no open finding, `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev13_2026-12-15.md`; your answers to W6-1 to W6-6 and P-C1 recorded 16 Dec 2026, D-098; **approved by the Product Owner 16 Dec 2026, A-2**, VALIDATION REQUIRED) and the review-sequencing decision (M-1 in `OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md`, D-097). Its identifier and location: decided 16 Dec 2026 (M-3, `DECISION_LOG.md` §2.22): it stays in the repository, and the document register names its current version. Phase 1 complete on 16 Dec 2026 (WS5 research, `04_RESEARCH_AND_AUDITS/PPG_OI-017_POSTGRESQL_DRIVER_ASSESSMENT_2026-12-16.md`, A-4 PENDING, not approved; WS7 part 1, `06_EXECUTION_READINESS/OI-017_OUTSIDE_SPECIALIST_BRIEF_2026-12-16.md`). Still needed before the Product Owner's approval of the ADR: the final consolidation (WS2) |
| G. Implementation authorization | Move Feature 01 to the approved database and run the full test list (ADR §16) | Isolation proven, then a separate merge decision | **Product Owner, separate approval** | **Authorized 16 Dec 2026:** A-4, A-7 and A-8 approved (`DECISION_LOG.md` §2.28). **In progress** on branch `feature/01-postgresql-move` (`06_EXECUTION_READINESS/OI-017_BUILD_PLAN_2026-12-16.md`). Isolation not yet proven; the merge needs your separate decision |
| H. Pilot and production | RG-8 and RG-9 | Separate go-live decisions | Product Owner and organization | Waits for G |

**What the trial does not do:** it does not change Feature 01, approve PostgreSQL or the ADR, use real data, or permit deployment. The T19(iv) acceptance check runs after the D18 decision, not before it.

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
