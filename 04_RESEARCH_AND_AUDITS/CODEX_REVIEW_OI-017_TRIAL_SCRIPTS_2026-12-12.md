# Codex independent review — `OI-017` trial scripts (verbatim record)

**Status:** Evidence record. The review text below is copied word for word. Nothing in this header changes its findings or conclusions. Claude's response is in `OI-017_TRIAL_SCRIPTS/README.md`.

| Item | Value |
|---|---|
| Reviewer | Codex CLI 0.173.0, read-only sandbox, model `gpt-6-luna` |
| Reasoning effort | `none` (the tool's default for this run), so this was a fast review, not a deep one |
| Session ID | `01a26ad3-80bd-7b22-8f17-5c8a9dfd8bf2` (local record under `~/.codex/sessions/2026/12/12/`) |
| Started (UTC) | 2026-12-12T15:16:22Z |
| Reviewed | The 16 files listed below, `README.md`, the trial plan and parts of ADR revision 10. Uncommitted at the time; HEAD was `ddedf4c` |
| SHA-256 of the review text below (UTF-8) | `509507c2fa3eea46e35de00c02a9c096b50efe35351c78360938062b2941930f` |

Links in the review text are the reviewer's original local file links, kept unchanged.

<details><summary>SHA-256 of the reviewed files, as they were before the fixes</summary>

```
71f375290f5adb20c7738a4ae6ad8b2535746166d74b8e8cccc72aa9da311092  trial.mjs
502e87b048edbfc6b9adf9819d0907b2c10bfa62805f2f0bdc8dcd07755aee34  sql/00_cluster.sql
316269ee1d773f06835ae122fc488112f35ac4163132f5d1b6344d941ca5b1f4  sql/10_schema.sql
f8b35b8d3fce57532ea320ad83d7bfa2d209ebcd397953c7f5b34d389394e701  sql/20_t25_install.sql
858c67094f9a1274b068acf293f42172154af8bc4fd9adfc98b2c568f61df6b1  sql/21_t25_1_to_4.sql
18d91fdcd442d95d21bba4af3ef6b53f539ca64cc6fc453e08f7711a0e2a3e9a  sql/22_t25_6.sql
0aafe2b961f5389fa9f6c32a08e2ac9a8fc361b1f04c9099578c39a527074de6  sql/23_t25_restore_check.sql
e1f11ffd0e27f5333ae421f6349f4701aa1f82afe57475a1e9c7d7d46b1245a8  sql/30_t19_base.sql
9de92a603b2983879eb8bdee46ebb8cfff3bf19cad15c1aa4b30c80236ab955f  sql/31_setup_check.sql
1e85aae8979022cafb09296d8df2b98f7d2f2dbb54ebe6169aa014d5331b6f8a  sql/32_t19_i.sql
394285c2b6f4833d3d12649f3377af945471638efaef96d8550a7735626e556a  sql/33_t19_f2_setup.sql
00e5f0ea0b825b88058bc63740d16ebc42ebc02f008d3bea144ab955b20271f7  sql/34_t19_estimates.sql
d788b913cd0f9fb3797046a50dfd49131b3fdbaed9496fced2c2c4b1cb39d5d3  sql/35_t19_iii_zero.sql
d1b3d4655d3593ee576965f2f3ea299c1f0a3dba397d6aa4a33e7c597c805af0  sql/36_t19_iii_clear.sql
cfd31976f6f89262899a1ba999945f374170e914b7e63617122c98ae2eff7cbd  sql/37_t19_v.sql
3ad86e4c16c71390b9b065a3d1933a8a4cf585ff8e62eb7b07670ad9bc93dda2  sql/38_t19_cleanup.sql
```

</details>

---

NOT READY

F1 — **High** — [trial.mjs](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 246, lines 248–253, 336–364. **The evidence path is not fully protected.** The runner checks links at the evidence root, but not at the generated run directory before writing into it. It also does not require the evidence root or run directory to be new. A pre-existing run-ID directory or link could redirect writes outside the evidence folder or mix this run with old evidence, contrary to the plan’s path boundaries. **Fix:** refuse an existing evidence root, validate every path component including the chosen run directory immediately before use, and create the run directory exclusively. **Confidence: high.**

F2 — **High** — [trial.mjs](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 191, lines 191–213; lines 149–175. **`stop` and `create` do not establish that their targets are safe.** `stopServer()` follows `ROOT\program` and `ROOT\data` without checking for links or confirming that the data directory belongs to this trial. `create()` allows an existing root and checks only whether `data` or `program` exists; it does not establish that the ZIP and other paths inside the root are ordinary files. A wrong or prepared path could make `pg_ctl` operate on another instance or make setup use unintended files. **Fix:** refuse links and unexpected existing contents under `ROOT` for every mutating stage, and verify the instance identity before start/stop. **Confidence: high.**

F3 — **High** — [trial.mjs](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 51, lines 51–69; [00_cluster.sql](./OI-017_TRIAL_SCRIPTS/sql/00_cluster.sql) line 3, lines 3–20; [30_t19_base.sql](./OI-017_TRIAL_SCRIPTS/sql/30_t19_base.sql) line 2, lines 2–12. **The claimed secret protection is incomplete.** `log_min_error_statement = panic` in those SQL files is a session setting for that `psql` connection, not a cluster-wide logging rule. Other statements and sessions still use the default error-statement logging behavior. If a secret-bearing statement fails, its SQL can reach the server log, which the runner later copies to evidence. The post-write scan detects some leaks only after evidence has been written and may miss encoded or transformed secrets. **Fix:** configure and verify server logging before any secret-bearing command, avoid putting secrets into SQL text where possible, and reject or securely remove evidence on any scan failure. **Confidence: high.**

F4 — **High** — [trial.mjs](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 322, lines 322–333. **The server is not guaranteed to be stopped after every failure.** The `finally` block is entered only after the run reaches the `try` at line 275. Failures while parsing secrets, creating the evidence directory, or preparing state happen before it. Failures while saving evidence occur after the stop attempt, but cannot repair a stop failure; a failed `pg_ctl stop` leaves the process running and the script only reports that it may still be running. **Fix:** put all work after server startup under a stop guarantee, and make a failed stop an explicit unresolved operational state requiring operator action. **Confidence: high.**

F5 — **High** — [34_t19_estimates.sql](./OI-017_TRIAL_SCRIPTS/sql/34_t19_estimates.sql) line 17, lines 17–35; [trial.mjs](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 242, lines 242–244 and 302–315. **T19(ii)/(iii) do not answer the ADR’s full planner-leak question.** The script records comparisons but tests several values against absent or unrelated values, so estimate differences can reflect the queries’ selectivity, range bounds, RLS predicate, or defaults rather than information about another Organization. It also does not record `proleakproof` for the operators used in each estimate comparison; the setup records a fixed list instead. The organization-ID comparisons are excluded from the conditional T19(iii) branch, and (iii) does not repeat them after the statistics remedy. **Fix:** use matched present-versus-absent probes with equivalent predicates and fixture controls, tie each estimate to its operator’s leakproof status, and align the (iii) cases and recorded plans with the ADR. **Confidence: high.**

F6 — **High** — [22_t25_6.sql](./OI-017_TRIAL_SCRIPTS/sql/22_t25_6.sql) line 90, lines 90–114. **The T25(6) low-privilege ownership comparison is contaminated by the existing logging trigger.** Each probe trigger is created while `ppg_ddl_end` is enabled. That `CREATE EVENT TRIGGER` fires the existing `log_ddl()` and is logged under the current superuser role; the test function’s SELECT/INSERT/CREATE ROLE attempt then runs on the subsequent policy creation. The probe’s own creation is not the measured action, but its side effects and event-trigger nesting need validation. More directly, each loop iteration reuses the same `ppg_privileged.t25_probe()` function and trigger names; the drop of that trigger/function is itself logged by the main event triggers. **Fix:** disable the main event triggers around probe setup/teardown as the ADR requires for fault injection, or explicitly verify that those extra log rows cannot affect results. **Confidence: medium; event-trigger interactions require a real run to settle.**

F7 — **Medium** — [22_t25_6.sql](./OI-017_TRIAL_SCRIPTS/sql/22_t25_6.sql) line 5, lines 5–10; [trial.mjs](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 220, lines 220–232. **The owner check can produce no `RESULT` row.** If `log_ddl()` is missing, the `FROM`/join query returns zero rows, yet the runner will mark `T25.6.owner` as NOT RUN rather than a failed check. Similar catalog checks using inner joins can silently produce no result. **Fix:** make every asserted catalog query return exactly one row, with `COALESCE` or an explicit existence predicate that prints `fail` when the object is missing. **Confidence: high.**

F8 — **Medium** — [21_t25_1_to_4.sql](./OI-017_TRIAL_SCRIPTS/sql/21_t25_1_to_4.sql) line 64, lines 64–78; [trial.mjs](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 224, line 224. **The expected-result list does not match printed result names and kinds exactly.** `T25.2.end_rows` is printed as `RECORD` but is listed as an expected check; the runner accepts it and reports it as recorded, but it is not a pass/fail assertion. Further, the runner’s intended T25(2) result list includes `order`, while the SQL uses a transaction-grouped count that can fail because of missing transaction rows or unexpected grouping, not solely because the event order is wrong. **Fix:** distinguish expected assertions from expected observations in the runner and define a direct assertion for each intended order criterion. **Confidence: high.**

F9 — **Medium** — [31_setup_check.sql](./OI-017_TRIAL_SCRIPTS/sql/31_setup_check.sql) line 4, lines 4–5, 21, 27. **The “no role switch” check can pass or fail for an unrelated reason.** It asserts that `SET ROLE ppg_ddl_logger` fails with `42501`, but any permission error with that SQLSTATE satisfies it. The script also does not confirm that `ppg_ddl_logger` exists before interpreting the result. **Fix:** verify the role exists and check the specific failure condition/message expected for an ungranted role switch. **Confidence: high.**

F10 — **Medium** — [trial.mjs](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 258, lines 258–273 and 351–352. **The runner executes repository SQL by fixed filename without verifying its contents against the reviewed set.** It copies every `.sql` file in the directory into evidence, but it does not pin hashes or reject unlisted files before execution. A changed script between review and run would be run as the reviewed one. **Fix:** pin and verify hashes for the reviewed runner and all 15 SQL files before any stage executes; reject unexpected SQL files. **Confidence: high.**

F11 — **Medium** — [trial.mjs](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 133, lines 133–145. **The Kaspersky scan result parser assumes English output labels and a particular summary format.** If Kaspersky’s installed version uses localized labels, changes its output, or reports a count format the regex does not recognize, the script stops. That is fail-safe for execution, but means the approved plan’s scan step may be unusable on this PC until the format is validated. **Fix:** confirm the installed `avp.com` command syntax and output format before approval; parse a documented machine-readable result if available. **Confidence: medium; only the installed Kaspersky version can settle this.**

F12 — **Medium** — [20_t25_install.sql](./OI-017_TRIAL_SCRIPTS/sql/20_t25_install.sql) line 23, lines 23–35. **`trial.observe()` reports success for any caught SQL error as “blocked.”** T25(S) observations therefore cannot distinguish the intended successful privileged action from an unrelated parse, object, or setup error except by inspecting the text. **Fix:** record SQLSTATE and classify expected success only when the caught state is the helper’s sentinel `TR001`; report other states distinctly and fail on unexpected errors. **Confidence: high.**

F13 — **Low** — [36_t19_iii_clear.sql](./OI-017_TRIAL_SCRIPTS/sql/36_t19_iii_clear.sql) line 7, lines 7–9. **The `cleared` check can pass without proving that the intended statistics were cleared.** It counts visible `pg_stats` rows as superuser, and passes when none are returned. It does not assert that the three target columns existed in the catalog or had statistics before the clear, so an absent table/column/statistics setup could also pass. **Fix:** assert pre-clear presence for each target and report per-column post-clear state. **Confidence: high.**

### Question 7 — Differences from ADR revision 10

1. **T19 fixture distribution:** I agree that repeating a value in `ppg.units.name` within one Organization conflicts with the stated unique constraint. Using multiple synthetic Organizations plus a separate repeatable-value test table avoids that insert conflict. However, the new comparisons must still be redesigned to isolate the planner side channel, as described in F5.
2. **`SET STATISTICS 0` and old statistics:** I agree with recording the post-`ANALYZE` state and then clearing statistics explicitly, rather than assuming `ANALYZE` removed the old values. The current scripts do check visibility after clearing, but should also verify the target statistics existed before clearing (F13).
3. **`pg_event_trigger_ddl_commands()` in `sql_drop`:** I agree with recording the behavior rather than assuming an error from the function’s name or documentation. The ADR explicitly leaves the returned rows for `DROP` commands to validation. The review cannot establish the runtime result without running the trial.

### Question 8 — Plan compliance

The scripts do **not** yet fully implement the approved plan. The plan requires fresh trial and evidence folders, secure handling of credentials, local-only operation, evidence verification, and cleanup checks. The runner’s evidence-path and target-path checks are incomplete (F1–F2), the server-stop guarantee has limits (F4), and secret protection relies partly on session-local logging changes and a post-write scan (F3). The plan also says T25 results should inform ownership design and T19 should capture complete D18 evidence; the T19 comparisons and conditional remedy do not cover the ADR’s full cases (F5). The script’s stage gate flag is not itself proof of approval, though that is consistent with requiring written approval in the plan.

### Checked and found correct

- Read all 15 SQL files, the runner, the README, the approved trial plan, and the requested ADR sections.
- `psql` is invoked with `-X`, `ON_ERROR_STOP=1`, explicit connection parameters, and a fixed SQL filename for each stage.
- The test SQL uses synthetic fixture data and the configured host is `127.0.0.1`; `pg_hba.conf` ends with a reject rule.
- SQL-generated `RESULT` and `RECORD` identifiers are generally represented in the runner’s expected lists; missing expected rows are marked `NOT RUN`, not passed.
- T19(i)’s setup and rollback structure broadly matches the ADR’s F1 purpose; T19’s view matrix includes the owner and backup cases.
- The branch in `log_ddl()` calls the matching event-trigger helper for each event and writes a marker when no objects are returned.

### Could not check

- No scripts, SQL, tests, PostgreSQL tools, or server were run, as instructed.
- Runtime behavior of PostgreSQL 18.7 event triggers, nested/subtransaction effects, exact object identities and SQLSTATEs, statistics behavior, `pg_dump`/`pg_restore`, and Kaspersky output remains unobserved. Findings F6 and F11 are specifically subject to runtime validation.
- I did not inspect excluded paths or files outside the repository.