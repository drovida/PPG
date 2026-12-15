# PPG remediation and PF pilot readiness package

**Date:** 14 December 2026 | **Status: DRAFT for Product Owner review. It approves nothing and creates no decision, rule or Open Issue.**

Labels used here:
- **APPROVED:** recorded in `DECISION_LOG.md` or `BUSINESS_RULES.md`, with its ID.
- **PROPOSED:** my recommendation. Not a decision.
- **NEEDED:** a decision that nobody has made.

PostgreSQL behaviour in this document is **expected, not observed**. PostgreSQL is not installed and no test has run on it. *(Later: the local trial of 15 Dec 2026 ran parts of T19 and T25 once on PostgreSQL 18.7, with synthetic data: `04_RESEARCH_AND_AUDITS/OI-017_TRIAL_RESULTS_2026-12-15.md`.)*

> **Update, later on 14 December 2026.** The Product Owner accepted all five recommendations in §10 ("Yes, accept all five"). Results: `DECISION_LOG.md` §2.17. The text below is kept as it was when the decisions were made, so parts of it describe an earlier state:
> - §5: the type-check passed on the exact files of Commit 1. Criterion 7 is met.
> - §6: Commits 1 and 2 were made locally: `b6db5bd` and `4e05aee`. The fingerprints in §6 are theirs.
> - §4: the prototype was built into `app/`, with the start check, for made-up data only. Its folder was removed. Policy values are still NEEDED.
> - §3.5, step 2: the trial scripts are corrected. They are not reviewed and were never run.
> - §7: the detailed scope is in `PF_SLICE_1_SCOPE_2026-12-14.md`.

## 1. Executive summary

| Issue | Result | Status |
|---|---|---|
| Database isolation (`OI-017`) | SQLite cannot do it. Recommended: PostgreSQL with forced row-level security, where the database itself checks who is signed in | **OPEN.** Design ready for a trial decision. Feature 01 stays blocked from merge (D-051) |
| Failed logout record (D-054) | A design, a prototype and 17 tests exist. They pass in a copy of PPG, not in PPG itself | Principle confirmed; **mechanism OPEN.** Needs approval, then policy values |
| Strict type-check (Stage A criterion 7) | It passed twice on 14 Dec 2026, on 39 files. 8 of those files changed later | **Corrected to "partially met".** Needs one approved temporary download |
| Commits 1 and 2 | 34 and 7 files, same lists as before, contents updated | Ready for your decision, subject to §9 |
| PF pilot | No PF function exists. No procurement process exists for a PF to oversee | **Not ready. Not possible with real data in December 2026** |

**One defect was found and fixed.** If the name-correction function was ever given an FCP of another Organization, it changed nothing but still recorded a successful correction. No screen or web request could cause this. It now refuses, and a test covers it.

## 2. Baseline and Git state

| Item | Value |
|---|---|
| Branch and commit | `feature/01-organization-fcp-management`, `2241e38` |
| Staged | 0 |
| At the start | 31 modified and 37 untracked files (68) |
| Now | 31 modified and 43 untracked (74). The 6 new files are this package and the 5 files of `04_RESEARCH_AND_AUDITS/D-054_PROTOTYPE/` |
| Commit 1 / Commit 2 | 34 / 7 files (§6) |
| Not in Commit 1 or 2 | 33 files: 22 planned for a later Commit 3, 2 for a later Commit 4, 3 that stay local, and the 6 new ones |
| Preview | A separate folder outside this repository, synthetic data. It still runs older code until it is restarted |
| Database with real records | `app/.data`. Not opened. Only file dates and fingerprints were compared |
| Test commands | `node scripts/check.ts` in `app` (syntax, module loading, all tests). There is no type-check command |

**Changed since the Codex review before this assignment** (all reviewed since, see §9): `app/README.md`, `app/public/app.js`, `app/src/app.ts`, `app/src/store.ts`, `app/test/organization-country.test.ts`, `app/test/tenant-isolation.test.ts`, `DECISION_LOG.md`, both registers and the requirements matrix.

## 3. `OI-017`: database isolation

### 3.1 What was shown on 14 December 2026 (synthetic, temporary database)

| Check | Result |
|---|---|
| Through PPG, the administrator of Organization A asks for B | Refused |
| Another program opens the SQLite file and reads FCPs without a filter | **It sees both Organizations** |
| That program writes into Organization B | **Accepted.** B then sees the changed name |
| The Organization filter is removed from each of the three FCP queries, in a copy | Tests now fail for all three. SQLite itself stops none of them |

So isolation today depends only on PPG's own code being right. SQLite has no users and no row rules. Its triggers protect records against some mistakes, but a trigger cannot filter a read, cannot know who is signed in, and can be removed by anyone who can write to the file. **Neither triggers nor application filters are database-level isolation.**

