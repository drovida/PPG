# Codex second review: OI-017 trial scripts

**Status:** Evidence record, not a decision. Codex CLI 0.173.0, model `gpt-6-luna`, reasoning effort `high`, read-only, no network, run 15 December 2026 with Product Owner approval (trial approval 3, 14 Dec 2026). Codex ran no script, SQL or PostgreSQL tool. Two earlier attempts gave no review: the network dropped overnight, then Codex could not open its copy in the Temp folder. The review text is unchanged except that file links point into this repository.

**Result: NOT READY. Under plan §9 this review does not count as successful.** Codex reports High findings and does not confirm that F1 to F5 are resolved.

## Checked by Claude after the review (Claude's own judgement, not independent)

| Finding | Check | Result |
|---|---|---|
| S2-01 High: `pg_clear_attribute_stats` has the wrong arguments | PostgreSQL 18 manual, Table 9.105: `pg_clear_attribute_stats (schemaname text, relname text, attname text, inherited boolean)`. The script uses exactly this form | **Not confirmed.** Codex had no network and used an older form of the function |
| S2-02 High / F1: the rights of the evidence root folder are not checked | `trial.mjs` checks only the run folder. Plan §3.2 and §11 item 2 ask for both | **Confirmed.** One-line fix |
| S2-03 High / F3: a leaked token would be written before the search finds it | True. Plan §7 asks only for the search and a warning, which the code does. Plan §3.2 also says the token must not appear in the evidence | **Confirmed in part.** Removing the token before writing is a small fix |
| S2-04 Medium / F4: a stop command that cannot start gives no clear warning | True | **Confirmed.** One-line fix |
| S2-05 Medium / F2: links deep inside the program or data folders are not checked | True. Only `HP`, the system and administrators can write there | **Confirmed**, low risk. Small fix |
| S2-06 High / F5: `amount > 500000` and `amount > 900000` are not matched | With this data, Organization A's amounts are 1 to 100. Only hidden rows lie above 500000, and nothing lies above 900000. So a difference can come only from hidden data. The Organization ID pair compares an Organization that has rows with one that does not, which is what the test asks | **Not confirmed** for this data. A second control for ranges would settle it for Codex |
| Count | The summary names 2 open High findings (S2-01, S2-06), but the table marks 4 as High | Codex is inconsistent. Plan §9 treats all 4 as open |

## Review

## Verdict

**NOT READY.** The evidence path still has a protection gap, shutdown is not guaranteed to be clearly reported for every failure, and the T19 remedy calls `pg_clear_attribute_stats` with the wrong arguments for PostgreSQL 18. The T19 estimate comparisons also do not consistently isolate the information the plan says they measure.

I did not change files, access the network, run any trial stage, execute SQL, or use PostgreSQL tools. Findings below are based on reading files; PostgreSQL and Windows behavior that needs a real run is identified separately.

## A. Earlier findings F1–F13

