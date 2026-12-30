# `OI-017`: master execution plan and completion matrix (15 December 2026)

**Status:** working plan, written by Claude at the Product Owner's request of 15 Dec 2026 ("resolve ALL seven outstanding OI-017 workstreams to 100% verified completion"). It approves nothing by itself. **`OI-017` is OPEN, and no workstream is GREEN.** This file is the one consolidated completion matrix for `OI-017`. It is updated after each workstream. `OI-124` (hosting, storage and authentication providers) stays a separate issue.

**Closure rule set by the Product Owner (15 Dec 2026):** `OI-017` is not marked GREEN or CLOSED until:
- all seven workstreams are complete;
- every Critical and High finding is resolved;
- every required test has passed;
- the independent security review is complete;
- the final ADR is approved;
- all closure evidence is recorded;
- the Product Owner has reviewed that evidence and explicitly approved closure.

This is stricter than the closure condition in D-074 (ADR approved, database-level isolation proven and accepted at gate G). The stricter rule applies. Recording it in the Decision Log needs a Decision ID, which needs the Product Owner's approval (§4, M-4). *(Recorded 16 Dec 2026 as D-101, `DECISION_LOG.md` §2.26.)*

---

## 1. Status words used in the matrix

| Status | Meaning |
|---|---|
| NOT STARTED | No work done |
| IN PROGRESS | Work under way |
| WAITING FOR APPROVAL | Work ready; stopped for a named Product Owner approval |
| BLOCKED | Cannot start until a named step or decision is done |
| DONE, NOT VERIFIED | Finished, but its independent verification is still to come |
| VERIFIED | Finished, with the evidence and the independent verification named in the matrix |
| CLOSED | Only for `OI-017` itself, and only with the Product Owner's explicit approval |

A document written or a decision recorded is never by itself VERIFIED.

---

## 2. Order and dependencies

Work is sequential. A step starts when the steps it depends on are done and its approvals are given.

| Phase | Workstreams | Depends on | Approvals needed before it starts |
|---|---|---|---|
| **1. Design** (no installation, no code) | WS1: Codex review of revision 12, fixes, follow-up check | Nothing | Given 15 Dec 2026 (this request) |
| | WS6: complete the FCP separation design (grants, the `fcp` registry class, assignment functions, audit, failures), written as ADR revision 13 | WS1 | None to write it. Approving it is A-2 |
| | WS5: research and compare PostgreSQL drivers; recommend one version | Nothing (can follow WS1) | None to research. Installing it is A-4 |
| | WS7 (part 1): reviewer qualifications, scope, deliverables, independence, review package, cost estimate | WS6 (the package must contain the complete design) | None to prepare. Engaging anyone is A-5 |
| | WS1 again: Codex review of revision 13, fixes, follow-up check | WS6 | A separate Codex review approval |
| **2. Approval** | WS2: final ADR (contradictions and old references resolved), presented to the Product Owner | Phase 1; M-1 to M-3 answered | A-6, the Product Owner's approval of the ADR |
| **3. Build and test** (gate G) | WS3: T1–T28. WS4: T29–T36. WS5 (part 2): add and test the driver. Passwords use the provisional scrypt scheme; the final method waits for phase 4 (M-1) | WS2 | A-4 (package), A-7 (installation for development and the one branch of D-076), A-8 (implementation and the Feature 01 move) |
| | Independent verification of security-critical results (Codex) | WS3, WS4 | A separate Codex review approval |
| **4. Outside review** | WS7 (part 2): the specialist reviews the implementation and selects the password method; findings fixed; the selected password method implemented and its tests rerun; fixes verified | Phase 3 (M-1: option (b)) | A-5 |
| **5. Closure** | Evidence collected; the Product Owner reviews it | Every row of §3 VERIFIED | A-9, closure (P-15) |

**The ADR is a large document.** Revision 12 is 288 KB. Each review and correction round covers the changed sections and what they touch, never "the whole ADR is correct".

---

## 3. Completion matrix