### 3.2 Options

| Option | Organization isolation in the database | FCP boundary (D-062) | Cost and fit | Verdict |
|---|---|---|---|---|
| Keep SQLite | No | No | None | Development only |
| One SQLite file per Organization | Partly: separate files, but one process can open all of them | No. 462 FCPs share one Organization (D-069) | Global code uniqueness (D-065) and upgrades become harder | Reject |
| **PostgreSQL, one schema, forced row-level security** | **Yes** | **Yes**, with a second rule | No licence fee. Needs database administration, backups and about 0.6 GB of memory for the trial (estimate) | **Recommend** (matches D-060) |
| PostgreSQL, one database per Organization | Yes | No, still needs row rules | More databases to run; cross-Organization rules are hard | Reject |
| MySQL or MariaDB | No built-in row-level security | No | Views could imitate it, with gaps | Reject |
| Microsoft SQL Server | Yes, has row-level security | Yes | Licence cost or edition limits; a new design from the start | Fallback only |
| Managed PostgreSQL (hosted) | Same as PostgreSQL | Same | Less administration, monthly cost, data leaves the PC. Hosting country not decided (`OI-034`) | Later hosting choice, same design |

The comparison of other products rests on general knowledge, not on tests or price offers.

### 3.3 Recommended architecture

It builds on `PPG_OI-017_ADR_rev10_DRAFT.md` (ADR) and `PPG_OI-017_FCP_SEPARATION_rev11_INPUT_DRAFT.md`.

1. **PPG signs in to the database as `ppg_app`**, a role that owns nothing, cannot bypass row rules and cannot read sessions, password hashes or the audit table directly.
2. **Every transaction carries the session token and the requested Organization.** The database looks up the token itself. It accepts the Organization only if that user is a member.
3. **`tenant_guard`**, a restrictive rule on every tenant table: the row's Organization must equal the one the database has just confirmed. The rule also binds the table owner (forced).
4. **`unit_guard`**, a second restrictive rule on every FCP table: the row's FCP must be one the user is approved for. Organization administrators get nothing from it by default (D-063).
5. **Composite keys** tie each record to its Organization and FCP, so a child record cannot point across a boundary.
6. **A release check** compares roles, rules and functions with the approved list. PPG refuses to serve if they differ (D-056).

**Your questions**

| Question | Answer |
|---|---|
| Why does isolation hold? | The database decides from a verified session, not from what PPG claims |
| What if a query leaves out the Organization filter? | It returns only rows of the confirmed Organization. Without a valid session it returns nothing |
| What if someone connects directly as `ppg_app`? | No rows without a valid token. With a stolen token, only what that user may see |
| What if someone has the owner, migration, backup or superuser login? | **They can read or change everything.** This can be limited by custody and detected, not prevented |
| How is D-062 enforced? | By `unit_guard`, separately from `tenant_guard`, and tested with each one removed in turn (T36) |
| Who tests it independently? | Codex for the design and code; an outside specialist before the pilot (D-060 planning approvals). No specialist is engaged |

### 3.4 Where the draft ADR no longer matches later decisions

Found in this assignment. The ADR was not changed. Revision 11 must settle each one.

| # | ADR says | Later decision |
|---|---|---|
| 1 | FCP uniqueness is per Organization (§4.4 table, §12, T19) | D-065: FCP **codes** are unique across all of PPG. The refusal reveals that a code exists, which D-065 accepts. Names stay unique per Organization |
| 2 | The administrator list returns ID, name and date | D-068: also country and code format, plus a function that fills a missing value once |
| 3 | No country rules | D-070: the database refuses a country that is not approved |
| 4 | No FCP name correction | D-066: name only, with a reason |
| 5 | Never replace or delete a record: only truncation is covered | D-065 and the 13 Dec rules: an FCP is never deleted, moved or re-coded |
| 6 | T23 counts 108 existing tests | Now 345 |
| 7 | The FCP draft places the PF in a separate oversight organization | D-069: PFs are persons directly under the Organization. `BR-ORG-06` (PROPOSED) conflicts with this |
| 8 | No design for PF access. The FCP draft itself says that one active FCP per request is not enough for a PF | `BR-PF-08` (CONFIRMED): the PF oversees a whole cluster. A read path is proposed in §7.3 |

### 3.5 Implementation sequence and approvals