| Finding | Status | Reason |
|---|---|---|
| **F1 High** | **PARTLY RESOLVED** | `trial.mjs` refuses a pre-existing run-ID directory with nonrecursive `mkdir` and checks the evidence root for links ([lines 311–317](OI-017_TRIAL_SCRIPTS/trial.mjs) line 311). But it accepts an existing evidence root, creates it recursively, and checks rights only on the new run directory—not the root ([lines 314–317](OI-017_TRIAL_SCRIPTS/trial.mjs) line 314). Pre-existing files can remain alongside this run’s evidence. Require a new root or check and document its contents and ACL before use. |
| **F2 High** | **PARTLY RESOLVED** | The runner checks root entries, markers, and selected paths before use ([`trial.mjs` lines 100–117](OI-017_TRIAL_SCRIPTS/trial.mjs) line 100; stop stage at [300–303](OI-017_TRIAL_SCRIPTS/trial.mjs) line 300). It does not recursively reject links/reparse points inside the extracted program or data tree; checking `BIN` and `pg_tblspc` is not a whole-tree check ([112–116](OI-017_TRIAL_SCRIPTS/trial.mjs) line 112). A link nested under `data` could redirect server activity. Recursively inspect the trees or establish instance identity and path containment before operating on them. |
| **F3 High** | **PARTLY RESOLVED** | The server-wide logging settings are appended before startup and verified before token-bearing SQL ([`trial.mjs` lines 250–257](OI-017_TRIAL_SCRIPTS/trial.mjs) line 250; [`00_cluster.sql` lines 6–13](OI-017_TRIAL_SCRIPTS/sql/00_cluster.sql) line 6). This addresses the old objection that `log_min_error_statement` was only session-local. However, `saveEvidence` writes output files before scanning them for the token, and the scan flags but does not remove or redact a leaked token ([`lib.mjs` lines 208–220](OI-017_TRIAL_SCRIPTS/lib.mjs) line 208). A token that appears in program output therefore reaches the evidence directory, even though the run becomes incomplete. Write only after scanning/redaction or ensure token-bearing output is never persisted. |
| **F4 High** | **PARTLY RESOLVED** | Server startup is now inside `try/finally`, and `finally` attempts a normal then immediate stop ([`trial.mjs` lines 355–402](OI-017_TRIAL_SCRIPTS/trial.mjs) line 355). The earlier “before the `try`” concern is no longer applicable because the server has not started before then. But a failure to spawn a stop command can be caught as a generic message without the explicit “server may still be running” warning, and a later `saveEvidence` failure happens after the stop attempt and escapes the test’s catch ([`trial.mjs` lines 393–408](OI-017_TRIAL_SCRIPTS/trial.mjs) line 393; [`lib.mjs` lines 49–76](OI-017_TRIAL_SCRIPTS/lib.mjs) line 49). Make every stop failure produce a clear operator warning, including thrown errors. |
| **F5 High** | **OPEN** | The added absent-value control is useful, and comparisons are repeated in the remedy phases. It does not make all comparisons matched controls: `amount > 500000` versus `amount > 900000` changes the range bound, and the Organization ID pairs compare IDs with different populations. One equality control cannot establish that differences in those estimates arise from hidden data. The plan requires the control and records each pair’s values and leakproof status ([plan §6.2 lines 210–225](OI-017_ADR_DRAFTS/PPG_OI-017_LOCAL_TRIAL_PLAN_v1.0.md) line 210); SQL pairs are at [`34_t19_estimates.sql` lines 19–45](OI-017_TRIAL_SCRIPTS/sql/34_t19_estimates.sql) line 19. Use equivalent predicates and fixture controls for each comparison, especially the range and ID cases. |
| **F6 High** | **RESOLVED** | The main event triggers are disabled before creating and dropping probe functions/triggers, then re-enabled after the probe block ([`22_t25_6.sql` lines 90–119](OI-017_TRIAL_SCRIPTS/sql/22_t25_6.sql) line 90). That removes the old contamination from the main logger. Whether event-trigger state changes take effect as expected within the transaction still needs a PostgreSQL 18 run. |
| **F7 Medium** | **RESOLVED** | A missing `log_ddl()` causes the `regprocedure` lookup in the query to error, and `psql` uses `ON_ERROR_STOP`; it does not silently produce a missing owner result ([`22_t25_6.sql` lines 5–10](OI-017_TRIAL_SCRIPTS/sql/22_t25_6.sql) line 5; [`trial.mjs` lines 341–347](OI-017_TRIAL_SCRIPTS/trial.mjs) line 341). The original join concern is addressed. |
| **F8 Medium** | **RESOLVED** | `T25.2.end_rows` is explicitly an observation and is classified as `RECORDED`, not a pass assertion ([`lib.mjs` lines 101–121, 132–139](OI-017_TRIAL_SCRIPTS/lib.mjs) line 101). The `order` assertion is an actual result line, and missing lines cannot pass. Its assumptions about PostgreSQL event rows still require runtime validation. |
| **F9 Medium** | **RESOLVED** | The role is created in `00_cluster.sql`; if absent, `SET LOCAL ROLE` should raise a different SQLSTATE than the expected `42501`, so this check fails rather than passing ([`00_cluster.sql` lines 15–22](OI-017_TRIAL_SCRIPTS/sql/00_cluster.sql) line 15; [`31_setup_check.sql` lines 24–30](OI-017_TRIAL_SCRIPTS/sql/31_setup_check.sql) line 24). |
| **F10 Medium** | **RESOLVED** | `checkScripts()` compares the runner, library, SQL files, plan, and list against pinned hashes and rejects repository changes before script use ([`trial.mjs` lines 119–136](OI-017_TRIAL_SCRIPTS/trial.mjs) line 119; [`lib.mjs` lines 82–92](OI-017_TRIAL_SCRIPTS/lib.mjs) line 82). `stop` deliberately bypasses this to preserve the ability to stop the server. |
| **F11 Medium** | **PARTLY RESOLVED** | The README says the Kaspersky output was tested on this PC, but that is not evidence in the files reviewed. The parser still assumes English labels and a specific output format ([`trial.mjs` lines 193–208](OI-017_TRIAL_SCRIPTS/trial.mjs) line 193). It fails closed if parsing fails, so this is a usability/runtime uncertainty rather than a path to an unsafe scan pass. |
| **F12 Medium** | **RESOLVED** | `trial.observe()` now classifies only its own sentinel `TR001` as `succeeded`; other caught SQL errors are recorded with their SQLSTATE ([`20_t25_install.sql` lines 22–35](OI-017_TRIAL_SCRIPTS/sql/20_t25_install.sql) line 22). |
| **F13 Low** | **RESOLVED** | `T19.f2.statistics_exist` checks the three target columns before the clear stage, and the clear assertion checks those same columns afterward ([`33_t19_f2_setup.sql` lines 20–22](OI-017_TRIAL_SCRIPTS/sql/33_t19_f2_setup.sql) line 20; [`36_t19_iii_clear.sql` lines 7–9](OI-017_TRIAL_SCRIPTS/sql/36_t19_iii_clear.sql) line 7). |

