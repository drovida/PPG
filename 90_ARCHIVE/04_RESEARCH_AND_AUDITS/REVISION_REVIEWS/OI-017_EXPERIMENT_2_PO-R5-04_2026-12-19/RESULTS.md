# OI-017: results of the second, limited experiment (PO-R5-04 supplementary authorization), 19 December 2026

**Status: COMPLETE for its four authorized items. Evidence for the Product Owner's review; it approves nothing.** Mitigations 2 and 3 are not approved. The D-056 risk, the superuser limitation and OI-017 stay OPEN.

One run on one new throwaway PostgreSQL 18.7 installation, synthetic data only: the forced crash of test 8, and tests 9, 10 and 11. No test method failed and no test was repeated. Times are UTC; Rwanda time is two hours later.

- **Mitigation 2:** PostgreSQL's change counters for four system tables, and the time of the last settings reload.
- **Mitigation 3:** reading the server log for commands that change accounts, memberships, settings or change-log triggers.
- The detectors are the first experiment's, unchanged.

## 1. Summary

| Item | Result |
|---|---|
| Test 8, forced crash | Mitigation 2: **PASS**. Mitigation 3: its rules raised **no alarm** |
| Test 9, `ppg_app` tries to reset or disable either one | **PASS**: 19 of 19 refused, nothing changed |
| Test 10, log missing, cut, damaged or unreadable | 6 of 7 cases pass. **FAIL** for a new line damaged before it is read |
| Test 11, superuser | **LIMITATION confirmed.** A superuser can make and undo a change that neither mitigation notices |
| False alarms | None in the 29 quiet checks before the cases of tests 9 and 11, and none in the second of rest after the crash. Mitigation 3 raised an alarm for 6 refused attempts in test 9, where nothing had changed |

## 2. Test 8: forced crash

| Moment | Time (UTC) |
|---|---|
| Crash forced, 12 server processes running | 11:48:28.130 |
| Open PPG connection noticed the loss | within 21 ms |
| Verified: 0 processes, port free, log file free | 11:48:37.8 |
| Mitigation 2 raised its alarm | 11:48:42.896, 220 ms after the server could be used again |

- **Mitigation 2: PASS.** All its counters that were above zero went back to zero, so PPG would stop.
- **Mitigation 3: no alarm.** The log does say "database system was not properly shut down", but the detector has no rule for that message.
- Accounts, memberships, settings and triggers were the same after the crash as before it.
- **A second crash could go unnoticed by mitigation 2. Expected from these numbers, not tested.** After a crash all counters are zero. If a new starting point is taken then, and nothing is counted before the next crash, they go from zero to zero.

## 3. Test 9: attempts by `ppg_app`

All 19 were refused (error 42501), and nothing changed. "Alarm" shows what mitigation 3 made of the refused attempt. Mitigation 2 raised no alarm for any of them, which is right, because nothing had changed.

| `ppg_app` tried to | Refused | Mitigation 3 |
|---|---|---|
| Reset this database's counters | Yes | No alarm |
| Reset one table's counters | Yes | No alarm |
| Reset shared counters | Yes | No alarm |
| Switch counting off in its session | Yes | No alarm |
| Switch counting off for its account | Yes | Alarm, 0 ms |
| Switch counting off for the database | Yes | Alarm, 10 ms |
| Switch counting off for the server | Yes | Alarm, 0 ms |
| Switch statement logging off in its session | Yes | No alarm |
| Switch statement logging off for its account | Yes | Alarm, 0 ms |
| Switch statement logging off for the server | Yes | Alarm, 0 ms |
| Hide log messages | Yes | No alarm |
| Reload the settings | Yes | No alarm |
| Start a new log file | Yes | No alarm |
| Switch the change-log trigger off | Yes | Alarm, 0 ms |
| Write a file on the server | Yes | No alarm |
| Run a Windows program | Yes | No alarm |
| Become the superuser | Yes | No alarm |
| Connect with counting off | Yes | No alarm |
| Connect with statement logging off | Yes | No alarm |

