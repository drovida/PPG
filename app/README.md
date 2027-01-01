# PPG app — Feature 01: Organization & FCP management

Development build. **Synthetic data only.** Not for deployment or real records.

## What it does

- A **platform administrator** creates organizations and names each organization's first **organization admin** (an existing ordinary user). A platform administrator can never be an organization admin or member (Security Governance §2), at either the HTTP or the data-access layer.
- Email input must be visible ASCII. Invisible characters (for example pasted zero-width spaces), control characters and other unsupported characters are rejected with a clear message. Error messages never repeat the submitted email address.
- Signed-in users see **only the organizations they belong to**. A platform administrator sees every organization's provisioning data (`id`, `name`, `createdAt`, `country`, `codeFormat`) with `myRole: null`, never an organization's records and never an organization role, even if a membership row exists.
- An **organization admin** adds FCPs / branches to their own organization. Members can view them. Each one needs the official code assigned by the organization; PPG never generates a code. The code must fit the approved format of that organization. In the Compassion Rwanda format it is exactly `RW` and four digits, such as `RW0259`; a child code such as `RW025900006` is refused (D-067). A code is stored exactly as entered, zeros included. A code with a space or any other character before or after it is refused, never trimmed. It is unique across all of PPG (letter case is ignored) and is never free again (D-065): the database refuses to delete or move an FCP or to change its code. A refused code is never linked to an organization in the answer. If an older database has one code twice, it does not open and no record is changed.
- Every organization has a **country** and an **approved FCP code format** (D-068). Both are chosen from approved lists, never typed. Without an approved format, no FCP can be added. An organization is not assumed to use a format because of its country (D-070). A new one may have no format, but the platform administrator must choose that on purpose; a format that was left out is refused. A missing format can be set later, once. Today only the Compassion Rwanda format is approved (`src/code-formats.ts`).
- **Only Rwanda is approved for operation** (D-070). `src/countries.ts` holds the complete ISO 3166-1 catalogue and, separately, the approved countries. The server and the database both refuse any other country, for a new organization and for a missing value. An organization that an earlier build created in another country stays as it is. Approving a country needs a Product Owner decision and a reviewed code change, and approves no code format.
- A platform administrator sets both values when creating an organization. For an existing organization they can fill **missing** values once, with a reason and the organization's name typed as confirmation. The database refuses to change a value once it is set, and to replace an organization or an FCP, also when another program tries it. Existing FCPs and their codes are not checked or changed, and no country is ever guessed.
- An organization admin can correct the **name** of an FCP, with a reason (D-066). Nothing else about an FCP can be changed, and organization names cannot be changed.
- Organization and FCP names reject these Unicode character categories: control characters (C0 and C1, including tab and newline), invisible format characters (for example zero-width spaces and joiners, the byte-order mark, and direction marks, overrides and isolates), surrogates, private-use and unassigned code points, line and paragraph separators, and every space character except the ordinary space (for example the no-break space). Names are stored in Unicode NFC form with repeated ordinary spaces collapsed, so a decomposed accent or doubled spaces are caught as duplicates. Homoglyphs (letters from different scripts that look alike, such as Cyrillic "а" and Latin "a") are **not** detected.
- **Organization isolation** (the organization is the tenant, D-049) is enforced on the server in **application code**: in the HTTP layer, and in a data-access layer that requires a membership-backed `TenantContext` and filters every query by organization. In the database, every FCP row carries its `organization_id`, but the database itself does **not** enforce isolation (see Known limitations). A non-member gets `404`, which does not reveal whether the organization exists.

### Audit trail

Ten event actions are written to an append-only `audit_events` table (database triggers block UPDATE and DELETE). Each event records the time, the actor's user id, the actor's role at that moment (`platform_admin`, `org_admin`, `member` or empty, read from the database, never from the request), the organization (if any), the action and the affected record. No IP address or other request metadata is recorded.