The README’s rebuttals are mixed. F3’s old session-local-setting point is fixed, but the post-write scan still allows a leaked token into evidence. F4’s pre-`try` concern is fixed; the remaining concern is failure reporting around shutdown. F5’s control improves validity but does not validate every pair. F6, F7, F8, F9, F10, F12, and F13 are resolved for the reasons above.

## B. The nine differences in plan §11

1. **Memory — Partly corrected.** Three readings occur before checks and a watch runs during unpacking and testing. The `create` stage does not call `checkPc()` three times immediately before instance creation; its `check({fresh:false})` does one three-reading check, which is sufficient for that stage. However, the watcher starts before unpacking and is stopped immediately after unpacking/creation, then a new watch starts for tests. This matches the stated scope only if creation is considered complete at that point.
2. **Folder rights — Partly corrected.** Rights are checked on the trial root and evidence run folder, but not the evidence root itself. The ACL check also only filters allowed ACEs, so inherited/deny ACE semantics are not fully represented.
3. **Passwords — Partly corrected.** No passwords are created; the token is generated in memory and passed in an environment variable. The evidence scan is after files are written, so “never in evidence” is not guaranteed.
4. **Commit — Corrected, with a caveat.** `checkScripts()` checks tracked/untracked/ignored changes and HEAD membership before use. Its commit-tree count check is not a full path uniqueness proof, but file names are generated from the SQL directory and compared to the exact list.
5. **What runs — Corrected.** Scripts are copied, hash-compared, and the copied SQL is executed ([`trial.mjs` lines 319–329, 341–343](OI-017_TRIAL_SCRIPTS/trial.mjs) line 319).
6. **Results — Partly corrected.** Prerequisite logic and line completeness are implemented. The T19 estimate comparisons can still be recorded as valid despite an insufficiently matched comparison design.
7. **NOT REQUIRED — Corrected.** `judgeRemedy()` emits a reason when no T19(iii) run is required ([`lib.mjs` lines 153–167](OI-017_TRIAL_SCRIPTS/lib.mjs) line 153).
8. **Evidence list — Partly corrected.** Report includes the evidence-list hash and end codes; however, the plan hash is present only as a copied file/fingerprint in identity data, not as a clearly named report field. Also, `saveEvidence` hashes files before writing its own report, as intended.
9. **Unexpected error — Partly corrected.** Errors inside the test block trigger shutdown and evidence saving. Errors in pre-start preparation have no server to stop, but failures during evidence saving can leave incomplete evidence without the intended final report.

