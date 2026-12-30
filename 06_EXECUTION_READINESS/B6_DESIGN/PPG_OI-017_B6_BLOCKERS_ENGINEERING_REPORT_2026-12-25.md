# PPG: B6 blockers BL-01 to BL-32, engineering report

| | |
|---|---|
| **Date** | 25 December 2026 |
| **Written by** | Claude, PPG's implementation agent. Nobody independent has checked it |
| **Asked for by** | The Product Owner, "PPG — Comprehensive Resolution of All 32 B6 Blockers" |
| **State** | Working report. It approves nothing and changes no decision |
| **B6** | **BLOCKED.** Not started, not authorized, not accepted |

**How to read the claims in this report**

| Word | Meaning |
|---|---|
| **TESTED** | I ran it today and the output is kept beside this report |
| **SOURCE** | Read in PPG's files or in PostgreSQL's documentation |
| **REPORTED** | From an earlier session of mine; not repeated today and not independently checked |
| **INFERENCE** | My own conclusion |
| **UNKNOWN** | Nobody has shown it |

"Throwaway installation" means a new PostgreSQL 18.7 server made for one test run, with made-up data, in its own folder. **PPG's development installation was not started, changed or tested today.**

---

## 1. Executive summary

**No blocker is RESOLVED yet. Five are built and passed their tests on a throwaway installation. Eleven are still open problems. Sixteen wait for a decision, a permission or an earlier step.**

| Status | Count | Items |
|---|---|---|
| RESOLVED | 0 | None |
| IMPLEMENTED, NOT VERIFIED | 5 | BL-02, BL-03, BL-05, BL-06, BL-18 |
| OPEN | 11 | BL-04, BL-13, BL-14, BL-15, BL-16, BL-17, BL-20, BL-21, BL-28, BL-31, BL-32 |
| BLOCKED | 16 | BL-01, BL-07 to BL-12, BL-19, BL-22 to BL-27, BL-29, BL-30 |

**What was built.** One program, "the watcher", answers BL-01 to BL-06 together. It runs beside PPG with its own very limited account. It compares the whole database server with a state you approved. Anything different is reported and stays reported until you approve a new state.

**What the tests showed (section 7):**
- It found every unexpected database, every one of the unauthorized rights tried, and a change to each of the 24 hidden settings.
- It stayed quiet while 109 test databases were made and dropped. One unexpected database among the 109 was still found.
- `ppg_app` received no new right.
- The cause of the test 7c false alarm is now known (BL-06).

**What it doesn't do, and nobody should assume:**
1. **It doesn't notice a refused connection attempt,** or a connection that opens and closes between two looks. So BL-04 isn't solved.
2. **It misses three kinds of change that are made and removed between two looks:** a membership, a new account, and a new setting for all accounts. It missed them 10 times out of 10. So BL-13 isn't solved.
3. **It can't protect against the person who controls this Windows account.** That person controls PPG, the database, the watcher and its records. No program on this PC can change that. It needs a second person and a second place (BL-16, BL-32).
4. **PPG doesn't use it yet.** Connecting PPG to it is B6 work, and B6 isn't authorized.

**The next step is yours: Request 1 in section 11.** It would put the watcher on the development installation.

---

## 2. Verified current state

**Repository.** Branch `feature/01-postgresql-move`, last commit `171ae50`. My changes today are uncommitted. Nothing was pushed.

**Confirmed today**

| Fact | Basis |
|---|---|
| PostgreSQL hides 24 settings from `ppg_app`. In the full list they are left out without an error; asked by name, all 24 are refused | TESTED. Until today this was known only from PostgreSQL's source code |
| `ppg_app` can read the same structure lists inside `ppg` as the watcher. Of the server-wide lists, it is refused three: stored passwords, settings files, connection rules | TESTED. This answers a question that ADR-001 §8.4 left "to be confirmed" |
| With today's correction, the existing checks notice 20 of 23 structure changes. They miss a changed function, an added extension and a changed statistics target | TESTED |
| The existing checks skipped settings made for all accounts at once | TESTED and corrected today |
| The evidence folder can be read by the Windows group `CodexSandboxUsers`, so PPG refuses to save evidence there | TESTED: it caused the only two failures of the existing database tests |
| The server confirms a save with a method that may leave it in the disk's temporary memory (`open_datasync`) | TESTED (the value) and SOURCE (what it means) |
| All 377 existing Feature 01 test cases pass on SQLite | TESTED. **This says nothing about PostgreSQL** |

**Reported earlier, not repeated today:** both experiments of 19 December, the tests of B1 to B5, and test 7c. **Test 7c keeps its original result: FAIL.**

**Unknown:** how the watcher behaves on the development installation; whether Windows reports every new start (BL-20); whether this disk keeps what it confirmed after a power cut (BL-21).

**Corrections to my own inventory of this morning**
- BL-28 said nobody had measured the time for 109 databases. It is measured now, on a throwaway installation.
- BL-21 named no control for this PC. There is a candidate, and I tested what it costs.
- BL-24 named no control before the pilot. There is a candidate, not tested.
- BL-05 needed a test on a real server. That test is done.

---

## 3. Root cause of each blocker

### 3.1 The connected problem: BL-01 to BL-06

**One root cause sits under all six.** ADR-001 §8.4 plans the check inside PPG, with PPG's own account. That account can't see everything, it looks only at `ppg`, and it stops looking when PPG stops. Widening its rights would give the application more power, which you forbade.

| | Root cause |
|---|---|
| **BL-01** | D-056 says "stop on a deviation", but doesn't say what counts or against whom it must hold |
| **BL-02** | The test tool looks only at names that begin with `ppg_test_`, and only when somebody runs it. Nothing lists the other databases |
| **BL-03** | Rights are checked for `ppg` only, by hand. The lists of rights of all other databases are never compared |
| **BL-04** | The server writes connections into its log, but nothing compares them with what is authorized. A refused attempt leaves a trace nowhere else |
| **BL-05** | PostgreSQL shows these 24 settings only to accounts with a special reading right |
| **BL-06** | **Making a test database writes one row into the server-wide list of settings: its own mark.** A counter for that whole list can't say whose row it was. So the mark looked like an attack (TESTED: one row for each database). This is the cause of the test 7c alarms |

### 3.2 The others

