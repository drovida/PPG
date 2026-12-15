# Codex third review: OI-017 trial scripts

**Status:** Evidence record, not a decision. Codex CLI 0.173.0, model `gpt-6-luna`, reasoning effort `high`, read-only, no network, 15 December 2026, with Product Owner approval of the same day. Codex ran no script, SQL or PostgreSQL tool (and could not run the library tests). Codex was given the PostgreSQL 18 manual's signature of `pg_clear_attribute_stats`, because it had no network. The review text is unchanged except that file links point into this repository.

**Result: NOT READY. Under plan §9 this review does not count as successful:** two High findings are open.

## Checked by Claude after the review (Claude's own judgement, not independent)

| Finding | Check | Result |
|---|---|---|
| S3-01 High (F3, S2-03): program output goes straight into the evidence files, so a printed token would be saved before it is removed | `runProgram()` in `lib.mjs` gives the program the open evidence file | **Confirmed.** Fix: remove the token from every evidence file before the list of fingerprints is made |
| S3-02 High (F5, S2-06): a difference between `amount > 500000` and `amount > 900000` is not proven to come from hidden rows | Claude's reading of the planner says it can only come from hidden rows, but the scripts do not show it | **Confirmed as a gap in the method.** Closing it means a different control, and so a change to plan §6.2 |
| F1, F2, F4, F6, S2-01, S2-02 | | Codex: RESOLVED |

## Review

## A. Earlier findings

**RESOLVED** means the defect is fixed in the reviewed files. **PARTLY RESOLVED** means the specific change helps but a material part remains. **OPEN** means the finding still affects the result or trial safety.

| Finding | Status | Reason and location |
|---|---|---|
| F1 High | RESOLVED | `test()` creates the run folder exclusively, checks the evidence root and run folder ACLs, and refuses links at the evidence root. [trial.mjs:322–327](OI-017_TRIAL_SCRIPTS/trial.mjs) |
| F2 High | RESOLVED | Trial contents and markers are checked before use; `stop` checks the instance folder, markers, and nested program/data links. [trial.mjs:75–88](OI-017_TRIAL_SCRIPTS/trial.mjs), [trial.mjs:315–327](OI-017_TRIAL_SCRIPTS/trial.mjs) |
| F3 High | PARTLY RESOLVED | Cluster logging is configured before token-bearing SQL, and `saveEvidence()` redacts the token from text it writes. But psql stdout/stderr are written directly to evidence files before `saveEvidence()` runs. See S3-01. [trial.mjs:346–355](OI-017_TRIAL_SCRIPTS/trial.mjs), [lib.mjs:198–205](OI-017_TRIAL_SCRIPTS/lib.mjs) |
| F4 High | RESOLVED | The server starts inside `try/finally`; the `finally` block attempts shutdown and converts stop exceptions into an explicit warning. Evidence-writing errors happen after that stop attempt. [trial.mjs:365–418](OI-017_TRIAL_SCRIPTS/trial.mjs) |
| F5 High | OPEN | The added controls do not isolate all estimate comparisons. For example, the control for `amount > 500000` is `amount > 900000` versus `amount > 950000`; it does not control for the first predicate’s bound. See S3-02. [sql/34_t19_estimates.sql:19–45](OI-017_TRIAL_SCRIPTS/sql/34_t19_estimates.sql) |
| F6 High | RESOLVED | The main event triggers are disabled around probe trigger/function setup and teardown, addressing the identified contamination. Runtime trigger behavior still needs a permitted PostgreSQL run. [sql/22_t25_6.sql:90–119](OI-017_TRIAL_SCRIPTS/sql/22_t25_6.sql) |
| F7 Medium | RESOLVED | The owner lookup now errors if `log_ddl()` is missing rather than silently returning no row. [sql/22_t25_6.sql:5–10](OI-017_TRIAL_SCRIPTS/sql/22_t25_6.sql) |
| F8 Medium | RESOLVED | `T25.2.end_rows` is classified as an observation; missing required lines cannot count as a pass. [lib.mjs:101–139](OI-017_TRIAL_SCRIPTS/lib.mjs) |
| F9 Medium | RESOLVED | The role is created in setup; the role-switch assertion expects the permission SQLSTATE. An absent role produces a different error. [sql/00_cluster.sql:15–22](OI-017_TRIAL_SCRIPTS/sql/00_cluster.sql), [sql/31_setup_check.sql:24–30](OI-017_TRIAL_SCRIPTS/sql/31_setup_check.sql) |
| F10 Medium | RESOLVED | `checkScripts()` checks the listed files against pinned hashes and rejects repository changes before trial stages use them. [trial.mjs:119–136](OI-017_TRIAL_SCRIPTS/trial.mjs) |
| F11 Medium | PARTLY RESOLVED | The README reports a local output-format check, but that evidence is not in the reviewed files. The parser still depends on English Kaspersky labels; parse failure stops the trial. [trial.mjs:133–145](OI-017_TRIAL_SCRIPTS/trial.mjs) |
| F12 Medium | RESOLVED | Only the helper’s `TR001` sentinel is classified as success; other SQL errors are distinguished. [sql/20_t25_install.sql:22–35](OI-017_TRIAL_SCRIPTS/sql/20_t25_install.sql) |
| F13 Low | RESOLVED | The setup records statistics presence before the clear stage, and the clear stage checks the same target columns afterward. [sql/33_t19_f2_setup.sql:20–22](OI-017_TRIAL_SCRIPTS/sql/33_t19_f2_setup.sql), [sql/36_t19_iii_clear.sql:7–9](OI-017_TRIAL_SCRIPTS/sql/36_t19_iii_clear.sql) |
| S2-01 High | RESOLVED | The supplied PostgreSQL 18 manual signature matches the four text/text/text/boolean arguments in the calls. The supplied fact also settles the prior regclass-signature objection. [sql/36_t19_iii_clear.sql:3–5](OI-017_TRIAL_SCRIPTS/sql/36_t19_iii_clear.sql) |
| S2-02 High | RESOLVED | The evidence root ACL is now checked before creating the run folder. [trial.mjs:323–327](OI-017_TRIAL_SCRIPTS/trial.mjs) |
| S2-03 High | PARTLY RESOLVED | The cleaner removes token/hash from files written by `saveEvidence()`, but raw psql output is persisted earlier. See S3-01. [trial.mjs:351–355](OI-017_TRIAL_SCRIPTS/trial.mjs), [lib.mjs:198–205](OI-017_TRIAL_SCRIPTS/lib.mjs) |
| S2-04 Medium | RESOLVED | Any thrown stop failure now gets the “server may still be running” warning and operator instructions. [trial.mjs:403–414](OI-017_TRIAL_SCRIPTS/trial.mjs) |
| S2-05 Medium | RESOLVED | Nested links in program and data trees are rejected before use. [trial.mjs:82–88](OI-017_TRIAL_SCRIPTS/trial.mjs) |
| S2-06 High | OPEN | The new per-pair control checks two absent searches against each other, not against a matched version of the tested predicate. The fixture supports the author’s claim that Organization A has only amounts 1–100, but does not settle the different-bound selectivity problem. See S3-02. [sql/33_t19_f2_setup.sql:10–17](OI-017_TRIAL_SCRIPTS/sql/33_t19_f2_setup.sql), [sql/34_t19_estimates.sql:19–45](OI-017_TRIAL_SCRIPTS/sql/34_t19_estimates.sql) |