| Step | Work | Your approval |
|---|---|---|
| 1 | Design: ADR revision 11 (the eight points above, login redesign, PF path), then a Codex design review | None to write it. The review must be named |
| 2 | Beside step 1: accept the trial plan, then correction of the nine script differences, then a Codex review of the scripts | Trial approvals 1, 2 and 3 (`PPG_OI-017_LOCAL_TRIAL_PLAN_v1.0.md` §10) |
| 3 | Commit the plan and scripts | Trial approval 4 |
| 4 | After steps 1 to 3: download, install and run the trial (T19, T25(6)), synthetic data only | Trial approval 5. The PC needs 2 GB of free memory; on 14 Dec it had 1.2 GB |
| 5 | Decide the remaining ADR items and approve the ADR | Yes, separate. This is where PostgreSQL is adopted |
| 6 | Move Feature 01 to PostgreSQL, run all tests, Codex review | Yes, separate |
| 7 | Merge Feature 01 | Yes, separate (D-023, D-051) |

### 3.6 Migration and rollback plan (not executed)

**First run: synthetic data only.**
1. Freeze changes. Make an encrypted backup of the SQLite file and prove that it restores.
2. Build the empty PostgreSQL database from reviewed scripts and run the release check.
3. Copy in one transaction, in this order: users, Organizations, memberships, FCPs, audit events. **Every column is mapped by name, and the run stops if a column has no target.** That includes the country and code format of each Organization (D-068, D-070), also when they are empty, and the actor role of each audit event. IDs, codes, names, dates and audit order are kept exactly. Sessions are **not** copied; everybody signs in again.
4. Stop and undo if any row count or any fingerprint over all columns of a table differs, if a code appears twice, if a record has no parent, or if a rule refuses a row. Nothing is repaired automatically.
5. Run the isolation tests, then the Feature 01 tests.
6. Switch PPG to PostgreSQL. Keep the SQLite file read-only.

**Rollback.** Before any new record is written: switch back to the untouched SQLite file. After new records exist: do not switch back, because they would be lost. Correct forward, or restore the PostgreSQL backup.

**Real records are a separate decision.** Their use is not authorized, and how to handle them is not decided (`DECISION_LOG.md` §2.16). Records in `app/.data` may also contain values that break the new rules; only an authorized check can tell.

**Backup and recovery evidence required:** an encrypted dump without sessions; a restore into a separate instance; T1 to T4, T22 and T24 on the restored copy; measured recovery time. RPO, RTO and the responsible person are NEEDED (`OI-022`).

### 3.7 Security tests and acceptance criteria

`OI-017` can close for Feature 01 when **all** of these are true, on the approved version, with saved evidence:

1. With no filter in the query, a user of A gets zero rows of B, and cannot insert, change or delete them (T6 to T9).
2. Another user's, an expired and a revoked token give nothing beyond their own rights (T10, T11).
3. `ppg_app` cannot reach sessions, password hashes or the audit table, change roles, or alter a rule (T12).
4. Another Organization's record and a missing record give the same answer (T15, T19), except an FCP code already in use (D-065).
5. Connection reuse leaks nothing (T20).
6. Each planted change to a role, rule or function stops PPG (T22).
7. All Feature 01 tests pass with unchanged expectations, except where an approved decision changes them (T23).
8. The migration kept every value of every column, and backup, restore and rollback were performed, not only described (T24, T27).
9. Codex reports no open Critical or High finding.

Before any feature stores FCP procurement data, also T29 to T36 (D-062, D-063), plus PF tests (§7.6).

### 3.8 Remaining risks

- The owner, migration, backup and superuser logins can read everything. On one PC, one Windows account holds all of them.
- A taken-over PPG can use every token that it receives.
- The database statistics may hint at other tenants' values (ADR D18). The trial measures this.
- File storage, search, exports and offline copies need the same separation and have no design.
- One person cannot review their own work. Independent review is part of the control, not an extra.

## 4. D-054: failed logout record

**APPROVED (D-054, option B):** end the session anyway, record the failure separately, monitor and investigate it, tell the user the truth, never claim that the audit event was saved.

**Built today:** the session ends, the user is told, no false success. **Missing:** the separate record and the monitoring. Only the server console shows the failure, without the user or a fixed format, and it is lost when the window closes.

### 4.1 Why it was not built into PPG

D-054 says the mechanism "still needs technical definition and review". Approving that definition is your decision, so I built a prototype beside PPG and did not change PPG's logout.

### 4.2 Design (PROPOSED; prototype in `04_RESEARCH_AND_AUDITS/D-054_PROTOTYPE/`)