| | Root cause |
|---|---|
| **BL-07** | The five recovery types describe something that went wrong. At a first start nothing has |
| **BL-08** | One Windows account runs the command and can also write the approval |
| **BL-09** | The decisions were given in conversation. You haven't permitted recording them |
| **BL-10** | Codex's isolation from the rest of this PC was never shown. BL-27 shows that its Windows group does reach a PPG folder |
| **BL-11** | The design keeps open points that the requests in section 11 would settle |
| **BL-12** | B6 needs DP-2, DP-2 needs F-02's safeguards, and the safeguards are B6 work: a circle |
| **BL-13** | A check of the present state can't see a state that has already been put back |
| **BL-14** | A superuser is allowed to change everything inside the server, the safeguards included |
| **BL-15** | Reading changes nothing, so a comparison has nothing to find |
| **BL-16** | One Windows account holds PPG, the database, the logs, the clock and the evidence |
| **BL-17** | Evidence lies where the person it is about can change it, before anybody has seen it |
| **BL-18** | The checks are hand-written lists. What isn't on a list isn't seen. One line also left out settings for all accounts on purpose |
| **BL-19** | PPG's own stop and recovery don't exist yet |
| **BL-20** | Windows reports "started" in several ways, and they disagree after Fast Startup and hibernation |
| **BL-21** | The server uses a saving method that, on Windows, may leave a confirmed save in the disk's temporary memory (SOURCE: PostgreSQL 18, chapter 28.1) |
| **BL-22** | The safeguards belong to the sign-in code, which isn't written |
| **BL-23** | D-104 closed `OI-125` without saying whether a takeover is suspected. Only you can say it |
| **BL-24** | The application checks passwords itself (D-053), so it must be able to read stored hashes. The planned function leaves no trace of a reading |
| **BL-25** | Migration `0006` waits for an approved design |
| **BL-26** | The rules ask for a reviewer who isn't the operator. Only you or Codex are named, and Codex isn't authorized |
| **BL-27** | The folder's Windows rights name a second group |
| **BL-28** | The runner was planned for B7. The template is out of date |
| **BL-29** | Tests written for SQLite can't run on PostgreSQL before the application can |
| **BL-30** | The code these tests check doesn't exist |
| **BL-31** | The same as BL-16, for files. PostgreSQL's change journal would also carry every tenant's data |
| **BL-32** | There is no second computer and no second person |

---

## 4. Architecture proposed for BL-01 to BL-06

**State: PROPOSED, NOT APPROVED. Built and tested on throwaway installations only.**

```
 PostgreSQL server ──── reads only ────►  WATCHER (own process, account ppg_watch)
   all databases                             │  compares with the state you approved
   rights, settings, connections             │  every finding stays until you approve again
 Settings files, log, folders ─────────►     │
 Register of test databases ───────────►     ▼
                                      status + linked record
                                             │
                                             ▼
                              PPG serves only while the last answer is
                              recent and clean  (B6 work, NOT built)
```

**How it works**
1. **It reads everything and lists nothing by hand.** Every account, membership, right, setting, database, tablespace and connection rule, and every row of the structure lists in `postgres`, `template1` and `ppg`. A new kind of object can't be forgotten.
2. **It compares with a state you approved.** The approval is the SHA-256 of that state in a separate file, which the program never writes.
3. **It looks at content and version.** PostgreSQL gives each row a new version when it is written. So a value that was changed and put back still shows.
4. **A finding stays.** Repairing the difference doesn't clear it. Only your approval of a new state does (D-056).
5. **Silence means stop.** If the watcher ends, is locked out or loses a right, its last answer becomes too old, and PPG may not serve.

**How BL-02 and BL-06 fit together.** The test tool announces each test database in a register before it makes it, and completes the entry when it is ready. The watcher accepts a database only if name, internal number, owner, rights, mark and row version all match its entry. **No database is ignored, and a name alone never makes one acceptable.** The 109-database arrangement is unchanged.

### 4.1 Detection and response model (BL-01), proposed

| Event | Can this PC detect it? | Proposed response |
|---|---|---|
| Ordinary account gets a right, a membership or a setting it shouldn't have | **Yes,** TESTED | PPG stops |
| Unexpected, copied, renamed, replaced or deleted database; one made and dropped between two looks | **Yes,** TESTED | PPG stops |
| A change to one of the 24 settings, or any other | **Yes,** TESTED | PPG stops |
| Unauthorized connection that is open when the watcher looks | **Yes,** TESTED | PPG stops |
| Superuser connects from this PC | **Yes,** if open when it looks, TESTED | Recorded for your review; no stop |
| Changed and put back: row security, an account's own setting, a right on a database, a change-log trigger, a server setting | **Yes,** 10 of 10 each, TESTED | PPG stops |
| Added and removed: a membership, an account, a setting for all accounts | **No,** 0 of 10 each, TESTED | Needs Request 2 |
| Refused connection attempt; a very short connection | **No,** TESTED. A refused attempt stands only in the server's log | Needs Request 2 |
| Watcher locked out, robbed of a right, or its functions falsified, in the ways tried | **Yes,** TESTED | PPG stops |
| Log already seen is changed or cut; the watcher's record is changed | **Yes,** TESTED | PPG stops |
| Log line damaged or left out before the watcher saw it | **No** | Independent control |
| A superuser or administrator only reads data | **No** | Independent control |
| Computer clock changed while the watcher runs | Built, **not tested** | PPG stops |
| Whoever controls this Windows account changes PPG, the watcher, its approval and its record together | **No.** Nothing on this PC can | Independent control (Request 3) |

**What needs control outside this PC:** the last three rows marked "No", because everything that could prove them lies in the hands of the person they are about.

### 4.2 The 24 settings (BL-05)

**The same for all 24:** `ppg_app` can't read them (TESTED). The smallest safe way is the built-in right `pg_read_all_settings`, given to `ppg_watch` only. It shows settings, never data. **A change is reported by name (TESTED for each). If one can't be read, that is itself a finding, and PPG may not serve (TESTED).** Values that can hold a password are kept as a fingerprint.

**No expected value is approved today.** The last column is my proposal: PostgreSQL's own default, except for paths and local connections, which PPG's setup sets.

| Setting | What it decides | Changes count from | Proposed value |
|---|---|---|---|
| `shared_preload_libraries` | Extra program code loaded at the start | Restart | Empty |
| `session_preload_libraries` | Extra code loaded for each connection | At once | Empty |
| `output_plugin_libraries` | Which code may turn the change journal into readable changes | At once | `pgoutput, test_decoding` |
| `oauth_validator_libraries` | Code that checks one kind of sign-in | At once | Empty |
| `jit_provider` | Code that speeds up queries | Restart | `llvmjit` |
| `dynamic_library_path` | Where the server looks for code | At once | `$libdir` |
| `extension_control_path` | Where it looks for extensions | At once | `$system` |
| `config_file` | Which settings file counts | Restart | The file in the data folder |
| `hba_file` | Which file holds the connection rules | Restart | The file in the data folder |
| `ident_file` | Which file maps Windows names to accounts | Restart | The file in the data folder |
| `data_directory` | Where the data lies | Restart | The installation's own folder |
| `external_pid_file` | An extra file with the server's process number | Restart | Empty |
| `log_directory` | Where the server's own log collector writes | At once | `log` |
| `log_filename` | The name of that log file | At once | PostgreSQL's default |
| `unix_socket_directories` | A second way to connect on this PC | Restart | Empty |
| `ssl_ciphers` | Which older encryption methods are allowed | At once | `HIGH:MEDIUM:+3DES:!aNULL` |
| `ssl_tls13_ciphers` | Which newer methods are allowed | At once | Empty (default) |
| `ssl_groups` | How keys are agreed | At once | `X25519:prime256v1` |
| `ssl_dh_params_file` | A file for key agreement | At once | Empty |
| `ssl_min_protocol_version` | The oldest encryption version | At once | `TLSv1.2` |
| `ssl_max_protocol_version` | The newest version | At once | Empty (no limit) |
| `ssl_passphrase_command` | A command the server runs to get a key password | At once | Empty |
| `krb_server_keyfile` | A key file for one kind of sign-in | At once | Empty |
| `primary_conninfo` | Which server a copy follows | At once | Empty |