**Last updated: 16 Dec 2026, WS6 VERIFIED (A-2, D-098); M-3 answered (keep the ADR in the repository). WS5 part 1 done: `pg` 8.23.1 recommended; **A-4 PENDING, not approved** (an approval recorded in error was corrected by you the same day). WS7 part 1 done: the specialist brief, waiting for A-5. Phase 1 is complete. **Phase 2 complete: WS2 VERIFIED, the final ADR approved by you (A-6, `DECISION_LOG.md` §2.27), `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md`;** D7 decided (D-100), the closure rule recorded (D-101, M-4). **Security event open as `OI-125`:** Kaspersky blocked Git Bash; both hash lookups clean, most likely a false positive (`04_RESEARCH_AND_AUDITS/PPG_SECURITY_EVENT_2026-12-16_GIT_BASH_KASPERSKY.md`).**

| WS | Requirement | Status | Evidence so far | Evidence needed for VERIFIED | Next action |
|---|---|---|---|---|---|
| **1** | ADR revision 12: independent Codex review; every finding recorded by severity; valid findings fixed; follow-up check confirms them resolved | **VERIFIED** (15 Dec 2026) | `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev12_2026-12-15.md`: first review NOT READY (4 High, 8 Medium, 1 Low); 18 findings in all after the follow-up checks; all corrected in revision 12; third follow-up check RESOLVED, no open finding. R12-12's question is M-1 below | — | None. M-1 stays open for you |
| **2** | Final ADR: all decisions and verified corrections consolidated; contradictions and outdated references resolved; presented for explicit approval | **VERIFIED** (16 Dec 2026: **approved by you, A-6** (`DECISION_LOG.md` §2.27); the approved copy is `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md`. Before that: revision 14 drafted, `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev14_DRAFT.md`; **Codex review NOT READY**, 1 High, 2 Medium, 1 Low, `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev14_2026-12-16.md`; corrections C1 to C4 approved by you and applied, `DECISION_LOG.md` §2.24; **Codex's follow-up check: all four RESOLVED**. How `unit.created` is written decided the same day: D7, option T, the trigger (`DECISION_LOG.md` §2.25, D-100; recorded in revision 14); Codex's check of the recording: NOT READY, one Medium finding (D7-01); correction C5 approved by you and applied; **Codex's recheck: D7-01 RESOLVED**, three new findings (one Medium, two Low) fixed the same day, not rechecked (review record §6). No open Critical or High finding. A-4 and A-5 PENDING; they don't block A-6) | D-071 to D-096 recorded; review timing (b), §2.20, D-097; the FCP answers, §2.21, D-098; the FCP design approved (A-2). **Known item for the final consolidation:** the ADR's `organizations` table predates Feature 01's added columns (country, FCP code format, D-065 to D-070) | The final revision; its Codex review with no open Critical or High finding; a Decision Log entry for your approval (A-6) | None |
| **3** | T1–T28: traceable test matrix (prerequisites, expected results, evidence); run in an approved isolated environment with synthetic data; pass, fail, blocked and not-applicable kept apart; failures fixed and rerun; independent verification of security-critical results | **IN PROGRESS** (16 Dec 2026: A-7 and A-8 approved, `DECISION_LOG.md` §2.28; branch `feature/01-postgresql-move` created; development instance set up and checked; baseline 369 of 369 existing tests pass; steps B1 to B9 in `06_EXECUTION_READINESS/OI-017_BUILD_PLAN_2026-12-16.md`) | Parts of T19 and T25 ran once in the trial, on a reduced copy of the design (observations, not passes) | The test matrix; run evidence for every test, with fingerprints; Codex verification of the security-critical results | Write the test matrix during WS6 (no running) |
| **4** | T29–T36: the FCP boundary built as the approved ADR says; Organization and FCP isolation, unauthorized access, session invalidation, roles, functions and failure cases tested, authorized and unauthorized, including bypass attempts | **IN PROGRESS** (16 Dec 2026: A-7 and A-8 approved; built in step B4 of `06_EXECUTION_READINESS/OI-017_BUILD_PLAN_2026-12-16.md`) | Tests T29–T36 written in revision 11 (not run) | Run evidence for T29–T36 and the negative tests; Codex verification | After WS6 and the approvals |
| **5** | PostgreSQL driver: compare maintained drivers (security, licence, maintenance, compatibility, dependency risk, operations); recommend one with evidence; install only after approval; integrate and test | **IN PROGRESS** (16 Dec 2026: **A-4 approved**, `DECISION_LOG.md` §2.28; `pg` 8.23.1 installed, all 14 fingerprints equal the assessment, 0 advisories, no package scripts run; integration in step B6). Earlier the same day an approval recorded in error was corrected by you (`DECISION_LOG.md` §2.23) | D-075: node-postgres (`pg`) chosen in principle. **Assessment:** `04_RESEARCH_AND_AUDITS/PPG_OI-017_POSTGRESQL_DRIVER_ASSESSMENT_2026-12-16.md` recommends `pg` 8.23.1 with all 14 packages pinned by checksum; Postgres.js compared. Nothing installed | The comparison; your approval of one package and version (A-4); its checksum; tests passing with it | Research after WS1 |
| **6** | FCP separation design complete: FCP-owned data, database permissions, RLS policies, application authorization, session context, functions, audit logging, failure handling; future PF, supplier, job and offline needs addressed without inventing workflows; unresolved decisions listed | **VERIFIED** (16 Dec 2026) | Revision 11 §4.6 and §4.7; R11-01 fixed; D-094, including the deputy-PF route now in §4.6.2 and T34 (revision 12) | ADR revision 13 with §7.4 complete; Codex review with no open Critical or High finding; your approval (A-2) | **Written:** `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev13_DRAFT.md` §4.6.9. **Codex review 15 Dec 2026: NOT READY** (6 High, 6 Medium, plus C13-01), `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev13_2026-12-15.md`. The 12 corrections were approved and applied; Codex's follow-up check: every High resolved, three new findings (two Medium, one Low). Round 2 (four corrections) approved and applied; Codex's last check: no Critical or High, two small new findings. Round 3 approved and applied; Codex: all resolved except one new Medium wording point, R13-18. Correction 21 approved and applied; **Codex's check: RESOLVED, no open finding of any severity** (review record §9). **16 Dec 2026: you accepted all proposals** (`DECISION_LOG.md` §2.21, D-098); recorded in revision 13; Codex's check of the recording RESOLVED (review record §10). **You approved the design on 16 Dec 2026 (A-2, "Approve with D-098"; `DECISION_LOG.md` §2.21), VALIDATION REQUIRED until WS4's tests pass.** Still open, outside WS6: `OI-029` and `OI-103` (W6-1, W6-2), the D-078 mechanism (W6-5), the D-084 matrix |
| **7** | Outside security specialist: qualifications, scope, deliverables, independence, review package, cost estimate, recommended arrangement; after approval, the report, fixes and verification | **WAITING FOR APPROVAL** (A-5; part 1 done 16 Dec 2026) | D-095: an independent PostgreSQL and application-security specialist. **Brief:** `06_EXECUTION_READINESS/OI-017_OUTSIDE_SPECIALIST_BRIEF_2026-12-16.md` (scope, deliverables, qualifications, independence, review package and data rules, indicative cost about $7,000–$25,000 for 7–12 days, recommended arrangement). Nobody contacted | The package and estimate; your approval (A-5); the report; every finding fixed and verified; the password method it selects implemented and tested | Prepare after WS6; nobody contacted. Review after phase 3 (M-1: option (b)) |
| **`OI-017`** | Closure | **OPEN** | — | Every row above VERIFIED; your closure approval (A-9) | — |

