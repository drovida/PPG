# `OI-017`: resolution and closure plan (15 December 2026)

**15 Dec 2026: the Product Owner approved P-1 to P-6** ("Yes, approve all"; `DECISION_LOG.md` §2.18; IDs D-071 to D-074 and `OI-124` were assigned the same day). Roadmap step 1 is done. **Sections 1 to 7 below show the state before those approvals:** where they say D8, D18 or D11 is open or a decision is outstanding, read D-071 to D-074 instead. Step 2 is written: `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev11_DRAFT.md`.

**Later on 15 Dec 2026:** Codex reviewed revision 11 (roadmap step 4, done early): READY WITH CONDITIONS, no Critical or High finding. Its one Medium finding, R11-01, was fixed, and Codex's check found it RESOLVED (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev11_2026-12-15.md`). **The next step is step 3: your answers to P-7 to P-11, on the answer sheet in §8.** Revision 12, which will record them, needs its own Codex review before step 5.

**Later still on 15 Dec 2026: you approved the answer sheet in §8** ("Yes, approve all"): D-075 to D-096 (`DECISION_LOG.md` §2.19). Roadmap step 3 is done, except the ADR's identifier and location (the rest of D13), which can be settled with step 5. *(Decided 16 Dec 2026: `DECISION_LOG.md` §2.22, M-3.)* Revision 12 is written: `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md`. **Next: its Codex review (step 4), then your decision on approving the ADR (step 5, P-12).** Step 4 was done the same day: NOT READY at first, corrected, and the third follow-up check found no open finding (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev12_2026-12-15.md`). The seven remaining workstreams are now tracked in `OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md`.

**Status:** PROPOSED. Analysis and recommendations by Claude for the Product Owner. **It decides nothing.** `OI-017` stays **OPEN**. D8, D18 and D11 stay **OPEN**. The ADR, `DECISION_LOG.md` and `OPEN_ISSUES.md` are not changed. Nothing here authorizes installation, implementation, a commit or a merge.

**State this plan is based on (checked 15 Dec 2026):**
- Branch `feature/01-organization-fcp-management`. Last commit `62e310f`, which records the trial results. Nothing is pushed; `origin/main` is `da2dac4`.
- `OI-017` OPEN, P1 (`OPEN_ISSUES.md`). D-060 makes PostgreSQL with one shared schema and forced row-level security the preferred design basis, and nothing more.
- ADR `PPG_OI-017_ADR_rev10_DRAFT.md`: DRAFT, NOT APPROVED. The open items are in `REV10_OPEN_ITEMS.md`.
- Gates (`EXECUTION_READINESS_GATES.md` §4):
  - A, the technical design: in progress.
  - B, the trial plan: accepted. C, the installation: approved once. D, the trial: done.
  - E to H: waiting.
