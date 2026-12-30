# OI-017: technical options for the remaining D-056 risks

**19 December 2026. For the Product Owner's decision. This report decides, approves, accepts and changes nothing.**

It was made by reading PPG's documents, both experiment reports, PostgreSQL's manual and source code, and the providers' public pages. **Nothing was run, installed or tested for it.** Every option is a proposal. "Expected" means that a source supports it but nobody has tested it for PPG.

## 1. The answer in short

1. **No safeguard inside PostgreSQL can be the answer.** A superuser (PostgreSQL's all-powerful account, `postgres`) controls everything in there. The makers of pgAudit, the best-known audit add-on, say it themselves: "It is not possible to reliably audit superusers with pgAudit."
2. **One PC can't give the assurance, whatever is installed on it.** Whoever administers the PC controls PPG, the database and every record about both. Separate Windows accounts make it better, but don't change that.
3. **What helps is evidence that leaves the database's computer at once, goes to a computer that somebody else controls, and a stop that the database's administrator can't override.**
4. **The strongest source of evidence I found isn't the server log. It is PostgreSQL's write-ahead log (WAL).** PostgreSQL writes every lasting change to its tables there first. I found no setting that lets a superuser change the watched system tables without it. **It doesn't show reading, changed settings files, or who made a change.**
5. **No single option meets D-056 against a superuser.** A combination (option 7) could, with limits that stay. It needs a second computer **and a second person**.
6. **The false alarm has a clean solution:** run the 109 test groups on a PostgreSQL installation of their own. Then the watcher needs no exception, and creating any database where PPG serves is a real alarm.

**My recommendation is in section 8, and the decisions for you are in section 9.**

## 2. What stays true after your review

| Your decision of 19 December 2026 | State |
|---|---|
| Mitigation 2, PostgreSQL's change counters | **NOT APPROVED** |
| Mitigation 3, automatic monitoring of the server log | **NOT APPROVED** |
| Changes to accounts, memberships, server settings and related things that are made and undone | **OPEN** |
| A superuser's tampering | **OPEN** |
| The false alarm when a test database is created | **OPEN** |
| OI-017 | **Not ready for B6 acceptance** |

**Findings that stay explicit:**
- A superuser can switch both detection methods off before a change, give `ppg_app` the right to ignore Organization separation, and take it back. **Neither method notices** (second experiment, test 11, case d).
- The log method also **failed** to notice a damaged new log line, and raised **no alarm** for the forced crash.
- The counter method noticed the tested crash. **A second crash could reset the counters from zero to zero. That is untested.**
- **Neither method is sufficient for D-056. None of these limits is an accepted risk.**

## 3. What has to be solved

### 3.1 What D-056 says, and what it leaves open

> "When the approved database schema or protected structure deviates from its approved state, the drift check fails closed: stop affected operations, do not report the system as healthy, and require the approved resolution process before affected operations resume. A temporary internet or network outage is not automatically schema drift; offline operation and synchronization are separate product requirements." (`DECISION_LOG.md`, D-056)

D-056 says what must happen **when there is a deviation**. It doesn't say in words whether a deviation that is already undone counts, or against whom the check must hold. You treat both as open D-056 risks, and this report does the same. **It would help to put that into words** (decision 1 in section 9), because the answer sets how much must be built.

### 3.2 Four different risks

| | Risk | Who can do it |
|---|---|---|
| **R1** | Accounts, memberships, account or server settings, or change-log triggers are changed and put back between two checks | Nearly always a superuser. By ADR-001 §3.6 the migration account can't change roles, memberships or server settings. An ordinary account can change a few things about itself, such as the defaults it is allowed to set |
| **R2** | A superuser switches the safeguards off first, or falsifies what they say | A superuser |
| **R3** | A superuser only **reads** | A superuser. Nothing deviates, so D-056's words don't cover it. It is still a serious risk, and `OI-021` and D9 also concern it |
| **R4** | The computer's administrator changes files, logs, the clock, PostgreSQL or PPG itself | Whoever administers the computer |

**On this PC, R2, R3 and R4 belong to the same person,** because one Windows account holds everything (ADR-001 §13: "every credential and data directory sits under one Windows account").

### 3.3 Three questions for every option

1. **Where does the evidence come from,** and can a superuser stop it from being made?
2. **Where does it lie,** and who can change it there?
3. **Who stops PPG?** If PPG decides for itself, whoever controls PPG's computer can make it ignore the alarm.

Mitigations 2 and 3 fail at the first question, and on one PC also at the second.

### 3.4 What a superuser can and can't switch off

| Source of evidence | Can a superuser avoid it? | What it misses |
|---|---|---|
| Change counters, statement log, pgAudit, audit tables, event triggers | **Yes.** All are settings or objects inside the server | Nearly everything, if the superuser wants that |
| **The log line "connection authorized"** at each login | **Expected not at that login.** In PostgreSQL 18's source the line is written before the options of the person logging in are applied. Later logins can be hidden by a change for the whole server | What was done. And a superuser can damage a local log file before it is copied |
| **The write-ahead log (WAL)** | **Expected not, for lasting changes to tables,** when `wal_level` is `replica` (PostgreSQL's default) or higher. Lowering it needs a restart, and PostgreSQL then refuses to start while the sending of WAL is enabled. A change that is rolled back leaves entries too | **Reading. Settings files,** `pg_hba.conf` included: the manual says WAL archiving doesn't restore changes to them. **The account name** of who did it |
| Windows' own security log | Expected not, if PostgreSQL runs under a Windows account of its own without administrator rights | What happens inside the database |

**Two limits hold for all of these.** A superuser can run programs on the server with the rights of PostgreSQL's Windows account (PostgreSQL manual, `COPY`), so in theory they can tamper with the running server itself. And the computer's administrator can do everything.

## 4. The options

Options 2 and 5 are **additions**: they solve nothing alone. Cost levels are my estimates; the prices are in section 4.9.

### 4.1 Option 0: keep one PC and record the limits

| | |
|---|---|
| **What it is** | The present design of Revision 5 issue 2, without mitigations 2 and 3 |
| **Trust boundary** | None. PPG, the database, the evidence and the operator are in one circle |
| **An attacker can** | As superuser: everything in R1 to R3, without an alarm. As the PC's administrator: everything |
| **What it does give** | Once built: a stop for every deviation that is there when PPG checks, and for structure changes made and undone (the `ddl_log` number) |
| **Remaining weaknesses** | R1 to R4 |
| **Cost and complexity** | None |
| **Can it meet D-056?** | **No,** not for the open risks. It meets the words for a deviation that is present at a check, once it is built and tested |

### 4.2 Option 1: one PC, with separate Windows accounts

| | |
|---|---|
| **What it is** | PostgreSQL, PPG and a small watcher each run under their own Windows account. None is an administrator. The watcher receives the WAL and the login lines, and only it can write to the evidence folder |
| **Trust boundary** | Between Windows accounts. PostgreSQL's account can't touch the evidence |
| **An attacker can** | A superuser who **isn't** also the PC's administrator can no longer remove evidence that has been received. The PC's administrator still can |
| **Remaining weaknesses** | R4 completely. R3 partly. In development you hold both roles, so the boundary would exist on paper only. Permissions on one PC also change unnoticed: `PPG_Dev_Evidence` gave read access to a second Windows group, and no check of PPG's reported it until a safeguard refused to write there |
| **Cost and complexity** | No purchase. Medium work: accounts, permissions, the watcher. It changes D-073 (started by hand, not as a Windows service) if PostgreSQL becomes a service |
| **Can it meet D-056?** | **Partly:** expected for R1 and the change part of R2, against a superuser who isn't the PC's administrator. **No** against the PC's administrator |

### 4.3 Option 2 (addition): no superuser who can log in

| | |
|---|---|
| **What it is** | Between approved windows no superuser account may log in, also not from the same PC. If no superuser is still connected, it is expected that the login can be brought back only by stopping the server and starting it in single-user mode, which needs the computer itself. Untested |
| **Trust boundary** | Moves from "knows the password" to "controls the computer" |
| **An attacker can** | With a stolen superuser password: nothing. With the computer: everything, but the server has to stop first. PPG would notice the lost connection |
| **Remaining weaknesses** | It prevents, but shows nothing. A stopped server looks like an outage, so PPG needs a new rule: **after any restart of the database server, approval first.** During a window everything is possible. A mistake can lock everybody out |
| **Cost and complexity** | Low, but every routine step that now uses `postgres` needs another way, also the making of test databases |
| **Can it meet D-056?** | **Not alone.** It makes R1 to R3 much harder, and every superuser login outside a window becomes an alarm without doubt. The rest of D9 (control of `postgres`) is open and would have to be decided with it |

### 4.4 Option 3: send the server log to a separately controlled computer

| | |
|---|---|
| **What it is** | Each log line leaves at once for a second computer that the database's administrator can't enter. It raises an alarm for **every** superuser login outside an approved window, whatever follows, and when the regular sign of life is missing |
| **Trust boundary** | Between two computers **with two administrators** |
| **An attacker can** | Switch the statement log off, as in case d. **But the login line should already have left, so an alarm is expected in case d, and in cases i and j. This is untested.** They can try to damage the line in the short time before it is sent |
| **Remaining weaknesses** | It shows that somebody was there, not what they did. An ordinary log file has no numbering across all lines, so a line removed before sending may go unnoticed. Windows' event log, to which PostgreSQL can write, could be a better carrier; untested. R4: the administrator of the database's computer can send false lines. Approved windows need a separate review. **It must be tested that a damaged line raises an alarm, because mitigation 3 failed there** |
| **Cost and complexity** | Low to medium. Windows has a built-in way to forward events, with a sign of life (Windows Event Forwarding). A second computer and its keeper |
| **Can it meet D-056?** | **Not alone.** With option 2 it is a strong alarm for R1 to R3 against a superuser. It isn't mitigation 3 moved elsewhere: it rests on the login, not on recognising commands. Still, it reads the log automatically, **and you haven't approved that** |

### 4.5 Option 4: an independent watcher that receives every change (WAL)

| | |
|---|---|
| **What it is** | A second computer receives the WAL continuously, with PostgreSQL's own tool (`pg_receivewal`). It looks for every change to the system tables for accounts, memberships, settings, triggers, rights and structure, also if it was undone a moment later. A gap, a lost connection or a restart counts as "not proven safe". It also compares the settings files with fingerprints, and runs the full structure comparison itself, so that PPG doesn't judge its own database alone |
| **Trust boundary** | Between two computers with two administrators |
| **An attacker can** | Break the connection: then an all-clear is missing and PPG stops. Delete WAL that hasn't been sent: a gap, which can be seen because WAL positions follow each other. With great skill, tamper with the running server so that it sends a false stream: not excluded |
| **Remaining weaknesses** | **1. Reading leaves nothing (R3).** **2.** It shows what changed, not who. Options 2 and 3 add that. **3.** Settings files aren't in the WAL, and the file check must come from outside PostgreSQL. **4. The WAL holds all of PPG's data,** password and session fingerprints included. So the watcher needs the same protection as the database. **This touches D-083** (the backup role can't read session data), and it needs a new account with the right to receive WAL, which today's setup check `T1` doesn't allow. **5.** PostgreSQL's reading tool, `pg_waldump`, can't read an unfinished file. On a quiet system that can delay the alarm. **6.** Ordinary maintenance must not cause false alarms; untested. **7.** R4: files changed while the server is stopped leave no WAL; only the comparison of the present state would show them |
| **Cost and complexity** | **High.** The receiving is ready-made. The judging of the changes would be PPG's own work, or a product that I haven't looked for |
| **Can it meet D-056?** | **The best single option.** Expected for R1 and the change part of R2. **Not alone:** not for settings files without the file check, not for R3, only partly for R4 |

### 4.6 Option 5 (addition): storage that nobody can change

| | |
|---|---|
| **What it is** | The watcher's evidence goes to storage that refuses changes and deletion for a fixed time |
| **Trust boundary** | The storage provider. Amazon says of its strict mode that a protected object "can't be overwritten or deleted by any user, including the root user in your AWS account". Microsoft says of its immutable storage that data can't be changed or deleted, "not even by users with account administrative privileges" |
| **An attacker can** | Stop sending, or send something false from the start. They can't change what is there. Amazon names one way left: deleting the whole account |
| **Remaining weaknesses** | It stores and judges nothing. The time must be right the first time, because it can't be shortened. That needs a decision on retention (`OI-011`), and data about people must not be locked in by mistake |
| **Cost and complexity** | Low (section 4.9). A paid account and a decision on where data may lie (`OI-034`, `OI-124`) |
| **Can it meet D-056?** | **Not alone.** It protects evidence that options 3 and 4 have made. Useful where one person might control both the watcher and the database |

### 4.7 Option 6: PostgreSQL run by a provider

| | |
|---|---|
| **What it is** | A provider runs PostgreSQL and keeps the superuser to itself. Microsoft writes that "only Microsoft is part of the superuser role" |
| **Trust boundary** | Between you and the provider |
| **An attacker can** | With your administrator account: not be superuser, **but on PostgreSQL 16 and later still give accounts the right to ignore row-level security,** as Microsoft's page describes. So the change of case d stays possible in this form |
| **Remaining weaknesses** | R1 stays. **Microsoft says that access to the transaction logs isn't available, so option 4 isn't possible there in this form.** The provider's logs lie outside the database, under separate rights; who in your organisation holds these rights decides what they are worth. You trust the provider's staff by contract |
| **Cost and complexity** | Medium. Less to run, but ADR-001 §3 and §8 assume a superuser that you control, so parts of the approved design must be checked or changed. Amazon says that its main account can create event triggers; I found no such statement on the Azure pages I read |
| **Can it meet D-056?** | **Not alone.** It solves most of R4 and takes the superuser away from your own people. With the provider's login and change logs sent to a separate keeper it could come close; not shown |

### 4.8 Option 7: the combination

**Three separately controlled places, and a switch outside PPG.**

| Place | Runs | Who administers it |
|---|---|---|
| 1. Application | PPG | The operator |
| 2. Database | PostgreSQL, without a superuser who can log in (option 2) | The database administrator; may be the operator |
| 3. Watcher | Receives WAL and login lines (options 3 and 4), checks settings files and structure, keeps evidence in locked storage (option 5), gives the all-clear | **Somebody else.** Never the person of 1 or 2 |

**How it fails closed:**
1. The watcher regularly gives a signed all-clear that is valid for a short time.
2. **No valid all-clear, no service.** Silence counts as "not proven safe".
3. If the network is down, PPG waits and recovers without an approval **only if** the watcher then finds no gap and no change. This keeps to D-056, which says that an outage isn't automatically drift.
4. If there is a change or a gap, only the approved recovery opens the service again.
5. **The gate sits in front of PPG and belongs to the watcher's keeper.** So PPG can't serve people through it, even if PPG's own computer has been taken over.

| | |
|---|---|
| **An attacker must** | Control two places with two different administrators, or find a fault in the watcher |
| **Remaining weaknesses** | Two administrators who act together. A watcher that has been taken over gives false all-clears. A superuser who reads during an approved window. Very skilled tampering with the running server or its files before anything is sent (R4, partly). **More stops:** every fault of the watcher or the network stops PPG, also during a tender deadline |
| **Cost and complexity** | **The highest:** a second and third place, a second competent person, a protocol, its tests and an outside review |
| **Can it meet D-056?** | **The only option here that could meet it for R1 and for a superuser's changes,** once it has been built, tested and reviewed. For R3 it gives an alarm at the login, not prevention. For R4 it lowers the risk and doesn't remove it |

**It isn't the same as the outside witness in Revision 5 (H2).** That witness protects PPG's own start-and-stop record. It wouldn't notice a changed database account. Both could run in the same place under the same keeper.

### 4.9 What it would cost to run

Public list prices, read on 19 December 2026 from Microsoft's price service, region South Africa North, before tax. They show the **order of size** only. I don't recommend a provider, and I haven't compared any.

| Item | List price | About, per month (730 hours) |
|---|---|---|
| Smallest suitable virtual computer for a watcher (B1ms, Linux) | 0.0271 USD an hour | 20 USD |
| The next size (B2s, Linux), more realistic for option 4 | 0.0542 USD an hour | 40 USD |
| 100 GB of object storage ("hot", one location) | 0.0219 USD a GB | 2 USD, plus small fees for writing |
| Smallest managed PostgreSQL (B1MS) with 32 GB | 0.0215 USD an hour, and 0.151 USD a GB | 21 USD |

**The computer isn't the real cost. The second person, the building, the tests and the outside review are.** I have no figures for those and don't guess them.

## 5. Comparison

"Yes" always means **expected, not tested.** The second column is what D-056's words ask; the others are the open risks.

| Option | A deviation that is there at a check | R1: made and undone | R2: superuser hides a change | R3: superuser only reads | R4: the computer's administrator | Meets D-056 for the open risks? |
|---|---|---|---|---|---|---|
| 0. One PC, limits recorded | Yes | Structure only | No | No | No | **No** |
| 1. Separate Windows accounts | Yes | Yes | Only if not also the PC's administrator | Alarm at login, same condition | No | **Partly** |
| 2. No superuser login | Yes | Harder, not shown | Harder, not shown | Harder, not shown | No | **Not alone** |
| 3. Log on a second computer | Yes | Alarm at a superuser's login | Alarm at login | Alarm at login | Partly | **Not alone** |
| 4. Watcher with WAL | Yes | Yes | Yes, except settings files without a file check | No | Partly | **Not alone; the best single option** |
| 5. Locked storage | As without it | As without it | Keeps evidence only | As without it | Keeps evidence only | **Not alone** |
| 6. PostgreSQL from a provider | Yes | No | No superuser of yours; your administrator can still make the change | By the provider's login log, if used | Moves to the provider | **Not alone** |
| **7. The combination** | Yes | Yes | Yes | Alarm at login | Partly | **Could, with the limits named** |

Every "yes" in the second column also depends on PPG's own drift check, which isn't built yet.

## 6. Can the single PC ever be enough?

**No, not for a superuser who is also the PC's administrator.** Three reasons, and software removes none of them:
1. **One circle of control.** The PC's administrator can change the watcher, its evidence, the clock and PPG. A virtual machine or a container on the same PC doesn't help, because the same person controls what it runs on.
2. **A remote copy helps only half.** Evidence that has left the PC is safe. But the PC decides what is sent and whether PPG obeys an alarm.
3. **There is one person.** Assurance against an administrator needs a second one. A second computer with the same password holder isn't independent.

**What one PC can give,** once built and tested: a stop for a deviation that is present at a check, protection against mistakes and against PPG's ordinary accounts, and with option 1 also evidence against a superuser who isn't the PC's administrator.

**Development and real use aren't the same question:**

| Assumption | Development on this PC, made-up data | Pilot, real people | Production |
|---|---|---|---|
| People | One person holds every role | At least two administrators, neither able to act for the other | The same, with named deputies |
| Computers | One (D-040) | Application, database and watcher controlled separately | The same, with a tested replacement of each |
| Superuser | Used for setup and tests | No login outside approved windows | The same |
| Evidence | On the PC. **It proves nothing against its administrator** | On the watcher and in locked storage | The same, with decided retention (`OI-011`) |
| If the watcher is silent | There is no watcher | PPG stops; how fast is your decision | The same |
| Test databases | Yes, in an installation of their own (section 7) | **Never** | **Never** |
| What may be said | "Stops on a deviation present at a check", after tests. **Never "protected against a superuser"** | Only what tests on the pilot's own computers and the outside specialist have confirmed | The same, repeated after larger changes |

D-040 covers **development** PCs. A watcher computer isn't one, but whether it fits D-040 is for you to say.

## 7. The false alarm when a test database is created

### 7.1 The cause

The test tools give each new database a mark with `ALTER DATABASE … SET ppg.test_run = …`. PostgreSQL stores it in the same table as dangerous settings. **So the alarm was technically right:** a watched table did change. Issue 2 places test databases on the development installation, where PPG's own database lies too (ADR-001 §14.1, "Tier P"). **The place is the problem, not the watcher and not the tests.**

### 7.2 The ways

| Way | The 109 test groups | Could it hide a real change? | Assessment |
|---|---|---|---|
| **A. A PostgreSQL installation only for tests,** with its own folder, port, password and accounts. PPG never serves from it | Unchanged: 109 groups, each with a fresh database used once | **No.** The watcher has no exception. On the serving installation **every** new database is an alarm | **Recommended** |
| B. Tests stay there, and the watcher accepts an announced change: exact name, number, mark and run | Unchanged | **Yes, partly.** A superuser can imitate the announcement. Counters can't tell an expected change from another one | Not recommended |
| C. Put the mark elsewhere, for example inside the new database | Unchanged in number, but the check that protects against the wrong database must be rebuilt | **Yes.** The database is still created; only the alarm goes away | Not recommended |
| D. Stop PPG or pause the watcher during tests | Unchanged | **Yes.** Everything made and undone during the pause goes unnoticed | Not recommended |
| E. Ignore the settings table, or all test databases | Unchanged | **Yes, badly.** The same table holds the settings of `ppg_app` | Reject |
| F. Use fewer databases | **Weakened** | — | Reject. PO-R5-02 forbids it |

### 7.3 What way A needs

- **A decision.** D-089 approved the test arrangement "as written", with Tier P on the development installation. Way A moves Tier P. D-091 (one database per run) and PO-R5-02 stay as they are.
- **Proof that both installations are equal:** same PostgreSQL version, migrations, setup checks and structure fingerprint, before every suite. Otherwise the tests prove something about another system.
- **A changed test tool.** Today `pg-test-db.ts` is fixed to the development installation on port 55432. It must accept only the test installation and refuse the serving one. The mark that allows tests must not exist on the serving installation.
- **Memory.** Two installations at once may be heavy on this PC with 8 GB (`OI-026`). Not measured.
- **The same PC is enough for this,** because it solves a false alarm and not the superuser risk.

### 7.4 When it counts as solved

**Until all of these have passed, test 7c stays a FAIL:**
1. All 109 groups run on the test installation, and the watcher of the serving installation stays quiet.
2. A database created on the serving installation raises an alarm, **also with a correct test name and mark.**
3. A real account or settings change on the serving installation, made and undone **while the tests run,** raises an alarm.
4. The test tool, pointed at the serving installation, refuses before its first command.
5. No expectation in a test was weakened, and the complete list of all files and groups supports the number 109 (PO-R5-02).

Points 2 and 3 need a watcher that you have approved. **None exists today.**

## 8. My recommendation

This is advice, not a choice made for you.

1. **Pilot and production: option 7 as the target.** Make it a condition for the host in `OI-124`, and have the outside specialist (D-095) review it before anything is built. Every smaller option leaves a named gap.
2. **Within it, put the superuser login first.** Options 2 and 3 together are simple and cover reading too. Option 4 is stronger evidence but much more work, and its data copy needs your decision because of D-083.
3. **Test databases: way A.** It removes the false alarm without any exception.
4. **Development: build no watcher on this PC and claim no protection against a superuser.** It would cost work and prove nothing against the person who controls the PC.

**A consequence you should see clearly.** You said that an unaccepted limitation remains a blocker. One PC can never remove this one. So B6 stays blocked until one of these happens:

| Path | What it means | For | Against |
|---|---|---|---|
| **P1. Prove it first** | A small trial of option 7's core with a second, separately controlled computer, before B6 | Evidence before building | A second computer and person now; perhaps a paid service. A trial in development proves the method, not the pilot |
| **P2. Your express, limited exception** | For made-up data on this PC only, with an end date, as you did for another limit in PO-R4-19. The risks stay OPEN as a mandatory condition before any pilot | B6 can go on once everything else is ready | Development runs without this protection. It is your acceptance of a risk, so only you can give it |
| **P3. Wait** | B6 stays blocked while the host and the specialist are chosen | No exception, no early cost | No progress on B6, for an unknown time |

I lean towards **P2 together with a firm pilot condition,** because the data here is made up and P1 would have to be repeated on the pilot's own computers anyway. **P2 wouldn't mean that D-056 is met.** It isn't in force unless you expressly say so, with your own scope and end date.

## 9. Decisions for you

| # | Question | Choices | I recommend |
|---|---|---|---|
| 1 | Against whom must D-056 hold? | (a) Mistakes and PPG's ordinary accounts; (b) also a superuser; (c) also the computer's administrator | **(b) and (c) for pilot and production.** For development it depends on decision 4 |
| 2 | Which direction for pilot and production? | Options 1 to 7, or none yet | **Option 7** as the target, for the specialist's review |
| 3 | How is the false alarm to be solved? | Ways A to E | **Way A** |
| 4 | What about B6? | P1, P2 or P3 | **P2,** only if you expressly accept it |
| 5 | Who could be the independent keeper of a watcher? | A person or organisation that administers neither PPG nor its database | No recommendation. **Without such a person, option 7 can't work** |

Later, only if you choose option 7: how long PPG may run without an all-clear, who releases a recovery, whether the watcher may receive the full WAL (D-083), and how long evidence is kept (`OI-011`).

**Until you decide, nothing changes:** no third experiment, no issue 3, no code, no database work, no change to the build plan or the Decision Log, no B6.

## 10. What this report doesn't show

- **No option was tested.** Section 5 is desk work.
- That no other way around the WAL exists. I read the relevant places in PostgreSQL 18's source, not all of it.
- That the login line always leaves the computer before a superuser can damage it.
- How long option 4 takes to raise an alarm, and how often it would be wrong.
- Ready-made products for a watcher, and other providers than the two named. I didn't search for them.
- Data protection law and contracts. That belongs to `OI-034`.

## 11. Sources

**PPG:** `DECISION_LOG.md` (D-040, D-056, D-073, D-083, D-089, D-091, D-095); ADR-001 §3.6, §8.3, §8.4, §8.5, §13, §14.1; `OPEN_ISSUES.md` (`OI-011`, `OI-021`, `OI-026`, `OI-034`, `OI-124`); Revision 5 issue 2, SD7.2, SD7.5, SD7.6 and EV3; the reports of both experiments; `app/scripts/pg-test-db.ts`, `app/scripts/pg-lifecycle.ts`, `app/db/install/checks.sql`.

**Public, read on 19 December 2026:**

| Used for | Source |
|---|---|
| WAL comes before every change | [PostgreSQL 18, §28.3](https://www.postgresql.org/docs/18/wal-intro.html) |
| Settings files aren't restored from WAL | [PostgreSQL 18, §25.3](https://www.postgresql.org/docs/18/continuous-archiving.html) |
| `wal_level`: default, restart, conflict with sending WAL | [PostgreSQL 18, WAL settings](https://www.postgresql.org/docs/18/runtime-config-wal.html) |
| Receiving and reading WAL | [`pg_receivewal`](https://www.postgresql.org/docs/18/app-pgreceivewal.html), [`pg_waldump`](https://www.postgresql.org/docs/18/pgwaldump.html) |
| Login lines and the Windows event log | [PostgreSQL 18, logging](https://www.postgresql.org/docs/18/runtime-config-logging.html); source `postinit.c`, branch `REL_18_STABLE`, lines 263 and 1197 |
| When a table change goes to the WAL | Source `rel.h` (`RelationNeedsWAL`) and `heapam.c`, same branch |
| What event triggers don't see | [PostgreSQL 18, §38.1](https://www.postgresql.org/docs/18/event-trigger-definition.html) |
| A superuser can run programs on the server | [PostgreSQL 18, `COPY`](https://www.postgresql.org/docs/18/sql-copy.html) |
| Single-user mode | [PostgreSQL 18, `postgres`](https://www.postgresql.org/docs/18/app-postgres.html) |
| pgAudit and superusers | [pgAudit, README](https://github.com/pgaudit/pgaudit) |
| Forwarding Windows events | [Microsoft, Windows Event Forwarding](https://learn.microsoft.com/en-us/windows/security/operating-system-security/device-management/use-windows-event-forwarding-to-assist-in-intrusion-detection) |
| Locked storage | [Amazon S3 Object Lock](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html), [Azure immutable storage](https://learn.microsoft.com/en-us/azure/storage/blobs/immutable-storage-overview) |
| Managed PostgreSQL | [Azure, access control](https://learn.microsoft.com/en-us/azure/postgresql/security/security-access-control), [Azure, logging](https://learn.microsoft.com/en-us/azure/postgresql/monitor/concepts-logging), [Amazon RDS, event triggers](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/PostgreSQL.Concepts.General.FeatureSupport.EventTriggers.html) |
| Prices | [Azure Retail Prices service](https://prices.azure.com/api/retail/prices) |