## C. New code findings

| ID / severity | File and line | Concrete scenario; smallest fix | Confidence |
|---|---|---|---|
| **S2-01 High** | [`sql/36_t19_iii_clear.sql:3–5`](OI-017_TRIAL_SCRIPTS/sql/36_t19_iii_clear.sql) line 3 | PostgreSQL 18’s `pg_clear_attribute_stats` takes a relation identifier, attribute number, and boolean. These calls pass schema, table, column, and boolean, so the remedy stage will fail before the after-clear comparisons. Change to the supported signature, resolving each target column’s `attnum` or using a valid `regclass`/`smallint` expression. | High |
| **S2-02 High** | [`trial.mjs:314–317`](OI-017_TRIAL_SCRIPTS/trial.mjs) line 314 | A pre-existing evidence root is accepted. It may contain other files or have broader access than the run folder, yet new evidence is written beneath it. Refuse an existing root or verify its contents and ACL before creating the run directory. | High |
| **S2-03 High** | [`lib.mjs:208–220`](OI-017_TRIAL_SCRIPTS/lib.mjs) line 208 | If a script unexpectedly prints the session token, output is already persisted before the scan flags it. The run becomes incomplete, but the token remains in evidence. Scan/redact each output before persisting it, or remove/quarantine the evidence on a leak. | High |
| **S2-04 Medium** | [`trial.mjs:393–408`](OI-017_TRIAL_SCRIPTS/trial.mjs) line 393 | If starting a stop command itself fails to spawn, the catch stores the spawn error and proceeds to evidence saving; the explicit “server may still be running” warning is only emitted by the later status checks. An operator could receive an incomplete report without a direct instruction to inspect/stop the server. Ensure every stop exception is converted to a clear “server may still be running” message and surfaced even if evidence saving fails. | Medium |
| **S2-05 Medium** | [`trial.mjs:102–117`](OI-017_TRIAL_SCRIPTS/trial.mjs) line 102 | The checks do not recursively inspect extracted program/data contents. A nested junction or link under the data tree could make PostgreSQL operate on files outside the trial root. Recursively reject reparse points and verify the complete target tree before server operations. | Medium |
| **S2-06 High** | [`sql/34_t19_estimates.sql:27–37`](OI-017_TRIAL_SCRIPTS/sql/34_t19_estimates.sql) line 27 | `amount > 500000` and `amount > 900000` are not equivalent probes; estimate differences may follow from the different bounds and selectivity even without exposing hidden rows. The equality control does not validate these range probes. Use matched, equivalent predicates with absent-value/control fixtures for each operator and record the exact operator metadata alongside each comparison. | High |

### Requested operational and result-path checks