| Action | When |
|---|---|
| `organization.created` | A platform administrator creates an organization; its country and code format are kept |
| `organization.country_and_format_set` | A platform administrator fills the missing country or code format of an existing organization; the old and new values, the reason and the number of older codes outside the format are kept |
| `membership.granted` | A user is made a member; through the API this happens only when an organization is created, for its first organization admin |
| `unit.created` | An organization admin adds an FCP / branch |
| `unit.name_corrected` | An organization admin corrects an FCP's name; the old name, the new name and the reason are kept |
| `access.denied` | A signed-in user who is not a member (including a platform administrator) requests an organization's FCPs (`404`), or a member asks for an FCP that is not in their organization (`404`). Only IDs are kept, never typed text |
| `permission.denied` | `403`: an ordinary user tries to create an organization (no organization, no role), or a member tries to add an FCP or correct its name, or anyone in an organization tries to set its country and code format |
| `auth.login.succeeded` | A successful sign-in (written in the same transaction as the session) |
| `auth.login.failed` | A failed sign-in. No actor and no role. For a known account only its user id is stored as the target; an unknown email has no target. The submitted email and password are never stored, and both cases return the same `401` |
| `auth.logout` | A logout (saved together with the end of the session) |

Session tokens and their hashes are never written to the audit trail. If an audit write fails, the action is not allowed: the request ends in `500`, and no session is issued and nothing is created. A logout is the exception: it still ends the session and is recorded separately (D-054, "Known limitations").

## Toolchain (provisional)

- Node.js **v26.13.1** (LTS), portable zip in `%USERPROFILE%\.tools\node-v26.13.1-win-x64`. Not on the system PATH; to remove it, delete that folder.
- **On SQLite the app uses no npm package**, only Node built-ins: `node:http`, `node:sqlite`, `node:test` and built-in TypeScript type stripping. One package is installed for PostgreSQL: `pg` 8.23.1, its exact version pinned (A-4). In the running app only `src/pg.ts` uses it, and it is loaded only on PostgreSQL. `src/postgres.ts` is the only file that uses `src/pg.ts`. The first lines of `src/pg.ts` still say that nothing uses it; that file may not be changed (Product Owner, 30 Dec 2026).
- Node and SQLite are a provisional development choice. PostgreSQL 18 is the approved database (`03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md`). **You still run this app on SQLite.** Organizations and FCPs also work on PostgreSQL, but only in disposable test installations (milestone M1). `OI-017` remains open.

## Run it (PowerShell)

```powershell
$env:Path = "$env:USERPROFILE\.tools\node-v26.13.1-win-x64;$env:Path"   # this window only
cd app                                          # from the folder that holds this repository's README.md
$env:PPG_DB_PATH = "<full path of a synthetic database file outside this repository>"   # required
$env:PPG_FAILURE_RECORD = "<full path of a text file outside this repository and the database>"   # required: failed logout records

node scripts/seed-dev.ts     # creates any missing synthetic users and prints their passwords once
node src/server.ts           # then open http://127.0.0.1:3000 ; stop with Ctrl+C
```

- Synthetic users: `admin@example.test` (platform admin), `alice@`, `bob@`, `carol@example.test`.
- The seed command takes no options. It only adds missing users. It never changes an existing user, their password or their sessions (D-058), so it cannot be used to reset a password. There is no password reset yet. If a synthetic user's password is lost, use a separate new database file (`PPG_DB_PATH`, below).
- **`PPG_DB_PATH` is required.** PPG and the seed script have no default database and refuse to start without it. To start fresh, name a new file.
- **Never name, open or delete `app/.data`.** The database in that folder holds real records.
- Optional: `$env:PORT = 3001` to use another port.
- The server listens on `127.0.0.1` only, so other computers cannot reach it.

**Try isolation yourself:** sign in as admin, create "Org A" with admin `alice@example.test` and "Org B" with admin `bob@example.test`. Sign in as Alice and add an FCP. Sign in as Bob: Org A is not listed, and Bob cannot reach its FCPs.

## Tests

```powershell
node --test "test/**/*.test.ts"
```

**Quality gate** (syntax check, module load check and the full test suite in one command; exits non-zero on any failure):

```powershell
node --run check
```