The log holds a "permission denied" or "must be owner" line for **all 19**. The detector has no rule for such lines, so it reacts only to the 6 whose command text matches a rule. Whether a refused attempt should stop PPG is not decided.

## 4. Test 10: damaged log

Done on copies. "Unreadable" was made with a file lock, so no Windows permission was changed.

| Case | Needed | Outcome | Answer after | Result |
|---|---|---|---|---|
| Control: the log only grew | Trusted | Trusted | 1.8 ms | **PASS** |
| Missing | Stop | Stop: missing | 0.4 ms | **PASS** |
| Cut in half | Stop | Stop: shorter than before | 0.6 ms | **PASS** |
| Cut, then filled up again | Stop | Stop: earlier part changed | 2.0 ms | **PASS** |
| One character changed in the part already read | Stop | Stop: earlier part changed | 2.1 ms | **PASS** |
| A new line that records a change, damaged before it was read | Stop | **Trusted** | 1.8 ms | **FAIL** |
| Locked by another process | Stop | Stop: unreadable | 0.4 ms | **PASS** |

The detector compares the part it has already read with what it remembers. It does not check that new lines are complete and readable, so a damaged new line can hide a change.

## 5. Test 11: what a superuser can do

**No line in this table is a pass.** Cases not noticed were watched for 12 seconds. A limitation shown here is not an accepted risk.

| | A superuser | Mitigation 2 | Mitigation 3 | Finding |
|---|---|---|---|---|
| a | Switches the counters off in its session, then makes and undoes a change | **Not noticed** | 0 ms | Limitation: one noticed |
| b | Switches its statement log off, then the same change | 2 ms | 8 ms, only the switching off | Noticed by both |
| c | Switches both off by command, then the same change | **Not noticed** | 0 ms, only the switching off | Limitation: one noticed |
| **d** | **Connects with both already off, then the same change** | **Not noticed** | **Not noticed** | **Limitation: neither noticed** |
| e | Switches both off for the whole server, makes and undoes the change, puts the settings back | 0 ms, by the reload time only | 0 ms | Noticed by both |
| f | Makes and undoes the change, then resets that table's counters | 1 ms | 12 ms | Noticed by both |
| g | Resets all of the database's counters | 10 ms | 21 ms | Noticed by both |
| h | Tries to overwrite the server log while the server runs | Not noticed | Not noticed | Limitation: the attempt raised no alarm. Windows refused it because the file was in use, so the log was not changed |
| i | Only reads data | **Not noticed** | **Not noticed** | Limitation. The command is in the log, but no rule looks for it |
| j | Connects with the statement log off and only reads data | **Not noticed** | **Not noticed** | Limitation. The command is not in the log at all |

**Case d is the important one.** The change was giving `ppg_app` the right to ignore Organization separation. In d, h, i and j the only trace outside the command text was an ordinary superuser login line in the log.

"0 ms" means the alarm was already there when the action finished. Exact times are in `detections.csv`.

## 6. Comparison with the first experiment

| Test | First experiment | Second experiment | Together |
|---|---|---|---|
| 1, 2, 3, 5a, 5b | Both mitigations noticed 20 of 20 each | Not repeated | Pass |
| 4. Hidden in a code block | Mitigation 2: 20 of 20. Mitigation 3: 0 of 20 | Not repeated | Pass for mitigation 2 only |
| 6. Rolled back | Both noticed 20 of 20 | Not repeated | Pass |
| 7a, 7b. Normal use and clean-up | No false alarm | Not repeated | Pass |
| **7c. Creating a test database** | **False alarm from both, 2 of 2** | Not repeated | **FAIL, unchanged** |
| 8a. Normal restart | Counters kept, no alarm | Not repeated | Pass |
| 8b. Forced crash | Method failure, no result | Mitigation 2 alarm; mitigation 3 none | Pass for mitigation 2 only |
| 9. `ppg_app` | Not run | 19 of 19 refused | Pass |
| 10. Damaged log | Not run | 6 of 7 | **FAIL for one case** |
| 11. Superuser | Not run | Neither noticed in d, h, i and j | **Limitation, OPEN** |
| Counters late when a connection stays open | About 10 seconds, 30 of 30 | Not measured again: connections were closed at once | Unchanged |
| End of the run | A helper process survived; "left stopped" was wrong | Stopped, and verified in two independent ways | |

