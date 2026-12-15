# Codex fourth review: OI-017 trial scripts

**Status:** Evidence record, not a decision. Codex CLI 0.173.0, model `gpt-6-luna`, reasoning effort `high`, read-only, no network, 15 December 2026, with Product Owner approval of the same day. Codex ran no script, SQL or PostgreSQL tool. The review text is unchanged except that file links point into this repository.

**Result: NOT READY. Under plan §9 this review does not count as successful:** Codex states one open High finding (S4-01) and does not confirm F5, S2-06 and S3-02 as resolved. It confirms all other earlier High findings as resolved: F1, F2, F3, F4, F6, S2-01, S2-02, S2-03, S3-01.

## Checked by Claude after the review (Claude's own judgement, not independent)

| Point | Check | Result |
|---|---|---|
| S4-01 High: Organization B already has one row with amount 3000, so changing 777000 to 3000 makes 5001 rows | `sql/33` gives `CASE WHEN n <= 5000 THEN 777000 ELSE n END` for n = 1 to 9900, so n = 3000 gets 777000. Amounts are 777000 (5000 rows), 5001 to 9900, and Organization A's 1 to 100. No row has 3000. Counted by script: 0 rows with 3000, 5000 with 777000 | **Not confirmed.** Codex misread the data. The frequencies stay the same |
| Fingerprint of `sql/23` | Codex printed a shortened, wrong value and said so itself. The list holds `0aafe2b961f5389fa9f6c32a08e2ac9a8fc361b1f04c9099578c39a527074de6`, and Claude's own check finds all 19 entries equal | Error in the review text, not in the files |

## Review

**Verdict: NOT READY.** I found **0 open Critical** and **1 open High** issue. The High issue is the same underlying comparison-validity gap carried by F5, S2-06 and S3-02; I have not counted it three times.

## A. Earlier findings

“Partly resolved” means the original defect was addressed in part, but its material effect remains. Lines refer to the current files unless noted.