It parses every `.ts` file in `src/`, `scripts/` and `test/` (Node's strip-only TypeScript parser, then V8), syntax-checks `public/app.js`, imports every `src/` module except `server.ts`, then runs all tests. It does **not** type-check: a wrong type such as `const n: number = 'x'` still passes.

### The same tests on PostgreSQL (disposable installations only)

```powershell
node scripts/pg-groups.ts                    # every group of tests, one after another
node scripts/pg-groups.ts --only G108,G107   # only these, in this order; never counts as a pass of the whole table
node scripts/pg-groups-test.ts               # does the runner itself keep its promises? (T23.1 to T23.3)
```

- The runner builds a **new** PostgreSQL installation for every run (port 55433, its own folder under `C:\Users\<you>\PPG_TierC`). It never touches the development installation (port 55432). It needs the PostgreSQL programs in `PPG_Dev\pgsql`.
- Each group of tests gets **its own fresh database, used once** (D-091), with declared starting records. The table `PLAN` in `scripts/pg-groups.ts` holds every test file, its groups, and every test that can't run on PostgreSQL, with the reason.
- **Exit code:** 0 = everything passed; 3 = nothing failed but not everything ran, so **not passed**; 1 = something failed. One test has no equivalent on PostgreSQL ("the server refuses to start when the failure record is the database itself"), so the best possible result is 3.
- `test/postgres/` holds the tests for PostgreSQL only. `node --run check` doesn't run them.
- Evidence of each run is in `evidence` and `runs` in the folder of that installation. The runner never deletes a folder; remove old ones yourself when you no longer need them.
- **Settings:** `PPG_PG_DATABASE`, `PPG_PG_PORT`, `PPG_PG_PASSWORD` and `PPG_PG_LOGIN_PASSWORD` start PPG on PostgreSQL instead of `PPG_DB_PATH`. `PPG_SERVICE_RECORD` (a file outside the database) and `PPG_WATCH_FOLDER` (the folder of the watcher) are required with them. PPG refuses every database that isn't a test database in a disposable installation.
- **The tests of the groups give PPG an "all clear" of their own** (`test/server-all-clear.ts`, `test/all-clear.ts`), because the runner itself works as superuser and the real check would rightly stop PPG. Only a program can do that. No setting switches the check off.
- **Two accounts:** `ppg_app` does the work of signed-in people. `ppg_login` can only call the six functions for signing in and for ending sessions (PO-R4-08), and reads no table. `node scripts/pg-dev.ts app-passwords --throwaway <folder>` makes a new password for each, in two separate files.
- **Migration `0006` (signing in, signing out, accounts) is for disposable installations only** (Product Owner, 30 Dec 2026). Its line in `db/migrations/approved.sha256` ends with `disposable-only`, and `scripts/approved-list.ts` lets such a line count nowhere else. The development installation refuses it until the Product Owner approves its exact SHA-256 for that use (PO-R4-07). `scripts/pg-signin-test.ts` tests that it is saved completely or not at all.
- **The development installation** (port 55432) doesn't have `ppg_login` yet, so `status` and `verify` would now report that there. It gets the account in milestone M4.

### PPG stops (D-056, M3 part 1; disposable installations only)

```powershell
node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --ppg            # PPG itself with the real watcher
node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --ppg --only T   # only the stop tests; C: only the cases of ppg_watch; G: only the guard; K: only PPG's test databases
node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --ppg --speed    # speed and false refusals, without the guard and then with it
```

- **`--throwaway new`** makes up the folder's name. Claude Code saves an approval for the exact text of a command, so agents always use these forms, character for character, with nothing added:
  - `& "C:/Users/HP/.tools/node-v26.13.1-win-x64/node.exe" --disable-warning=ExperimentalWarning scripts/pg-watch-test.ts --throwaway new <part>`
  - `<part>` is one of: `--ppg --only T`, `--ppg --only C`, `--ppg --only G`, `--ppg --only K`, `--ppg --speed`, `--in-flight`, `--in-flight --quick`, `--damage`, `--slow-disk`, `--stopped`, `--option-b`, `--door`, `--failsafe`, `--self`, or nothing for the watcher itself.
  - Only one at a time, because all of them use the same port. A part takes 1 to 23 minutes, so agents run it in the background and start the next one when it has ended.
- The last lines say whether the PC lost its charger or slept during the run. PPG stops after a second without an answer, so such a run can fail although PPG is right. It stays a FAIL until a later run passes.
- On PostgreSQL PPG asks a separate program, the watcher (`scripts/pg-watch.ts`), before every request under `/api/`, before every save and before every answer. With each question it also looks itself at the account `ppg_watch` and at the log of structure changes (`src/stop.ts`).
- **Without a clean answer within a second PPG stops:** it ends its database connections, writes why into the service record, and answers every request with `503 service_stopped`. The program goes on running, only to say so.
- **On 31 March 2027 at 00:00 UTC PPG on PostgreSQL stops by itself and doesn't start any more** (PO-R4-19, the temporary exception for this one PC). The date stands in `src/stop.ts`. From then on the tests that start PPG with the real watcher fail too, and only a new decision of the Product Owner changes that.
- **It stays stopped,** also after a restart, a repair or a crash. There is no way back yet (M3 part 2, not authorized). A test installation is then left as it is, and a new one is made.
- An orderly end (Ctrl+C) with nothing new in the watcher's record needs no approval for the next start. The very first start needs a signed one. The tests make it up.
- These tests aren't part of `node --run check` or of `pg-groups.ts`. `test/stop.test.ts` checks the rules without PostgreSQL, and is part of `check`.
- **The guard in the database** (`db/install/save_guard.sql`, disposable installations only, accepted on 1 Jan 2027) is on in all of these tests. At the end of every save PostgreSQL itself refuses it unless PPG asked the watcher within the last half second, PPG serves, the watcher is clear, and the save shows PPG's ticket: a random text that only the running PPG and the watcher know. So PPG's password alone is not enough to save. PPG then does the whole step once more with a new question; the second time the answer is `503 busy`. Nothing was saved in either case.
- The watcher is never clear while the guard is missing or switched off on a table that PPG can write, so PPG doesn't start then. Made-up users are added before the guard: afterwards, from a second after PPG's end, the guard also refuses a superuser's change of a row, until the superuser switches it off.
- **The account `ppg_watch` may have six connections, and the watcher always holds all six.** So nobody else can sign in with its password while PPG serves. If the watcher loses one or doesn't get all of them, it isn't clear, and PPG stops or doesn't start. PPG also remembers which six the watcher named first.
- **A stop writes down which saves got no answer:** the line `stopped` in the service record lists their transaction numbers (`saves`). A superuser can ask PostgreSQL what became of each: `SELECT pg_xact_status('<number>'::xid8)`. If PPG itself is ended by force, nothing is written.
- **The guard doesn't stop** a superuser, who can switch it off, or whoever controls this Windows account.
- **The groups (`pg-groups.ts`) run without the watcher and without the guard** (RVD-07, open).
- **Not in there:** protection against a superuser or a Windows administrator. SQLite has no stop and no guard.

## API

| Method | Path | Who |
|---|---|---|
| POST | `/api/login` `{email, password}` → `{token, user}` | anyone |
| POST | `/api/logout` | signed in |
| GET | `/api/me` | signed in |
| GET | `/api/organizations` → `{organizations: [{id, name, createdAt, country, codeFormat, myRole}]}` | signed in (members see their organizations with their role; platform admin sees every organization with `myRole: null`) |
| GET | `/api/code-formats` → `{countries, formats}`, the approved countries (never the whole catalogue) and formats | signed in |
| POST | `/api/organizations` `{name, adminEmail, country, codeFormat}` (`codeFormat` is required: an approved format, or `null` for "this organization does not use an approved format") | platform admin |
| POST | `/api/organizations/{orgId}/country-and-format` `{country, codeFormat, reason, confirmName}` | platform admin, only for missing values |
| GET | `/api/organizations/{orgId}/units` | members of that organization |
| POST | `/api/organizations/{orgId}/units` `{name, code}` | organization admin of that organization |
| GET | `/api/organizations/{orgId}/units/{unitId}` | members of that organization |
| PATCH | `/api/organizations/{orgId}/units/{unitId}` `{name, reason}` | organization admin of that organization |

Requests send `Authorization: Bearer <token>`. Sessions last 8 hours.

**On PostgreSQL** the answers are the same, with these exceptions:

- An FCP has no `createdAt` (D-098; the page shows "—").
- **A failed sign-out that couldn't be undone.** PostgreSQL undoes it by itself, so PPG can still end the session. The answer is then `logout_audit_failed`: the session ended, but its security record couldn't be saved.
- **A session that couldn't be ended.** The answer stays `internal_error`. Its message says that the session *may* still be open, and whether the failed sign-out was recorded. The failure file gets two lines with one `incident` number: about to try, and not ended.
- **PPG has stopped:** `503 service_stopped` for every request, the pages included. A sign-out is told that it wasn't carried out (PO-R4-04).
- **A sign-out whose person can't be found out,** because the database never answers, leaves a line without a person; further ones are counted (PO-R4-02, PO-R4-03).

## Known limitations (deliberate for this first slice)

- **Database-level tenant isolation is not met.** `SECURITY_GOVERNANCE.md` §5 (and `BR-ROLE-01`) require isolation to be enforced in the database as well as the application. SQLite cannot do this; isolation there depends on application code. On PostgreSQL the database enforces it too (tested through the app in disposable installations only). This **blocks pilot deployment with real data** (D-051) and needs a database that enforces it (`OI-017`).
- **Tenant boundary = organization** (D-049). FCPs are units inside an organization. The database must also separate the FCPs of one organization (D-062), and an organization admin must not see FCP procurement data by default (D-063). The separation is built in the PostgreSQL migrations (`db/migrations/`). The app has no page or record for it yet. Feature 01 holds no procurement data, only each FCP's name and code, which every member of the organization can see.
- Failed sign-ins can be repeated without limit, and each one writes an audit row (no rate limiting yet, `OI-021`).
- **Failed logout audit (D-054), for synthetic data only.** If the audit event of a logout cannot be saved, the session still ends, the user is told, and one line is added to the file named in `PPG_FAILURE_RECORD`: the time, the user ID, a cause from a fixed list and the fingerprint of the line before. **Limits:** nobody is alerted automatically. At each start PPG shows the number of records, the last fingerprint and any problem; compare that fingerprint with a note kept elsewhere, because the file alone cannot show that its last line was changed or its end was cut off. Whoever controls the Windows account can change the database and this file. If both cannot be written, only a warning on the server console remains. While the database is busy nothing is changed, and the user is asked to try again. Only one running PPG may use the file. Who investigates, who may read the file, how long it is kept and who is alerted are not decided, so D-054 is not complete.
- `401` (missing or expired session), `400`/`422` validation errors and `405` are not audited.
- The rules in the database protect records against mistakes and ordinary tools. Someone who can write to the database file can still remove those rules, so access to the file must be restricted.
- No user registration, membership management or deletion through the API, and no editing except the FCP name correction and the one-time country and code format. A wrong choice of country or format cannot be corrected.
- PF (Partner Facilitator) functionality is not part of this feature (D-069). Users come from the seed script.
- No MFA, password policy, login rate limiting or account lockout (`OI-021` open).
- The country catalogue is updated by hand. Its count (249) was confirmed on ISO's website on 14 Dec 2026; the code-by-code comparison with ISO's own list is still outstanding (`DECISION_LOG.md` §2.16).
- The database checks the country of an organization but not its code format: a format written directly by another program is not refused. PPG then adds no FCPs to that organization.
- TypeScript types are stripped but **not type-checked** by any of the commands above. By hand: `& "$HOME\.tools\ppg-typecheck\node_modules\@typescript\typescript-win32-x64\lib\tsc.exe" -p "$HOME\.tools\ppg-typecheck\tsconfig.json"` (a compiler outside this repository, allowed by the Product Owner on 30 Dec 2026). No errors since 1 Jan 2027. The setting `queryMode` of `pg`, which its type definitions don't list, is described beside the compiler in `pg-query-mode.d.ts`. Lint, type checking and CI are still missing (Blueprint Gate 6).
- SQLite is for local development only. It is **not approved for pilot or production deployment**. The approved database is PostgreSQL 18 (ADR-001); hosting is not decided (`OI-124`).
- No offline support yet. The established offline requirement still has to be designed (scope is open).

## Review findings addressed (independent review pending)

The independent Codex review of 2 Dec 2026 covered commits up to `2b0cf23` only. The two commits below have **not yet been independently reviewed**, so L2 and L3 are addressed, not independently resolved.

- **L2: addressed in commit `c5472b2`; independent Codex review pending.** Organization and FCP names reject the character categories listed under "What it does" and are stored in NFC form. Homoglyph detection is not part of L2.
- **L3: addressed in commit `64bb570`; independent Codex review pending.** `403` refusals, sign-in success and failure, and logout are audited, as listed under "Audit trail".
