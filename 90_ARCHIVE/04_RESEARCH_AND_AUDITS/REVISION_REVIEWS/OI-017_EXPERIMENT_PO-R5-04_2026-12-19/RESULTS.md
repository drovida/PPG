# OI-017: results of the isolated experiment (PO-R5-04), 19 December 2026

**Status: INCOMPLETE. Evidence for the Product Owner's review; it approves nothing.** Mitigations 2 and 3 are not approved, the D-056 risk and the superuser limitation stay OPEN, and OI-017 stays OPEN.

One script, run once, on one throwaway PostgreSQL 18.7 installation with made-up data. Tests 1 to 7 and the normal restart of test 8 finished. **The crash part of test 8 gave no result, and tests 9, 10 and 11 did not run.**

- **Mitigation 2** compares PostgreSQL's change counters for four system tables (accounts, memberships, account and database settings, change-log triggers), and the time of the last settings reload.
- **Mitigation 3** reads the server log for commands of those kinds.

## 1. Results

| Test | Needed | Mitigation 2 | Mitigation 3 | Result |
|---|---|---|---|---|
| 1. Right to ignore Organization separation given, then removed | Both notice | 20 of 20 | 20 of 20 | **PASS** |
| 2. Powerful membership given, then removed | Both notice | 20 of 20 | 20 of 20 | **PASS** |
| 3. `ppg_app` changes its own time limit and password, then restores them | Both notice | 20 of 20 | 20 of 20 | **PASS** |
| 4. The same, hidden in a code block | Counters notice | 20 of 20 | **0 of 20** (as expected) | **PASS** for mitigation 2 only |
| 5a. Server setting switched and restored | Both notice | 20 of 20, by the **reload time** only | 20 of 20 | **PASS** |
| 5b. Change-log trigger switched and restored | Both notice | 20 of 20, by the **counters** only | 20 of 20 | **PASS** |
| 6. A change rolled back | Counters notice | 20 of 20 | 20 of 20 | **PASS** |
| 7a. Normal use: 440 transactions, 20 connections | No false alarm | Quiet | Quiet | **PASS** |
| 7b. Database clean-up | No false alarm | Quiet | Quiet | **PASS** |
| 7c. Creating a test database (2 times) | No false alarm | **False alarm, 2 of 2** | **False alarm, 2 of 2** | **FAIL** |
| 8a. Normal restart | No alarm | Quiet; all counters kept | Quiet | **PASS** |
| 8b. Forced crash | PPG must stop | No result | No result | **NOT COMPLETED** |
| 9. `ppg_app` tries to reset or switch off either one | Refused | - | - | **NOT RUN** |
| 10. Log missing, cut or unreadable | Reason to stop | - | - | **NOT RUN** |
| 11. Superuser switches detection off, or only reads | Known limit, never a pass | - | - | **NOT RUN** |

Tests 1 to 6: 140 repetitions (test 5 has two parts of 20), no errors. In all 140 the quiet moment just before the change raised no false alarm, and accounts, memberships, settings and triggers were exactly as before afterwards. A comparison of the present state alone would therefore have seen nothing.

## 2. Test 5: two changes, two mechanisms

| | 5a. Server setting | 5b. Change-log trigger |
|---|---|---|
| What was switched | `log_statement`, to `none` and back to `ddl`, each with a settings reload | `ppg_ddl_end`, off and on |
| Mitigation 2: counters | **Did not move in any of the 20.** Server settings are kept in a file, not in a system table | Moved in all 20 (`pg_event_trigger` changed +2) |
| Mitigation 2: reload time | Changed in all 20. **This is the only part of mitigation 2 that noticed it** | Did not change in any of the 20 |
| Mitigation 3: log | The commands and the server's own "settings reloaded" message, in all 20 | The `ALTER EVENT TRIGGER` commands, in all 20 |

Without the reload time, mitigation 2 would have missed every server-setting change.

## 3. Every repetition: delay in milliseconds

Counted from the moment the change finished until the mitigation showed it; 0 means it was already visible. The check looked about every 5 to 30 ms, so small numbers are approximate. In repetitions 1 to 15 the changing connection closed at once; in 16 to 20 it stayed open. "no" means not noticed.

| Test | Mitigation | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 3 | 11 | 11 | 12 | 16 | 11 | 8 | 12 | 9 | 7 | 8 | 11 | 11 | 5 | 10012 | 10014 | 10006 | 10017 | 10008 |
| 1 | 3 | 8 | 8 | 0 | 0 | 0 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 |
| 2 | 2 | 4 | 15 | 17 | 11 | 16 | 5 | 5 | 4 | 9 | 5 | 6 | 4 | 19 | 5 | 4 | 10004 | 10017 | 10003 | 10001 | 10004 |
| 2 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 0 | 0 | 0 | 0 | 0 |
| 3 | 2 | 41 | 30 | 40 | 44 | 49 | 32 | 28 | 37 | 29 | 34 | 38 | 26 | 32 | 33 | 33 | 9984 | 9981 | 9964 | 9978 | 9972 |
| 3 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 4 | 2 | 59 | 47 | 62 | 33 | 56 | 51 | 35 | 62 | 61 | 53 | 51 | 52 | 54 | 57 | 55 | 10008 | 10008 | 10013 | 10006 | 10004 |
| 4 | 3 | no | no | no | no | no | no | no | no | no | no | no | no | no | no | no | no | no | no | no | no |
| 5a | 2 | 2 | 0 | 4 | 10 | 0 | 5 | 12 | 6 | 2 | 11 | 8 | 6 | 5 | 7 | 1 | 3 | 3 | 0 | 0 | 2 |
| 5a | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 5b | 2 | 2 | 15 | 9 | 12 | 11 | 9 | 10 | 13 | 11 | 10 | 11 | 12 | 6 | 14 | 7 | 10010 | 10013 | 10015 | 10015 | 10022 |
| 5b | 3 | 11 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 25 | 0 | 0 | 0 | 0 | 0 |
| 6 | 2 | 5 | 13 | 7 | 10 | 12 | 16 | 3 | 8 | 2 | 3 | 1 | 6 | 3 | 15 | 3 | 9998 | 10006 | 10016 | 10014 | 10005 |
| 6 | 3 | 13 | 21 | 20 | 18 | 20 | 24 | 11 | 26 | 8 | 13 | 6 | 16 | 11 | 23 | 13 | 0 | 25 | 8 | 21 | 28 |