Plan §9 requires no open Critical or High finding and explicit reviewer confirmation that every earlier High is resolved. F3/S2-03 and F5/S2-06 are not resolved, so that gate is not met.

## B. Current findings

**S3-01 — High — Token can be written to evidence before the cleaner runs.**  
Files: [trial.mjs:346–355](OI-017_TRIAL_SCRIPTS/trial.mjs), [lib.mjs:49–55](OI-017_TRIAL_SCRIPTS/lib.mjs), [lib.mjs:198–205](OI-017_TRIAL_SCRIPTS/lib.mjs). If a token-bearing psql command unexpectedly prints the token, `runProgram()` sends stdout and stderr straight to the evidence file. The later cleaner only processes text passed through `saveEvidence.write()`, so it neither redacts nor removes that earlier output. The final scan flags the leak but leaves the file behind. **Smallest fix:** buffer or filter child output before writing it, or redact/quarantine the existing output files whenever the token scan finds a leak. **Confidence: high; source proves the write order and path, not that PostgreSQL will emit the token.**

**S3-02 — High — T19 estimate controls do not validate every comparison.**  
Files: [sql/33_t19_f2_setup.sql:10–17](OI-017_TRIAL_SCRIPTS/sql/33_t19_f2_setup.sql), [sql/34_t19_estimates.sql:19–45](OI-017_TRIAL_SCRIPTS/sql/34_t19_estimates.sql). In the fixture, Organization B has 5,000 rows with amount `777000` and then amounts `5001`–`9900`; Organization A has amounts `1`–`100`. Thus `amount > 500000` can match hidden rows, while `amount > 900000` and `amount > 950000` match no fixture rows. Equal estimates for the latter two controls do not show what the planner would estimate for `amount > 500000` without hidden data. Different estimates could reflect the different bounds/selectivity, so the pair cannot alone establish the claimed hidden-data signal. The same general concern applies where absent values or IDs are not matched to equivalent controls. **Smallest fix:** add fixture-backed control comparisons that isolate hidden-row presence for each tested operator and predicate shape; report comparisons as inconclusive unless those controls validate. **Confidence: high that the controls do not establish the stated inference; actual estimates require a real PostgreSQL run.**