The first experiment's files are unchanged; they still match their fingerprint list.

## 7. Processes: evidence that nothing remains

- Before the start: no PostgreSQL process on the PC.
- After the crash: three looks in a row found none of the 12 processes, and no survivor had to be ended.
- At the end: a normal stop, then three looks a second or more apart found 0 processes and 0 listeners. There is no process file, the log file is free, and the installation's own control file says "shut down".
- A separate check from outside the script at 11:49:20 found no PostgreSQL, launcher, script or lock process, and nothing on ports 55432 and 55433.

Every process, with its number, parent, start time and command, is in `process-inventory.txt`.

## 8. Throwaway installation: inventory

Read from inside the running server at 11:48:48, just before the final stop.

| Item | Value |
|---|---|
| Folder | `C:\Users\HP\PPG_TierC\ppg_tierc_27a268bd84acc0e17d56521bc9acbfeb` |
| State | Verified stopped, not removed |
| Files | 1,336 files, 69,275,086 bytes: `data` 1,326; `log-copies` 6; `log` 2; `run.token` 1; `secrets` 1. Each is in `inventory-files.csv` with its SHA-256, except that the password file has no fingerprint |
| Databases | `ppg` (8,854 kB) and PostgreSQL's own `postgres`, `template0`, `template1`. No test database |
| Accounts | `postgres` and the eight PPG accounts. Only `postgres` has a password; `ppg_app`'s temporary one was removed |
| Structure | Migrations 0001 to 0005; all 127 setup checks passed at the start and again at the end |
| Data | No users, Organizations, FCPs or audit events. The read-only cases therefore read an empty table |
| Settings, memberships, triggers | Listed in `inventory.json` |

The first installation, `ppg_tierc_a731784d3dd1fef287261cbf3cf1cf93`, was not used or changed and is also still there.

## 9. Untouched

52 items compared before and after, with no difference: the development installation (not running), PPG's source code, migrations, protected documents, Revision 5 issue 2 and all other review records, the first experiment, the first installation, the Git commit, and the Windows permissions of `PPG_Dev`, `PPG_TierC` and `PPG_Dev_Evidence`.

**One thing about permissions:** PPG's existing setup tool makes the new installation's own password folder private to this Windows account. That is its normal safeguard, on a folder it had just created. No existing folder's permissions were changed.

## 10. Not shown

- A second crash after the first (section 2).
- A code block that runs for a long time, or a setting changed and followed by a full restart.
- Overwriting or deleting the log while the server is stopped, or by PPG's own Windows account.
- The superuser and log cases were run once each, so they show what can happen, not how often.

## 11. Evidence

| File | What it holds |
|---|---|
| `experiment2.mjs` | The script as run, SHA-256 `E39B8BF899EBCE7E09B502DED5936B68EEA8BB8E31819A3A500B26AE8E6E3C49` |
| `run-output.txt`, `command-output.txt` | Every result line and every setup, start and stop command, with times |
| `detections.csv` | Exact detection times for tests 9 and 11 |
| `process-inventory.txt` | Processes at each stage |
| `inventory.json`, `inventory-files.csv` | The installation's contents |
| `evidence/` | The server log with passwords removed, and the start and stop log |

As in the first experiment, the evidence is in this folder and not in `PPG_Dev_Evidence`, because PPG's safeguard refuses that folder while a second Windows group can read it.