- **External changes / server lifetime:** the intended writes are under the trial/evidence roots; no code path deletes anything. Network access exists only in `download()`, which was not run and was prohibited for this review. Startup is inside the protected `try/finally`; however, a failed stop spawn can be reported less clearly than the code’s explicit “may still be running” branch. A crash/forced runner termination cannot guarantee `finally`.
- **`test()` errors:** before its `try`, checks, directory creation, copies, identity writes, and `checkPc()` can fail; at those points the server has not started. After startup, SQL or tool errors reach `finally`. A watch problem kills the currently watched child process; `finally` then attempts normal/immediate PostgreSQL shutdown. If evidence writing fails after that, the server has already had its stop attempt, but evidence may be partial and no final report may exist.
- **Watch/tool interaction:** the 5-second interval is asynchronous; `runProgram` stores the watched child and rejects on a watch problem. `pg_ctl start` is watched; the server it starts is not the child process. A memory stop during a watched command kills that command, then the `finally` stop path runs. `pg_dump` and `pg_restore` have 10-minute runner limits; they are not watched at the server-command level beyond the running child and can exceed the server’s 2-minute `statement_timeout` because those tools use separate connections/utility behavior. The actual timing and cancellation need a run.
- **`judge`, `remedyRequired`, `listLines`, `saveEvidence`:** duplicate parsed result IDs throw; missing expected lines become `NOT RUN`; wrong kinds/outcomes fail; comparisons require `RECORD` with `differs=yes|no`; observations require `RECORD`; assertion lines require `RESULT|…|pass`. T25(6) has prerequisite gating. One weakness is that `saveEvidence` only marks the top-level run incomplete for missing lines, failed script codes, gaps, or other problems; a `FAIL`/`INCONCLUSIVE` test result itself is still a completed observation under the plan, so it does not automatically make evidence incomplete. That is consistent with reporting a real failure, but not with interpreting `COMPLETE` as “all tests passed.”
- **`checkScripts()`:** changed or uncommitted runner/SQL/plan/list files are rejected before stages that use scripts. A new SQL file changes the expected file set and list comparison. The `stop` stage intentionally skips this.
- **Windows sign-in:** the files configure `initdb --auth-local=reject --auth-host=sspi`, then two SSPI map entries for `user@domain`, followed by a catch-all reject ([`trial.mjs:237–248`](OI-017_TRIAL_SCRIPTS/trial.mjs) line 237). The map admits the mapped Windows identity to `postgres` and `ppg_app`; database/role/address restrictions are explicit. The script assumes `WindowsIdentity.Name` splits into `domain\user` and maps to `user@domain`. Whether SSPI reports a local, non-domain account in that form—and whether case handling matches the mapping—cannot be established from these files. The sign-in test will stop if it fails. No other Windows user should match the map, but administrators can still access the machine and files.
- **Token exposure:** the token is not intentionally written to a file or passed as a command-line argument. It is in the runner and child environment, and SQL obtains it using `\getenv`. The server uses `log_statement=none` and `log_min_error_statement=panic`, verified before token SQL. Output/evidence scanning is post-write and checks only the literal token and its SHA-256.
- **T25 SQL:** the event-trigger and expected `DROP` object identities, command tags, counts, and firing order are plausible from the script but depend on actual PostgreSQL 18 output. The T25(1)/(2) joins fail their assertions if row counts or identities differ; the order check assumes four transaction groups. Event-trigger disable/enable within the `DO` transaction, `SET LOCAL ROLE` inside `DO`, and `sql_drop` helper behavior need runtime confirmation.
- **T19 SQL:** `pg_stats` visibility, `pg_stats_ext` behavior, `row_security_active`, and the estimates depend on PostgreSQL role/view semantics and actual statistics. The synthetic data may yield the expected estimate differences, but no paper review can guarantee it. The `pg_clear_attribute_stats` argument mismatch is a source-level blocker.
- **pg_dump/restore:** dump and restore are bounded by runner timers and use explicit local connection arguments. Whether ownership, ACLs, event triggers, and post-restore logging match the assertions is unverified without PostgreSQL 18.

## D. SQL and PostgreSQL 18

I reviewed all 15 SQL files. Apart from the argument mismatch above, source inspection does not prove every SQL statement will succeed with the role state active at that moment. The areas that need a real run include the T25 event-trigger transitions and recursive effects, exact `sql_drop` object identity/count/order, T25 probe permissions and SQLSTATEs, `SET LOCAL ROLE` inside PL/pgSQL `DO`, PostgreSQL 18 statistics-view visibility, planner estimates at these fixture sizes, and dump/restore ownership and trigger behavior.

The check names generally correspond to explicit assertions, but some are narrower than their names suggest. In particular, T19’s estimate pairs do not all isolate hidden-data effects; `pg_stats` absence after clearing is meaningful only alongside the prior existence check; and the T25 order/count checks depend on transaction and catalog-row behavior that this review could not observe.