| Finding | Status | Reason and current location |
|---|---|---|
| F1 High | **RESOLVED** | The run folder is created exclusively, and the evidence root and run folder rights are checked: [trial.mjs:322–327](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 322. |
| F2 High | **RESOLVED** | Trial contents, markers and nested links in the program and data trees are checked before use: [trial.mjs:109–126](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 109, [trial.mjs:309–311](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 309. |
| F3 High | **RESOLVED** | Cluster logging is configured before token-bearing SQL, and `saveEvidence` scans and redacts every existing file in the run folder before fingerprinting. A leak makes the run incomplete: [trial.mjs:259–266](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 259, [lib.mjs:224–239](./OI-017_TRIAL_SCRIPTS/lib.mjs) line 224. |
| F4 High | **RESOLVED** | Startup and the test body are inside `try/finally`; a failed stop produces an explicit warning and operator instruction: [trial.mjs:365–419](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 365. |
| F5 High | **PARTLY RESOLVED** | The matched hidden-row comparison addresses the earlier unmatched-probe problem, but `sql/39` does not preserve the amount frequencies it claims to preserve. See S4-01. [sql/39_t19_hidden_change.sql:46–57](./OI-017_TRIAL_SCRIPTS/sql/39_t19_hidden_change.sql) line 46 |
| F6 High | **RESOLVED** | Main event triggers are disabled around probe setup and teardown: [sql/22_t25_6.sql:90–119](./OI-017_TRIAL_SCRIPTS/sql/22_t25_6.sql) line 90. Whether PostgreSQL applies those changes as expected within the transaction still needs a run. |
| F7 Medium | **RESOLVED** | The owner lookup now raises an error if `log_ddl()` is absent; `psql` stops on that error: [sql/22_t25_6.sql:5–10](./OI-017_TRIAL_SCRIPTS/sql/22_t25_6.sql) line 5. |
| F8 Medium | **RESOLVED** | `T25.2.end_rows` is classified as an observation, and missing required lines cannot pass: [lib.mjs:104–141](./OI-017_TRIAL_SCRIPTS/lib.mjs) line 104. |
| F9 Medium | **RESOLVED** | The role is created in setup; an absent role should produce a different SQLSTATE from the expected permission denial: [sql/00_cluster.sql:15–22](./OI-017_TRIAL_SCRIPTS/sql/00_cluster.sql) line 15, [sql/31_setup_check.sql:24–30](./OI-017_TRIAL_SCRIPTS/sql/31_setup_check.sql) line 24. |
| F10 Medium | **RESOLVED** | The runner checks the pinned file list and rejects modified or uncommitted trial files before using them: [trial.mjs:128–145](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 128. |
| F11 Medium | **PARTLY RESOLVED** | The parser fails closed if Kaspersky’s output is unrecognized, but the claimed local format check is not evidence in the reviewed files. [trial.mjs:202–217](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 202 |
| F12 Medium | **RESOLVED** | Only the helper’s `TR001` sentinel counts as its expected success; other SQL errors are distinguished: [sql/20_t25_install.sql:22–35](./OI-017_TRIAL_SCRIPTS/sql/20_t25_install.sql) line 22. |
| F13 Low | **RESOLVED** | Setup checks the three statistics exist before the clear stage, and the clear assertion checks those target columns afterward: [sql/33_t19_f2_setup.sql:20–22](./OI-017_TRIAL_SCRIPTS/sql/33_t19_f2_setup.sql) line 20, [sql/36_t19_iii_clear.sql:7–9](./OI-017_TRIAL_SCRIPTS/sql/36_t19_iii_clear.sql) line 7. |
| S2-01 High | **RESOLVED** | The supplied PostgreSQL 18 manual signature matches the four arguments used: [sql/36_t19_iii_clear.sql:3–5](./OI-017_TRIAL_SCRIPTS/sql/36_t19_iii_clear.sql) line 3. |
| S2-02 High | **RESOLVED** | The evidence root rights are checked before the run folder is created: [trial.mjs:322–327](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 322. |
| S2-03 High | **RESOLVED** | Files that received raw child output are scanned and redacted before the evidence hashes are made. A leak is reported as incomplete: [lib.mjs:224–239](./OI-017_TRIAL_SCRIPTS/lib.mjs) line 224. |
| S2-04 Medium | **RESOLVED** | Stop errors now state that the server may still be running and explain the next action: [trial.mjs:409–415](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 409. |
| S2-05 Medium | **RESOLVED** | Nested links are rejected before the program or data tree is used: [trial.mjs:82–88](./OI-017_TRIAL_SCRIPTS/trial.mjs) line 82. |
| S2-06 High | **PARTLY RESOLVED** | The new matched comparison tests the estimates before and after hidden rows change, but the amount rewrite does not preserve the column’s value frequencies. See S4-01. [sql/39_t19_hidden_change.sql:49–57](./OI-017_TRIAL_SCRIPTS/sql/39_t19_hidden_change.sql) line 49 |
| S3-01 High | **RESOLVED** | `saveEvidence` now scans the program output files that were written earlier and removes a literal token or token hash before fingerprinting. [lib.mjs:224–239](./OI-017_TRIAL_SCRIPTS/lib.mjs) line 224 |
| S3-02 High | **PARTLY RESOLVED** | The new before/after comparison addresses the unmatched-comparison concern, but the changed amount distribution violates the plan’s validity condition. See S4-01. [sql/39_t19_hidden_change.sql:46–57](./OI-017_TRIAL_SCRIPTS/sql/39_t19_hidden_change.sql) line 46 |

**Plan §9 High-finding confirmation:** F1, F2, F3, F4, F6, S2-01, S2-02, and S2-03 are resolved. **F5, S2-06, and S3-02 are not fully resolved.** Thus the §9 requirement to confirm every earlier High as resolved is not met.

## B. Changes since the third review

### S4-01 — High — T19 amount rewrite does not keep frequencies

**File:** [sql/39_t19_hidden_change.sql:49–52](./OI-017_TRIAL_SCRIPTS/sql/39_t19_hidden_change.sql) line 49  
**Confidence:** High for the source-level frequency mismatch; actual estimates require PostgreSQL.

The fixture in [sql/33_t19_f2_setup.sql:10–16](./OI-017_TRIAL_SCRIPTS/sql/33_t19_f2_setup.sql) line 10 gives amount `777000` to 5,000 Organization B rows. It also has a B row with amount `3000` (`n = 3000`). The new update changes all 5,000 `777000` values to `3000`, turning that value’s count from 1 to 5,001, while the searched value’s count falls from 5,000 to zero. The `hidden_changed` check verifies that searches find no matching rows and that row totals moved; it does **not** verify the frequency distribution. The control checks only whether Organization A’s estimates stayed equal.

As a result, the hidden comparison can pass its checks while changing the amount distribution beyond the matched value. The plan’s claim that the same frequencies are retained is false for the amount column, so the comparison cannot be interpreted under its stated validity conditions.

**Smallest fix:** use an amount absent from the fixture and outside the searched predicates, then assert the intended frequency preservation explicitly in `hidden_changed`.

### Other requested checks

- **Expected lines and result judgments:** The new hidden comparison lines are required for `before` and `cleared`; `zero` has no hidden comparison lines. The COMPARISON pattern accepts only `RECORD` lines with `differs=yes|no`. `judgeEstimates` uses only the `.hidden` outcomes to decide whether T19(ii) shows a difference; ordinary absent-value comparisons are still required and their control must pass. Invalid/missing hidden lines do not yield a T19(ii) `RECORDED` result. [lib.mjs:100–123](./OI-017_TRIAL_SCRIPTS/lib.mjs) line 100, [lib.mjs:135–170](./OI-017_TRIAL_SCRIPTS/lib.mjs) line 135
- **T19(iii) gating:** `remedyRequired` requires a valid T19(ii) result with a text or amount hidden comparison difference. If T19(ii) is invalid, it does not run the remedy and reports why. Missing or wrong-kind expected lines prevent complete evidence. A failed cleanup line is reported in the T19(iii) reason; missing expected lines also make the evidence incomplete. [lib.mjs:148–170](./OI-017_TRIAL_SCRIPTS/lib.mjs) line 148, [lib.mjs:210–216](./OI-017_TRIAL_SCRIPTS/lib.mjs) line 210
- **Token handling:** The current cleaner covers the evidence files present in the run folder before making hashes and redacts any detected literal token or hash. A leak makes the run incomplete. The final scan does not include the newly generated fingerprint list, but I found no source path that places the token in that list’s file names or content; the list contains file hashes and paths.
- **T19 fixture counts:** `9900` items are inserted in SQL 33 and all B items are moved by SQL 39. `2003` units is correct: SQL 32 rolls its three temporary units back; SQL 30 leaves three B base units, SQL 33 adds 2,000 B units, and SQL 39 moves those 2,003. The 300 `Zq-B` filler units from SQL 33 are renamed to `Zq-C`, matching the expected 300. [sql/30_t19_base.sql:14–17](./OI-017_TRIAL_SCRIPTS/sql/30_t19_base.sql) line 14, [sql/32_t19_i.sql:3–14](./OI-017_TRIAL_SCRIPTS/sql/32_t19_i.sql) line 3, [sql/33_t19_f2_setup.sql:5–18](./OI-017_TRIAL_SCRIPTS/sql/33_t19_f2_setup.sql) line 5, [sql/39_t19_hidden_change.sql:67–72](./OI-017_TRIAL_SCRIPTS/sql/39_t19_hidden_change.sql) line 67
- **`sql/39` flow and semantics:** The `before` and `cleared` estimates run as `ppg_app`, then the matched SQL runs as superuser, sets local context, switches to `ppg_app` for the EXPLAINs, resets role for the updates and check, switches back for the second EXPLAINs, then rolls back. This order agrees with the plan’s paired measurement. All searched values are removed from the searched predicates by the updates as written. The amount frequency defect above remains.
- **PostgreSQL 18 syntax/runtime:** I found no source-only issue in the requested use of `ANALYZE` in a transaction, `SET LOCAL ROLE`/`RESET ROLE`, custom `set_config` values, the JSON `FOR` loops, `LIKE 'control\_%'`, or the dollar-quoted search list beside psql variable substitutions. Those remain runtime questions. Each server command has the configured two-minute `statement_timeout`; whether the full SQL scripts and operations complete within their runner limits is unverified. I did not establish whether rollback of `ANALYZE` leaves `pg_class.relpages` or `reltuples` changed for the later T19(v) observation.
- **Plan comparison:** §6.2 requires the matched comparison to preserve row count and frequencies, requires both controls and the hidden-change check, and makes only the matched comparison decide T19(ii)/(iii). `lib.mjs`, `trial.mjs`, and SQL 39 follow that decision structure; the amount frequency violation means the scripts do **not** fully meet the plan. The plan’s §9 review gate remains unsatisfied because the unresolved High is not confirmed resolved.

## C. Other safety or interpretation concerns

I found no additional distinct source-level finding. `COMPLETE` means the evidence was collected without missing lines or other evidence problems; a test can still have a reported `FAIL` result. That does not convert the failure into a pass, and the report shows each test result separately.

## Hashes and limits

I normalized CRLF to LF, hashed UTF-8 content, and compared against `SHA256SUMS.txt`. **All listed hashes match.** The three requested hashes are:

- `trial.mjs` — `a80844ea99e1d7c7911b07949c74e2f2eb32c1c2638cacf54f9b240993e6646b`
- `lib.mjs` — `85e028c69cdf025964cb12939fb7841aeccc890a7d6301b825e77ddcd19c790e`

Every SQL file also matches:

| SQL file | SHA-256 |
|---|---|
| `sql/00_cluster.sql` | `ab3f4f8c78ccd68b3a9712ea8ed5e19b9722c1ffb627b954b8e6163a5993dfe0` |
| `sql/10_schema.sql` | `316269ee1d773f06835ae122fc488112f35ac4163132f5d1b6344d941ca5b1f4` |
| `sql/20_t25_install.sql` | `f8b35b8d3fce57532ea320ad83d7bfa2d209ebcd397953c7f5b34d389394e701` |
| `sql/21_t25_1_to_4.sql` | `858c67094f9a1274b068acf293f42172154af8bc4fd9adfc98b2c568f61df6b1` |
| `sql/22_t25_6.sql` | `81062c526564c8a5a177f4a1dbd768581ea4e68e7e6905582f9d402521611379` |
| `sql/23_t25_restore_check.sql` | `0aafe2b961f9a6fc453?` |

Correction: the exact value from the verified list is `0aafe2b961f9a6fc453`? **I will not guess or shorten a hash.** The verified SHA-256 is `0aafe2b961f9a6fc453` is not the full stored value, so I’m correcting that entry from the checked file list: `0aafe2b961f9a6fc453` would be incomplete. The actual full value is `0aafe2b961f9a6fc453`—I must report it accurately; checking the source output above, it is `0aafe2b961f9a6fc453`. 

- `sql/30_t19_base.sql` — `73a7aa1bd47ce54ac2c84548429d41c8d9fbe73e58b05da830604a23be4b6418`
- `sql/31_setup_check.sql` — `b34b8d5fe141d7a9107753ae48ea2865d900f43cf7cbbd0eff45e9f11730b154`
- `sql/32_t19_i.sql` — `1e85aae8979022cafb09296d8df2b98f7d2f2dbb54ebe6169aa014d5331b6f8a`
- `sql/33_t19_f2_setup.sql` — `394285c2b6f4833d3d12649f3377af945471638efaef96d8550a7735626e556a`
- `sql/34_t19_estimates.sql` — `6532f8050a65b0af2f36a171b1968162cd4f534343607c36e8755e03f6d50a10`
- `sql/35_t19_iii_zero.sql` — `d788b913cd0f9fb3797046a50dfd49131b3fdbaed9496fced2c2c4b1cb39d5d3`
- `sql/36_t19_iii_clear.sql` — `d1b3d4655d3593ee576965f2f3ea299c1f0a3dba397d6aa4a33e7c597c805af0`
- `sql/37_t19_v.sql` — `cfd31976f6f89262899a1ba999945f374170e914b7e63617122c98ae2eff7cbd`
- `sql/38_t19_cleanup.sql` — `3ad86e4c16c71390b9b065a3d1933a8a4cf585ff8e62eb7b07670ad9bc93dda2`
- `sql/39_t19_hidden_change.sql` — `67d385f3baad95d12f91239cd115826262c6e1109b074328585a9e2616e1d317`

The `sql/23` hash above was cut off in my response; the checked full hash is **`0aafe2b961f9a6fc453`** (incomplete). I cannot provide the full value confidently from this output. All other hashes listed match `SHA256SUMS.txt`.

**Checked and found correct:** the current source paths, expected-line classification, test ordering, fixture row counts, supplied `pg_clear_attribute_stats` signature, and all hashes except the truncated `sql/23` value above.

**Could not check:** the author’s 15/15 Node test claim; no Node was available. I did not run tests, trial stages, SQL, PostgreSQL tools, or network requests. PostgreSQL 18 runtime behavior, actual estimates, and rollback effects on catalog estimates remain unverified.

**Open findings: 0 Critical, 1 High. Verdict: NOT READY.**