| Topic | Design | Prototype |
|---|---|---|
| Separation | A separate file, named by a setting, outside the repository and not in the database. For the pilot: another disk **and** a copy on another computer | File: yes. Second computer: no |
| What is recorded | Five fixed fields: event name, time, user ID, cause from a fixed list, fingerprint of the line before | Yes |
| Never recorded | Password, token, session ID, e-mail, name, IP address, error text, anything typed by a caller | Yes, tested |
| Injection | The user ID must be a valid ID and the cause comes from a fixed list, so nobody can add a line | Yes, tested |
| Order of work | First end the session and write the audit event **together**. Only if that fails, end the session alone and write the separate record | Yes, tested. It also closes a small gap: today a crash between the two steps ends a session with no record at all |
| Tampering | Each line holds the fingerprint of the line before. A changed, removed, inserted or moved line is found, **except a change of the last line** | Yes, tested |
| Changed last line, cut-off end, rewritten or deleted file | Found only when the last fingerprint is kept somewhere else. The daily check must therefore compare with a copy kept elsewhere | Yes, tested, including the limit |
| Disk full, no permission, missing folder | The record answers "not saved", never stops the logout, and PPG prints a fixed warning | Refused writing: tested. A full **database**: tested, the event is recorded with the cause "disk full". A disk too full for the separate file as well: not tested |
| Database busy, or a change that cannot be undone | Nothing is certain, so PPG never says "signed out". When busy, the user is asked to try again and stays signed in | Yes, tested |
| Service stopped | Nothing is recorded while PPG is down, and nobody can sign out then. Outside monitoring must notice that PPG is down | No |
| Recorder failure | Last resort: one fixed warning on the server console, without data. With both failed, **the event can be lost** | Yes, tested |
| Start check | PPG tests at start that the file can be written, checks the chain, and shows the number of events | No |
| Monitoring and alerts | Any new event or any chain problem is an alert. Who receives it is NEEDED | Check function only |
| Reading it | No screen and no web address in PPG. D-057 asks that reading audit events is itself recorded. A plain file cannot do that; Windows or the second computer must | No |
| Investigation | Note the time, user ID and cause; compare with the last audit events and the disk state; write a conclusion in a separate record; never edit the file | Procedure only |
| Recovery | After the cause is fixed, the missing logout stays missing in the audit trail. It is never added later as if it had been on time | Rule proposed |

**Limit that no design on one account can remove.** If PPG, the database and this file belong to the same Windows account, whoever controls that account can change all three. Real protection needs a second account or a second computer that PPG can only add to. This belongs to the hosting decision.

### 4.3 Status

- Prototype: 8 tests. Wired into a copy of PPG: 9 more, and all 354 tests pass there.
- The first Codex review found three faults: a changed last line was not mentioned as a limit, the cause was not checked against the fixed list, and PPG could say "signed out" when the database could not undo a failed change. All were reproduced with a test and corrected (§9). The second review asked for one more test, for a failure at the last step of saving. It was added and passes without a change to the prototype.
- **D-054 is not resolved.** Its principle (option B) is confirmed. Its mechanism is open.
- NEEDED before the pilot, not supplied, not invented: who investigates, who may read the record, how long it is kept, how it is deleted, who gets the alert.

## 5. Stage A criterion 7: strict type-check

| Question | Answer |
|---|---|
| Is there a compiler in the project or on this PC? | No. No `package.json` dependency, no `tsconfig.json`, no compiler in the usual program folders |
| Does `scripts/check.ts` check types? | No. It checks syntax, module loading and tests, and says so itself |
| Did the strict check ever pass? | **Yes.** 14 Dec 2026 at 11:15 and at 12:20: exit code 0, no errors, 39 files |
| Does that cover today's code? | **No.** 8 of the 39 files changed after 12:20 |
| Correction made | "Met" became "Partially met" in `DECISION_LOG.md` §2.16, and the count "7 of 8" became "6 of 8". The matrix, gates file and Blueprint now agree. D-070 is unchanged |

**Exact check, when approved.** In a temporary folder outside the repository, from the npm registry, without install scripts: `typescript@7.0.2`, `@types/node@26.6.12`, `undici-types@8.9.0`. Then run `tsc --noEmit` with `strict`, `erasableSyntaxOnly`, `verbatimModuleSyntax` and `allowImportingTsExtensions` on `app/src`, `app/scripts` and `app/test`. A planted error must be found first. The folder is deleted afterwards. Criterion 7 is met only with exit code 0 on the fingerprints in §6.

## 6. Commits 1 and 2

**Nothing is staged or committed.** Both lists are the same files as in the last review. No secret, password or real record was found in them, and no local path of this PC.

| | Commit 1 | Commit 2 |
|---|---|---|
| Content | Feature 01: country, code format, name correction, safeguards | Governance records for the same work |
| Files | 34 | 7 |
| Known open points | Types not checked; D-054 record missing; no database isolation | Both registers name this package and the prototype, which are not in this commit |

Recommended order: type-check (§10, decision 1), then Commit 1, then Commit 2. One small known fault stays in Commit 1: if the database has already undone a failed change by itself, the console shows the wrong cause. No data is affected, and the D-054 patch corrects it. **Neither commit permits a merge.**

<!-- MANIFEST -->
Fingerprints of the files as they are in the working folder:

**Commit 1: 34 files**