- Trial run `20261215T094621Z-22e858df`, on PostgreSQL 18.7: **COMPLETE**. Summary: `04_RESEARCH_AND_AUDITS/OI-017_TRIAL_RESULTS_2026-12-15.md`. Evidence: `C:\Users\HP\PPG_Trial_Evidence\oi017\20261215T094621Z-22e858df\` (kept, read-only).
- Closing rule (`OPEN_ISSUES.md`): "Do not close an issue because an AI proposes an answer. When closed, add a `DECISION_LOG.md` entry and update the relevant source document."

---

## 1. What still prevents closure

`OI-017` is titled **"Final technology stack and hosting providers"**. The trial answered two narrow questions. Closing the issue needs much more.

### 1.1 Technical

| # | Issue | Source |
|---|---|---|
| T-1 | Almost none of the full test list has run. The trial ran parts of T19 and T25 on a reduced copy of the design. T1–T18, T20–T24, T26–T28 and the leakage parts of T19 have not run | ADR §14.2, §16 |
| T-2 | Most of the 64 claims that need a live database are still unverified. The trial observed only some of them (§5 below) | ADR §18 |
| T-3 | **No PostgreSQL driver is chosen.** The app runs on Node's built-in modules with zero npm packages, and Node has no built-in PostgreSQL client. A driver is either a first npm dependency, which needs approval and a supply-chain review, or a hand-written client, which is risky | ADR §12–13, D11 |
| T-4 | The Feature 01 move from SQLite to PostgreSQL is designed but not done | ADR §12 |
| T-5 | The test arrangement (blocker 7a) is not approved: Tier P, the larger Tier C, evidence export, storage and retention (`OI-011`), automatic deletion | ADR §14.1, §17 |
| T-6 | Signing in with passwords (SCRAM) is not tested. The trial used Windows sign-in | Trial plan §3.2 |
| T-7 | Running as a Windows service is not tested. The trial started the server by hand | D11 |

### 1.2 Security

| # | Issue | Source |
|---|---|---|
| S-1 | **Estimates can reveal hidden data (observed).** Text values and Organization IDs of other Organizations can be inferred. Table sizes and activity counters are visible to the application role. Handled by D18 | Trial T19(ii), (v) |
| S-2 | **The same channel very likely works between FCPs inside one Organization.** Statistics cover every row of a table. The trial did not test FCPs | D-062; trial plan §1 |
| S-3 | **Amounts leaked nothing only because the trial stored them as `numeric`**, whose operators are not leakproof. Integer and timestamp operators are leakproof (ADR §4.5, S7). Storing money as an integer would make amounts leak | Trial T19(ii); ADR §4.5 |
| S-4 | Control of the migrator and superuser identities is not decided | D9, ADR §8.5 |
| S-5 | Sessions in backups are not decided | D10 |
| S-6 | The revocation guarantee (R1 alone, or with R3), monitoring of long-running transactions, and a connection limit for `ppg_app` are not decided | `REV10_OPEN_ITEMS.md` B2 |
| S-7 | The schema owner can reach the security-function schemas and identity data. Whether that is accepted as detection-only is not decided | ADR §8.5.5 |
| S-8 | The password algorithm and the login redesign under D-053 still need the independent review | D2, D14 |
| S-9 | The final mechanism for recording a failed logout audit in PostgreSQL is open. The SQLite version is built (D-054) | D3, ADR §7.5 |
| S-10 | No independent outside reviewer is engaged | D14 |

### 1.3 Architecture

| # | Issue | Source |
|---|---|---|
| A-1 | **FCP separation (D-062, D-063) is not in the ADR.** It is a draft for revision 11, with its §8 questions open and no Codex review | `PPG_OI-017_FCP_SEPARATION_rev11_INPUT_DRAFT.md` |
| A-2 | Access for PFs, suppliers, public visitors and scheduled jobs, and the rules for records made offline (D-061), are not designed. Revision 10 covers only signed-in members of one Organization | `REV10_OPEN_ITEMS.md` B notes |
| A-3 | **Hosting, storage and authentication providers have no draft at all**, yet they are half of the issue's title. The pilot host must support forced row-level security, event triggers (only a superuser can create them), the logging settings and TLS | `OPEN_ISSUES.md`; ADR §16 |
| A-4 | The ADR contains statements the trial proved wrong (§4 below) | Trial |

### 1.4 Governance

| # | Issue |
|---|---|
| G-1 | Still OPEN: D5, D6, D7, D8, D9, D10, D11, D13, D14 and D18, plus the remaining parts of D1, D2, D3, D4, D15 and D16 (`REV10_OPEN_ITEMS.md` B1 and B2) |
| G-2 | It is not defined what "`OI-017` CLOSED" means (§6, decision P-5) |
| G-3 | The trial evidence was saved under the trial plan's procedure, not the ADR's evidence export (§14.1). Whether it counts as D8 and D18 evidence is your decision (P-1) |
| G-4 | No ADR approval and no Decision Log entry. The Feature 01 merge stays blocked (D-051) |
| G-5 | The trial folder (1.5 GB) and the evidence need decisions later: approvals 6 and 7, and evidence retention under `OI-011` |

---

## 2. Decisions D8, D18 and D11

### 2.1 D8: who owns the schema-change logging function

**The question (ADR §19):**
- Keep the three function-owner roles (`ppg_security`, `ppg_provisioner`, `ppg_audit_writer`)?
- Should a fourth role, `ppg_ddl_logger`, own `log_ddl` (design L), or should the superuser own it (design S)?

**Options**

| Option | What it means |
|---|---|
| **L** | `log_ddl` is owned by `ppg_ddl_logger`: no login, no special rights, exactly 14 rights (13 column rights on `ddl_log` and use of one schema) |
| **S** | `log_ddl` is owned by the superuser `postgres` |

**Trial evidence (PostgreSQL 18.7, design L)**
- **The log works:** T25(1) to (4) PASS. Changes and drops are logged in the right order. A failed log blocks the change and leaves the catalog unchanged.
- **The low-privilege owner works and is safe:** T25(6) PASS on all criteria a to h.
  - The owner, definer mode, fixed search path and two enabled event triggers are correct.
  - The role has no login and no memberships.
  - Logging works without read rights or sequence rights, and the person making the change does not need the right to run the function.
  - **Each of the 14 rights is needed:** removing any one of them makes the change fail with a permission error.
  - **After a dump and restore,** the owner, the rights and the triggers are the same, and logging still works.
- **The deciding comparison.** Three simulated faults ran inside the logging function: reading user records, writing to another table and creating a role.
  - Under design L, all three were refused.
  - Under design S, **all three succeeded**.

**Consequences**

| | Design L | Design S |
|---|---|---|
| Security | A flaw in `log_ddl` can at most add rows to `ddl_log` | A flaw in `log_ddl` runs as superuser: it can read every user record, write anywhere and create roles |
| Operations | One more role and 14 rights to keep in the drift check. A migration that changes `ddl_log` columns must update the column rights (a missing right blocks every schema change, which fails safely) | Nothing extra to maintain |
| Hosting | Both designs need a superuser to create the event triggers. Hosts that give no superuser-level access may rule out both | Same |

**Dependencies**
- **D9:** a migrator with superuser-level access can still switch the logging off; D17 and D-059 accept that.
- **D12:** the drift check must list the new role and its rights.
- **§8.5.5:** the schema-owner question.
- **Hosting (A-3):** the event-trigger support.

**Limits of the evidence**
- T25(1) to (4) ran under design L only.
- The trial used the part of the design that T25 needs, not the full schema.
- The ADR's Tier C parts of T25 did not run.

None of these limits weakens the comparison between L and S.

**Recommendation:** choose **design L**, and keep the three existing function-owner roles as revision 10 designs them. The trial met every condition the decision package set for L (works, minimum rights, cannot reach other data, clearly smaller damage than S). The three existing roles were not in question in the trial, and nothing found argues against them.

**Your approval is needed for:** design L or S, and acceptance of the fourth role.

### 2.2 D18: what the database's statistics can reveal

**Options.** Options (b) and (d) stay withdrawn, because T19(i) showed that the statistics views reveal nothing to the application role.

| Option | What it means |
|---|---|
| **(a) Accept and document** | Record the leak through estimates, the table sizes and the activity counters as an accepted remaining risk |
| **(c) Switch statistics off for named sensitive columns** | Set the statistics target to 0 **and clear the existing statistics** (`pg_clear_attribute_stats`), for a named list of columns. Accept rougher estimates and possibly slower queries on those columns. Everything else is accepted as in (a) |

**Trial evidence**

| Test | What it showed |
|---|---|
| T19(i) PASS | No role subject to row-level security sees statistics rows. The owner sees them only when FORCE is removed. So the views are closed |
| T19(ii) | Estimates change when only another Organization's hidden rows change, for: text searches by range (`unit_name_range`: 7 against 1); text equality on a non-unique label (`item_label`: 2500 against 1); Organization IDs (9900 and 2003 against 1). **No change** for amounts (`numeric` operators are not leakproof), nor for equality on the unit name |
| T19(iii) | `SET STATISTICS 0` with a new `ANALYZE` **leaves the old statistics in place** (3 of 3 columns). After they are cleared, no text or amount search differs. Organization IDs still differ, because the fix was not applied to them |
| T19(v) | The application role sees table sizes and activity counters |

**Who can use the leak:** only someone who can run their own SQL as `ppg_app`, for example after an attack on the application. PPG itself never runs `EXPLAIN`. The leak gives **approximate counts for guessed values**, not the rows themselves.

**Consequences**

| | (a) Accept | (c) Statistics off for named columns |
|---|---|---|
| Security | After an attack on the application, an attacker can test guessed values (for example a supplier's name or an item label) and learn how often they occur across all Organizations, and very likely across FCPs (S-2) | That leak is closed for the named columns. IDs, table sizes and counters stay exposed |
| Performance | No change | Rougher estimates on those columns. One recorded plan moved from 1 to 25 estimated rows, cost 249 to 346, on 10,000 synthetic rows. That is not a benchmark |
| Operations | Nothing to maintain | The setting and the clearing go in every migration that creates or rebuilds those columns. The drift check watches the setting. Whether a restore or a major upgrade brings statistics back is not yet checked |
| Version | Any supported version | **PostgreSQL 18 or later**: `pg_clear_attribute_stats` does not exist before 18. This constrains D11 |

**Dependencies**
- **D11:** option (c) needs version 18 or later.
- **FCP separation (A-1):** FCP ID columns behave like Organization IDs.
- **Data design for later features:** which text columns are sensitive, and keeping money in `numeric` (S-3).
- **D12:** the drift check.

**Recommendation:** choose **(c) as the rule, applied to a short named list**, with three parts:
1. Statistics off and cleared for free-text columns that can reveal procurement secrets: supplier, bid and item descriptions and similar. The first list is drawn up with each feature's tables; Feature 01 has none.
2. Money stays in `numeric`, never in an integer type, so amounts stay outside the leak.
3. Accept and document what (c) cannot hide: Organization and FCP IDs, table sizes and counters. Those IDs are random UUIDs, so an attacker must already know one to use it.

**Why:** PPG's sealed bids and supplier data are its most sensitive records (`OI-018` is a P0 gate). The trial shows the fix works, at a small, local cost.

**Condition:** the slowdown must be measured on realistic data volumes when the feature is built (T19(iv) and the T26 benchmark). If a column becomes too slow, that column falls back to (a) by a recorded decision.

**Your approval is needed for:**
- (a) or (c);
- under (c), the rule for choosing columns and the money-type rule;
- accepting the remaining ID, size and counter exposure.

### 2.3 D11: version, installation, driver, service and branches

**The sub-questions:**
1. Major version.
2. Installation method.
3. Windows service or manual start.
4. Driver.
5. Branch strategy.

**Trial evidence**
- **18.7 works on this PC.** EDB's Windows zip, checked by size and SHA-256, installs and runs. Kaspersky found nothing in 20,721 files.
- **Memory:** the lowest reading was 2.26 GB free on the 8 GB PC.
- **Sign-in:** Windows sign-in and local-only access work.
- **The tested behaviour matches the ADR's reading of the version 16 source** for row-level security, the statistics views and event triggers.
- **Two facts that point to version 18:** `pg_clear_attribute_stats` exists only from 18, and 18 is supported until November 2030.
- **Not tested:** SCRAM password sign-in, service mode, a driver, any pilot host.
- **Windows 11:** EDB lists Windows Server 2022 and 2025 as tested for version 18, not Windows 11. The trial shows it works here.

**Options and recommendation**

| Sub-question | Options | Recommendation |
|---|---|---|
| 1. Version | 16 or later (the package baseline); 18 | **18 or later, as the minimum and the development target.** It is required if D18 is (c), is observed in the trial, and has the longest support |
| 2. Installation | EDB zip with checksum (tried); EDB installer; another distribution | **EDB zip with SHA-256 check**, as in the trial. Same steps, already reviewed |
| 3. Start | Windows service; manual start | **Manual start for development.** It uses no memory when not needed on the 8 GB PC. The pilot host decides its own |
| 4. Driver | A maintained npm driver, pinned and reviewed; a hand-written client | **A maintained, widely used driver, pinned with its checksum and reviewed before use.** node-postgres (`pg`) is the obvious candidate and needs its own assessment. It would be PPG's first npm package, so this is a separate approval. A hand-written client is not recommended for security code |
| 5. Branches | A new branch from `feature/01-organization-fcp-management` for the move to PostgreSQL; or work on the same branch | **A new branch.** The SQLite version stays intact until the PostgreSQL version passes the tests. D-047 (Decision Log §2.7) forbids creating another branch without your separate approval, so this needs that approval |

**Dependencies**
- **D18:** option (c) needs version 18.
- **Hosting (A-3):** the pilot host must offer this version and event triggers.
- **The dependency policy:** the zero-npm-package position.
- **D-047:** creating a new branch needs your separate approval.
- **D9 and D10:** the operational procedures.

**Your approval is needed for:** the version baseline, the installation method, the start mode, the driver, which is a new dependency, and the branch strategy. **A new installation is a further separate approval.**

---

## 3. Acceptance criteria and verification status

| Area | Item | Status |
|---|---|---|
| Direction | PostgreSQL with one shared schema and forced row-level security as the design basis (D-060) | **Completed** (direction only) |
| Trial | Plan accepted; scripts reviewed five times (the fifth: READY WITH CONDITIONS) | **Completed** |
| Trial | One run, COMPLETE; evidence saved, fingerprints verified | **Completed** |
| T25 | T25(1) to (4) and T25(6) | **Completed** (trial scope) |
| T19 | (i), (ii), (iii), (v) | **Completed** (trial scope) |
| T19 | (iv), the acceptance step under the chosen D18 option | Outstanding (after D18, at step G) |
| D8 | Evidence | **Completed**. Decision outstanding |
| D18 | Evidence: every item the ADR lists is present (views, `row_security_active`, rollback check, estimates, leakproof marks, (iii), (v), plan before and after) | **Partial**: the content is complete, but it was saved under the trial's procedure, not the ADR's §14.1 export (P-1). Decision outstanding |
| D11 | Version and installation observed on 18.7 | **Partial**: driver, SCRAM, service and host are untested |
| §18 claims | Live-database claims | **Partial**: see §5 |
| Blocker 7a | Test arrangement | **Partial**: approved for the trial only |
| Agreed principles | D-052 to D-059 | **Completed** as principles. Details partial or outstanding (B1) |
| D-054 | Failed-logout record | **Partial**: built for SQLite, Codex FIT WITH CONDITIONS. The PostgreSQL mechanism is open |
| D-058 | `--reset-passwords` removed | **Completed** (code) |
| FCP separation | D-062 and D-063 principles | **Completed**. Design: **partial** (draft, not reviewed, §8 questions open) |
| Other access | PFs, suppliers, public, jobs, offline records | Outstanding |
| Open decisions | D5–D11, D13, D14, D18, and B2 | Outstanding |
| Reviews | Codex review of revision 11; outside specialist (D14) | Outstanding |
| ADR | Revision 11, approval, Decision Log entry | Outstanding |
| Implementation | Driver, harness, Feature 01 move, T1–T28, `check` and `check:cluster`, T18 log check, T26 benchmark, memory, README §15, your acceptance | Outstanding |
| Hosting | Hosting, storage and authentication providers | Outstanding (no draft) |
| Closure | Closure definition, Decision Log entry, source documents updated | Outstanding |

---

## 4. The ADR errors the trial found, and proposed corrections

### 4.1 The function-drop test (T25(3), `wrong_function_at_drop`)

**What the ADR says**
- **§8.3b** quotes the manual: `pg_event_trigger_ddl_commands()` "If called in any other context, an error is raised".
- **§18 item 13** marks that as documented (D).
- **T25(3)** expects the wrong event function to fail.

**What happened on 18.7**

| Call | Result |
|---|---|
| `pg_event_trigger_dropped_objects()` at "command finished" | Error `39P03`, as documented |
| `pg_event_trigger_ddl_commands()` during a drop (`sql_drop`) | **No error**: "the command succeeded" |

The source only checks that some event trigger is running (trial scripts README, difference 3). The manual is broader than the program.

**Why it matters, and why the design still holds**
- `log_ddl` does not rely on that error. It chooses the function by event name (`TG_EVENT`), and T25(3) passed its check that each function is called only in its own branch.
- The finding makes that branch **more** important: a wrong call during a drop would not fail loudly. It would run and log the wrong set of objects, and nobody would notice.

**Proposed corrections for revision 11 (not applied):**

1. **§18 item 13:** replace it with:
   > 13. (D, partly contradicted on 18.7) The manual says each function raises an error outside its own event. Observed on PostgreSQL 18.7 (trial run `20261215T094621Z-22e858df`): `pg_event_trigger_dropped_objects()` at `ddl_command_end` raises `39P03`, as documented; `pg_event_trigger_ddl_commands()` during `sql_drop` raises **no** error. The design relies on neither error: `log_ddl` branches on `TG_EVENT`, and T25(3) checks the branches.
2. **§8.3b, the paragraph after the two quotes:** replace "would raise an error on every firing of one event and, because it fails closed, block every command of that kind" with:
   > would either raise an error and, because it fails closed, block every command of that kind, or, for `pg_event_trigger_ddl_commands()` during `sql_drop` (observed on 18.7), run without an error and log the wrong objects. The second case is worse because nothing visibly fails.
3. **T25(3) row:** make the negative check one-sided:
   > `pg_event_trigger_dropped_objects()` at `ddl_command_end` must fail with `39P03`; `pg_event_trigger_ddl_commands()` during `sql_drop` is RECORDED, not asserted (no error on 18.7).

   Keep the source check that each function appears once, in its own branch, as the real protection.

### 4.2 Other corrections from the same run

| Where | Correction |
|---|---|
| **§18 item 16 (U)** | Now observed on 18.7: for the four `DROP` commands, `pg_event_trigger_ddl_commands()` returned **no rows** at `ddl_command_end`; `log_ddl` wrote its "no objects reported" marker each time (`T25.2.end_rows`: 4 markers). The drop details come only from the `sql_drop` rows |
| **T19(iii) and §4.5** | (iii) expects the superuser to see no statistics row after `SET STATISTICS 0` and `ANALYZE`. **That is wrong:** old statistics remain (3 of 3). Add "then `pg_clear_attribute_stats` for the column (PostgreSQL 18 or later)" to (iii), to option (c) and to S8 |
| **T19 fixture** | The unit-name fixture breaks the unit-name rule (trial README difference 1) |
| **§4.5, option (c)** | Add that amounts must stay in a non-leakproof type (S-3), and that FCP ID columns behave like Organization IDs (S-2) |

---

## 5. Is the trial evidence enough?

| Purpose | Enough? | Why |
|---|---|---|
| **Decide D8** | **Yes** | Every condition for design L was tested and passed, with the design S comparison beside it. Run once, on one version, reviewed scripts, verified evidence |
| **Decide D18** | **Yes**, once you accept the trial's evidence procedure (P-1) | Every item the ADR lists for D18 is present. The slowdown under (c) is measured only on small data, but the ADR checks that after the decision (T19(iv), T26), not before it |
| **Decide D11's version** | **Yes for "18 or later"** | Observed on 18.7, and required by (c) |
| **Decide the rest of D11** | **No** | Driver, SCRAM, service mode and host are untested |
| **Approve the architecture or close `OI-017`** | **No** | The trial was never meant to prove tenant isolation (plan §1). FCP separation, other access and hosting are untested or not designed |

**Is more testing needed?**
- **Before you decide D8, D18 and the D11 version:** no. A second trial would repeat what is known.
- **Before `OI-017` closes:** yes, the full test list T1–T28 on the approved revision 11 design. That happens at step G (§7), under its own approvals, with the new installation those tests need.
- **The live checks still missing** (driver, SCRAM, service, the §18 claims) belong in that same step, not in a separate trial.

---

## 6. Decisions needed from you

**Now (they unblock revision 11):**

| # | Decision | Recommendation |
|---|---|---|
| **P-1** | Accept the trial evidence (run `20261215T094621Z-22e858df`) as the D8 and D18 evidence, although it was saved under the trial procedure, not the ADR's §14.1 export | Accept. Its content is complete and its fingerprints are verified |
| **P-2** | **D8:** design L or S; keep the three function-owner roles | Design L; keep the three |
| **P-3** | **D18:** (a) or (c); the column rule; money in `numeric`; accepting the ID, size and counter exposure | (c) on a named list, with the three parts in §2.2 |
| **P-4** | **D11, part 1:** PostgreSQL 18 or later; EDB zip with checksum; manual start for development | Approve |
| **P-5** | **What "`OI-017` CLOSED" means.** Option 1: close only after hosting is also decided. Option 2: split the hosting providers into a new issue (needs an ID you approve; D13), so the database part closes after step G | Option 2. Hosting depends on pilot timing and a paid service, and would otherwise hold the database decision open for months |
| **P-6** | Allow Claude to write ADR revision 11 (documentation only): your decisions, the §4 corrections, the FCP separation draft, and the missing access groups | Approve |

**Later, in order (details: `REV10_OPEN_ITEMS.md` B1 and B2):**
- **P-7:** D11 part 2, the driver as a first npm dependency, and the branch strategy.
- **P-8:** D9 (migrator), D10 (backups), D5, D6, D7, and the remaining parts of D1, D3, D4, D15 and D16.
- **P-9:** the B2 items:
  - the revocation guarantee;
  - long-transaction monitoring;
  - the connection limit;
  - the test arrangement (7a);
  - evidence storage and retention (`OI-011`);
  - Tier P against a single database, and a shared library;
  - the schema-owner reach.
- **P-10:** the FCP separation questions (draft §8).
- **P-11:** D14, who the outside reviewer is, and the D2 algorithm after that review.
- **P-12:** final approval of the ADR.
- **P-13:** implementation authorization: a new local installation, the driver, the Feature 01 move.
- **P-14:** the hosting, storage and authentication providers, including any paid service.
- **P-15:** closing `OI-017`.
- **Any time:**
  - approval 6, deleting the trial folder;
  - approval 7, deleting the evidence, only after the final ADR decision.

---

## 7. Closure roadmap

Each step starts only when the one before is done and its approval is given.

| Step | What happens | Done when | Approval |
|---|---|---|---|
| **1** | You decide P-1 to P-6 | Your answers recorded; Decision Log entries only with your approval (next free ID D-071) | You |
| **2** | Claude writes ADR revision 11: your decisions, the §4 corrections, FCP separation, the access groups, the evidence references | Revision 11 complete; nothing implemented | P-6 |
| **3** | You decide the remaining open items (P-7 to P-11) | Every D1–D18 item and every B2 item has an answer | You |
| **4** | Codex reviews revision 11 (design for development) | No open Critical or High finding | A separate Codex review approval |
| **5** | You approve the ADR (gate F) | A Decision Log entry | P-12 |
| **6** | Implementation (gate G), on a new branch:<br>• install PostgreSQL 18 locally, synthetic data only;<br>• add the driver;<br>• build the test arrangement;<br>• move Feature 01;<br>• run T1–T28, including T19(iv) under your D18 choice, the T26 benchmark, the T18 log check and the memory measurements;<br>• `check` and `check:cluster` pass;<br>• Codex review;<br>• README §15 | Isolation proven; you accept | P-13, plus a separate installation approval |
| **7** | **Merge Feature 01:** a separate decision (D-047, D-051) | Merged with your approval | You |
| **8** | Hosting, storage and authentication: requirements from ADR §16, a comparison, a choice | A provider decision recorded | P-14 (and any purchase) |
| **9** | Outside specialist review before the pilot (D14) | No open Critical or High finding | You |
| **10** | **Close `OI-017`** under the P-5 definition:<br>• a Decision Log entry;<br>• `OPEN_ISSUES.md`, `SYSTEM_ARCHITECTURE.md`, the Roadmap, the Blueprint and the gates updated;<br>• the trial evidence's fate decided (approval 7) | Status CLOSED | P-15 |

Under P-5 option 2, `OI-017` can close after step 6, as P-5 says. The merge (step 7) is a separate decision and does not hold up the closure. *(Corrected 15 Dec 2026: this line said "after step 7", which did not match P-5.)* Steps 8 and 9 then belong to the new hosting issue and to the pilot gates (RG-8, RG-9).

**What does not change in the meantime:**
- The trial folder and the evidence are kept.
- The real development database is not touched.
- Nothing is pushed, merged or deployed without its own approval.

---

## 8. Answer sheet for step 3 (P-7 to P-11)

**Status:** APPROVED on 15 Dec 2026 ("Yes, approve all"): D-075 to D-096, in the order of the table (`DECISION_LOG.md` §2.19). Added the same day as recommendations; the text below is kept as approved. Each comes from the decision package (`04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_PO_DECISION_PACKAGE_D1-D18_v1.0.md`), from revision 11 or from §2.3 above; "Claude" marks a recommendation found in none of them. You may approve all, change any line, or leave any line open. Approved answers go into the Decision Log under the next free IDs (from D-075), with your approval, and then into ADR revision 12.

| # | Item | Question | Recommendation | Source |
|---|---|---|---|---|
| P-7a | D11 part 2: driver | Which PostgreSQL driver? It would be PPG's first npm package | node-postgres (`pg`): the exact version pinned with its checksum, assessed and reviewed before use. Not a hand-written client | §2.3 |
| P-7b | D11 part 2: branch | Where is the move to PostgreSQL built? | One new branch from `feature/01-organization-fcp-management`, created only at gate G (step 6). The SQLite version stays intact until the PostgreSQL version passes the tests. D-047 needs this approval | §2.3 |
| P-8a | D1, the rest | May a disabled or deleted Organization's name be reused? | No | Package D1 |
| P-8b | D3, the rest | How is the logout failure record made reliable, protected and monitored? | Keep option (b) as agreed (D-054). Design the failure record's database version during the PostgreSQL move, and have the outside reviewer check it. D-054 is not complete until it is independently verified | Package D3; Claude |
| P-8c | D4, the rest, and D5 | Retention, monitoring and flood limits for denial records | No numbers now. Measure real traffic first; engineering then proposes per-user, per-session and network limits with alert thresholds, for your approval. Retention follows `OI-011` | Package D4, D5 |
| P-8d | D6 | Which privileged operations are allowed (the allow-list)? | A strict allow-list. Revoking other users' sessions only where a documented business and security need exists. Each entry names who may do it, to what, with which checks and which audit record | Package D6 |
| P-8e | D7 | Should a trigger write `unit.created`? | Not yet; compare it first with writing the record inside the function | Package D7 |
| P-8f | D9 | How is the migrator controlled? | M2: the migrator role stays, but its memberships are removed between change windows. Each window becomes planned downtime, because the drift check fails closed (D12). Subject to testing and the outside review | Package D9 |
| P-8g | D10 | How are sessions handled in backups? | Option (c): the backup role cannot read session data. Every new table then needs its own backup grant | Package D10 |
| P-8h | D15, the rest | Who may read audit events? | Keep the agreed principle. A role-to-permission matrix is approved before any read path is built | Package D15 |
| P-8i | D16, the rest | Creating accounts beyond the reseed, and resetting one user's password | Keep the agreed principle. Design both as controlled, audited processes in the accounts and roles feature, not before | Package D16; Claude |
| P-9a | Revocation guarantee | What revocation guarantee is acceptable? | R1 with R3 (the isolation check) and a monitoring bound for long transactions. Revision 11's FCP functions already rely on R3 | Revision 11 §5.1; Claude |
| P-9b | Long-transaction monitoring | Who watches long transactions, at what threshold, and what happens then? | In development: the operator, alert only, with the threshold measured in the T26 benchmark. For the pilot: decided with the host (`OI-124`) | Claude |
| P-9c | Connection limit | Give `ppg_app` a `CONNECTION LIMIT`? | Not for development: under D2 it no longer limits password hashing. Decide login rate limiting with `OI-021` before the pilot | Revision 11 §6.3; Claude |
| P-9d | Test arrangement (blocker 7a) | Approve Tier P, the identity rule, the larger Tier C, its provisioning path, the evidence export and the deletion safeguards? | Approve as written in revision 11 §14.1, with Tier C automatic deletion kept off until §18 item 63 is shown | Revision 11 §14.1; Claude |
| P-9e | Evidence storage (`OI-011`) | Where is run evidence kept, and for how long? | For development: as in the trial, outside Git, read-only, with a SHA-256 list, kept until the final ADR decision. `OI-011` stays open for the pilot | Trial plan §7; Claude |
| P-9f | Test database | One database per run (Tier P), or one pre-created database? | One per run. The single-database option has no safe reset procedure | Revision 11 §14.1 |
| P-9g | Shared library | One lifecycle library for Tier P and Tier C, or two? | One shared library, with tests for both paths: less code to review | Claude |
| P-9h | Schema-owner reach | Accept that `ppg_owner` can damage the security schemas (detection only), or study another ownership layout? | Accept for development as detection only, and ask the outside reviewer before the pilot | Claude |
| P-10 | FCP questions | Revision 11 §4.6.8, questions 1 to 5 | As revision 11 recommends: (1) a deputy PF named in advance, time-limited and audited, never the administrator; (2) no; (3) no exception in the first release; (4) names and codes only; (5) Organization: policy profile, FCP list, user accounts; FCP: plans, money, bids and deliveries; suppliers decided with `OI-023` | Revision 11 §4.6.8 |
| P-11a | D14 | Who does the outside security review? | An independent PostgreSQL and application-security specialist who did not design the controls. Engaging one is a paid service and needs your separate approval | Package D14 |
| P-11b | D2, the rest | Password hashing algorithm and settings | Argon2id as the candidate for the outside reviewer to assess: explicit settings, a byte limit with no silent truncation, an upgrade rule, and measurements on this PC and on the pilot host | Package D2 |

**After your answers:** Claude writes revision 12; Codex reviews it (step 4 again); then you decide on approving the ADR (step 5, P-12). `OI-017` stays OPEN until step 6 is done and you approve its closure (P-15).
