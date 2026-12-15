# `OI-017` — Local trial plan, version 1.0

**Date:** 12 December 2026 (revised twice the same day after the Product Owner's reviews)
**Status (14 December 2026): ACCEPTED as the reference for the scripts and their review (approval 1 in §10).** Approval 2, correcting the scripts, is given too. **The Codex review, the commit, the download, the installation and the run are not approved.** Nothing has been downloaded, installed or run against PostgreSQL.
**Changed on 15 December 2026, with Product Owner approval:** §6.2 now has a matched comparison, which decides T19(ii) and T19(iii), after the third Codex review (finding S3-02). §9 lists the later reviews. Approvals 2 (fixing the findings) and 3 (a fourth review) were given again the same day. Download, installation and run are still not approved.
**Earlier error:** a previous version of this header said the plan was approved. That was wrong (`DECISION_LOG.md` §2.12).
**Authority to prepare it:** `DECISION_LOG.md` §2.12 (A3). The trial itself is approved in principle only (§2.9).

"ADR" means `PPG_OI-017_ADR_rev10_DRAFT.md`. In this plan, "GB" means 1,073,741,824 bytes, as Windows counts it.

## 1. Purpose and boundaries

The trial answers two questions that cannot be answered on paper:

| Question | Test | Decision it informs |
|---|---|---|
| Can the application's database role learn about other Organizations' data from database statistics? | T19 (i), (ii), (iii) if required, (v) | ADR **D18** |
| Can a low-privilege role own the function that logs schema changes, instead of the superuser? | T25(6), which depends on T25(1) to (4) | Part of ADR **D8** |

**What a successful trial does not mean:**
- It is **not proof of tenant isolation**. The trial checks one small copy of the design. The full test list runs later (`EXECUTION_READINESS_GATES.md` §4, step G).
- It is **not final ADR approval**, and it does not select PostgreSQL or its final version (D11).
- It does not test separation between FCPs (D-062), which is not part of this trial.
- It does not permit code changes, a merge of Feature 01, or a pilot.

**Boundaries that stay fixed:**
- **Feature 01:** the trial does not read, run or change `app/` or its database. No result changes Feature 01.
- **Data:** synthetic only. No real names, prices, bids or Compassion documents.
- **Network:** this PC only (`127.0.0.1`).

## 2. What will be used

| Item | Value |
|---|---|
| Version | **PostgreSQL 18.7** for 64-bit Windows |
| File | `postgresql-18.7-4-windows-x64-binaries.zip`, 389,514,203 bytes (about 371 MB) |
| Source | `https://get.enterprisedb.com/postgresql/`. PostgreSQL's own Windows download page links to EDB for this archive |
| Published SHA-256 | `c9bf7cec5fc3943bd89a3212db22d23394b1b14fa021432395bd1cbd05e77347` (read from EDB on 12 Dec 2026) |
| Type | Zip archive. No installer, no administrator rights, no Windows service |
| Cost | None |

**Why 18.7:**
- It is the current release of version 18, dated 12 Nov 2026, and is supported until November 2030.
- Version 19 was first released on 19 Nov 2026, only three weeks ago.
- The ADR needs version 16 or later. Its source facts on the three statistics views were read from version 16. I compared the filters in version 18's source on 12 Dec 2026, and they are the same.

**Limits to know:**
- The checksum and the file come from the same company. A match proves the download is intact. It does not protect against a problem at the company itself.
- EDB lists Windows Server 2022 and 2025 as tested for version 18, not Windows 11. PostgreSQL says comparable Windows versions can generally be expected to work.
- PostgreSQL's next planned security release is 11 Feb 2027. If a newer 18.x build exists on the day, I stop and ask before using it.

## 3. Where it goes on this PC

| Item | Value |
|---|---|
| Trial folder | `C:\Users\HP\PPG_Trial\oi017\` (does not exist today). Holds the zip, the program files and the database. No password file (§3.2) |
| Evidence folder | `C:\Users\HP\PPG_Trial_Evidence\oi017\<run ID>\`, separate, so removing the trial never removes the evidence |
| Network | This PC only (`127.0.0.1`, port 55432). Not reachable from other computers |
| PostgreSQL memory settings | 128 MB shared buffers, 20 connections |
| Not touched | The repository's `app/` folder, Feature 01's data, PATH, Windows services, firewall rules, other programs |

**Checked on 12 Dec 2026:** 347 GB of disk is free, port 55432 is free, no PostgreSQL is installed, and the Microsoft C++ runtime that such Windows programs usually need is present. Both folders are outside OneDrive.

### 3.1 Memory

**How it is measured.** The number is Windows' *available physical memory*, the same as "Available" in Task Manager. It includes cache that Windows can release at once. It does not count the page file.

**Before the trial: at least 2 GB.** Three readings are taken, 10 seconds apart. **All three** must be at least 2 GB (2,147,483,648 bytes). This is checked before the download, before the instance is created, and before the server starts.

**This PC does not meet the requirement today, so the trial cannot start.** Readings on 12 December 2026 were 0.9 to 1.2 GB of 7.8 GB. The largest users were Claude (1.6 GB), Windows services (1.4 GB) and Firefox (1.3 GB). The Product Owner closes other programs. I do not end any program. **If 2 GB cannot be reached, the trial does not start.** The threshold is not lowered.

**Limits during the trial.** They apply from unpacking until the server has stopped, with a reading every 5 seconds:

| Available memory | Action |
|---|---|
| 1 GB or more | Continue |
| Below 1 GB in three readings in a row | Stop the trial |
| Below 0.5 GB in any reading | Stop the trial at once |

**Are these limits reasonable?** They rest on estimates, not on measurements. The trial will be the first measurement.

| Part | Estimated need |
|---|---|
| PostgreSQL server with the small settings in this section | up to 0.4 GB |
| Test programs and the runner | up to 0.2 GB |
| Virus scan of the unpacked files (the server is not running then) | up to 0.3 GB extra |

- **2 GB to start:** at an estimated peak of 0.6 GB, 1.4 GB stays available. That is 0.4 GB above the first stop limit.
- **1 GB:** reaching it means that the trial needs far more than estimated, or that another program is growing. Either way the results are doubtful.
- **0.5 GB:** Windows would already be moving memory to disk, and the PC would respond slowly. It is still well above the point where programs fail.
- Windows also limits memory together with the page file. That is not a concern today: 14 GB of 23 GB was free.

**How it is watched while SQL runs.** The runner starts each program without waiting for it, so that it can read memory every 5 seconds at the same time. Each reading is saved with its time. No other program is needed.

**If the watching itself stops working:**

| Case | What happens |
|---|---|
| A reading fails or makes no sense | The trial stops at once |
| More than 15 seconds pass between two readings | The trial stops at once. The PC was too busy to be watched |
| The runner ends unexpectedly | Nothing can stop the server automatically. Every SQL command has a time limit of 2 minutes, set in the server, so a command cannot run on for long. (The dump and restore tools switch this limit off for themselves; the runner limits each to 10 minutes.) I run the stop step as the first action. If that fails, the Product Owner ends `postgres.exe` in Task Manager |
| The PC sleeps, restarts or loses power | The run is INCOMPLETE. The instance is not used again |

**What "stop the trial" means:** PostgreSQL is told to stop, which ends the running test. If it has not stopped after 30 seconds, it is told to stop immediately, without tidying up. The evidence collected so far is saved, and the run is marked **INCOMPLETE**. An incomplete run supports no decision. It is not continued or repeated automatically: a new run needs a new database instance and a new approval. The trial also stops if disk space falls below 5 GB.

### 3.2 Signing in without passwords

**The trial uses no passwords, so there is no password file to protect.** PostgreSQL for Windows can accept the Windows user who is already signed in (Windows' own method, called SSPI). It adds no software and changes no Windows setting. PostgreSQL's own test programs use the same method on Windows, limited to the same address.

**How it works**
- Only the Windows user who creates the instance may connect, only from this PC, and only as `postgres` or `ppg_app`. Every other connection is refused.
- `ppg_app` may connect only to the T19 database.
- No PostgreSQL role is given a password. `initdb.pw`, `pgpass.conf` and `secrets.json` from the earlier draft are no longer created.
- **If Windows sign-in does not work on this PC, the trial stops.** It never falls back to passwords or to open access. Any other method needs a new version of this plan.

**Alternatives considered**

| Option | Password on disk? | Assessment |
|---|---|---|
| **Windows sign-in (proposed)** | None | Removes the problem. Protects as well as the password files did, because any program running as `HP` could read those too |
| Plaintext files with limited rights (earlier draft) | Yes | Anyone who has this unencrypted disk could read them. Cleanup would be needed, and deleted files can sometimes be recovered |
| Windows' built-in file protection for one user (DPAPI) | Encrypted | PostgreSQL's tools cannot read it, so a plaintext copy would still appear for a moment. More complicated for no gain |
| Windows file encryption (EFS) | Encrypted | Creates an encryption certificate in Windows. That is a security change and needs separate approval |
| BitLocker | Encrypted disk | Protects the whole PC, not only the trial. A separate Product Owner decision |
| No sign-in at all ("trust") | None | **Rejected.** Any user of this PC could connect as the superuser |

**One made-up session token remains.** T19 needs it to act for Organization A.
- It is random, opens nothing except two made-up Organizations in this instance, and expires after one day.
- It exists only in the memory of the runner, and in the environment of the test program while that runs. It is never written to a file.
- The database stores only its SHA-256, which cannot be turned back into the token.
- It must not appear in the server log, the evidence, Git, the screen, screenshots or chat. Statement logging is off, error messages are short, and every evidence file is searched for it (§7).

**What risk remains on this unencrypted drive**

| Risk | Assessment |
|---|---|
| Someone takes the disk | They can read the trial's database files. These hold only made-up data and no password |
| A program running as `HP` connects to the trial database | Possible while the server runs. Such a program already has the same rights on this PC as the trial, so it gains nothing new |
| An administrator of this PC | Can always take access. No method in the table prevents this |
| Another Windows user of this PC | Refused by PostgreSQL. They also cannot read the folder, unless they are an administrator |

**Is this sufficient?** Yes, in my assessment, for this trial only: synthetic data, this PC only, one day, one throwaway instance. **It is not sufficient for real data or for any pilot.**

**Folder rights.** The trial and evidence folders inherit the rights of `C:\Users\HP`: the user `HP`, the system account and administrators. Before use, the rights are read and checked. If anyone else has access, the trial stops. No rights are changed.

**Limit for the ADR:** the ADR plans password sign-in (SCRAM) for PPG. This trial does not test it. It did not claim to before either: T19 and T25 test what a role may do after it has signed in.

## 4. Test arrangement (ADR blocker 7a, for this trial only)

The ADR describes a large test harness with several tiers. That is right for the final tests, but too much for two questions. **Proposed for the trial:** one throwaway PostgreSQL instance that holds nothing else.

| Topic | Trial arrangement |
|---|---|
| Scope | The whole instance is disposable. No development or real database exists beside it |
| Contents | Only the roles, tables, policies and functions from the ADR that T19 and T25 need |
| Data | Synthetic only: made-up Organizations, one made-up user, made-up units and items |
| Logins | The superuser for setup, and `ppg_app` for the tests that must act as the application |
| Sign-in | The current Windows user, no passwords (§3.2) |
| Scripts | SQL files run with `psql`, which is in the archive. **No new packages** |
| Script location | `04_RESEARCH_AND_AUDITS/OI-017_TRIAL_SCRIPTS/`, outside `app/` |
| Deletion | Only after the Product Owner says yes. Nothing deletes itself |

This does not approve the ADR's full harness. Blocker 7a stays open for the final tests.

## 5. Steps on the day

These steps start only after approvals 1 to 5 in §10. Any failed check stops the trial.

1. **Check the approvals and scripts:** the Codex review is successful (§9), the scripts are committed, and their fingerprints match the reviewed ones (§7).
2. **Check the PC:** memory (§3.1), disk, port, and that both folders are new.
3. **Download** the one file from the source in §2.
4. **Verify** the size and SHA-256 against both §2 and EDB's current checksum page.
5. **Unpack** into the trial folder. Scan the unpacked files with Kaspersky **before running any of them**, because its scan does not open archives. Microsoft Defender is switched off on this PC. Then record the version the program reports.
6. **Create** the database instance with Windows sign-in and local access only (§3.2). Confirm that it listens only on `127.0.0.1`, and that signing in works. If it does not, stop.
7. **Build** the test objects and run the **setup check**: `ppg_app`, acting for Organization A, sees its own rows and none of Organization B's. If this fails, stop: no later result would mean anything.
8. **Run T25(1) to (4), then T25(6)**, in one database.
9. **Run T19 (i), then (ii), (iii) if required, and (v)**, in a second database.
10. **Stop** the server and confirm that no PostgreSQL process is left.
11. **Save and check the evidence** (§7).

## 6. How the results will be read

The draft scripts differ from the ADR in three places, because its instructions would not work as written. See `../OI-017_TRIAL_SCRIPTS/README.md`.

### 6.1 Words used for results

| Word | Meaning |
|---|---|
| **PASS / FAIL** | The result has one correct answer, and it was / was not observed |
| **RECORDED** | An observation with no right or wrong answer. The Product Owner judges it |
| **NOT REQUIRED** | The rule in §6.2 says the test is not needed. The reason is recorded |
| **NOT RUN** | The test should have run but did not. Never counted as passed |
| **INCONCLUSIVE** | The test ran, but something it depends on failed. It supports no decision |

### 6.2 T19: database statistics (decision D18)

**Background.** PostgreSQL collects statistics over the rows of **all** Organizations, to plan queries well. The question is whether `ppg_app` can learn something from them about an Organization it does not belong to.

**T19(i): who can read the statistics views? PASS or FAIL.** Everything runs in one transaction and is undone.

| Role | `pg_stats` for a protected table | Extended statistics for a protected table | Extended statistics for the unprotected control table |
|---|---|---|---|
| `ppg_app` and the three function-owner roles | 0 rows | 0 rows | 0 rows |
| `ppg_owner` | 0 rows | 0 rows | Rows present |
| `ppg_backup` | Recorded (rows expected) | 0 rows | Not judged |
| Superuser | Rows present | Rows present | Rows present |

- **PASS** needs all of the following: the table above is observed; `ppg_app` does see statistics of an unprotected table (this shows that the view works); row-level security is reported active for `ppg_app` and `ppg_owner`, and inactive for `ppg_backup`; `ppg_owner` sees rows once FORCE is removed; and nothing is left after the rollback.
- **FAIL:** any of these differs.

**T19(ii): can `ppg_app` learn from the planner's estimates? RECORDED.** `ppg_app` asks for the estimated row count of two searches: one for a value that only other Organizations have, and one for a value that nobody has. If the two estimates differ, the role can test guesses about other Organizations' data.

**The matched comparison decides.** Each of those searches is estimated a second time, inside a step that is undone afterwards: once with the real data, and once after only the hidden rows were changed so that nothing matches the search, with the same number of rows and the same frequencies. The search and Organization A's rows stay the same, so a different estimate can come only from hidden data. The comparison with a value that nobody has is still recorded beside it.

- **Compared:** text (equal and range), amounts (equal and greater than) and Organization IDs.
- **Valid only if:** the statistics exist; no row of another Organization is visible; two values that nobody has get the **same** estimate, in every pair (the control); the hidden rows were changed as intended, the values they got were unused before and are now exactly as frequent as the values they replaced; and searches on Organization A's own rows keep the same estimate (the second control). Otherwise T19(ii) is INCONCLUSIVE.
- **Recorded:** "difference" or "no difference" for each pair in both comparisons, the numbers, and whether each comparison operator is marked leakproof. Only the matched comparison counts as a difference below.
- **Expected:** a difference for text and Organization IDs, and none for amounts, because PostgreSQL 18's source marks the text and ID operators as leakproof and the amount operators as not.

**T19(iii): does switching statistics off remove the difference? RECORDED.**

> **T19(iii) is required when T19(ii) is valid and shows a difference for at least one text or amount comparison.**

- **Not required** if only Organization IDs differ, or if nothing differs. The fix being tested covers sensitive content columns. Switching off statistics for Organization IDs could harm almost every query, so it is not part of ADR option (c). A difference for Organization IDs is still reported for D18. *(The ADR says only "if (ii) shows a difference". This rule is more exact and needs approval with this plan.)*
- **Steps:** switch statistics off for the three test columns and collect again; record whether old statistics remain; clear them; compare all pairs again after each step (the matched comparison only after clearing, because old statistics stay whatever the data); record one ordinary query plan before and after.
- **Fix works:** after clearing, no statistics remain for these columns, both controls are equal, and no text or amount pair differs in the matched comparison.
- **Fix does not work:** any text or amount pair still differs in the matched comparison.
- **INCONCLUSIVE:** a control differs, the hidden rows were not changed as intended, or the statistics could not be cleared.
- **If old statistics remain until they are cleared** (PostgreSQL 18's source suggests this), option (c) needs an extra clearing step on every table that already has data. The function used for it exists only from version 18, which also affects D11.

**T19(v): what else can `ppg_app` see? RECORDED.** Approximate row counts and sizes of whole tables, and activity counters, as `ppg_app` sees them.

- **Expected:** visible. They cover all Organizations together, not one.
- **Complete** when the size of both test tables and the counters are recorded. If not, **T19(v) is NOT RUN and D18 cannot be decided**, because the ADR requires this evidence.
- **Meaning:** neither D18 option hides these numbers. If they are visible, accepting D18 option (a) **or** (c) also means accepting that a compromised application could estimate the size and activity of the whole platform.

**What each combination means for D18**

| T19(i) | T19(ii) | T19(iii) | T19(v) | Meaning for D18 |
|---|---|---|---|---|
| FAIL | Any | Any | Any | The design leaks in a way the ADR did not expect. D18 waits. Correct the design, reconsider the withdrawn ADR option (b), and test again |
| PASS | No difference | Not required | Recorded | No evidence for option (c). Option (a): accept what (v) shows |
| PASS | Only Organization IDs differ | Not required | Recorded | Option (c) would not help. Option (a), or a design change |
| PASS | Text or amounts differ | Fix works | Recorded | A real choice: (a) accept the risk, or (c) switch statistics off for named columns and accept possibly slower queries. Both accept what (v) shows |
| PASS | Text or amounts differ | Fix does not work | Recorded | Option (c) is not supported. Option (a), or a design change |
| PASS | INCONCLUSIVE, or any required test NOT RUN | | | No D18 decision. Find the cause and repeat, with a new approval |

**Limits of T19.** Even with every result as hoped, these tests **cannot** prove that no side channel exists:
- "No difference" covers only the tested operators, columns, data sizes and distribution, on one version and one PC. Small differences can be hidden, because PostgreSQL never estimates fewer than one row.
- Only row estimates are compared. Query cost, plan shape, response time and error messages are not tested.
- The test tables are small and artificial. Real tables may behave differently.
- The risk applies to someone who can run their own SQL as `ppg_app`, for example after an attack on the application. PPG itself must never run `EXPLAIN` for users. The trial does not test the application.
- Numbers that the planner uses in future PostgreSQL versions may differ.

### 6.3 T25: the log of schema changes (decision D8)

**Background.** A function writes every schema change to a log. If it cannot write, it must block the change. The question is whether a role with almost no rights can own this function (**design L**), instead of the superuser (**design S**). All T25 tests run with design L.

**T25(1) to (4): does the log itself work? PASS or FAIL.**

| Test | Purpose | Expected outcome |
|---|---|---|
| **T25(1)** | Changes are recorded | Altering a table, creating a policy, granting rights, changing default rights, and creating a function under each function-owner role each give the right number of log rows, with the correct command, object and role |
| **T25(2)** | Deletions are recorded | Dropping a policy, trigger, function and table each gives a row for the object, and for dependent objects. The "dropped" rows come before the "command finished" rows |
| **T25(3)** | The function takes the right path for each event | Each event function appears once in its code; a command that reports no object still leaves a marker row; the wrong event function fails at "command finished"; an unknown event is refused. One further case is RECORDED only, because the ADR and the PostgreSQL source disagree about it |
| **T25(4)** | A failed log blocks the change | With a forced log failure, removing FORCE, creating a policy, dropping a policy and dropping the truncate guard are all refused, and the catalog is unchanged |

Each test is PASS only if **all** its judged lines pass.

**T25(6): is the low-privilege owner sufficient and safe?** PASS only if T25(1) to (4) are PASS **and** all of the following hold:

| # | Criterion |
|---|---|
| a | The function is owned by `ppg_ddl_logger`, runs with its owner's rights and has a fixed search path. Both event triggers belong to the superuser and are enabled |
| b | `ppg_ddl_logger` has no login, no special rights and no memberships |
| c | Logging works although the role cannot read the log, has no right on its number sequence, and the person making the change has no right to run the function |
| d | Each of its 14 rights is necessary: 13 column rights and one schema right are removed one at a time, and each time the change is refused with a permission error |
| e | With all rights back, the same change works and is logged |
| f | Three simulated faults in a function with this owner (reading user records, writing to another table, creating a role) are all refused with a permission error. The same faults under design S are RECORDED for comparison |
| g | After a dump and restore, owner, rights and event triggers are the same, and logging still works |
| h | The simulated faults leave nothing behind |

**If T25(1) to (4) are PASS but T25(6) is not,** design S is **not** recommended automatically. The cause decides:

| Cause | Next step |
|---|---|
| A right turns out not to be needed (criterion d) | Remove it from the design and test again. This does not count against design L |
| Design L needs one more narrow right | Describe the right and its risk. Test again with it, after a new approval |
| The need cannot be met with a narrow right | Recommend design S, with its larger risk written down (ADR §8.3b) |
| The cause is not clear | No D8 recommendation |

**If a prerequisite fails,** T25(6) is **INCONCLUSIVE** and supports no D8 decision, even if its own lines pass:

| Failed | Why T25(6) cannot be trusted |
|---|---|
| T25(1) | Changes are not recorded correctly, so "logging works" in c, e and g has no basis |
| T25(2) | Four of the 13 column rights are used only when something is dropped or no object is reported, so d is not proven |
| T25(3) | The function may take the wrong path, so a refusal in d or f may have another cause |
| T25(4) | A failed log does not block the change, so the refusals that d relies on prove nothing |

**One limit:** because T25(1) to (4) also run with design L, a failure there may come from the function **or** from its low-privilege owner. This trial cannot always tell which. It would take a second run with design S, which needs a new approval.

I report every result, including bad ones. **The Product Owner decides D8 and D18.**

## 7. Evidence

**Identity of the run.** These are recorded before the first test:
- **Repository commit:** the full 40-character hash. The plan and all scripts must be committed in exactly that commit, with no uncommitted change to them. Otherwise the trial does not start, because the hash would not identify what was run.
- **SHA-256 of every SQL script that is executed, of the runner and of this plan.** The scripts are first copied into the evidence folder. The **copies** are fingerprinted and executed, so that the fingerprint belongs to what really ran.
- **SHA-256 of the PostgreSQL archive,** the version it reports, the run ID and the start and end times.

The script fingerprints must equal the fingerprints of the files that Codex reviewed (§9). Line endings are ignored in that comparison only, because Git may change them.

**Contents:** the copied scripts, the full output of each one, the query plans, the server log and one results file.

**Completeness.** The evidence is complete only if:
- every expected result line is present **exactly once**. The list of expected lines is fixed in the reviewed scripts;
- every test has one of the results in §6.1, and NOT REQUIRED has its reason;
- every script that should have run has an output file and a recorded normal end;
- the memory readings have no gap longer than 15 seconds;
- the server was stopped normally, and no memory or disk stop happened.

**Integrity**
1. A list with the SHA-256 of every evidence file is written after the server has stopped.
2. All files are read again and compared with the list.
3. The SHA-256 of the list itself is written into the results report. This shows a later change to the list.
4. The comparison is repeated after the evidence is copied, and again before D8 or D18 is decided.

**Limit:** this finds accidental changes. It does not stop someone who uses the same Windows account from changing both the files and the list. Committing the results report soon after the trial, with separate approval, reduces this risk.

**Secrets.** No password exists. Every evidence file is searched for the session token and for its stored hash. If one is found, the evidence is not shared or committed, and I report it.

**Protection:** the evidence folder has the rights described in §3.2, and its files are set to read-only after the check. It holds only synthetic data.

**In the repository:** a short results report with the cleaned output. Committing it needs separate approval.

**Kept:** until the final ADR decision, then the Product Owner decides. The general retention rule is still open (`OI-011`).

## 8. Ending the trial: four separate operations

| Operation | What it does | Who authorizes it |
|---|---|---|
| **1. Credential cleanup** | Nothing to delete: no password file exists, and the session token disappears when the runner ends | Not needed. If a credential file were ever found, I report it. Deleting it needs Product Owner approval |
| **2. Stopping PostgreSQL** | Ends the server process. **Deletes nothing** | Part of approval 5. It is always allowed as a safety step, also after an incomplete run |
| **3. Deleting the trial folder** | Removes the download, the program files and the database | **Approval 6**, asked for after the evidence is checked |
| **4. Keeping the evidence** | The evidence folder stays, protected as in §7 | Kept by default. Deleting it needs **approval 7** |

No operation starts the next one. Nothing deletes itself.

**Before the trial folder is deleted:**
1. The evidence is complete and its fingerprints match.
2. The Product Owner has given approval 6.
3. The server is stopped, the path is exactly `C:\Users\HP\PPG_Trial\oi017`, and it contains no links to other places.

Then that folder only is deleted. Files deleted from an unencrypted disk can sometimes be recovered. Here they hold only made-up data.

No service, registry entry or PATH change is made, so nothing else needs undoing.

## 9. Codex review and other protections

**A second, successful Codex review of the trial scripts is required before the trial.** It needs its own Product Owner authorization each time.

| Review | Result | Counts as successful? |
|---|---|---|
| First (12 Dec 2026) | Finished. Result: NOT READY, with 6 High, 6 Medium and 1 Low finding | **No** |
| Second attempt (12 Dec 2026) | Ended with an error and gave no findings | **No.** A review that ends in an error is not a review |
| Second (15 Dec 2026) | NOT READY: four findings marked High, of which Claude confirmed two | **No** |
| Third (15 Dec 2026) | NOT READY: two High findings open (S3-01, S3-02) | **No** |
| Fourth (15 Dec 2026) | NOT READY: one High finding (S4-01), which Claude found to be a misreading of the data | **No** |
| Fifth (15 Dec 2026) | READY WITH CONDITIONS. No open Critical or High finding; every earlier High finding confirmed as resolved. Open: F11 (Medium) | **Yes** (`../CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-15d.md`) |

**A review is successful only if all of these hold:**
1. It ends normally and gives a written result.
2. It covers the runner and all SQL scripts, identified by their SHA-256.
3. Codex states no open **Critical** or **High** finding.
4. Codex itself has confirmed that each earlier Critical or High finding is resolved. My own judgement is not enough. This includes the High findings that I consider partly or mostly wrong (F3, F4 and F5 of the first review).

If a script changes after the review, the changed part must be reviewed again. Medium and Low findings that stay open are listed for the Product Owner before approval 5.

| Other risk | Protection |
|---|---|
| Altered or damaged download | Official source, checksum, Kaspersky scan before anything runs |
| Too little memory | Start limit of 2 GB and stop limits during the trial (§3.1) |
| A password is exposed | No passwords are used (§3.2) |
| A security flaw in PostgreSQL | Current release, this PC only, synthetic data, stopped after use |
| Results treated as final approval | §1 and §6; separate decisions for D8, D18 and the ADR |

## 10. Approvals

Each approval is separate. None follows from another, and each must name the action.

| # | Approval | What it allows | What it does not allow |
|---|---|---|---|
| 1 | **This plan** | It becomes the reference for the scripts and the review | Any script change, review, download or run |
| 2 | **Script corrections** | Changing the draft scripts to match this plan (§11) | Running them |
| 3 | **Codex review** | One read-only review of the corrected scripts | Fixing its findings without a new approval 2 |
| 4 | **Local commit** of the plan and reviewed scripts | One commit, after an exact file list is shown | Push or merge |
| 5 | **Download, installation and trial execution** | Steps 1 to 11 in §5, once. This includes stopping the server. The Product Owner may approve these three separately | A second run, or deleting anything |
| 6 | **Deletion of the trial folder** | §8, operation 3 | Deleting the evidence |
| 7 | **Deletion of the evidence** | Only after the final ADR decision | Anything else |

**Status on 14 December 2026: approvals 1 and 2 are given** (Product Owner: "Yes, accept all five"). **On 15 December 2026, approvals 2 and 3 were given again for each round of fixes and review; the fifth review was successful (§9). Approvals 4 to 7 are not given.** The first draft of the scripts was written too early, before approvals 1 and 2.

## 11. Differences between this plan and the first draft of the scripts

**Corrected on 14 December 2026 under approval 2.** All nine differences below are addressed in `../OI-017_TRIAL_SCRIPTS/`; its README says how. The corrected scripts are not reviewed and have never been run. The text below is kept as it was found on 12 December 2026, so its line numbers belong to the first draft.

The scripts were inspected read-only on 12 December 2026 and were **not changed**. They need correcting under approval 2, before the Codex review. Line numbers refer to `trial.mjs`, unless another file is named.

**The eight differences found earlier**

| # | Where | This plan requires | The script does | Correction | Effect on T19 / T25 |
|---|---|---|---|---|---|
| 1 | Lines 128–132 `checkMemory()`, called at 139 and 303; line 59 `spawnSync` | Three readings before each stage; a reading every 5 seconds from unpacking until the stop; rules for failed watching (§3.1) | One reading before a stage. `spawnSync` blocks the runner, so nothing can be watched | Start programs with `spawn`, add the timer, limits and saved readings; add a 2-minute command limit at lines 221–225 | **None** on what is measured. A stopped run becomes INCOMPLETE |
| 2 | Line 159 `mkdirSync(ROOT)`, line 308 `mkdirSync(EVIDENCE)` | Rights of both folders are read and checked (§3.2) | Rights are never checked | Read the rights and stop if anyone beyond `HP`, the system account and administrators has access | **None** |
| 3 | Lines 208–219 (three files), 218 (`scram-sha-256`), 228–233 (sign-in rules), 62 and 322 (environment); `00_cluster.sql` lines 13 and 20 | No passwords; Windows sign-in; token only in memory (§3.2) | Creates two passwords and writes them, with the token, to three plaintext files. Never deletes them | Remove the files and passwords; write the Windows sign-in rules before the first start; create the token inside the test stage | **None** on what is measured: the roles and their rights stay the same. The setup check must still show `ppg_app` as the signed-in role |
| 4 | Line 402 `rev-parse HEAD` | Start only if the plan and scripts are committed and unchanged (§7) | Records the commit after the tests and checks nothing | Check before the first test: files are in that commit and have no changes | **None** |
| 5 | Line 321 (runs the originals); lines 412–414 (copies afterwards) | The fingerprinted copies are what runs (§7) | A file changed during the run would be copied in its new form | Copy first, compare the copies with the reviewed fingerprints, run the copies | **None.** The evidence becomes stronger |
| 6 | Lines 342, 348–349, 365 and 395–401 | A failed prerequisite makes T25(6), T19(ii) or T19(iii) INCONCLUSIVE (§6) | Only the setup check matters. T25(6) can show PASS after a failed T25(1) to (4), and line 365 ignores whether T19(ii) was valid | Work out one overall result for each test, using the rules in §6 | **Yes: how results are read, not what is measured.** Without it, a wrong D8 or D18 recommendation is possible |
| 7 | Lines 365–374 | NOT REQUIRED is a result with a reason (§6.1) | Only prints a message on the screen. The evidence does not show why T19(iii) is missing | Add the result and its reason | **Reporting only** |
| 8 | Lines 406 and 416–420; lines 115–126 `checkScripts()` | The fingerprint of the evidence list is in the results report, and the plan is fingerprinted (§7) | Neither is done. Exit codes are not saved either | Write the report after the list; add the plan and the exit codes | **None** |

**One further difference found in this inspection**

| # | Where | This plan requires | The script does | Correction | Effect |
|---|---|---|---|---|---|
| 9 | Lines 376–391 | Evidence collected so far is always saved (§3.1) | After an unexpected program error, the server is stopped, but the evidence step is skipped | Save the evidence in that case too | **None** on T19 or T25 |

**Questions answered by this inspection**
- *Can memory be watched while a test runs?* Yes, with the correction in row 1. No new package is needed.
- *Is `secrets.json` needed?* No.

**Questions that only a review or a real run can answer**
1. Does every SQL statement work on PostgreSQL 18.7, with the rights that each role has at that point?
2. Do the expected log rows in T25(1) and (2) match what PostgreSQL really reports, in number and in wording?
3. Does switching an event trigger off and on take effect at once inside one transaction? T25(6) d and f rely on it.
4. Can a line report PASS for a reason other than the one it names, for example a permission error from another object?
5. Are the test data large enough for a difference in T19(ii) to show, since estimates never fall below one row?
6. Does Windows sign-in work for this user on this PC?
7. Does the server stop cleanly in the middle of a test?
8. How much memory does the trial really need?

## 12. Sources (read 12 December 2026)

- PostgreSQL versions and support dates: https://www.postgresql.org/support/versioning/
- 18.7 release notes: https://www.postgresql.org/docs/18/release-18-7.html
- Release schedule for 2027: https://www.postgresql.org/about/news/changes-to-the-postgresql-minor-release-schedule-3482/
- PostgreSQL's Windows download page: https://www.postgresql.org/download/windows/
- EDB archive page: https://www.enterprisedb.com/download-postgresql-binaries
- Statistics view source: https://github.com/postgres/postgres/blob/REL_18_STABLE/src/backend/catalog/system_views.sql
- Windows sign-in (SSPI): https://www.postgresql.org/docs/18/sspi-auth.html
- The same method in PostgreSQL's own tests: https://github.com/postgres/postgres/blob/REL_18_STABLE/src/test/regress/pg_regress.c (`config_sspi_auth`)