| File | State | SHA-256 |
|---|---|---|
| `app/README.md` | changed | `da2ada5dcbb4461b0b90733d153525f640b8b5d8d92a2da00a6ca36540ee7315` |
| `app/public/app.js` | changed | `55c7f002d532544caa37217d2a4efafccc916500bd4b0fd36fe5355ac32149db` |
| `app/public/index.html` | changed | `174ecedc7e17b9dce645aec0a0163160665c2e426b06edaf34a5f3d6c5e35d86` |
| `app/public/style.css` | changed | `f80c417cd756f292f079cb3cc7be11e238d300211220c88cc9cf0c52cac1c662` |
| `app/scripts/seed-dev.ts` | changed | `32ea49fab515b00d09023a6a365a1d66c7baf6012b5ef3b38ce6c47a8d553345` |
| `app/src/app.ts` | changed | `e8ea2af106f2fc6b0ca51a6e474aa45531fbbf771a753e9dc85ed62dee4fd9f4` |
| `app/src/code-formats.ts` | new | `c936c084861270070f85108399e8abb6da78dae64f2fcd1770b70c695ebd6222` |
| `app/src/config.ts` | changed | `ffc927e786ba36772e1e652bba1ead9b08b05a7858c88e1d97cbbf80070fc247` |
| `app/src/countries.ts` | new | `bee62121681bb37dd502ed3209b524b9db295bdc5762f5425f24cc8fa717f17e` |
| `app/src/db.ts` | changed | `2c58f9a1ad35a8e390b798868d182045244262a3c72c2e0d7c9c393358ecf069` |
| `app/src/server.ts` | changed | `b864bf3528f893c3a966233f7027b397585ec665bce10dbc5e6e131e4f0cbc38` |
| `app/src/store.ts` | changed | `2cd95ba5e59ed0887b9dac1a4ba8dc99dc814252252a75e757e5e346e4a9d4f1` |
| `app/src/validation.ts` | changed | `4536ac23cccb139c47f2db7c06a3b892621fafcb98760c9c0fc93c59be5f6e86` |
| `app/test/admin-email-rules.test.ts` | changed | `8e315269ee380813467d2f9d7b453e449eaba5e61b8bbf40f35b6f45c265321c` |
| `app/test/audit-auth-events.test.ts` | changed | `80c6ba5ed98994d22203d656740ec10de07a5720b03fa92ca768aa053e3117cf` |
| `app/test/browser-fcp-details.test.ts` | new | `d2172a3d171bbcb704742534628ec18065e3ce1c027f7dfbf15fa124e1dc0f76` |
| `app/test/browser-logout.test.ts` | changed | `0554cacae8ba299086d5e38e887b3e6922fbce0a4315590693d56430be4bd677` |
| `app/test/browser-navigation.test.ts` | new | `2142142e356ece5b0669fe53ecab97c9e0d07bc39c6ec3afd40e816e3c6c3522` |
| `app/test/browser-page.ts` | new | `b1cdec66346ee7ae37d0faeb8744f050ccc8b2d62bc85af5d248e0d73ea71e75` |
| `app/test/country-approval.test.ts` | new | `20d23da7218e1b61359a4670b75e63ee23b09ce5f751520ddc0a8f7192a67a41` |
| `app/test/database-lock.test.ts` | new | `cc922b98134125bf14b07a7f10ae218054d08b5cdd3ee89c9fb8a238205e4c5b` |
| `app/test/fcp-code.test.ts` | new | `d43a135cb36277b0579e03b29c9c096f196d06f9936ee6e283f6a880dcd4be09` |
| `app/test/fcp-name-correction.test.ts` | new | `db19f2fdac706017b7916cc6c41f0992e4ffd91ac95288d8ac5e1e79779e9e09` |
| `app/test/helpers.ts` | changed | `437a8aebc85e259c6051500f723b275484913867e38a5df0369268f3ae60f633` |
| `app/test/input-encoding.test.ts` | new | `aa1bf584e455ffbb86df6329d54aae3da6148c725778bc80d1198404fbb4165f` |
| `app/test/malformed-address.test.ts` | new | `6ec98a1041936426709e59f59b5bc0bfdf746794a5f7878f566d09cd9dbb7ad7` |
| `app/test/name-rules.test.ts` | changed | `2e764aef0fc6d8950891923492604b41e9cbf189eea79e402a86cbc85c7bdb80` |
| `app/test/organization-country.test.ts` | new | `a0ea11dda11fc3f15972d0049e11520bca3afdb5ee3753406824a6daf10eeb38` |
| `app/test/organization-name-upgrade.test.ts` | changed | `7f5f6c6e09f5f1a96e14df007043c61249a6c45a139b07b2590a4045dc4ae3aa` |
| `app/test/organizations.test.ts` | changed | `d0d0c3e7006836eae3f5b9f30637d262a49e6d39902d3429b20d224c84c0954a` |
| `app/test/record-replacement.test.ts` | new | `8aa77982c3214614847ecda8d2b1c62b7111562466e9bd58a34a5c9dd555d83a` |
| `app/test/startup-safeguard.test.ts` | new | `05807d7603be600112166a14b5b98dcc4d4f4ec7fa225668bb4002782cfe8c2d` |
| `app/test/tenant-isolation.test.ts` | changed | `1d51dafd09bb8063206737282bf2271cb722d3a9d80096c03b29cfd01bd1c4d5` |
| `app/test/validation-and-safety.test.ts` | changed | `6b53b50f8c91a0e054ca9f612b818e95aa52b1789e2e3b1a8e01356bd27dbeeb` |