Today encryption (`ssl`) and the log collector are off in PPG's setup, so the eight `ssl` and key settings and the two log settings have no effect yet. They are watched all the same.

---

## 5. Files changed

**All uncommitted. No authoritative document, ADR, migration, approved design or evidence was changed.**

| File | Change | Purpose |
|---|---|---|
| `app/scripts/pg-watch.ts` | New | The watcher. It refuses every installation that isn't a throwaway one |
| `app/db/install/watch_role.sql` | New | The account `ppg_watch`. It refuses the development installation |
| `app/scripts/pg-watch-test.ts` | New | The live tests, on a new throwaway installation |
| `app/test/pg-watch.test.ts` | New | Nine tests of the decisions, without a database |
| `app/scripts/pg-lifecycle.ts` | Changed | The register: a test database is announced before it is made or dropped. Two shared pieces moved here from `pg-cluster.ts`. One new test change (settings for all accounts) |
| `app/scripts/pg-test-db.ts` | Changed | Uses the register. **Only its syntax was checked,** because it works on the development installation |
| `app/scripts/pg-cluster.ts` | Changed | Uses the shared pieces. Tested again |
| `app/db/install/checks.sql` | One line | The existing check now also sees settings made for all accounts. **It became stricter** |

This report and its test outputs are new files in the same folder.

---

## 6. Database and privilege implications

**`ppg_app`: no change** (TESTED: no new attribute, membership or function).

**The proposed account `ppg_watch`:**

| Right | Why it is needed | What it doesn't give |
|---|---|---|
| Sign in from this PC to `ppg`, `postgres` and `template1`; at most 6 connections | To read the structure lists | No table of PPG, no writing |
| `pg_read_all_settings` | The 24 hidden settings | No data |
| Read two columns of the account list: name and row version | To notice that an account or password was written again | Never the password hash |
| One function that lists who is connected | Unauthorized connections | No statement text. The built-in alternative would have shown everybody's statements, so I didn't use it |

**Refused to it (TESTED):** tables, sessions, users, the audit trail, any writing, password hashes, making accounts or tables, changing settings, becoming another account, reading files, ending connections.

**If you approve it, these approved texts would need an addendum:** ADR-001 §3.1 (accounts), §3.2a and §3.2c (who may connect; two more connection rules), §8.4 (the check runs as `ppg_app`). The checks `T1.no_other_roles`, `T3a.pg_hba` and the rule count in `pg-dev.ts` would change with it.

**One more finding, not changed:** in `postgres` and `template1`, PostgreSQL's default lets every account connect. Today only the connection rules stop PPG's accounts there. The watcher reports a change to either. You may later want to remove that default right too.

---

## 7. Tests run today, with exact results

All with made-up data. The outputs are in this folder.

| Test | Result | Output |
|---|---|---|
| Feature 01's existing suite plus 9 new cases, on SQLite | **386 of 386 passed,** 0 failed, 0 skipped | `EXISTING_SUITE.txt` (totals only, see section 10, point 11) |
| Existing database tests (`pg-cluster.ts`), two throwaway installations | **101 passed, 2 failed,** 10 recorded. Both failures are the evidence folder (BL-27) | `EXISTING_DATABASE_TESTS.txt` |
| Watcher, run 1 | **Stopped, 1 failure.** My own wrong value for one setting | `WATCHER_RUN_1.txt` |
| Watcher, run 2 | **Stopped, 1 failure.** The test hadn't put a right back correctly | `WATCHER_RUN_2.txt` |
| Watcher, run 3, 5 databases | **77 passed, 4 failed,** 12 recorded. **Real faults in my watcher: false alarms while a test database was half made or half dropped** | `WATCHER_RUN_3.txt` |
| Watcher, run 4, 109 databases, after the corrections | **83 passed, 0 failed,** 13 recorded | `WATCHER_RUN_4.txt` |
| **Watcher, run 5, 109 databases, on the final code** | **83 passed, 0 failed,** 13 recorded | `WATCHER_RUN_5.txt` |
| Disk saving method (BL-21) | **4 of 4 passed:** the server accepts the safer method after a reload | `DISK_SAVING_METHOD.txt` |
| PPG's quality gate (syntax of 56 files, 11 modules, all 386 tests again) | **Passed** | Totals in `EXISTING_SUITE.txt` |

"Recorded" is never a pass. It is a measurement or a known limit.

**The false alarms of run 3 were not silenced.** I corrected the cause: a drop is now announced like a creation, and one surprising look must be confirmed by a second one 0.3 seconds later. A database that nobody registered is reported at once, without that second chance. The expected results of those tests stayed the same.

**Your seven conditions for BL-06**

| # | Condition | Result |
|---|---|---|
| 1 | Approved test database: no false alarm | Passed: 109 made and dropped, no finding |
| 2 | Unexpected database detected | Passed: also with a test-style name, as a copy of `ppg`, renamed, and made and dropped between two looks |
| 3 | Genuine unauthorized permission change detected | Passed: all 16 kinds tried |
| 4 | Real change while a test database is made | Passed: 4 of 4 kinds |
| 5 | Not dependent on names alone | Passed: a perfect name without an entry is reported; so is another database under a registered name |
| 6 | Reliable while databases come and go | Passed: looks without rest during creations and drops |
| 7 | No excessive rights for the application | Passed: `ppg_app` unchanged |

**Performance (TESTED on this PC, throwaway installation):** 
- **One look:** 0.4 to 0.6 seconds on a quiet server; 2.6 to 3.6 seconds, at worst 11.8, while databases are being made.
- **109 databases:** 93 to 200 seconds to make, about 30 seconds to drop, about 930 MB.
- **If all 109 exist at once, the server then needs 3 to 5 minutes to write them to disk, and the first drop waits for that** (164 and 274 seconds measured). The runner should therefore drop each database before it makes the next one. Your arrangement of 109 stays the same.

---

## 8. Tests not run, and why

