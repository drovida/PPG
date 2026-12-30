# Codex fifth review: OI-017 trial scripts

**Status:** Evidence record, not a decision. Codex CLI 0.173.0, model `gpt-6-luna`, reasoning effort `high`, read-only, no network, 15 December 2026, with Product Owner approval of the same day. Codex ran no script, SQL, test or PostgreSQL tool. The review text is unchanged.

**Result: READY WITH CONDITIONS, with no open Critical or High finding. Under plan §9 this review counts as successful:** (1) it ended normally with a written result; (2) it covers the runner and all 16 SQL files, each with its full SHA-256, all equal to `OI-017_TRIAL_SCRIPTS/SHA256SUMS.txt`; (3) it states no open Critical or High finding; (4) Codex itself confirms every earlier High finding as resolved: F1 to F6, S2-01, S2-02, S2-03, S2-06, S3-01, S3-02, S4-01.

**Open Medium finding, for the Product Owner before approval 5 (plan §9):** F11. The runner reads Kaspersky's scan result in English and stops if it cannot read it. The README says the format was tried on this PC on 12 December 2026, but no record of that is in the reviewed files. If the format differs on the day, the trial stops before anything is installed; it cannot pass a bad scan.

**Conditions named by Codex:** approval 5 and the plan's own checks on the day, such as the memory check. Everything about PostgreSQL's real behaviour is still unknown until the run.

**After the review:** only the records changed, not the reviewed files. The plan's §9 table and status lines were updated, so the plan's line in `SHA256SUMS.txt` changed; the runner, the helper file and all SQL files keep the fingerprints Codex reviewed.

## Review

## A. Prior findings

The classifications below refer to the current files. The plan §9 High-finding confirmation is satisfied: I confirm each earlier High finding it names as resolved.

| Finding | Status | Reason |
|---|---|---|
| F1 — High | **RESOLVED** | The runner creates the run directory exclusively and checks the evidence root and run-folder access before writing. |
| F2 — High | **RESOLVED** | Before use, the runner checks trial-folder contents, markers, and nested links in the program and data trees. |
| F3 — High | **RESOLVED** | Logging is configured before token-bearing SQL. Evidence is scanned and token/hash occurrences are removed before fingerprinting; a detected occurrence makes the run incomplete. |
| F4 — High | **RESOLVED** | Server startup and the test body are protected by `finally`; stop failures produce an explicit warning and operator instruction. |
| F5 — High | **RESOLVED** | The matched before/after comparison changes only hidden rows, checks the replacement counts, and checks Organization A’s estimates as a control. |
| F6 — High | **RESOLVED** | The main event triggers are disabled around probe setup and teardown. PostgreSQL runtime effects remain unobserved. |
| F7 — Medium | **RESOLVED** | A missing `log_ddl()` causes an error rather than silently producing no result. |
| F8 — Medium | **RESOLVED** | Observations are distinguished from assertions, and missing required lines cannot count as a pass. |
| F9 — Medium | **RESOLVED** | Setup creates the role; an absent role would produce a different SQLSTATE from the expected denial. |
| F10 — Medium | **RESOLVED** | The runner checks the pinned file list and commit state before running the scripts. |
| F11 — Medium | **PARTLY RESOLVED** | Unrecognized Kaspersky output fails closed, but the reviewed files do not contain evidence for the README’s claimed local format check. |
| F12 — Medium | **RESOLVED** | Only the helper’s `TR001` sentinel counts as its expected success; other SQL errors are distinguished. |
| F13 — Low | **RESOLVED** | Setup checks the target statistics exist before the clear stage, which then checks those targets afterward. |
| S2-01 — High | **RESOLVED** | The four arguments used for `pg_clear_attribute_stats` match the PostgreSQL 18 signature supplied in the review record. |
| S2-02 — High | **RESOLVED** | The evidence root’s access is checked before the run folder is created. |
| S2-03 — High | **RESOLVED** | The evidence scan removes token/hash occurrences before fingerprints are made and marks the run incomplete. |
| S2-04 — Medium | **RESOLVED** | Stop-command failures produce the required warning. |
| S2-05 — Medium | **RESOLVED** | Nested links are rejected before the program and data trees are used. |
| S2-06 — High | **RESOLVED** | The matched comparison now tests the same query before and after changing hidden rows; the earlier unmatched-range comparison is no longer the decision basis. |
| S3-01 — High | **RESOLVED** | Output files are scanned and cleaned before fingerprinting; a detected token makes the evidence incomplete. |
| S3-02 — High | **RESOLVED** | The matched comparison and its guards address the earlier comparison-validity gap. |
| S4-01 — High | **RESOLVED** | The alleged existing amount of 3000 was a misreading. SQL 33 assigns 777000 to B rows 1–5000, including row 3000. SQL 39 now checks the pre-change counts, that replacement values were unused, and that post-change frequencies match. |

No earlier Critical or High finding remains open. The only partly resolved item above is the previously reported Medium Kaspersky-format concern.

## B. SQL 39 count checks and PostgreSQL 18 assessment

SQL 33’s B amounts are 777000 for 5,000 rows, then 5001 through 9900 once each. Organization A has amounts 1 through 100. **No row has amount 3000** before SQL 39. The 3000 collision reported in the fourth review was incorrect.