**Commit 2: 7 files**

| File | State | SHA-256 |
|---|---|---|
| `06_EXECUTION_READINESS/REQUIREMENTS_COMPLETENESS_MATRIX.md` | changed | `93cb3361f01e2c55b53e85e01e565266e2e05536b39b2d206641570bc258141e` |
| `BUSINESS_RULES.md` | changed | `2b67ce892cd31dc8b736d805c113a460a5ce586618dbee3a93c05d325255d5bb` |
| `DECISION_LOG.md` | changed | `c85576fbf5d15819e2f429e08f1dd2504d0ba73747a3204361d94c0c2f3add6c` |
| `DOCUMENT_REGISTER.csv` | changed | `7f70df446e0d97a6ec6d19e4a63416d0c8b9edffa244e5f039c8c5c52f46582e` |
| `DOCUMENT_REGISTER.md` | changed | `510949fc6e378bb2abb2440b4348c70839825a97ae8202de8f09292d2e4451c5` |
| `IMPLEMENTATION_ROADMAP.md` | changed | `3ff774f1c1cc37fbf9e287dc090b4e7b8c4c0806d9acfe241e798b7bbc3af396` |
| `OPEN_ISSUES.md` | changed | `112b333b3c6a9012f74af5eddec642af48318130e1711cc15878c5e73e56aefd` |
<!-- /MANIFEST -->

## 7. PF pilot scope

### 7.1 What exists

**No PF function exists in PPG.** Feature 01 knows platform administrators, Organization administrators and members. More important: there is no plan, tender, proforma, evaluation or award in PPG. A PF who signed in would have no process to oversee.

### 7.2 Requirements

| Topic | APPROVED | PROPOSED here | NEEDED |
|---|---|---|---|
| Identity | A PF is a person directly under Compassion Rwanda (D-069) | One personal account per PF. A PF is not an Organization administrator and not FCP staff | Official title and limits of authority (`OI-027`) |
| Assignment | Access only to the assigned cluster or a recorded delegation (`BR-PF-11`). All 462 FCPs belong to Compassion Rwanda through their PFs (D-069) | One responsible PF for each FCP at a time, with start and end dates. Records are ended, never overwritten | Who assigns PFs to FCPs. Whether two PFs may share one FCP |
| Staff approval | The PF approves every FCP staff assignment before it takes effect (D-064) | Administrator asks, PF approves, nobody approves for themselves | Who approves when the PF is absent (candidate 21) |
| What the PF sees before opening | Progress, deadlines, status, exceptions (`BR-PF-08`). Never sealed bids, prices, attachments, supplier identity or bank data (`BR-PF-09`, D-044) | A separate read path with only approved progress fields | Field-by-field list (`OI-103`) |
| What the PF sees after opening | Only what the assigned oversight needs (`BR-PF-10`) | Each extra field permitted and logged separately | Same list; meaning of "opening released" (candidate 6) |
| What the PF may do | Advice and decisions as new records with author, time, reason and evidence (`BR-PF-03`, `BR-PF-05`, `BR-PF-12`). No edits of bids, prices, opening or audit records (`BR-PF-04`) | Nothing more in the first release | Award and above-budget authority (K2, K5, `OI-105`, `OI-038`) |
| Delegation | Time-limited, justified, approved, logged (`BR-PF-11`) | Ends by itself; the deputy acts under their own name | Who approves it |
| Supervision of PFs | Higher levels may receive reports when authorized, not management access (D-069) | None in the first release | Who supervises PFs, and which reports |
| When the PF changes | — | Past decisions keep their author. The old PF loses access on the end date. The new PF sees the FCP's process history | Confirm the last point |
| Audit | Authorized roles only, reading is recorded (D-057). No typed text in refusals (D-055) | Record every PF assignment, delegation, refusal and decision | Who may read it; retention (`OI-011`) |
| Offline | Work must continue during outages (D-061) | First release: the PF needs a connection for approvals and protected data. Only drafts of advice may wait on the device | Offline scope (candidate 19) |
| Data minimization | Least privilege (`SECURITY_GOVERNANCE.md` §12) | PF account: name, work e-mail, assigned FCPs. Nothing else | Data-protection review (`OI-034`) |

