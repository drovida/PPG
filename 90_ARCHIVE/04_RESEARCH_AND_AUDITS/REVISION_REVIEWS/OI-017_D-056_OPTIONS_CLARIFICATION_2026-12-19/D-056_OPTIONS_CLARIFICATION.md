# OI-017: D-056 options, technical clarification (H-01 to H-07)

| | |
|---|---|
| **Answers** | Your review "D-056 Options Report: Independent Review Response" of 19 December 2026 |
| **About** | `OI-017_D-056_OPTIONS_REPORT_2026-12-19/D-056_OPTIONS_REPORT.md`, SHA-256 `1502462FC70CF25A37AD83F66BF4090F5710056E6F3C1E71FA59784E39E4B80F`. It is unchanged |
| **Written by** | Claude, the implementer. **This is a self-review, not an independent one.** Codex hasn't seen it |
| **How** | Reading only: PostgreSQL 18's manual, the source code of PostgreSQL 18.7 (the installed version), and PPG's documents and code. No test, no database, no installation |
| **Status** | For your review. It decides nothing and changes no design |

## 1. Short answer

1. **The original report was too confident in several places.** Section 3 lists ten corrections. The most important ones:
   - Option 7's gate **does not** protect people from a compromised PPG server while the all-clear is valid. It only closes the official door when the all-clear is missing.
   - Receiving the WAL (PostgreSQL's change journal) breaks **more** existing rules than I named. It also gives the watcher's account a way to copy the whole database.
   - Switching a superuser's login off leaves that person's open sessions running. Finding those sessions by account name isn't reliable.
   - I leaned towards path P2. **I withdraw that.**
2. **No option is shown to meet D-056 for the open risks.** Option 7 stays the only one here that was *designed* to address them together. That is a design intention, not a result.
3. **What would have to be proven is now listed for each option** (section 11).
4. **Nothing here needs an answer today.** The decisions that only you can make are named and left open.

## 2. How to read the labels

| Label | Meaning here |
|---|---|
| **DOCUMENTED** | An official manual says it, or a PPG record or your own words say it. The source is named |
| **SOURCE-LEVEL** | I read it in program code: PostgreSQL 18.7 (tag `REL_18_7`) or PPG's own. **I haven't seen it run** |
| **INFERRED** | My conclusion from the above. It can be wrong |
| **UNTESTED** | Expected behaviour or protection that no PPG test has shown |
| **UNKNOWN** | The sources I read don't settle it |

Line numbers of PostgreSQL files are those of version 18.7. The original report used the branch `REL_18_STABLE`, so some of its line numbers belong to a slightly newer state. "The manual" means the PostgreSQL 18 documentation.

**Words:** *WAL* is the journal into which PostgreSQL writes each change before it changes the data files. A *segment* is one WAL file. A *superuser* is the database account that no database rule stops; in PPG that is `postgres`.

**The four open risks, as in the original report:** *R1* a change is made and put back between two checks. *R2* a superuser hides a change. *R3* a superuser only reads. *R4* the computer's administrator.

## 3. Corrections to the original report

The original file stays as it is. Where the two differ, this table is the current statement.

| # | The original said | Correct is | Item |
|---|---|---|---|
| C1 | Lowering `wal_level` is blocked "while the sending of WAL is enabled" (3.4) | Only partly. A superuser can switch off **both** (`max_wal_senders = 0` and `wal_level = minimal`) and restart the server. The manual only forbids the combination. The watcher would see a break, not the reason. INFERRED, UNTESTED | H-02 |
| C2 | `pg_waldump` "can't read an unfinished file" (4.5) | Incomplete. The manual says the suffix `.partial` must be removed first. The bigger problem is that its output doesn't say **which account got which right** | H-01 |
| C3 | Nothing about when received WAL is safe on the watcher's disk | By default only when a segment is full. On a quiet system that can take very long | H-01 |
| C4 | Option 2: "If no superuser is still connected…" (4.3) | It didn't say how to find, end and check those sessions. A superuser session can show another account's name | H-04 |
| C5 | Option 4 touches D-083 and check `T1` (4.5) | It also breaks rule 1 of the connection rules in use ("Replication: nobody", ADR-001 §3.2c, labelled PROPOSED there), test `T3b` and a check in `pg-dev.ts`. The account could also copy the **whole** database at once | H-05 |
| C6 | With the gate, "PPG can't serve people through it, even if PPG's own computer has been taken over" (4.8) | True only **while the all-clear is missing.** While it is valid, a taken-over PPG server serves what it likes. And there are ways around the gate | H-03 |
| C7 | Option 7: "Yes" for R1 and R2 (section 5) | Too strong. It is "designed to", INFERRED and UNTESTED, and depends on closing the bypass routes | H-03, section 11 |
| C8 | Way A needs a decision because of D-089 (7.3) | Also because of D-073: "No new installation is authorized" | H-06 |
| C9 | "I lean towards P2" (section 8), and P2 under "I recommend" (section 9) | **Withdrawn.** P2 is described neutrally in H-07. No recommendation | H-07 |
| C10 | A watcher compares settings files with fingerprints (4.5) | Not enough. The file can be put back while the server still uses the changed rules | H-02 |

## 4. H-01: is received WAL safe, and can it be read in time?

### 4.1 What `pg_receivewal` does, step by step

| Step | What happens | Label and source |
|---|---|---|
| 1 | The server sends only WAL that is already flushed to **its own** disk, up to 128 kB in one message | SOURCE-LEVEL: `walsender.c` lines 111, 3142, 3254 |
| 2 | The watcher creates a file `<segment>.partial`, fills it with zeros to the full size, and flushes file and folder | SOURCE-LEVEL: `walmethods.c` 221–225, 252–255 (uncompressed files) |
| 3 | Each arriving piece is **written** into that file, that is, handed to the operating system | SOURCE-LEVEL: `receivelog.c` 1137 |
| 4 | **By default it isn't flushed yet:** it "by default flushes WAL data only when a WAL file is closed" | DOCUMENTED: manual, `pg_receivewal` |
| 5 | When the segment is full, the file is closed, flushed and renamed without `.partial` | SOURCE-LEVEL: `receivelog.c` 209–212; `walmethods.c` 457 |
| 6 | After an interruption it starts again **at the beginning of the segment** | SOURCE-LEVEL: `pg_receivewal.c` 572 |

A segment is normally 16 MB (DOCUMENTED: manual, WAL internals).

**What follows:**
- If the watcher's computer loses power, up to one segment of received evidence can be lost. On a quiet system a segment can stay open for hours or days. INFERRED.
- It can be fetched again only if the server still has it. A *replication slot* makes the server keep it. By default a slot may keep "an unlimited amount of WAL files" (DOCUMENTED: `max_slot_wal_keep_size`). So a watcher that stays away can fill the database's disk. INFERRED.
- If the crash of the watcher and the attack on the server belong together, "fetch it again" doesn't help. INFERRED.

### 4.2 What `--synchronous` changes, and its risks

**Effect:** "Flush the WAL data to disk immediately after it has been received", and report that to the server at once (DOCUMENTED: manual, `pg_receivewal`; SOURCE-LEVEL: `receivelog.c` 777–791).

| Risk or limit | Label and source |
|---|---|
| **It doesn't make the server wait.** A change can be complete on the server before the watcher has it. Waiting also needs the server setting `synchronous_standby_names` | DOCUMENTED: manual, `synchronous_commit` |
| **If the server does wait, a silent watcher stops PPG's saving.** With `synchronous_commit = remote_apply` the manual warns that it "will cause transaction commits to block" | DOCUMENTED: manual, `pg_receivewal` |
| **The waiting doesn't bind a superuser.** Each session may change `synchronous_commit` for itself. A cancelled wait only gives a warning, because the change "has already committed locally" | SOURCE-LEVEL: `syncrep.c` 300–324. The per-session setting is DOCUMENTED |
| More flushing, so more load on the watcher's disk. How much isn't measured | UNKNOWN |
| On Windows, PostgreSQL's flush is the Windows function `_commit`, which "forces the operating system to write the file associated with fd to disk" | SOURCE-LEVEL: `win32_port.h` 83. DOCUMENTED: Microsoft, `_commit` |
| **The drive itself can still lose it.** Many drives have "volatile write-back caches" that don't survive a power failure | DOCUMENTED: manual §28.1. For a particular watcher: UNTESTED |
| If a flush fails, the program ends. The watcher must treat that as "no all-clear" | SOURCE-LEVEL: `receivelog.c` 779–781. The rule is a proposal |
| It can't be combined with `--no-sync`, which must not be used here | DOCUMENTED: manual, `pg_receivewal` |

**So `--synchronous` shortens the time in which evidence can be lost. It doesn't close it.**

### 4.3 Why `pg_waldump` alone isn't a detector

| Fact | Label and source |
|---|---|
| It "is mainly useful for debugging or educational purposes" | DOCUMENTED: manual, `pg_waldump` |
| It "Can give wrong results when the server is running" | DOCUMENTED: same page |
| It "cannot read WAL files with suffix .partial"; the suffix must be removed first | DOCUMENTED: same page. SOURCE-LEVEL: `pg_waldump.c` 230 |
| At the zeros at the end of an unfinished file it stops with an error, or in `--follow` mode tries again each second. It can't tell "not yet written" from "damaged" | INFERRED from `pg_waldump.c` 1246–1256, 1311–1312 |
| In `--follow` mode it waits about 5 seconds for the next file and then ends. On a quiet system that ends the watching | SOURCE-LEVEL: `pg_waldump.c` 353–372. The effect is INFERRED |
| **For a changed row it prints places and flags, not the account or the right that changed** | SOURCE-LEVEL: `heapdesc.c` 194–224 |
| A change record can leave out the parts of the row that stayed the same. To know the result, one needs the row as it was before | SOURCE-LEVEL: `heapam.c` 9186–9206; `heapam_xlog.h` 91, 216 |
| Tables appear as file numbers. These can change, so the watcher must keep a translation list | SOURCE-LEVEL: `relmapper.c` 975 |

### 4.4 How an unfinished segment could be inspected

| Way | How | Strength | Weakness |
|---|---|---|---|
| **W1. Copy and `pg_waldump`** | Copy `.partial`, drop the suffix in the copy, read up to the position known to have been received | Uses finished tools | All of 4.3. Shows that *something* in a watched table changed, not what. A copy can be taken in the middle of a write |
| **W2. An own receiver** | A program receives the same stream and reads it with PostgreSQL's own reading code | Knows exactly what has arrived. No file copying, no suffix | The most own work. It must rebuild rows from the earlier state. Own security-critical code |
| **W3. A standby server** | The watcher runs a second PostgreSQL that copies the first one. Ordinary queries compare its accounts and settings | Readable results with ordinary SQL | **A change made and undone between two queries is missed,** the very risk R1, unless the replay is halted step by step. It is a full living copy of all data |
| **W4. `pg_walinspect`** | Functions inside the watched server | Easy | **Not independent.** It runs in the server that is being watched |
| **W5. Logical decoding** | PostgreSQL's way to pass on row changes | Readable rows | **Doesn't carry system tables,** so no accounts or rights (SOURCE-LEVEL: `rel.h` 710–725) |

W1 to W3 are INFERRED and UNTESTED. W4's access is limited by default to superusers and one special role (DOCUMENTED: manual, `pg_walinspect`). W1 together with W3 is thinkable: W1 says "something happened at this place", W3 shows the state. I haven't found a finished product, and I haven't searched for one.

### 4.5 Expected delays

**None of these was measured.**

| Part of the way | Expected | Label and source |
|---|---|---|
| A change becomes permanent on the server | At once with the normal setting. With `synchronous_commit = off`, at most three times `wal_writer_delay`, so about 0.6 seconds with the default | DOCUMENTED: manual, WAL settings |
| Server to watcher | Network time | UNKNOWN |
| Safe on the watcher's disk | Default: when the segment is full, **without an upper limit**. With `--synchronous`: after each received batch | INFERRED from 4.1 and 4.2 |
| Inspection | Depends on the way: W1 and W3 as often as they run; W2 continuously | UNTESTED |
| The server notices a dead watcher | After 60 seconds by default (`wal_sender_timeout`) | DOCUMENTED: manual, replication settings |
| The watcher tries to reconnect | Every 5 seconds | SOURCE-LEVEL: `pg_receivewal.c` 40, 923–924 |
| The watcher notices a silent or dead server | Needs a rule of its own | UNKNOWN |

**I can't give a total.** Seconds seem possible with W2 and `--synchronous`, but that is INFERRED.

### 4.6 What remains untested

1. Everything in 4.4, on Windows and on Linux.
2. A power cut of the watcher with and without `--synchronous`, on its real disk.
3. Whether each of the open changes (an account's right, a membership, a setting) is recognised when made and undone at once.
4. The delay from the change to the alarm, quiet and under load.
5. False alarms by ordinary maintenance.
6. What the watcher does when its program, its disk or its connection fails.

## 5. H-02: what WAL shows, and what it doesn't

### 5.1 Changes that are represented in WAL

**General rule:** data files may be changed only after the WAL describing the change is flushed (DOCUMENTED: manual §28.3). With `wal_level = replica`, the default, this holds for permanent tables, system tables included (DOCUMENTED for the setting; SOURCE-LEVEL: `rel.h` 632–639, `heapam.c` 2173, 3150, 3990).

| PPG-relevant change | System table | In WAL? |
|---|---|---|
| Account created, dropped, its rights or password changed (`SUPERUSER`, `BYPASSRLS`, `LOGIN`…) | `pg_authid` | Yes |
| Membership given or removed | `pg_auth_members` | Yes |
| `ALTER ROLE … SET`, `ALTER DATABASE … SET` | `pg_db_role_setting` | Yes |
| Right to change a server setting | `pg_parameter_acl` | Yes |
| Event trigger switched off or on | `pg_event_trigger`, one per database | Yes |
| Tables, row-level security policies, triggers, functions, grants | `pg_class`, `pg_policy`, `pg_trigger`, `pg_proc` and others | Yes |
| Database created or dropped | `pg_database` | Yes |
| PPG's rows: users, sessions, audit events, `ddl_log` | PPG's own tables | Yes |
| A change that is undone or rolled back | As above | The entries stay in the WAL |

**Every "Yes" is INFERRED** from the general rule and the code places named. No PPG test has looked into WAL: UNTESTED.

### 5.2 What isn't in WAL, or only partly

| Not represented | Label and source |
|---|---|
| **Reading.** A query, a `COPY … TO` or a dump leaves no record of what was read | INFERRED: WAL describes changes |
| **Settings files:** `postgresql.conf`, `pg_hba.conf`, `pg_ident.conf` | DOCUMENTED: manual §25.3: they are "edited manually rather than through SQL operations" |
| **`ALTER SYSTEM`.** It writes to the file `postgresql.auto.conf` | DOCUMENTED: manual, `ALTER SYSTEM`. That this leaves no WAL record of the setting is INFERRED |
| One exception: after a restart, eight server values are recorded, `wal_level` and `max_wal_senders` among them | SOURCE-LEVEL: `xlogdesc.c` 116–134 |
| Login, failed login, `SET ROLE`, switching the log off in a session | INFERRED |
| Tables marked `UNLOGGED`. PPG's migrations and setup files contain none | DOCUMENTED: manual, `CREATE TABLE`. SOURCE-LEVEL for PPG |
| Programs started on the server by a superuser, and changes to the running server's memory | INFERRED. That superusers can run programs is DOCUMENTED: manual, `COPY` |
| Files changed while the server is stopped | INFERRED |

### 5.3 Who did it

- **WAL carries no account name.** A change record holds a transaction number; the closing record holds a time (INFERRED from the record layouts: `heapam_xlog.h` 166, 245; `xact.h` 322). The time comes from the server's clock.
- **Linking a change to a person needs three steps:** transaction → session → account → person. The first two come from the server's own log. Today's log line doesn't contain the transaction number (SOURCE-LEVEL: `01_cluster.sql`, `log_line_prefix`). A superuser can change that log's settings.
- **An account isn't a person.** If two people know the password of `postgres`, no log tells them apart. INFERRED.

### 5.4 `pg_hba.conf`: why comparing the file isn't enough

`pg_hba.conf` decides who may connect from where. PostgreSQL's view of it "reports on the current contents of the file, not on what was last loaded by the server" (DOCUMENTED: manual, `pg_hba_file_rules`).

**So this is possible:** change the file, let the server load it, put the file back, don't load again. File and view look right, and the server still uses the changed rules. INFERRED, UNTESTED. PPG's own check `T3a.pg_hba` reads exactly this view, so it has the same limit.

Closing it needs one of these: real connection attempts from outside that must fail, or a watch on the file's change times **and** on each reload message, or a controlled reload just before the comparison. UNTESTED.

### 5.5 Evidence that must come from outside PostgreSQL

| Question | Evidence | Who must hold it | Limit |
|---|---|---|---|
| Who logged in as superuser? | Login lines, sent away at once | Not the database administrator | Can be damaged before it leaves. Shows a login, not what followed |
| Was the login allowed? | The register of approved windows | You, or a person you name | Only as good as the register |
| Were settings files or programs changed? | Fingerprints and file-change records of the operating system | The watcher's keeper | The computer's administrator can falsify them at the source |
| Was the server stopped, or started in another way? | Records of the operating system about processes and starts | The watcher's keeper | Same |
| Does the present state match the approved one? | A full comparison run by the watcher | The watcher's keeper | Doesn't show what was undone |
| Was data read or copied out? | Network records, as a hint only | The network's keeper | **Doesn't prove that nothing was read.** On the same computer it sees nothing |
| Is the WAL stream genuine? | Nothing I know of proves it fully | — | UNKNOWN |

All INFERRED and UNTESTED.

## 6. H-03: option 7's independent stop switch

**State: an idea. No design, no code, no test, no host.** The manual of PostgreSQL has nothing on it. Unless marked otherwise, this section is INFERRED and UNTESTED. Issue 2's section SD7.6 describes a different witness; I reuse its ideas. It is a proposal too.

### 6.1 What the gate does

```
People --> GATE (watcher's keeper) --> PPG server --> Database
             ^                                          |
             +---- signed, short all-clear <-- WATCHER <+
```

- The gate is a small server in front of PPG. People know only its address.
- PPG's server accepts connections **only from the gate.** A firewall that PPG's operator **can't change** enforces this.
- The gate lets requests through only while it holds a valid all-clear.

### 6.2 If PPG's application server is compromised

| Situation | Does the gate help? |
|---|---|
| The all-clear is missing or has expired | **Yes, for the official address.** The gate doesn't ask PPG, so PPG can't talk it into opening |
| **The all-clear is valid** | **No.** The watcher looks at the database, not at PPG's program. A taken-over PPG server can show false pages, collect passwords and misuse the sessions of people who are signed in |
| The taken-over server talks to the database | **No.** The gate stands on the other side. The limits of the account `ppg_app` still hold |
| The taken-over server opens a connection outwards and lets people in that way | **No,** unless outgoing connections are blocked too |

**The gate limits service after a detected database problem. It isn't protection against a compromised application server.** If the database must also be shut off, that needs a second barrier between PPG and the database, under the keeper's control.

### 6.3 The signed all-clear

| Topic | What a design must contain |
|---|---|
| **Content** | Environment and instance; PostgreSQL's system number; WAL position up to which everything was checked; fingerprint of the approved state; serial number; issue and expiry time; the gate's random value; key number; signature |
| **Expiry** | The gate counts the time itself with a clock that can't be set back. Expired means closed. **How long it is valid is your decision:** short means more stops, long means more exposure |
| **Replay** (an old all-clear is used again) | The gate asks with a **new random value** each time and accepts only the answer that repeats it. It also remembers the highest serial number, and refuses a lower one |
| **Restart of the gate** | It starts **closed** and needs a fresh all-clear. It must not accept an answer from before the restart |
| **Meaning** | "Checked up to position X, found nothing that isn't approved." **Never "the database is safe"** |
| **What blocks it** | A gap in the WAL, a lost connection, an unexplained restart, a changed system number, an unapproved login or change, a failed check of the watcher itself |

### 6.4 Keys

| Key | Who holds it | If it is stolen |
|---|---|---|
| Signing key for the all-clear | Only the watcher, best in hardware from which it can't be copied | The thief can open the gate. Change the key, keep the gate closed until then, review the time since |
| The matching public key | The gate. Changed only by the keeper, with a second person | Whoever can replace it can open the gate |
| The gate's certificate for its web address | The gate. **Never PPG's server** | Somebody else can pose as PPG |
| Certificates between gate, PPG and watcher | Each machine its own | Change it |
| Key to release a recovery | A named person, not PPG's operator | — |

Also to be decided: how keys are made, renewed, revoked and replaced in an emergency. A backup of a signing key is a second place from which it can be stolen.

### 6.5 Network failure and recovery

| Event | Gate | Opens again |
|---|---|---|
| Watcher and gate can't reach each other | Closes at expiry | By itself at the next valid all-clear, **if** the watcher finds no gap and no change. This fits D-056, which says that an outage "is not automatically schema drift" (DOCUMENTED) |
| Watcher and database can't reach each other | No new all-clear, so it closes | The same, after the missing WAL has been received and checked |
| The missing WAL no longer exists | Stays closed | Only by the approved recovery |
| A deviation is found | Closes. The watcher should tell the gate at once, not wait for expiry | Only by the approved recovery, with your approval (PO-R4-15, development; the pilot's approver is open: PO-R4-16) |
| The gate fails | No access at all | After repair, closed at first |
| The watcher was replaced or restored from a copy | Stays closed | A new registration, approved by two people |

**Monitoring the switch itself:** expired all-clears, refused ones, replays, changes to gate or keys, restarts, clock jumps and direct connection attempts must reach a person who isn't the one being watched. The gate should be closed on purpose at fixed times, to show that it still closes.

### 6.6 Routes by which an administrator might get around the gate

| # | Route | Who could use it | What must close it, and be tested |
|---|---|---|---|
| 1 | Connect straight to PPG's address and port | PPG's operator, anyone in the same network | Firewall outside the operator's control. PPG accepts only the gate's certificate |
| 2 | Other ways into the server: remote desktop, a second copy of PPG, another port | PPG's operator | Close or watch each one; scan regularly |
| 3 | Go to the database directly, without PPG | Database administrator | Not a matter for this gate. Options 2 and 3, and a barrier before the database |
| 4 | A connection from PPG's server outwards that lets people in | PPG's operator, an intruder | Block outgoing connections except named ones |
| 5 | Point the web address elsewhere | Whoever controls the domain name | The domain belongs to the keeper, with two people |
| 6 | Get another valid certificate for the address | Whoever controls the domain or the web server | The same; watch newly issued certificates |
| 7 | Change the gate's settings or switch on a "maintenance mode" | The gate's administrator | No such mode; two people for changes; records kept elsewhere |
| 8 | Change the firewall or the network | Network administrator | Not PPG's or the database's administrator |
| 9 | Control the layer below: virtual machine host, cloud account, backups | Host or cloud account owner | Separate accounts for gate and watcher, with separate owners |
| 10 | Steal or use the signing key | The watcher's administrator | Hardware key, two people |
| 11 | Replace the public key in the gate | The gate's administrator | Two people; alarm on change |
| 12 | Set the clock back | The gate's administrator, the time source | A clock that only runs forward, plus the random value |
| 13 | Restore an older copy of gate or watcher | Host administrator | Starts closed; the serial number is also kept elsewhere |
| 14 | Keep a connection open beyond expiry | Anyone already connected | End open connections at expiry |
| 15 | A cache or delivery network that goes on showing pages | Its administrator | None in front of the gate |
| 16 | A fault in the gate that leaves it open | Nobody on purpose | Closed as the default; tests that break it on purpose |
| 17 | Give the watcher a false WAL stream | A superuser with control of the running server, or the computer's administrator | Not fully closable. UNKNOWN |
| 18 | One person holds two of the roles, or can reset another's password, for example through a shared mailbox | That person | Separate people, sign-ins and recovery ways |
| 19 | Two administrators act together | Both | Not closable by technology |
| 20 | Physical access to a machine | Whoever has the key to the room | Depends on the host (`OI-124`) |

**These are the routes that I could find. That the list is complete is UNKNOWN,** because neither the host nor the network is chosen.

**Conclusion: the gate can't be called effective.** That needs each route closed, accepted by you, or shown impossible on the real host, and then tested by someone who didn't build it.

## 7. H-04: option 2 and the superuser's login

### 7.1 Why `NOLOGIN` doesn't end open sessions

| Statement | Label and source |
|---|---|
| `LOGIN` decides "whether the role can be given as the initial session authorization name during client connection", so only at the start | DOCUMENTED: manual, `CREATE ROLE` |
| The server checks it once, when a session starts | SOURCE-LEVEL: `miscinit.c` 849–858 |
| The command that changes an account contains no step that ends sessions | SOURCE-LEVEL: `user.c`, function `AlterRole`, from line 619 |
| The manual doesn't say what happens to open sessions | DOCUMENTED gap; ADR-001 §8.5.2 notes the same for the migration account |
| **Expected: an open superuser session goes on with full power** | INFERRED. PPG has a test that records this for `ppg_migrator` (`pg-window-test.ts` line 230). **I found no saved result in the repository,** and none exists for `postgres`: UNTESTED |

### 7.2 Finding the sessions: the name isn't reliable

The obvious way is the view `pg_stat_activity`, which shows "the user logged into this backend" (DOCUMENTED). **Two cases break it:**

1. **A superuser can give another account's name while connecting.** The setting `session_authorization` may be sent with the connection. The server applies it (`postinit.c` 1197) **before** it fills in the name shown in the view (`postinit.c` 1232, `backend_status.c` 475–491). Only a superuser may do so (`variable.c`, `check_session_authorization`). So the view could show `ppg_app` for a session that can turn back into `postgres`. SOURCE-LEVEL for the order, INFERRED for the result, UNTESTED.
2. **Background processes** can run with superuser rights without any login (SOURCE-LEVEL: `miscinit.c` 894–903).

The login line in the log is written earlier, with the name really used (SOURCE-LEVEL: `postinit.c` 263–273). So the log is the better witness, but it lies within a superuser's reach.

**Therefore: don't look for "superuser sessions". End all sessions.**

### 7.3 A procedure, for your judgement (nothing of it is approved; INFERRED and UNTESTED)

| Step | What | Why |
|---|---|---|
| 1 | Stop PPG. List all accounts with `SUPERUSER`, with and without `LOGIN` | So that no account is forgotten |
| 2 | Take `LOGIN` from **every** superuser account, and put reject lines for them in `pg_hba.conf` | First close the door, then clear the room. Otherwise somebody enters in between |
| 3 | Stop the database server completely and check in the operating system that no PostgreSQL process is left | Ends every session, whatever name it shows. **Experiment 1 showed that a process can stay behind after a crash,** so the check is needed |
| 4 | Start the server in the normal way | — |
| 5 | **Verify from outside:** a login as each superuser account is refused; the list of sessions holds only expected ones; each login line since the start belongs to an expected session | Three signs instead of one. The list needs an ordinary account that may look at sessions; PPG has none for this today |
| 6 | Record the start time, the process list and the results with the watcher | Evidence outside the server |

**Without a restart** it would need `pg_terminate_backend` for every session, with a waiting time. Without one, the function returns true "whether the process actually terminates or not" (DOCUMENTED). And "only superusers can terminate superuser backends" (DOCUMENTED), so the last superuser session, the operator's own, can't be ended and checked by somebody else in the database. **A restart is the clearer way.** INFERRED.

### 7.4 Every account with `SUPERUSER`, and with `LOGIN`

From the setup file `01_cluster.sql` and the check `T1.superuser_only_postgres`: SOURCE-LEVEL. **The installation itself wasn't looked at.**

| Account | `SUPERUSER` | `LOGIN` | Remark |
|---|---|---|---|
| `postgres` | **Yes, the only one** | Yes | `SUPERUSER` can't be taken from this first account (SOURCE-LEVEL: `user.c` 866–871). Only its login can be closed |
| `ppg_app` | No | Yes | |
| `ppg_backup` | No | Yes, but no password set | Reads everything past row-level security today; D-083 is confirmed but not built (DOCUMENTED: issue 2, SD10.2) |
| `ppg_migrator` | No | Only in approved windows (D-082) | Near-total power over PPG's data during a window (DOCUMENTED: ADR-001 §3.6) |
| `ppg_owner`, `ppg_security`, `ppg_provisioner`, `ppg_audit_writer`, `ppg_ddl_logger` | No | No | |
| `ppg_login` | No | Planned | PROPOSED, doesn't exist |

**Other ways to a superuser's power,** which the same check must cover: membership in a superuser account; the roles for reading and writing server files and running programs, which "could be used to gain superuser-level access" (DOCUMENTED: manual, predefined roles); functions that belong to a superuser and run with the owner's rights; libraries loaded at the server's start.

### 7.5 Single-user mode and the operating system

- Somebody who controls the Windows account that owns the database folder can stop the server and start it in *single-user mode*. There, "implicit superuser powers are granted" to the first account, which "does not actually have to exist" (DOCUMENTED: manual, `postgres`).
- The login check is skipped there **on purpose,** as a way to repair mistakes (SOURCE-LEVEL: comment in `miscinit.c` above line 849; `superuser.c` 66).
- `pg_hba.conf` and passwords play no part there. INFERRED: no network connection is made.

**So the trust boundary of option 2 is the operating system.** Whoever controls that account, or is the computer's administrator, isn't stopped by anything inside PostgreSQL. ADR-001 §8.3 says the same: "**Nothing here prevents either.**" (DOCUMENTED). A restart then becomes the sign to watch.

### 7.6 What is a fact, and what needs a test

| Documented or read in the source | Assumed, needs a test |
|---|---|
| `LOGIN` counts only at the start of a session | Open sessions of `postgres` really go on |
| Single-user mode gives superuser power | The only way back after step 2 is single-user mode |
| `SUPERUSER` can't be taken from the first account | PPG, change windows and recovery still work without a `postgres` login. **Opening and closing a window and making test databases use it today; the planned deletion of sessions would too** |
| Ending a session without a waiting time proves nothing | A masked session looks as described in 7.2, and the procedure finds it |
| | Nobody is locked out for good by a mistake |

## 8. H-05: access to the WAL, and D-083

### 8.1 The exact rights needed

| Needed | Label and source |
|---|---|
| An account with `REPLICATION` and `LOGIN`, or a superuser. **No superuser is needed** | DOCUMENTED: manual, `pg_receivewal` and role attributes. SOURCE-LEVEL: `postinit.c` 959–964 |
| A line in `pg_hba.conf` that admits this account for `replication` | DOCUMENTED: manual, `pg_receivewal` |
| `max_wal_senders` above 0 (default 10) and `wal_level` of at least `replica` (the default) | DOCUMENTED: manual, replication settings |
| For a slot: the same attribute is enough | DOCUMENTED: manual, `CREATE ROLE` |
| **No** right on any table or database | SOURCE-LEVEL: such a session connects to no database (`postinit.c` 968–992) |

The manual calls it "a very highly privileged role" (DOCUMENTED: `CREATE ROLE`).

### 8.2 What this account can receive

| What | Label |
|---|---|
| **Every change in every database of the installation,** for all tenants. Row-level security and table rights don't apply | INFERRED from 8.1: no table right is checked |
| **PPG's session rows:** fingerprint of the session token, user number, start and end time. Deleted sessions too, if their creation is in the WAL | SOURCE-LEVEL for the columns: `0002_feature01_tables.sql`. The rest is INFERRED |
| Password fingerprints of PPG's users, and the password data of the database accounts, when they are set or changed | INFERRED |
| **A complete copy of the installation at any time,** with the same account: base backups "are always taken of the entire database cluster", and need the same right | DOCUMENTED: manual, `pg_basebackup` |
| It can also fill the server's disk with a slot that nobody reads | INFERRED from `max_slot_wal_keep_size` |

What a stolen session fingerprint is worth: it "can't be reversed, and it can't be presented as a token" (DOCUMENTED: ADR-001 §9.1). The ADR calls it "**low-value** next to what the same credential already reads", and adds that this is an assessment, not a decision. **So the larger danger here is the password fingerprints and the data of all tenants.**

I found no setting in the manual pages I read that limits physical WAL to certain tables. UNKNOWN whether another product can.

### 8.3 D-083, word for word and in its purpose

D-083: "The backup role cannot read session data. Every new table then needs its own backup grant." (CONFIRMED)

| Reading | Result |
|---|---|
| **The words** | They name the backup role. A watcher's account is another role, so the words don't forbid it |
| **The purpose** | ADR-001 §9.1 chose this option so that the **credential** can't read sessions, not only so that the file leaves them out. A watcher's account could receive them all. **That defeats the purpose** |

**I therefore treat option 4 as in conflict with D-083's purpose until you decide.** It must not be introduced as "not covered by the wording".

**It also breaks rules that PPG has today:** ADR-001 §3.2c, rule 1 (labelled PROPOSED there, but built into the setup), rejects every replication connection; `T1.superuser_only_postgres` allows `REPLICATION` only for `postgres`; `T3a.pg_hba` compares the exact rules; `T3b` expects a rejected replication connection; `pg-dev.ts` line 199 expects the reject line first (all SOURCE-LEVEL). These would have to be **changed by decision,** not loosened to make a check pass.

### 8.4 The ways that I see, without a choice (INFERRED, UNTESTED)

| Way | Effect on D-083 | Consequences |
|---|---|---|
| **a. No WAL leaves the database** | Untouched | Options 4 and 7 in their present form fall away. Changes made and undone would be noticed only by the superuser's login, not by their content |
| **b. A separate, express decision for a watcher's account,** beside D-083 | D-083 stays for the backup role. The new decision says openly that this account can receive session data | All of 8.5 |
| **c. Filter on the server before sending** | Closer to D-083 | The filter runs where the superuser rules, so the evidence is no longer independent. Own code |
| **d. Keep session data out of this installation** | Untouched | A new architecture. Password fingerprints and tenant data would still be in the WAL |

### 8.5 What way b would bring (INFERRED unless marked)

| Subject | Consequence |
|---|---|
| **Security** | A second computer holds what the database holds. Whoever takes it has PPG's data. It needs at least the same protection. The account may be used only from the watcher's address |
| **Transport** | Today the server listens only on its own computer (SOURCE-LEVEL: `pg-dev.ts`). Sending WAL elsewhere needs a network connection with TLS and certificates on both sides. That is a change of its own |
| **Encryption** | The watcher's disk and every copy must be encrypted, with keys that the database's administrator doesn't have |
| **Retention** | Raw WAL only until it has been checked, then delete it. Keep only results: time, position, what kind of change, fingerprint. **Raw WAL must never go into storage that can't be deleted** (option 5). The time is open (`OI-011`) |
| **Access** | A named keeper, not the database's administrator. Each access recorded. No base backups except an approved first copy, and an alarm for any other |
| **Law and contracts** | Personal data would exist in a second place. `OI-034` |

**The decision stays with you. D-083 stays as it is.**

## 9. H-06: the test arrangement

### 9.1 The decisions side by side (DOCUMENTED)

| Source | Exact words | What it fixes |
|---|---|---|
| **D-089** | "Tier P, the identity rule, the larger Tier C, its provisioning path, the evidence export and the deletion safeguards are approved **as written in ADR revision 11 §14.1.**" (my emphasis) | **The place:** §14.1 puts Tier P on "The development instance" |
| **D-091** | "One database per run (Tier P), not one pre-created database, which has no safe reset procedure." | **The number:** one per run |
| **PO-R5-02** | "a test run is one isolated test group with its own fresh database, used once. A test file may contain multiple groups. Every place that currently receives a clean database must receive one on PostgreSQL." | **What a run is:** a group. It also forbids weakening tests "merely to reduce the number of databases" |

**They don't contradict each other.** PO-R5-02 explains the word "run" in D-091. Neither says where the databases lie; only D-089 does. **Moving Tier P therefore touches D-089 only.** INFERRED. PO-R5-02 isn't yet in `DECISION_LOG.md`.

### 9.2 What moving Tier P would change, and what not

What the tools do today is SOURCE-LEVEL. What would change is INFERRED.

| Changes | Doesn't change |
|---|---|
| The PostgreSQL installation in which test databases are made: another data folder, port, mark, passwords | **109 isolated test groups.** My count of 19 December; the complete mapping is still owed to you |
| The template lies there, and must be compared **across two installations** | A fresh database for each group, used once, never shared |
| The address and passwords that the tests get | All 377 existing test cases and their expectations |
| The safety checks that allow only the development installation | Name pattern, run mark, and the rule that only the own database is removed |
| Memory use. Not measured on this PC (`OI-026`) | The runner's duty to check each group's starting state |
| The evidence must name the installation | D-090 (evidence), D-092 (one shared library), no test databases in pilot or production |

**What it would solve:** the false alarm, because no test database is made where PPG serves. INFERRED, UNTESTED. **Test 7c stays a FAIL.**

**What it wouldn't solve:** R1 to R4. And tests there say nothing about the **state** of the serving installation. The read-only checks (Tier R) must go on running against that one.

**"Installation" can mean two things:** a second data folder that uses the same program files, as the throwaway installations do, or a second copy of the programs as well. The first is enough for the purpose. INFERRED. Either way D-073 says "No new installation is authorized", so I don't treat it as covered.

### 9.3 Code and tools that would change (SOURCE-LEVEL; listed only, nothing was done)

| File | Why |
|---|---|
| `app/scripts/pg-lifecycle.ts` | Fixed port 55432, folder and mark. Needs a third profile "test installation" that refuses the other two |
| `app/scripts/pg-test-db.ts` | Connects to the development installation. It compares the template with `ppg` **on the same installation** (`rebuild-template`, `provision`) |
| `app/scripts/pg-dev.ts` | Knows only "development" and "throwaway": folder, port, mark, `pg_hba.conf` |
| `app/db/install/01_cluster.sql`, `02_ppg.sql`, `window_open.sql` | Each refuses an installation without a known mark |
| `app/db/install/checks.sql` | Check of the mark and the expected connection rules |
| `app/test/harness-interlocks.test.ts` | Needs **added** cases for the new profile. The present refusals stay |
| `app/package.json` | Perhaps new command names |
| The test runner | Doesn't exist yet. Issue 2 describes it in SD8.7 and SD8.8 |
| Documents | ADR-001 §14.1 by addendum, issue 3, the build plan |

The serving installation would then **lose** the right to make test databases, and its tool must refuse there.

### 9.4 Equality checks before each test suite (a proposal, INFERRED)

Any difference means: refuse to run.

1. Same PostgreSQL version and same SHA-256 of the program files.
2. Same list of migrations with the same SHA-256 values, in the same order.
3. The same structure fingerprint of both databases, made the same way.
4. The same accounts, attributes, memberships and account settings, passwords left out.
5. The same connection rules and the same server settings that PPG depends on.
6. The same language, sorting and character set, and the same extensions.
7. All setup checks pass on **both**.

**Only port, folder, mark and passwords may differ,** as a named list. Whether these checks find every difference that matters is UNTESTED.

### 9.5 The new approval that would be needed

A new decision by you, which none of the present ones contains. It would have to say all of this:
1. D-089 is changed **only** in the place of Tier P. The rest of §14.1 stays.
2. One further PostgreSQL installation for tests on this PC is allowed, as an exception to D-073's "No new installation is authorized". A-7 covered one.
3. D-091 and PO-R5-02 stay unchanged.
4. The equality checks of 9.4 are a condition, and a failed check stops the tests.
5. Separately: permission for the code changes of 9.3, and for writing the decision and the ADR addendum.

**Until then Tier P stays where D-089 puts it.** The separate test installation is PROPOSED — NOT APPROVED.

## 10. H-07: path P2, a limited exception for B6

### 10.1 Why P2 is a new and separate decision

| Earlier decision | What it accepts | Why it doesn't cover this |
|---|---|---|
| **PO-R4-05 (F-02)** | That somebody with the password of `ppg_login` can open a session without proof of a checked password | SD2.8 limits it: "Only F-02 … No other risk" |
| **PO-R4-19** | "the limitations documented in SD7.5": the stop record on one PC can get lost | It doesn't name account, membership or setting changes, or a superuser's tampering. "It does not mean D-056 has been fully satisfied." |
| **PO-R4-10** | Stopping at each new `ddl_log` number, for development | It concerns changes that the number shows |
| **PO-R5-04 and your review of 19 December** | Nothing | You wrote that the permission doesn't approve "acceptance of the open D-056 risk", and that the risks remain OPEN |

You also confirmed: "A known limitation can only be treated as an explicitly accepted exception if I separately and expressly accept it with defined scope and conditions. An unaccepted limitation remains a blocker." (All DOCUMENTED: issue 2 A7, A8, SD2.8; your messages of 19 December.)

**P2 would therefore be a first acceptance of this risk, not an extension of an old one.**

### 10.2 What P2 would have to contain, if you ever considered it (INFERRED)

This shows the minimum. **It isn't a draft for signature, and I don't recommend it.**

| Point | Content |
|---|---|
| **Risks named one by one** | R1: accounts, memberships, account and server settings, event triggers, changed and put back between two checks. R2: a superuser hides a change. R3: a superuser reads without a trace. R4: the computer's administrator. You could accept some and not others |
| **Scope** | This one PC, Feature 01, made-up data, B6 only |
| **Not allowed** | Real people, real data, pilot, production, other computers, network access to the database |
| **Expiry** | A fixed date, set by you. The two earlier exceptions end with B9 or on 31 March 2027, whichever comes first. **That end doesn't carry over by itself.** No extension without your express approval |
| **Conditions** | Superuser login used only for named tasks, each one recorded; check of the state before and after each use; the limits are tested and reported as limits, never as PASS |
| **Ends early** | When real data appears, the PC is used by others, an unexplained superuser login is found, or a condition is missing |
| **Wording** | D-056 isn't met. No report may say "protected against a superuser" |
| **Follow-up** | What must exist before a pilot, with D-056 as a condition that stays in force |

### 10.3 What would still block B6, even with P2 (DOCUMENTED in issue 2, the Decision Pack and your messages)

1. Issue 3 of Revision 5 isn't written or authorized. Issue 2 contains known errors.
2. The Codex check (PO-R4-27) and your approval of the design (PO-R4-26).
3. The false alarm with test databases (test 7c) is OPEN.
4. B6 can't be accepted before B7 has moved the existing tests and they pass (PO-R4-14).
5. F-02's five safeguards must be built and tested before that acceptance has any effect.
6. Migration `0006` and the account `ppg_login` need your separate approvals.
7. Mitigations 2 and 3 are NOT APPROVED, so the design must say what is in their place, or that nothing is.

**P1 (prove first) and P3 (wait) stay open as well. I prefer none of them here.** P2 is NOT APPROVED.

## 11. Corrected comparison of options 0 to 7

**How to read it.** Every "protects" is INFERRED and UNTESTED, unless it says DOCUMENTED. R1 to R4 are explained in section 2. "Present deviation" means one that is there at the moment of a check. For every option that depends on PPG's own drift check, which isn't built.

### 11.1 Protection and trust

| Option | Protects against | Doesn't protect against | Trust boundary it needs |
|---|---|---|---|
| **0. One PC, limits recorded** | Present deviations. Structure changes made and undone, through the `ddl_log` number | R1 for accounts, memberships and settings. R2, R3, R4 | None. Everybody who controls the PC is trusted |
| **1. One PC, separate Windows accounts** | Removal of evidence that has arrived, by a superuser who isn't the PC's administrator. It needs the watcher of option 4 to notice R1 | R4. R3, except the login. Unnoticed changes to Windows permissions | Between Windows accounts. The PC's administrator is trusted. **With one person in all roles it exists on paper only** |
| **2. No superuser login** (addition) | Use of a stolen superuser password, **once open sessions are gone** (H-04) | Open and masked sessions. Single-user mode. R4. Anything during a window. It shows nothing | The operating system account and the PC's administrator |
| **3. Log on a second computer** | The unnoticed superuser login: an alarm, not prevention | What was done after the login. A line damaged before sending. False lines from R4 | Two computers with two administrators |
| **4. Watcher with WAL** | Hiding lasting or undone changes to tables and accounts (R1, the change part of R2) | R3. Settings files and loaded rules (H-02). Who did it. A forged stream. **It adds a second copy of all data** | Two computers, two administrators, and a watcher account as powerful as the database's data (H-05) |
| **5. Storage nobody can change** (addition) | Later change or deletion of stored evidence. DOCUMENTED by the providers named in the original report | Everything that never arrives or arrives false. It finds nothing | The storage provider and the owner of the account |
| **6. PostgreSQL from a provider** | Your own people being superuser. DOCUMENTED for Azure: "only Microsoft is part of the superuser role" | R1: your administrator can still change accounts. No WAL access there, so no option 4 | The provider, by contract. The holder of your administrator account |
| **7. The combination** | Designed for R1 and the change part of R2, an alarm for a superuser's login, and closing the official door | A compromised PPG server while the all-clear is valid. R3 (alarm only). R4 in part. Two administrators together. Open bypass routes (H-03) | Three places, separate administrators, and a gate, network, domain and keys that PPG's operator doesn't control |

### 11.2 Tests, decisions and what stays OPEN

| Option | Needs independent testing | Needs your decision | Must remain OPEN |
|---|---|---|---|
| **0** | That the drift check stops for each present deviation, and reports the limits as limits | Whether the remaining risks are ever accepted (H-07) | D-056 for R1 to R4. The false alarm, as you decided: this option has no watcher, so it isn't solved, only not triggered |
| **1** | That no account reaches another's files, also after updates. Everything of 4.6 | PostgreSQL as a Windows service (changes D-073). D-083 (H-05). Automatic log reading, which you haven't approved | D-056 against R4. Control of `postgres` (rest of D9) |
| **2** | 7.2, 7.3 and 7.6: open and masked sessions, lock-out, windows and recovery without `postgres` | How `postgres` is controlled (rest of D9). Approval after each database restart | D-056: it prevents, but proves nothing |
| **3** | That the line leaves before it can be damaged. That a damaged or missing line raises an alarm. Mitigation 3 failed such a case (experiment 2, test 10) | Whether a log may be read automatically. Who keeps the second computer. Retention (`OI-011`) | D-056: it shows a login only. Mitigation 3 stays NOT APPROVED |
| **4** | All of 4.6. Each change of 5.1. The reload case of 5.4. False alarms | D-083 and the four ways of 8.4. ADR-001 §3.2c. Retention and place of data (`OI-011`, `OI-034`) | D-056 for reading, for settings files, and against R4 |
| **5** | That deletion is really refused, also for the account's owner. That no personal data gets in | The time of keeping, which can't be shortened. The provider and the place (`OI-034`, `OI-124`) | D-056: it doesn't detect |
| **6** | Which rights your administrator really has. Which logs arrive where. Whether PPG's event triggers work there | The host (`OI-124`). Changes to the approved design, which assumes an own superuser | D-056 for R1. The provider's own access |
| **7** | Everything of 2 to 5. Each route of 6.6, by somebody who didn't build it. Expiry, replay, restart, network failure, recovery | The people and the independent keeper. Length of the all-clear. D-083. Host, cost, and the outside specialist (D-095, A-5) | D-056 until all of that is shown. R3 and R4 stay in part even then |

**No option is chosen here.** Mitigations 2 and 3 aren't options in this table, and none of these options approves them.

## 12. What this report doesn't show

- **Nothing was run.** All protection is desk work.
- That the list of bypass routes, the list of changes in WAL, or the ways to a superuser's power are complete.
- Any price, product or provider. I added none.
- How PostgreSQL behaves when a skilled person changes its running program.
- Data protection law.
- **An independent opinion.** The same author wrote the original, so the same blind spots are possible.

## 13. Sources

**PPG:** `DECISION_LOG.md` lines 149 (D-056), 499 (D-073), 528 (D-083), 534 (D-089), 536 (D-091), and D-082, D-090, D-092, D-095, A-5, A-7; ADR-001 §3.1, §3.2c, §3.6, §8.3, §8.5.2, §9.1, §14.1, tests T3a, T3b, T28; Revision 5 issue 2, A7, A8, SD2.8, SD7.5, SD7.6, SD7.11, SD8.6 to SD8.8, SD10.2, SD11; both experiment reports; your messages of 19 December 2026 (PO-R5-02, PO-R5-04, the review of experiment 2 and the confirmation of the interpretations). Code: the files named in 9.3, `pg-window-test.ts`, `pg-cluster.ts`, `0002_feature01_tables.sql`.

**PostgreSQL 18 manual** (read 19 and 20 December 2026):
[`pg_receivewal`](https://www.postgresql.org/docs/18/app-pgreceivewal.html),
[`pg_waldump`](https://www.postgresql.org/docs/18/pgwaldump.html),
[`pg_basebackup`](https://www.postgresql.org/docs/18/app-pgbasebackup.html),
[`postgres`](https://www.postgresql.org/docs/18/app-postgres.html),
[WAL, §28.3](https://www.postgresql.org/docs/18/wal-intro.html),
[reliability, §28.1](https://www.postgresql.org/docs/18/wal-reliability.html),
[WAL internals](https://www.postgresql.org/docs/18/wal-internals.html),
[WAL settings](https://www.postgresql.org/docs/18/runtime-config-wal.html),
[replication settings](https://www.postgresql.org/docs/18/runtime-config-replication.html),
[continuous archiving, §25.3](https://www.postgresql.org/docs/18/continuous-archiving.html),
[`ALTER SYSTEM`](https://www.postgresql.org/docs/18/sql-altersystem.html),
[`CREATE ROLE`](https://www.postgresql.org/docs/18/sql-createrole.html),
[role attributes](https://www.postgresql.org/docs/18/role-attributes.html),
[predefined roles](https://www.postgresql.org/docs/18/predefined-roles.html),
[`CREATE TABLE`](https://www.postgresql.org/docs/18/sql-createtable.html),
[`COPY`](https://www.postgresql.org/docs/18/sql-copy.html),
[`pg_hba_file_rules`](https://www.postgresql.org/docs/18/view-pg-hba-file-rules.html),
[ending sessions](https://www.postgresql.org/docs/18/functions-admin.html),
[`pg_stat_activity`](https://www.postgresql.org/docs/18/monitoring-stats.html),
[`pg_walinspect`](https://www.postgresql.org/docs/18/pgwalinspect.html).

**PostgreSQL 18.7 source** ([tag `REL_18_7`](https://github.com/postgres/postgres/tree/REL_18_7/src)): `bin/pg_basebackup/` (`pg_receivewal.c`, `receivelog.c`, `walmethods.c`), `bin/pg_waldump/pg_waldump.c`, `backend/replication/` (`walsender.c`, `syncrep.c`), `backend/access/rmgrdesc/` (`heapdesc.c`, `xlogdesc.c`), `backend/access/heap/heapam.c`, `backend/utils/init/` (`miscinit.c`, `postinit.c`), `backend/utils/activity/backend_status.c`, `backend/utils/cache/relmapper.c`, `backend/utils/misc/superuser.c`, `backend/commands/` (`user.c`, `variable.c`), `include/` (`utils/rel.h`, `access/heapam_xlog.h`, `access/xact.h`, `port/win32_port.h`).

**Microsoft:** [`_commit`](https://learn.microsoft.com/en-us/cpp/c-runtime-library/reference/commit). The statements on storage and on Azure come from the original report and its sources.

## 14. Confirmation

- **D-056 remains OPEN:** its protection isn't shown for the risks R1 to R4. The decision itself stays CONFIRMED in `DECISION_LOG.md`, unchanged.
- **Mitigations 2 and 3 remain NOT APPROVED.**
- **Option 7 remains PROPOSED — NOT APPROVED.**
- **P2 remains NOT APPROVED.**
- **The separate test installation remains PROPOSED — NOT APPROVED.**
- **PO-R5-02 and the 109 test groups remain unchanged.**
- **B6 remains BLOCKED.**
- **No code, database, migration, experiment, Decision Log or build-plan change was made.**

**I now wait for your review and your express next instruction.**