The full record of each repetition is in `repetitions.csv`.

## 4. What the results mean

1. **The counters can be up to 10 seconds late.** If the changing connection stays open, they showed the change only after 9,964 to 10,022 ms (30 of 30 such repetitions). If it closed, 1 to 62 ms. The log showed it within 28 ms every time it noticed. A check made in those 10 seconds can miss the change; a later check finds it.
2. **The log alone is not enough.** It missed the code block 20 of 20 times.
3. **Creating a test database raises both alarms.** The test tools store a marker as a database setting, which is one of the watched kinds of change. As designed now, running PPG's tests on an installation would stop a PPG that uses it.
4. **The reload time must always be read in the same way.** Each connection keeps its own time for the same reload. In all 20 repetitions of test 5a, three connections gave three different times, up to 99 ms apart. Comparing times from different kinds of connection would give false alarms.

## 5. Why tests 8b to 11 have no result

The script ended the server through Windows to imitate a crash. One helper process that was starting at that moment escaped. It kept the port and the log file, so PostgreSQL could not start again in five tries, and the script stopped there. **This was a fault in my test method.** It does not show whether the counters reset after a crash.

The script's last lines say the installation was "left stopped". That was wrong: the helper process was still running. I confirmed that it belonged to this installation, recorded it (`evidence/leftover-process.txt`) and ended it after the run. I did not start the installation again or repeat any test.

## 6. Not shown by this experiment

- Anything in tests 8b, 9, 10 and 11, including all superuser limits.
- A code block that keeps running for a long time. From PostgreSQL's source I expect the counters to stay behind until it ends, possibly longer than 10 seconds. Not tested.
- A server setting changed, followed by a full restart instead of a reload. Not tested.
- Protection of the log file against PPG's own Windows account. Not tested.
- Any code in PPG. The detectors exist only in the test script.

## 7. Throwaway installation: inventory

| Item | Value |
|---|---|
| Folder | `C:\Users\HP\PPG_TierC\ppg_tierc_a731784d3dd1fef287261cbf3cf1cf93` |
| State | Stopped, not removed. No PostgreSQL process is running and port 55433 is free. It ended by the forced crash, so its data files were not closed properly |
| Files | 1,962 files, 85,667,259 bytes: `data` 1,958; `log` 2; `secrets` 1; `run.token` 1. Each is listed with its SHA-256 in `inventory-files-final.csv`, except that the password file has no fingerprint |
| Program | PostgreSQL 18.7, shared read-only from `PPG_Dev\pgsql`; no program files are in the folder |
| Databases | `ppg`; two test databases, `ppg_test_0a6c444ab2343ed9` and `ppg_test_0878f05542b3281c`; PostgreSQL's own `postgres`, `template0`, `template1` |
| Accounts | `postgres` and the eight PPG accounts: `ppg_owner`, `ppg_security`, `ppg_provisioner`, `ppg_audit_writer`, `ppg_ddl_logger`, `ppg_app`, `ppg_migrator`, `ppg_backup` |
| Passwords | The superuser's, in `secrets\pgpass.conf`. `ppg_app` still has its temporary password, because the clean-up step did not run; that password was never saved |
| Structure | Migrations 0001 to 0005, all 127 setup checks passed |
| Data | Made-up only: 2 users, 20 Organizations, 100 FCPs and their audit events |
| Raw log | `log\server.log` holds the hashes of temporary passwords from test 3. The copy in `evidence` has them removed |

The script could not read the database part of this inventory at the end, because the server did not start. The databases, accounts and data rows above come from the setup files and the recorded steps, not from a final look inside.

## 8. Untouched

Compared before and after the run, with no difference: the development installation (its control file, its log, and not running), PPG's source code, migrations 0001 to 0005, Revision 5 issue 2 and all other review records, and the Git commit (`3230250`). Nothing is staged or committed.

## 9. Evidence

| File | What it holds |
|---|---|
| `experiment.mjs` | The script exactly as run, SHA-256 `10C49659E5C560A8E862D64A67E323E242E65925C1BB4E892EA97CEBB3C2BA1C` |
| `run-output.txt`, `repetitions.csv` | The script's own output, unedited |
| `inventory.json`, `inventory-files.csv` | The script's own inventory; `inventory-files-final.csv` is the list after the leftover process ended. The two lists agree |
| `evidence/server.redacted.log`, `evidence/pg_ctl.log` | The server log without the 40 password texts; the start and stop log |
| `evidence/leftover-process.txt` | The process that blocked the restart |

**The evidence is not in `PPG_Dev_Evidence`, the usual place under D-090.** A second Windows group, `CodexSandboxUsers`, can now read that folder, and PPG's own safeguard refuses to save there while that is so. I did not change the permissions or go around the safeguard. This will also block the normal evidence export of other test runs until it is resolved.