### 7.3 How the database would enforce it (PROPOSED)

A table of PF assignments with dates, changed only through a checked function. The PF does **not** use `unit_guard` and never gets FCP staff rights. A separate, read-only source holds only approved progress fields, with its own rule: the FCP must be in the PF's current assignments. Sealed data is not in that source at all, so a mistake in a screen cannot show it.

### 7.4 Smallest useful pilot, in two slices (PROPOSED)

- **Slice 1, people:** PF accounts, PF-to-FCP assignment, the PF's own FCP list, and approval of FCP staff (D-064).
- **Slice 2, process:** PF progress view of the first procurement feature. It cannot start before that feature exists.

Slice 1 proves identity, assignment, separation and audit with little data. It does not test procurement oversight, and must not be presented as such.

### 7.5 Dependencies

| Needs | Why |
|---|---|
| `OI-017` closed, then Feature 01 merged | PFs cut across FCPs, so a mistake would expose many FCPs at once |
| Accounts: invite, deactivate, password recovery, sign-in limits, MFA (`OI-021`) | Today, users come only from a script |
| D-054 and the audit reading rules | A PF's decisions must be traceable |
| Written authorization (`OI-004`) | Needed before real people and real FCPs take part |

### 7.6 Acceptance tests for slice 1 (synthetic)

1. A PF sees exactly the assigned FCPs, through the screens, the web interface **and** direct database queries.
2. A PF assigned to FCP A gets the same answer for FCP B as for an FCP that does not exist.
3. An assignment that has ended, or has not started, gives nothing from the next request.
4. A delegation stops by itself at its end time and is recorded.
5. Nobody can approve their own assignment, and an Organization administrator cannot approve in place of the PF.
6. After a PF change, old decisions keep their author and the history is complete.
7. If the audit event cannot be saved, the approval does not take effect.
8. A PF cannot become Organization administrator or FCP staff by any route.
9. With 462 synthetic FCPs and 40 synthetic PFs, the list stays usable. The number of PFs is an assumption.

### 7.7 Pilot operation (nothing exists yet)

| Item | Minimum before real use |
|---|---|
| Training | A one-page guide and one practice session with made-up data for each role |
| Support | A named operator and deputy, with hours (candidate 24) |
| Incident response | Who is called, how access is stopped, who informs the Organization, one practice run |
| Rollout | One PF and their FCPs, then the 11 FCPs, then a review before any expansion |
| Rollback | Stop access, keep all records, continue on paper, restore from a tested backup |

## 8. Test and security results (14 December 2026)

| Run | Result |
|---|---|
| New isolation test, before the fix | 1 failed, as expected |
| Isolation and name-correction tests, after the fix | 41 of 41 pass |
| **Full check on the final code** | **345 of 345 pass**, 39 TypeScript files parsed |
| Organization filter removed from each FCP query, in a copy | 3 and 4 tests fail. The third was not noticed (0 fail) until the new test was added; now 1 fails |
| New D-054 tests, before the corrections | 1 of 8 and 2 of 8 failed, as expected |
| D-054 prototype alone, after | 8 of 8 pass |
| D-054 prototype wired into a copy of PPG, after | 354 of 354 pass |
| SQLite opened by another program | Reads and changes both Organizations (§3.1) |
| Strict type-check on the final code | **NOT RUN** (§5) |
| PostgreSQL isolation tests | **NOT RUN**, not installed *(on 14 Dec 2026; parts of T19 and T25 ran in the trial of 15 Dec 2026)* |
| Preview and real-record databases | File fingerprints unchanged. Nothing was written to either |

## 9. Independent review (Codex)

Codex CLI (model `gpt-6-luna`) read all 41 files of both commits, this package and the prototype, read-only, in a separate copy without any database. It ran no tests.

**First review, 14 December 2026:** Commit 1 APPROVE WITH CONDITIONS, Commit 2 APPROVE WITH CONDITIONS, merge NOT READY, prototype and package not yet fit to propose. No finding blocks a local commit.

| # | Finding | Severity | Result |
|---|---|---|---|
| 1 | Prototype: a change of the last line is not noticed without a fingerprint kept elsewhere, and the cause was not checked against the list | High | Confirmed. Cause check corrected, limit documented and tested (§4.2) |
| 2 | Prototype: if the database cannot undo a failed change, PPG could wrongly say "signed out" | High | Confirmed with a test, corrected |
| 3 | Package: the migration plan did not name country and code format | Medium | Corrected (§3.6) |
| 4 | `app/README.md` named an undefined "Gate 6b" | Low | Corrected. The only change in Commits 1 and 2 after this review |
| 5 | Package: the order of design and trial differed between §3.5 and §12; mismatch 8 and the D-054 status were imprecise | — | Corrected |

