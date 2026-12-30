# `OI-017` local trial: results of run `20261215T094621Z-22e858df`

**Status:** Evidence summary, not a decision. The trial results inform decisions D8 and D18; **the Product Owner decides them** (plan §6). Run once on 15 December 2026, with trial approval 5, under the accepted plan `OI-017_ADR_DRAFTS/PPG_OI-017_LOCAL_TRIAL_PLAN_v1.0.md`. Synthetic data only.

## The run

| Item | Value |
|---|---|
| Result | **COMPLETE**: no line missing, every script ended normally, no gap in the memory readings, the session token found nowhere |
| Scripts | Commit `e91f6a1`, the reviewed fingerprints (fifth Codex review) |
| PostgreSQL | 18.7, `postgresql-18.7-4-windows-x64-binaries.zip`, size and SHA-256 equal to the plan and to EDB's published checksum |
| Virus scan | Kaspersky: 20,721 files, nothing detected. The scan result was read correctly, so the open Medium finding F11 did not occur |
| Access | Listened on `127.0.0.1:55432` only; Windows sign-in, no passwords |
| Memory | 2.31 GB at the start check (shown on screen; not saved in the evidence); lowest of the 4 readings saved during the tests 2.26 GB (`memory.json`; stop limit 1 GB) |
| Time | Tests 09:46:22 to 09:46:53 UTC |
| End | Server stopped; no PostgreSQL process, port free |
| Evidence | `C:\Users\HP\PPG_Trial_Evidence\oi017\20261215T094621Z-22e858df\`, read-only. SHA-256 of its `SHA256SUMS.txt`: `922cb8a8e475495a6d07d0b7156823dd6cb6294e438d9e8e9507bd51a2601197`. All files matched their list after the run. Not in Git |

The day began with two stops, both before anything was installed: too little memory (0.68 to 1.68 GB, until the Product Owner closed programs and allowed two background programs to be ended), and once a failed name lookup for the download site.

## Results

| Test | Result |
|---|---|
| SETUP | PASS: Organization A sees its own rows and none of Organization B's |
| T25(1) to T25(4) | PASS |
| T25(6) | PASS: the low-privilege owner (design L) is sufficient, each of its 14 rights is needed, and the three simulated faults are refused. Under design S the same three faults **succeeded** (recorded for comparison) |
| T19(i) | PASS: the statistics views show the expected rows for each role |
| T19(ii) | RECORDED: estimates change when only hidden rows change for **text** (`item_label`, `unit_name_range`) and **Organization IDs** (`item_org`, `unit_org`). No change for amounts. This is what the plan expected from the leakproof marks: text and ID operators are leakproof, amount operators are not |
| T19(iii) | RECORDED: **the fix works.** After statistics were switched off and cleared, no text or amount pair differs. Organization IDs still differ (outside the fix) |
| T19(v) | RECORDED: table sizes and activity counters are visible to the application role |

### Points the plan asked to watch

- **Old statistics stay after `SET STATISTICS 0` and `ANALYZE`** (3 of 3 columns), until they are cleared with `pg_clear_attribute_stats`. So option (c) of D18 needs an extra clearing step on every table that already has data, and that function exists only from PostgreSQL 18 (plan §6.2; affects D11).
- **T25(3):** calling `pg_event_trigger_ddl_commands()` during `sql_drop` **succeeded**. The ADR expected an error. Recorded, not judged; the ADR text needs correcting.
- **The "absent value" comparison** gave the same answers as the matched comparison in every pair.
- The plain equality search for the unit name `Zq-B` gave no difference in either comparison (estimate 1).

## What the plan says this means (§6.2, §6.3)

- **D18:** the plan's row "T19(i) PASS, text differs, fix works" applies: *a real choice between (a) accepting the risk and (c) switching statistics off for named columns and accepting possibly slower queries. Both accept what (v) shows.* Organization IDs leak in either option.
- **D8:** T25(1) to (4) and T25(6) are PASS, so the trial supports design L. It does not decide D8.

## Not done

- No decision on D8, D18 or D11 was made at the time of the run. *(Later the same day, the Product Owner accepted this evidence for D8 and D18 and decided D8, D18 and part of D11: `DECISION_LOG.md` §2.18. ADR revision 10 is unchanged; revision 11 records the results.)*
- The trial folder `C:\Users\HP\PPG_Trial\oi017\` (1.5 GB: the download, the program and the database) is kept. Deleting it needs trial approval 6.
- The evidence is kept. Deleting it needs trial approval 7, only after the final ADR decision.