| Test | Why not |
|---|---|
| Anything on the development installation | It would change its accounts and rules. Needs your approval (Request 1) |
| T22.1 to T22.32, PPG's own stop and recovery | PPG's stop doesn't exist; B6 isn't authorized |
| T14, T16, T17.1 to T17.4, T35, T18, T19b, T20, T26 | The code they check doesn't exist |
| T23.1 to T23.4 and the 347 cases on PostgreSQL | The application doesn't run on PostgreSQL yet (B7) |
| T22.6, real restarts of Windows | Needs you at the PC, at a time you choose |
| A power cut | Could damage other data on this PC |
| The clock check of the watcher; its behaviour after hibernation | I didn't change this PC's clock or put it to sleep |
| Codex or any other outside review | Not authorized |
| A copy of the watcher's record held by somebody else | Needs a second person or place |

**None of these counts as passed.**

---

## 9. Every blocker: what was done, the evidence, what is left

### BL-01 to BL-06

**BL-01, scope of D-056. BLOCKED: your decision.** The model is in 4.1. The rule "old or missing answer means stop" is built as a function and passed. Request 1 contains the exact scope text.

**BL-02, unexpected databases. IMPLEMENTED, NOT VERIFIED.** Evidence: the ten `BL02` tests and `BL06.one_unexpected_among_109`. Extra effect: while the watcher is connected, PostgreSQL refuses to copy `ppg` at all. Limits: the inside of registered test databases, `template0` and the test template isn't read; and while the watcher is off, a database made and dropped leaves no trace for it. That is why silence must stop PPG.

**BL-03, permissions. IMPLEMENTED, NOT VERIFIED.** Evidence: the sixteen `BL03` tests, on `ppg`, `postgres`, `template1` and test databases. Nothing needs more rights than section 6 lists.

**BL-04, connections. OPEN.**

| Asked | State |
|---|---|
| Who, from where, which kind | Account, database, address, kind, start time and process. **How somebody proved who they are isn't shown to the watcher;** the server's log has it |
| Unauthorized connection while open | Detected (TESTED), replication included |
| Remote connections | The server listens on this PC only. Any other address is a finding. **Not tested from another computer** |
| Order and evidence | Each line of the record holds the fingerprint of the line before (TESTED) |
| Logging switched off by a superuser | The setting's change is reported (TESTED). A superuser's own hidden session is not |
| **Refused attempts, very short connections** | **Not detected** (TESTED). Request 2 |
| Keeping and reviewing | No period and no reviewer is decided (Request 6 d) |

**BL-05, hidden settings. IMPLEMENTED, NOT VERIFIED.** Evidence: the seven `BL05` tests, all 24 settings, before and after a restart. The approved values are missing (Request 1).

**BL-06, false alarm, DP-10 and test 7c. IMPLEMENTED, NOT VERIFIED.** The seven conditions passed (section 7). **Formal state unchanged: DP-10 is PROPOSED, NOT APPROVED, and test 7c is FAIL.** The new tests check a different mechanism. They don't turn that old result into a pass. DP-10 isn't needed with this solution, because no database is ignored.

### BL-07 to BL-12

**BL-07, first start. BLOCKED: Request 6 a.** Proposed flow: `approve-state` accepts the word `first` only if there is no service record, no session, and an approval record that says PPG never served there. It deletes nothing. Any session means "not a first start". The test is written with the command, in B6.

**BL-08, approval on one PC. BLOCKED: Request 6 b.** A file can't show who wrote it. A passphrase that only you know, typed by you, separates you from me as the operator. It doesn't stop someone who controls the Windows account.

**BL-09, the twenty decisions. BLOCKED: Request 5.** Annex A holds the exact proposed entries with your words. Your answer of 24 December was "not yet", so nothing was recorded.

**BL-10, Codex check. BLOCKED.** Not run. Before anybody asks you to authorize it, this must exist:
1. A machine or virtual machine that holds only the review package. The earlier plan needs more memory in this PC.
2. A test, before the review, that shows a file outside the package can't be read. A read-only mode or an instruction isn't enough.
3. A file list with SHA-256, and copies without the real FCP code, child codes and partner names.
4. A settled design (BL-01 to BL-08), then your authorization for that one run.

**BL-11, design approval. BLOCKED.** Needs a new issue of the sign-in design with your answers, and the ADR-001 addendum of section 6. I didn't write either, because both depend on Request 1.

**BL-12, permission and order. BLOCKED.** The circle opens if building may begin while R1 to R4 stay open and unaccepted (Request 3, choice A). Order: Requests 1, 4, 5 and 6; design and addendum; Codex; design approval; your permission for B6; `0006`, `ppg_login` and the safeguards; PPG's stop and T22; the other new tests; B7; independent control; acceptance.

### BL-13 to BL-17: the open risks

| | What this PC can do by itself | What is left | Status |
|---|---|---|---|
| **BL-13 (R1)** made and put back | Six of nine kinds caught, 10 of 10 each. Changes to the structure of `ppg` also use up a number in the change log (PO-R4-10) | Membership, account and all-accounts setting: **missed 10 of 10** | **OPEN** |
| **BL-14 (R2)** superuser | Four attacks on the watcher caught (TESTED) | A superuser who knows the watcher can find another way. A superuser session isn't a proof of misuse | **OPEN** |
| **BL-15 (R3)** reading only | Shows that a superuser was connected, not what was read | Reading itself | **OPEN** |
| **BL-16 (R4)** administrator | A change made without knowing the watcher shows | Whoever changes program, approval and record together isn't noticed | **OPEN** |
| **BL-17** log and evidence | Later changes to log and record caught (TESTED) | Lines damaged before the first look; a whole record written anew | **OPEN** |

**A small step that helps BL-16 and BL-17 without buying anything:** you write down the record's last fingerprint, on paper or on your phone. If someone writes the record anew, the fingerprint no longer fits. It helps only if you do it regularly. It isn't independent control.

### BL-18 to BL-21

**BL-18, coverage. IMPLEMENTED, NOT VERIFIED.** The watcher noticed all 23 structure changes, the three formerly missed included, and also a changed password. The existing checks now catch 20 of 23 instead of skipping the all-accounts setting.

**BL-19, crash and recovery. BLOCKED: B6.** TESTED today, for the watcher only: a normal stop and start, and three forced crashes in a row. A change that was put back just before a crash was still found after it, twice of two. **PPG's own stop isn't built, so no T22 test has run.**