**Condition for Commit 1:** the strict type-check on the exact files, before any merge.

**Second review, 14 December 2026, on the corrected files:**

| Item | Verdict |
|---|---|
| Commit 1 | APPROVE WITH CONDITIONS for a local commit. Before any merge: the strict type-check and the Product Owner's gate |
| Commit 2 | APPROVE WITH CONDITIONS for a local commit. Before it is shared or merged: the two registers name this package and the prototype, so these files must be committed too or the rows removed |
| Merge | NOT READY |
| D-054 prototype | Fit to propose for development with synthetic data. Not ready for a pilot |
| This package | Fit for the Product Owner's decision |

Findings 2 to 5 are RESOLVED. Finding 1 is PARTLY resolved: the prototype does not keep the last fingerprint in a second place itself, which §4.2 states. Codex confirmed all 41 fingerprints and found no new defect. After this review only this package and one prototype test changed. Commits 1 and 2 did not.

Claude wrote all of this work. Claude's own checks are not an independent review.

## 10. Decisions needed from the Product Owner

Only decisions that unblock the next work. Policy values for the pilot are listed in §4.3 and §7.2 and can wait.

| # | Question | Recommended answer | Why | If not | Then I can |
|---|---|---|---|---|---|
| 1 | May I download the three type-check packages once, temporarily, outside the repository (§5)? | **Yes** | It is the only way to prove criterion 7 for this code | Criterion 7 stays partially met, and Commit 1 goes ahead without type evidence | Run the check, fix any error, record the result |
| 2 | May I make Commits 1 and 2 locally, after decision 1 and the review in §9? | **Yes, no push and no merge** | 41 reviewed files exist only as uncommitted work on one PC | A disk failure loses them | Commit the exact files in §6 |
| 3 | May I build the D-054 prototype into PPG, for synthetic data only? | **Yes** | It closes the largest open gap of Feature 01 without fixing any policy value | The failure stays visible only in the console | Apply the patch, add the start check, get it reviewed |
| 4 | Do you give trial approvals 1 and 2: accept the trial plan and let me correct its scripts? | **Yes** | It is the first step that moves `OI-017`. It installs and runs nothing | Feature 01 stays blocked from merge, and so does every later feature | Correct the nine differences, then ask for the review |
| 5 | May I write the detailed scope of PF slice 1 (§7.4), without code? | **Yes** | D-069 requires its own approved scope | PF work cannot be planned | Deliver a scope with rules, screens in words, and tests |

**An action only you can take:** ask Compassion Rwanda for written authorization of the pilot (`OI-004`) and the name of one officer who may confirm policy. It depends on other people, so it should start first.

**A date to watch:** the temporary rule for merging documents (D-047) ends no later than 30 December 2026.

## 11. Can the pilot start in December 2026?

| Launch | Answer |
|---|---|
| PF pilot with real data | **No.** No PF function, no procurement process, no database isolation, no written authorization, no outside security review, no tested recovery |
| PF pilot with synthetic data | **No.** Slice 1 has no approved scope or code |
| Guided demonstration of Feature 01 with made-up data, for feedback | **Yes**, after decisions 1 and 2 and a restart of the preview. It must be announced as a demonstration, not a pilot |

Working time after each approval, **my rough estimates, not commitments**: trial scripts and trial 3 to 5 days; ADR and login redesign 4 to 6; Feature 01 on PostgreSQL 8 to 12; accounts and PF slice 1 10 to 15. Waiting for approvals, Compassion officers and an outside specialist is not included and will probably take longer than the work.

## 12. Critical path

1. **Now:** decision 1, then Commits 1 and 2. At the same time, request the written authorization (`OI-004`).
2. **Design:** ADR revision 11 and its Codex review. The trial scripts are corrected and reviewed at the same time.
3. **Trial, then architecture approval:** installation approval, trial, final ADR with the results, your approval. This adopts the database.
4. **Feature 01 on the approved database:** isolation proven, then the merge decision.
5. **Security base:** D-054, accounts, sign-in limits, MFA, roles.
6. **PF slice 1:** scope, approval, code, review, synthetic test with volunteers.
7. **Pilot gate (RG-8):** authorization, outside review, recovery test, support, training, incident plan. Then your go-live decision.

Can run beside the main path without risk: PF scope (decision 5), the field list for PFs (`OI-103`), retention and data-protection questions (`OI-011`, `OI-034`), and the choice of an outside reviewer.

**Steps 2 and 3 cannot be skipped.** Every later step stores tenant data, and D-051 blocks all of it until the database enforces isolation.