The revised link walk checks each directory entry without recursive listing, rejects links before descent, and descends only into directories. The evidence root/run-folder creation and ACL checks address the second-review path concern. Shutdown is attempted in `finally`, and failed attempts produce an operator warning. These checks do not establish behavior for every Windows reparse-point type or PostgreSQL runtime case; a real run would be needed for that.

## C. Other review notes

- The supplied PostgreSQL 18 manual signatures settle S2-01: the calls in `sql/36` have the documented arguments, and run as superuser.
- Hash checks and script guards are present. I found no additional source-level issue that I can support as a distinct finding.
- **Reading proves:** the runner’s control flow, direct output-file writes, helper classification rules, SQL fixture values, and function-call argument shapes.
- **A PostgreSQL run would be needed to settle:** actual planner estimates, statistics visibility/clearing, event-trigger output and transaction behavior, dump/restore assertions, SSPI mapping on this PC, memory use, and the installed Kaspersky output format.

## Verification and verdict

I computed SHA-256 after normalizing CRLF to LF. All 17 runner/library/SQL hashes match `SHA256SUMS.txt`:

| File | SHA-256 |
|---|---|
| `trial.mjs` | `89a6d99ac113ede0a8a68ac03abefeef3bd86ead019891816f7fe78256904eb3` |
| `lib.mjs` | `c3f903c7d429506567b832e1403f502a7480843e292c9468b615db9835abdb1c` |
| `sql/00_cluster.sql` | `ab3f4f8c78ccd68b3a9712ea8ed5e19b9722c1ffb627b954b8e6163a5993dfe0` |
| `sql/10_schema.sql` | `316269ee1d773f06835ae122fc488112f35ac4163132f5d1b6344d941ca5b1f4` |
| `sql/20_t25_install.sql` | `f8b35b8d3fce57532ea320ad83d7bfa2d209ebcd397953c7f5b34d389394e701` |
| `sql/21_t25_1_to_4.sql` | `858c67094f9a1274b068acf293f42172154af8bc4fd9adfc98b2c568f61df6b1` |
| `sql/22_t25_6.sql` | `81062c526564c8a5a177f4a1dbd768581ea4e68e7e6905582f9d402521611379` |
| `sql/23_t25_restore_check.sql` | `0aafe2b961f5389fa9f6c32a08e2ac9a8fc361b1f04c9099578c39a527074de6` |
| `sql/30_t19_base.sql` | `73a7aa1bd47ce54ac2c84548429d41c8d9fbe73e58b05da830604a23be4b6418` |
| `sql/31_setup_check.sql` | `b34b8d5fe141d7a9107753ae48ea2865d900f43cf7cbbd0eff45e9f11730b154` |
| `sql/32_t19_i.sql` | `1e85aae8979022cafb09296d8df2b98f7d2f2dbb54ebe6169aa014d5331b6f8a` |
| `sql/33_t19_f2_setup.sql` | `394285c2b6f4833d3d12649f3377af945471638efaef96d8550a7735626e556a` |
| `sql/34_t19_estimates.sql` | `6532f8050a65b0af2f36a171b1968162cd4f534343607c36e8755e03f6d50a10` |
| `sql/35_t19_iii_zero.sql` | `d788b913cd0f9fb3797046a50dfd49131b3fdbaed9496fced2c2c4b1cb39d5d3` |
| `sql/36_t19_iii_clear.sql` | `d1b3d4655d3593ee576965f2f3ea299c1f0a3dba397d6aa4a33e7c597c805af0` |
| `sql/37_t19_v.sql` | `cfd31976f6f89262899a1ba999945f374170e914b7e63617122c98ae2eff7cbd` |
| `sql/38_t19_cleanup.sql` | `3ad86e4c16c71390b9b065a3d1933a8a4cf585ff8e62eb7b07670ad9bc93dda2` |

`node --test lib.test.mjs` could not run because `node` is not available in this environment. I did not run any trial stage, SQL, PostgreSQL tool, or network request, and changed no files.

**Open findings: 0 Critical, 2 High. Verdict: NOT READY.** This follows plan §9: the review cannot count as successful while High findings remain open.