---

## 4. Decisions and approvals needed from you, in order

| # | What | When needed | Note |
|---|---|---|---|
| **M-1** | **Answered 15 Dec 2026: option (b)** (`DECISION_LOG.md` §2.20, **D-097**, assigned 16 Dec 2026). One outside review, after implementation; the password parts wait for it. **The question was:** when the outside specialist reviews. ADR §16 says implementation is "ready" only after "the independent review of §6–§8 is done (including the D2 selection and the login redesign)". The note of 12 Dec 2026 in the same section, and the closure plan (step 9), place the outside specialist **before the pilot**, after implementation. D-096 makes the password method final only after the outside review. These sources disagree | Answered | Options were (a) design review before and a second after; (b) one review after, the password parts waiting; (c) Codex before, the specialist before the pilot. Claude had recommended (a). **"The password parts" (Claude's reading, confirmed by you on 16 Dec 2026):** the final password method (algorithm, work factor, settings, input policy, rehash rule); until then Feature 01 keeps its provisional scrypt scheme, and the login redesign is built with it and reviewed afterwards |
| **M-2** | **FCP separation before the Feature 01 merge** (ADR §4.6.7; also W6-6 in revision 13 §4.6.9). Your request makes T29–T36 part of `OI-017`, and D-051 blocks the merge until `OI-017` closes. In practice that means "yes, before the merge" | Answered | **Confirmed 16 Dec 2026** (W6-6; `DECISION_LOG.md` §2.21, D-098) |
| **M-3** | **The ADR's identifier and location** (the rest of D13) | Answered | **Answered 16 Dec 2026: "Keep it in the repo"** (`DECISION_LOG.md` §2.22, D-099). The document register names the current version. The final ADR's folder is proposed in WS2 |
| **M-4** | **Record the stricter closure rule above** in the Decision Log | Answered | **Recorded 16 Dec 2026 as D-101** (`DECISION_LOG.md` §2.26; "you have my all approval") |
| A-2 | Approve the complete FCP design | **Approved 16 Dec 2026** | "Approve with D-098" (`DECISION_LOG.md` §2.21) |
| A-4 | Approve one driver package and version | **Approved 16 Dec 2026** | "Approve all three" (`DECISION_LOG.md` §2.28): `pg` 8.23.1. Earlier the same day an approval recorded in error was corrected by you (§2.23) |
| A-5 | Engage an outside specialist and accept the cost | End of WS7 part 1 | Paid service; nobody contacted before this |
| A-6 | Approve the final ADR (P-12) | **Approved 16 Dec 2026** | "Approve A-6" (`DECISION_LOG.md` §2.27). Claude never approves it |
| A-7 | A PostgreSQL installation for development, synthetic data only, and creating the one branch of D-076 | **Approved 16 Dec 2026** | "Approve all three" (`DECISION_LOG.md` §2.28). The trial's verified zip was reused; its cluster wasn't |
| A-8 | Implementation, including moving Feature 01 to PostgreSQL (P-13) | **Approved 16 Dec 2026** | "Approve all three" (`DECISION_LOG.md` §2.28) |
| A-9 | Close `OI-017` (P-15) | Phase 5 | After you review the evidence |

Commits, pushes and every Codex review also need your approval each time, as before.

---

## 5. Effort estimates (Claude's working time; your review time not included)

These are estimates, not commitments. The PC has 8 GB of memory: the trial needed other programs closed, and the larger Tier C tests may need the same.

| Work | Estimate | Main uncertainty |
|---|---|---|
| WS1: review, fixes, follow-up check | Hours (today) | Number of findings |
| WS6: complete the FCP design as revision 13, with its review | 1–2 working days | Assignment functions without inventing PF workflow |
| WS5: driver comparison | Half a day | — |
| WS7 part 1: package and cost estimate | Half a day to one day | Market rates must be researched |
| WS2: final consolidation and its review | 1 day | Size of the ADR |
| WS3 and WS4: test harness, schema, functions, the Feature 01 move, T1–T36, fixes and reruns | **3 to 6 weeks** | The largest part: 36 tests in several tiers, a disposable test server, the move of Feature 01 from SQLite to PostgreSQL |
| WS7 part 2: outside review | Depends on the reviewer (often 1–3 weeks) plus fixes | Reviewer availability |

---

## 6. Rules that apply throughout

- The Project Constitution, D-047, D-051, D-060, D-070 and every later approved decision.
- No new branch, package, installation, migration, architecture change, push, merge, deployment or external contact without the approval named above.
- Never the real development database or real procurement records. Synthetic data only.
- Uncommitted and untracked work is preserved. Earlier ADR revisions are kept unchanged.
- No PF workflow or permission that has not been approved.
- After each workstream: a factual completion report, this matrix updated, and the next action named.