## E. Three README differences from the ADR

1. **T19 fixture distribution — Right in principle.** The ADR’s repeated `ppg.units.name` values conflict with the unique-per-organization constraint. Distributing the repeated value across synthetic organizations and using a separate repeatable item table avoids that insert conflict. It does not fix the unmatched estimate probes noted above.
2. **`SET STATISTICS 0` and old statistics — Partly right.** Recording the state and explicitly clearing statistics is a sound response to the stated PostgreSQL source behavior. The current clear calls use the wrong function signature, so the implemented remedy will not work as written.
3. **`pg_event_trigger_ddl_commands()` during `sql_drop` — Right to record, not assume.** The ADR’s expected error conflicts with the README’s stated source reading. Recording the outcome rather than judging it is appropriate, subject to runtime validation.

## Hashes

I computed SHA-256 over UTF-8 file text after normalizing CRLF to LF. **All 17 hashes below match `SHA256SUMS.txt`.**

```text
7a16636674202f1b85c63f921e71e2247b5d09b1325f5af51ee426b29754f13a  trial.mjs
4035dbc1df9ca23e3ca96fc69641c5b95523fa1cf63574a2cbb7584619fccd1b  lib.mjs
ab3f4f8c78ccd68b3a9712ea8ed5e19b9722c1ffb627b954b8e6163a5993dfe0  sql/00_cluster.sql
316269ee1d773f06835ae122fc488112f35ac4163132f5d1b6344d941ca5b1f4  sql/10_schema.sql
f8b35b8d3fce57532ea320ad83d7bfa2d209ebcd397953c7f5b34d389394e701  sql/20_t25_install.sql
858c67094f9a1274b068acf293f42172154af8bc4fd9adfc98b2c568f61df6b1  sql/21_t25_1_to_4.sql
81062c526564c8a5a177f4a1dbd768581ea4e68e7e6905582f9d402521611379  sql/22_t25_6.sql
0aafe2b961f5389fa9f6c32a08e2ac9a8fc361b1f04c9099578c39a527074de6  sql/23_t25_restore_check.sql
73a7aa1bd47ce54ac2c84548429d41c8d9fbe73e58b05da830604a23be4b6418  sql/30_t19_base.sql
b34b8d5fe141d7a9107753ae48ea2865d900f43cf7cbbd0eff45e9f11730b154  sql/31_setup_check.sql
1e85aae8979022cafb09296d8df2b98f7d2f2dbb54ebe6169aa014d5331b6f8a  sql/32_t19_i.sql
394285c2b6f4833d3d12649f3377af945471638efaef96d8550a7735626e556a  sql/33_t19_f2_setup.sql
7819a0549e71f69b4e2c1a02972af9c126218799fd48642a783a7da3d74dacd2  sql/34_t19_estimates.sql
d788b913cd0f9fb3797046a50dfd49131b3fdbaed9496fced2c2c4b1cb39d5d3  sql/35_t19_iii_zero.sql
d1b3d4655d3593ee576965f2f3ea299c1f0a3dba397d6aa4a33e7c597c805af0  sql/36_t19_iii_clear.sql
cfd31976f6f89262899a1ba999945f374170e914b7e63617122c98ae2eff7cbd  sql/37_t19_v.sql
3ad86e4c16c71390b9b065a3d1933a8a4cf585ff8e62eb7b07670ad9bc93dda2  sql/38_t19_cleanup.sql
```

## Checked and not checked

I checked the plan, first review, README, runner, library, library tests as source, all 15 SQL files, the relevant ADR material, and the normalized hashes. The new review has **2 open High findings** and **no open Critical findings**: S2-01 and S2-06.

I could not establish Windows SSPI mapping behavior for this local account, PostgreSQL 18 runtime behavior, exact event-trigger output, planner results, memory use, Kaspersky’s installed output format, or dump/restore results. No trial stage, tests, SQL, PostgreSQL tools, or network access were used.