**BL-20, Windows start. OPEN.** Windows writes an event for each kind of start (Kernel-Boot, number 27). In this PC's log since 15 November: 16 full starts, 5 by Fast Startup, 39 returns from hibernation. The ordinary "Windows started" entries appear only at full starts. So this event is the best candidate. Two cautions: Microsoft doesn't document the numbers; [a user forum explains them](https://www.elevenforum.com/t/check-if-last-boot-was-from-fast-startup-hibernate-restart-or-shutdown-in-windows-11.45563/post-723157), and [one report](https://learn.microsoft.com/en-us/answers/questions/635753/(-microsoft-windows-kernel-boot)-event-id-27-disap) says the event can be missing after Fast Startup. **It isn't tested with PPG, so nobody may call it reliable** (PO-R4-18).

**BL-21, a saved logout lost by the disk. OPEN, with a tested candidate.** PPG's server uses the default `open_datasync`. [PostgreSQL's documentation](https://www.postgresql.org/docs/18/wal-reliability.html) names `fdatasync` and `fsync` as the methods on Windows that "prevent write caching". TESTED: the server accepts `fdatasync` after a reload, and one save then takes 2.7 to 2.9 milliseconds instead of 0.5 to 1.0. The difference suggests that today's method doesn't wait for the disk itself (INFERENCE). The change is one setting. It lowers the risk; it doesn't prove that this disk obeys. The same page warns that many SSDs don't by default.

### BL-22 to BL-27

**BL-22, F-02's safeguards. BLOCKED: B6.** None of the five exists. They are built with the first sign-in code. Until T17.2 and T17.4 pass, your acceptance has no effect.

**BL-23, meaning of D-104. BLOCKED: only you (Request 6 c).** I don't conclude that a takeover happened, nor that none did.

**BL-24, reading of password hashes. BLOCKED: Request 6 f.** Proposal for `0006`: the function that hands out a hash first takes a number from a PostgreSQL counter. [Such a number is never given back](https://www.postgresql.org/docs/18/functions-sequence.html), even if the caller undoes everything else. If more numbers are used than sign-ins are recorded, somebody read hashes. It shows how many, not who. **Not built, not tested.**

**BL-25, migration `0006` and `ppg_login`. BLOCKED.** Neither exists, and I wrote neither. Required, in this order: the approved design; the full SQL; a forced error at each step on a throwaway installation, with the same fingerprint before and after; all rights compared with the design; a separate review; your approval of the SHA-256. After saving, the way back is a new migration, or a new installation from the approved files.

**BL-26, log reviewer. BLOCKED: Request 6 d.** I found no review on record for the five windows of `0001` to `0005`. No later review can be dated back. The honest record is: "no independent review took place".

**BL-27, evidence folder. BLOCKED: Request 4.** Cause and effect are TESTED. The exact command is in Request 4.

### BL-28 to BL-32

**BL-28, 109 databases. OPEN.** Done and TESTED: a fresh template with the five migrations, 109 copies, the register, time and size. Missing: the runner that gives each test group its database and refuses reuse (T23.1 to T23.3). It has nothing to run before the tests are moved. The development installation's own template is still out of date.

**BL-29, moving the tests. BLOCKED: B7.** 347 of 377 cases must pass on PostgreSQL; 30 check SQLite itself. **None has run there.** The four `seed-dev` cases need the seed moved in B7 (Request 6 g).

**BL-30, missing tests. BLOCKED: B6.** Not one has run: T14.L1 to L16, T16.1 to T16.3, T17.1, T17.3, T35.1 to T35.4, T18, T19b, T20, T26 (a) to (e).

**BL-31, independence of evidence, change journal. OPEN; doesn't block B6 by itself.** The journal carries every tenant's data and password hashes, so sending it elsewhere conflicts with D-083. The watcher doesn't need it. I recommend not using the journal unless the independent control you choose requires it.

**BL-32, outside watcher and stop switch. OPEN; doesn't block B6 by itself.** The watcher here is **not** that control: it runs on the same PC. The pilot needs H1 to H4. If you choose independent control as the way to close R2 to R4, BL-32 becomes part of B6's acceptance.

---

## 10. Remaining risks and limitations

1. **Nothing protects PPG today.** The watcher isn't installed, and PPG doesn't ask it.
2. **The watcher resembles mitigation 2 in purpose.** It uses neither PostgreSQL's change counters nor the reload time, but it also looks for "this was written again". You rejected mitigation 2, so you should approve this knowingly or not at all.
3. **It also reads the server's log file,** but only to see that the part already seen is unchanged. It looks for no command there. That is not mitigation 3, but it is close enough that you should know.
4. **The delay.** With a look every 5 seconds, a finding comes after about 5 to 17 seconds under heavy load. In that time PPG would still serve.
5. **More stops.** Every approved change (a migration, a new password, a new template, a setting) needs a new approved state. That is intended, and it costs you time.
6. **The first approved state decides everything.** If something is already wrong when you approve it, the watcher treats it as right.
7. **All tests are my own.** I wrote the program and the tests. That isn't an independent check.
8. **On 19 December you wrote "Do not run a third experiment".** I read today's assignment ("run appropriate local tests") as permission to test the new solution. I didn't test mitigations 2 or 3.
9. **Test folders remain** under `C:\Users\HP\PPG_TierC`: eight from today, five `ppg_watch_…` (one for each run), two `ppg_tierc_…` and one `ppg_disk_…`. All servers in them are stopped. I deleted nothing.
10. **TypeScript types aren't checked** by PPG's quality check. That was so before.
11. **The full output of the existing suite isn't kept here.** One existing test uses a code that belongs to a real centre, and the output could repeat it. Only the totals are saved.

---

## 11. Decisions required from you

**Six requests. Only Request 1 is needed next.** A yes to one never counts as a yes to another. None of them starts or accepts B6.

### Request 1: put the watcher on the development installation

1. **Exact decision.** "In development, D-056 covers the whole PostgreSQL server: databases, accounts, rights, settings, connection rules and connections. A change counts even if it was put back, where the watcher can see it. PPG stops on every finding and whenever the watcher's last answer is older than 30 seconds. A superuser connection from this PC is recorded, not a stop. I approve the account `ppg_watch` with exactly the rights in section 6, its installation on the development installation by the steps below, and the 24 values in 4.2."
2. **Why.** BL-01, BL-02, BL-03, BL-05, BL-06 and BL-18 can't be verified anywhere else.
3. **Choices.** (A) Approve. (B) Approve the scope only, and use the watcher later. (C) Give `ppg_app` the reading right instead. (D) Keep checks by hand.
4. **Security.** A adds one account that can read structure and settings, but no data. C widens the application's own account. D leaves the gaps open.
5. **Cost.** No purchase. About half a second of reading every 5 seconds. A new approval from you after every approved change.
6. **Recommendation: A.** It is the only choice that closes these gaps without giving the application more rights.
7. **Tests.** The same tests on the development installation, as far as they don't damage it; the rest stays on a throwaway one. Then `verify` with its new lists.

**The exact operation, if you say yes**

| Step | What | Risk |
|---|---|---|
| 1 | Start the development installation; save `verify`, the fingerprint and `pg_hba.conf` | None known |
| 2 | Permit the development installation in `watch_role.sql`, show you the final file with its SHA-256, run it | A new account exists |
| 3 | Give it a random password, kept beside the others and never shown | One more secret on this PC |
| 4 | Add two connection rules for `ppg_watch`, this PC only; reload | A wrong rule could lock accounts out |
| 5 | Update the lists of `verify`; write the ADR-001 addendum for your approval | Documents wait for you |
| 6 | Write the first state and show it to you. It counts only after you approve its SHA-256 | See section 10, point 6 |

**Way back (TESTED on a throwaway installation):** remove the function, the schema, the rights, the account and the two rules, then reload. Every original check passed again.

### Request 2: the traces only the log or a counter holds

1. **Exact decision.** "Claude may build and test, on throwaway installations only, an automatic reader for connection lines in the server's log, and change counters for the account and membership lists only."
2. **Why.** Refused attempts, very short connections and three kinds of undone change are not seen otherwise. BL-04 blocks B6's start.
3. **Choices.** (A) Permit the test. (B) A named person reads the log by hand. (C) Neither; the gaps stay open and keep blocking.
4. **Security.** A narrows both rejected mitigations to where they worked, but a superuser can still get round them. B finds things late. **C accepts nothing.**
5. **Cost.** A: my work only. B: a person's time every week.
6. **Recommendation: A.** This is a narrow form of mitigations 2 and 3, which you rejected. A yes would permit a test, not their use.
7. **Tests.** Refused attempt, short connection and the three kinds, 10 of 10 each; no alarm with 109 databases; a damaged log line means "not trusted".

### Request 3: how R1 to R4 are handled, and the order (DP-2)

1. **Exact decision.** "B6 may be built while R1 to R4 are open. They stay open and unaccepted, and B6 isn't accepted before a control I approve is tested or I expressly decide otherwise."
2. **Why.** It opens the circle in BL-12. It isn't permission to start B6.
3. **Choices.** (A) Build first, accept later. (B) First a second computer and a second person, then build. (C) The limited exception P2.
4. **Security.** A changes no risk, as long as only made-up data is used. B gives the strongest protection. **C would accept risks that nothing here removes.**
5. **Cost.** A: none now; the independent control is still needed later. B: a second device or rented server, and a person you trust; I have no price. C: none, but the risk is yours.
6. **Recommendation: A,** together with noting the record's last fingerprint outside this PC.
7. **Tests.** For B6: T22. For R2 to R4: a change by this PC's administrator that somebody else notices.

### Request 4: the evidence folder

1. **Exact decision.** "Remove the reading right of `CodexSandboxUsers` on `C:\Users\HP\PPG_Dev_Evidence`."
2. **Why.** PPG refuses to save evidence there, so test databases can't be removed properly.
3. **Choices.** (A) Remove it. (B) A new folder with correct rights. (C) Leave it.
4. **Security.** A and B end that group's access. C leaves evidence readable and the tests failing.
5. **Cost.** None. Codex loses access to that folder.
6. **Recommendation: A.**
7. **Tests.** Read the rights again; the two failed evidence tests must pass.

The operation, and the way back:

```powershell
icacls "$HOME\PPG_Dev_Evidence" /remove:g "JAH\CodexSandboxUsers"
```

```powershell
icacls "$HOME\PPG_Dev_Evidence" /grant "JAH\CodexSandboxUsers:(OI)(CI)(RX)"
```

### Request 5: record your twenty decisions

1. **Exact decision.** "Record the twenty entries of Annex A in `DECISION_LOG.md`, as D-105 to D-124."
2. **Why.** B6 would otherwise be built on words that stand only in drafts.
3. **Choices.** (A) All. (B) All with your corrections. (C) Not yet.
4. **Security.** Recording changes no right and accepts nothing new.
5. **Cost.** Your reading time.
6. **Recommendation: A or B, after you have read Annex A.**
7. **Test.** Each entry compared word for word with the saved source.

### Request 6: short rulings

| | Exact question | Why | Choices | Security and cost | My recommendation | Proof |
|---|---|---|---|---|---|---|
| **a** (BL-07) | May `approve-state` accept `first`, which deletes nothing? | PPG could never start | Yes / treat it as type D | A wrong `first` is refused if a session exists. No cost | **Yes** | New test: refused with a session or a record |
| **b** (BL-08) | How is your approval checked in development? | A file doesn't show who wrote it | File only / file and your passphrase / a second device | The passphrase separates you from the operator, not from the PC's administrator. A device costs money | **File and passphrase** | T22.15, T22.18, T22.30, and a refusal without it |
| **c** (BL-23) | Does D-104 mean "a takeover is suspected"? | A yes makes your F-02 acceptance invalid | Yes / no / leave open | Yes: a new acceptance is needed. No: your reason goes on record. Open: nobody may rely on F-02 | **None.** It is your judgement about risk, and the evidence settles neither | Your recorded words |
| **d** (BL-26, BL-04) | Who runs, who reviews, how long are logs kept? | Each window needs a second pair of eyes | I run and you review / a second person / leave open | You as reviewer cost time. An outside person is stronger | **I run, you review,** in development. Record that the first five windows had no independent review | A dated line for each window |
| **e** (BL-21) | May the server use `fdatasync`? | A confirmed logout could be lost in a power cut | Yes / no / also switch off the disk's cache in Windows | Saves take longer (section 7) | **Yes** | The setting read back; a power-cut test on the pilot host |
| **f** (BL-24) | Must `0006` count every reading of a hash, and does this block B6? | Reading leaves no trace today | Yes, count it / leave it for the pilot | It shows the number, not the person. Little work | **Yes, count it in `0006`** | A reading that is undone still raises the number |
| **g** (BL-29) | May the seed move in B7 instead of B8? | Four required cases can't pass otherwise | Yes / no, B6 waits for B8 | None. A small change to the build plan | **Yes** | The four cases pass on PostgreSQL |
| **h** (BL-20) | When may we restart Windows for T22.6? | Only real starts prove the detection | A day you choose, after PPG's stop is built | About an hour of your time | **Decide later, within B6** | T22.6 (a) to (f) |

**Not asked now, because they depend on the above:** the Codex run (BL-10), approval of the design (BL-11), permission to start B6 (BL-12).

---

## 12. Updated blocker matrix

"Done today" means on a throwaway installation, or in the code only.

| | Blocker | Status | Done today | Closes when |
|---|---|---|---|---|
| BL-01 | Scope of D-056 | **BLOCKED** | Model proposed | Request 1 answered |
| BL-02 | Unexpected databases | **IMPLEMENTED, NOT VERIFIED** | Built, tests passed | Request 1; passes on the development installation |
| BL-03 | Unauthorized permissions | **IMPLEMENTED, NOT VERIFIED** | Built, tests passed | As BL-02 |
| BL-04 | Unauthorized connections | **OPEN** | Open ones detected; refused and very short ones not | Request 2, then tests; a reviewer |
| BL-05 | 24 hidden settings | **IMPLEMENTED, NOT VERIFIED** | Built, tests passed for all 24 | As BL-02, with approved values |
| BL-06 | False alarm, DP-10, test 7c | **IMPLEMENTED, NOT VERIFIED** | Cause found; seven conditions passed | As BL-02 |
| BL-07 | First start | **BLOCKED** | Flow proposed | Request 6 a, then its test |
| BL-08 | Approval on one PC | **BLOCKED** | Options compared | Request 6 b, then T22.15, T22.18, T22.30 |
| BL-09 | Twenty decisions | **BLOCKED** | Entries drafted | Request 5 |
| BL-10 | Codex check | **BLOCKED** | Requirements listed | Isolation shown; your authorization; a verdict |
| BL-11 | Design approval | **BLOCKED** | Addendum points listed | New issue and addendum approved |
| BL-12 | Start permission, order | **BLOCKED** | Order proposed | Request 3; your permission |
| BL-13 | R1, put back | **OPEN** | 6 of 9 kinds caught | Request 2, then all nine |
| BL-14 | R2, superuser | **OPEN** | 4 attacks caught | Independent control, or your decision |
| BL-15 | R3, reading | **OPEN** | Superuser connections recorded | As BL-14 |
| BL-16 | R4, administrator | **OPEN** | Limits shown | A second person and place, or your decision |
| BL-17 | Log integrity | **OPEN** | Later changes caught | As BL-14, plus Request 2 |
| BL-18 | Coverage of the check | **IMPLEMENTED, NOT VERIFIED** | 23 of 23 by the watcher; one old gap corrected | As BL-02, then T22.1 |
| BL-19 | Crash and recovery | **BLOCKED** | Watcher survives three crashes | B6; T22 tests |
| BL-20 | Windows start | **OPEN** | A candidate source found | T22.6 |
| BL-21 | Lost logout | **OPEN** | Cause and candidate found, cost measured | Request 6 e; pilot test |
| BL-22 | F-02 safeguards | **BLOCKED** | None | B6; T17.2, T17.4 |
| BL-23 | Meaning of D-104 | **BLOCKED** | None | Request 6 c |
| BL-24 | Reading of hashes | **BLOCKED** | Counter proposed | Request 6 f; test in B6 |
| BL-25 | `0006`, `ppg_login` | **BLOCKED** | Requirements listed | Written, reviewed, SHA-256 approved |
| BL-26 | Log reviewer | **BLOCKED** | Missing records named | Request 6 d |
| BL-27 | Evidence folder | **BLOCKED** | Cause shown, command ready | Request 4 |
| BL-28 | 109 databases | **OPEN** | Creation and cost measured | Runner built; T23.1 to T23.3 |
| BL-29 | Moving the tests | **BLOCKED** | None | B7; 347 cases pass |
| BL-30 | Missing tests | **BLOCKED** | None | B6; every one runs and passes |
| BL-31 | Evidence independence | **OPEN** | None | Chosen with Request 3 |
| BL-32 | Outside watcher, stop switch | **OPEN** | None | Pilot work, or Request 3 choice B |

---

## Closing statement

**Changed:** the eight code files of section 5, and this folder. Uncommitted.

**Unchanged:** PPG's application code (`app/src`), the development installation, the databases, the migrations, `DECISION_LOG.md`, ADR-001, Issues 2 and 3, the 109-database arrangement, and the formal state of D-073, D-089, F-02, D-056, DP-10 and test 7c. Mitigations 2 and 3, option 7, P2 and DP-2 are not approved. `oi125_step3` wasn't opened. Git Bash and Codex weren't used.

**Passed, failed, blocked:** sections 7, 8 and 12.

**Approval needed next:** Request 1.

---

## Annex A. Proposed entries for `DECISION_LOG.md` (BL-09)

**PROPOSED. Nothing here is recorded.** The words were copied by a program from Issue 3 of the sign-in design, parts A7 to A9, where they are quoted. Proposed status for each: CONFIRMED, on the day you approve recording it. None of them authorizes B6, a migration, real users or a pilot.

**Proposed D-105 (PO-R4-01)**, 19 December 2026. Bears on: D-054.

> **PO-R4-01.** To the question "do you choose A, B or C?" you answered: "Development only". That is option B of the pack, whose text is: "For development, D-054 is met by a real separate attempt and a truthful message, also if the attempt fails. Before any pilot, a record outside PPG's computer is required." I repeated it that way, and you confirmed the seven decisions as stated.

Limit or link: Development only. An outside record is needed before any pilot.

**Proposed D-106 (PO-R4-02)**, 19 December 2026. Bears on: D-054.

> A — Not covered; it gets its own rule.
>
> D-054 does not require PPG to end a session when the database has not responded and the session cannot be identified. PPG must truthfully report that logout was not confirmed and make a separate unidentified failure-recording attempt.

Limit or link: Covers this case only.

**Proposed D-107 (PO-R4-03)**, 19 December 2026. Bears on: D-054, D-055.

> A — Count them.
>
> Failures without a known person may be counted rather than written individually. PPG must write the first failure immediately, then write a summary containing the number of subsequent failures after 10 minutes and at orderly shutdown.
>
> Counting subsequent failures in this way satisfies the separate unidentified failure-recording attempt required by PO-R4-02.
>
> I accept that the exact time of each subsequent failure is not retained and that an unrecorded count may be lost if PPG crashes before writing the summary.

Limit or link: You accepted two named losses: the exact time of later failures, and an unwritten count after a crash.

**Proposed D-108 (PO-R4-04)**, 19 December 2026. Bears on: D-054, D-056, D-080.

> A, with all sessions ended after every D-056 drift stop.
>
> While the drift check has stopped PPG, D-056 takes precedence over D-054. No logout operation may run against the database during the stop. PPG must truthfully tell the user that logout was not performed and count the attempt as decided in PO-R4-03.
>
> After a D-056 stop has been investigated, recovery has been approved, and PPG is authorized to resume service, all sessions that existed before that stop must be invalidated. Users must sign in again.

Limit or link: The end of sessions was widened to every recovery by PO-R5-01 and limited to types A to E by PO-R5-03.

**Proposed D-109 (PO-R4-05)**, 19 December 2026. Bears on: D-053, finding F-02.

> A — Accept F-02 for development only, with limits.
>
> I accept F-02 for synthetic local development only, with the scope, forbidden uses, five safeguards, end date and invalidating conditions defined in SD2.8 of Revision 4.
>
> This acceptance ends when B9 is finished or on 31 March 2027, whichever comes first. If any required safeguard is absent, fails, or is bypassed, this acceptance is invalid.
>
> No real personal data or real users may be used under this acceptance. OI-021 and every gate for real users remain OPEN.

Later the same day you added: "The acceptance has no effect until the safeguards are implemented and tested."

Limit or link: No effect yet: the five safeguards don't exist. End date made exact on 19 Dec 2026: 31 March 2027, 00:00 UTC. Whether D-104 makes it invalid is open (Request 6c).

**Proposed D-110 (PO-R4-06)**, 19 December 2026. Bears on: D-098 (5).

> A — The removal isn't saved.
>
> If neither the audit event nor the separate failure record can be saved, the FCP assignment removal must not take effect.
>
> PPG must truthfully tell the administrator that the removal failed, that the person still has access, and that the administrator may safely try again.
>
> D-098(5) remains unchanged for the separate case where the audit event fails but the failure record is successfully saved.

Limit or link: D-098 (5) itself is unchanged.

**Proposed D-111 (PO-R4-07)**, 19 December 2026. Bears on: ADR-001 §8.5.4.

> A. Migration `0006` stays as one migration and includes the FCP assignment removal behavior decided in PO-R4-06.
>
> The migration must preserve the agreed atomicity and audit requirements. Its complete SQL, rollback behavior, privileges, and tests require a separate review. I must approve its exact SHA-256 before it is applied.

Limit or link: `0006` doesn't exist. Its SHA-256 needs your separate approval.

**Proposed D-112 (PO-R4-08)**, 19 December 2026. Bears on: D-053, ADR-001 §3.1.

> PO-R4-08: A. I approve the separate database account `ppg_login`, with exactly the rights defined in SD2.4.

Limit or link: Reading 4 (19 Dec 2026): it may connect to approved test databases, with no other right.

**Proposed D-113 (PO-R4-09)**, 19 December 2026. Bears on: D-103.

> PO-R4-09: A. The D-103 timeout values also apply to `ppg_login`.

Limit or link: Defaults for development, not limits.

**Proposed D-114 (PO-R4-10)**, 19 December 2026. Bears on: D-056.

> PO-R4-10: A, for synthetic local development only. PPG must stop on any new `ddl_log` number, including entries generated by PPG's own accounts. Ask me again before any pilot. The accepted denial-of-service risk must remain documented and tested.

Limit or link: Synthetic local development only. Asked again before a pilot.

**Proposed D-115 (PO-R4-11)**, 19 December 2026. Bears on: D-080.

> PO-R4-11: A, for Feature 01 development. I approve the SD6 allow-list under D-080. The session-ending operation must have correlated evidence in the PPG service record, recovery approval record and server log. The design must not claim that the database audit trail contains an event when it does not. The `sessions_exist` check must be included and tested.

Limit or link: Feature 01 development only. Widened to types B to E by PO-R5-03.

**Proposed D-116 (PO-R4-12)**, 19 December 2026. Bears on: D-091.

> PO-R4-12: B. Under D-091, each test file may count as a separate test run and must use its own fresh test database. Document the test-run definition and ensure the test runner enforces isolation. Do not weaken test assertions merely to make tests pass.

Limit or link: Its words "each test file may count as a separate test run" were replaced by PO-R5-02. The rest stands.

**Proposed D-117 (PO-R4-14)**, 19 December 2026. Bears on: Build plan B6, B7.

> PO-R4-14: A2. Keep the approved build order: existing tests move to PostgreSQL in B7. However, B6 cannot be accepted as complete until B7 has migrated and successfully run the required existing tests. No known test gap may be treated as an accepted pass.

Limit or link: Reading 3 (19 Dec 2026): all 377 cases that have a PostgreSQL equivalent; the four `seed-dev` cases are required. Reading 7: a known limit is never a PASS.

**Proposed D-118 (PO-R4-15)**, 19 December 2026. Bears on: D-056.

> PO-R4-15: A. During development, only I approve resuming PPG after a stop. The recovery process must retain evidence of that approval.

Limit or link: Development only.

**Proposed D-119 (PO-R4-17)**, 19 December 2026. Bears on: D-056.

> PO-R4-17: A. After every PPG end that was not orderly, PPG must wait for an explicit recovery approval before serving.

Limit or link: none.

**Proposed D-120 (PO-R4-18)**, 19 December 2026. Bears on: D-056.

> PO-R4-18: A. After every new Windows start that the selected mechanism reliably reports, PPG must wait for an explicit recovery approval before serving. The Windows-start detection mechanism must be tested. Do not claim reliable detection until that evidence exists.

Limit or link: Not yet met: no detection mechanism is chosen or tested (BL-20).

**Proposed D-121 (PO-R5-01)**, 19 December 2026. Bears on: D-056, D-080.

> PO-R5-01: A. All sessions must be invalidated after every recovery, including recovery following a crash, a reported Windows restart, or a missing or damaged service record. PPG must remain stopped if session invalidation cannot be confirmed.

Limit or link: Limited to types A to E by PO-R5-03.

**Proposed D-122 (PO-R4-19)**, 19 December 2026. Bears on: D-056.

> PO-R4-19: A, with a strict temporary development-only exception. I accept the limitations documented in SD7.5 for synthetic local development only, until B9 is finished or 31 March 2027, whichever comes first. This is an explicit temporary exception to the full D-056 protection for the single-PC development environment. It does not mean D-056 has been fully satisfied. It does not permit real personal data, real users, production use or a pilot. The exception must expire automatically at the stated deadline or when B9 is completed, whichever comes first. Ask me again before any extension or pilot.

Limit or link: Covers only the limits that SD7.5 names. The changed-and-put-back risk is not covered (your words of 19 Dec 2026). Ends 31 March 2027, 00:00 UTC, or with B9.

**Proposed D-123 (PO-R5-02)**, 19 December 2026. Bears on: D-091, replaces part of PO-R4-12.

> PO-R5-02: A. Confirmed.
> Under D-091, a test run is one isolated test group with its own fresh database, used once. A test file may contain multiple groups. Every place that currently receives a clean database must receive one on PostgreSQL.
> The runner must verify each group's declared starting state and prevent database reuse or unintended sharing. Do not weaken test expectations or change the tests merely to reduce the number of databases.
> The reported count of 109 databases must be supported by a complete, traceable mapping of all test files and groups. The runtime and resource cost remain unmeasured and must not be represented as established.

Limit or link: none.

**Proposed D-124 (PO-R5-03)**, 19 December 2026. Bears on: D-080, D-056.

> PO-R5-03: A. Confirmed, for Feature 01 development only.
> The SD6 operation that ends all sessions is also permitted for recovery types B, C, D and E, subject to the stated approval checks and three correlated evidence records.
> For recovery types without a recorded drift-stop event, the approval record must identify the actual recovery incident, its unique reference and the reason session invalidation is required. Do not invent or imply that a drift-stop record exists when it does not.
> The operation is permitted only for the defined recovery types A–E. It is not permitted for ordinary restarts, planned change windows, normal database outages or individual logout operations.
> If the recovery incident cannot be established, approval cannot be verified, or session invalidation cannot be confirmed, PPG must remain stopped.

Limit or link: Feature 01 development only.