The new `hidden_changed` check is a useful guard: it checks the expected before counts, checks the replacement values were unused, verifies replacement frequencies afterward, confirms the hidden searches return no rows, and checks the moved item/unit totals. A count mismatch makes the required result fail, which makes the comparison inconclusive. I see no source-level path for this guard to pass with the stated frequency mismatch. The Organization A estimate control can make the trial inconclusive if its estimates change; that is conservative and consistent with plan §6.2’s validity condition.

At source level, the requested PostgreSQL constructs look coherent:

- Scalar count subqueries inside `json_build_object`, passed through `set_config`, are valid SQL forms.
- PL/pgSQL `FOR ... IN SELECT ... VALUES ...` into a record and dynamic `EXECUTE ... INTO` are supported forms.
- Under `--locale=C`, the `/` to `0` range boundary is ordered as written; it covers the renamed `B-unit/` values. The corresponding original `B-unit-` to `B-unit.` range is consistent with that construction.

That is a source review, not a PostgreSQL 18 runtime result. Actual parsing, execution, `ANALYZE` behavior within the transaction, and planner estimates require the prohibited real run.

## C. Other findings

I found no additional distinct source-level finding to report.

## Hashes and review limits

I normalized CRLF to LF, hashed UTF-8 contents, and compared the results with `SHA256SUMS.txt`. Every runner, library, and SQL hash below matches the list.

| File | Full SHA-256 | Match |
|---|---|---|
| `trial.mjs` | `a80844ea99e1d7c7911b07949c74e2f2eb32c1c2638cacf54f9b240993e6646b` | Yes |
| `lib.mjs` | `85e028c69cdf025964cb12939fb7841aeccc890a7d6301b825e77ddcd19c790e` | Yes |
| `sql/00_cluster.sql` | `ab3f4f8c78ccd68b3a9712ea8ed5e19b9722c1ffb627b954b8e6163a5993dfe0` | Yes |
| `sql/10_schema.sql` | `316269ee1d773f06835ae122fc488112f35ac4163132f5d1b6344d941ca5b1f4` | Yes |
| `sql/20_t25_install.sql` | `f8b35b8d3fce57532ea320ad83d7bfa2d209ebcd397953c7f5b34d389394e701` | Yes |
| `sql/21_t25_1_to_4.sql` | `858c67094f9a1274b068acf293f42172154af8bc4fd9adfc98b2c568f61df6b1` | Yes |
| `sql/22_t25_6.sql` | `81062c526564c8a5a177f4a1dbd768581ea4e68e7e6905582f9d402521611379` | Yes |
| `sql/23_t25_restore_check.sql` | `0aafe2b961f5389fa9f6c32a08e2ac9a8fc361b1f04c9099578c39a527074de6` | Yes |
| `sql/30_t19_base.sql` | `73a7aa1bd47ce54ac2c84548429d41c8d9fbe73e58b05da830604a23be4b6418` | Yes |
| `sql/31_setup_check.sql` | `b34b8d5fe141d7a9107753ae48ea2865d900f43cf7cbbd0eff45e9f11730b154` | Yes |
| `sql/32_t19_i.sql` | `1e85aae8979022cafb09296d8df2b98f7d2f2dbb54ebe6169aa014d5331b6f8a` | Yes |
| `sql/33_t19_f2_setup.sql` | `394285c2b6f4833d3d12649f3377af945471638efaef96d8550a7735626e556a` | Yes |
| `sql/34_t19_estimates.sql` | `6532f8050a65b0af2f36a171b1968162cd4f534343607c36e8755e03f6d50a10` | Yes |
| `sql/35_t19_iii_zero.sql` | `d788b913cd0f9fb3797046a50dfd49131b3fdbaed9496fced2c2c4b1cb39d5d3` | Yes |
| `sql/36_t19_iii_clear.sql` | `d1b3d4655d3593ee576965f2f3ea299c1f0a3dba397d6aa4a33e7c597c805af0` | Yes |
| `sql/37_t19_v.sql` | `cfd31976f6f89262899a1ba999945f374170e914b7e63617122c98ae2eff7cbd` | Yes |
| `sql/38_t19_cleanup.sql` | `3ad86e4c16c71390b9b065a3d1933a8a4cf585ff8e62eb7b07670ad9bc93dda2` | Yes |
| `sql/39_t19_hidden_change.sql` | `e20ad2f12f16784fad3a675ddc89cd09530afa957cee1c2e5443ad3f0d59fbaa` | Yes |

**Checked and found correct:** the listed hashes; the amount distribution and correction to S4-01; SQL 39’s count and row-movement assertions; its matched-comparison flow; and the source forms of the PostgreSQL constructs discussed above.

**Could not check:** execution or runtime behavior in PostgreSQL 18, planner estimates, dump/restore behavior, Kaspersky output on this PC, or the Node tests. I ran no trial stage, SQL, PostgreSQL tool, test, or network request, and changed no file.

**Open findings: 0 Critical, 0 High. Verdict: READY WITH CONDITIONS** for the reviewed script snapshot. This review meets plan §9’s Critical/High gate. Trial execution still requires its separate plan approval and the plan’s operational preconditions, including the memory check.
