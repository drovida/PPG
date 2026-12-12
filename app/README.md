# PPG app — Feature 01: Organization & FCP management

Development build. **Synthetic data only.** Not for deployment or real records.

## What it does

- A **platform administrator** creates organizations and names each organization's first **organization admin** (an existing ordinary user). A platform administrator can never be an organization admin or member (Security Governance §2), at either the HTTP or the data-access layer.
- Email input must be visible ASCII. Invisible characters (for example pasted zero-width spaces), control characters and other unsupported characters are rejected with a clear message. Error messages never repeat the submitted email address.
- Signed-in users see **only the organizations they belong to**. A platform administrator sees every organization's name for provisioning, but not its records.
- An **organization admin** adds FCPs / branches to their own organization. Members can view them.
- **Organization isolation** is enforced on the server: in the HTTP layer, in a data-access layer that requires a membership-backed `TenantContext` and filters every query by organization, and in the database (every FCP row carries its `organization_id`). A non-member gets `404`, which does not reveal whether the organization exists. Denied attempts are audited.
- Creation of organizations, memberships and FCPs is written to an append-only `audit_events` table. Database triggers block UPDATE and DELETE.

## Toolchain (provisional)

- Node.js **v26.13.1** (LTS), portable zip in `%USERPROFILE%\.tools\node-v26.13.1-win-x64`. Not on the system PATH; to remove it, delete that folder.
- **No npm packages.** The app uses only Node built-ins: `node:http`, `node:sqlite`, `node:test` and built-in TypeScript type stripping.
- This is a provisional development choice. It is **not** the final stack decision (OI-017 remains open).

## Run it (PowerShell)

```powershell
$env:Path = "$env:USERPROFILE\.tools\node-v26.13.1-win-x64;$env:Path"   # this window only
cd C:\Users\HP\Projects\partnership-procurement-governance\app

node scripts/seed-dev.ts     # creates any missing synthetic users and prints their passwords once
node src/server.ts           # then open http://127.0.0.1:3000 ; stop with Ctrl+C
```

- Synthetic users: `admin@example.test` (platform admin), `alice@`, `bob@`, `carol@example.test`.
- The seed command takes no options. It only adds missing users. It never changes an existing user, their password or their sessions (D-058), so it cannot be used to reset a password. There is no password reset yet. If a synthetic user's password is lost, use a separate new database file (`PPG_DB_PATH`, below).
- The local database is `app/.data/ppg-dev.sqlite` (git-ignored). Delete that folder to start fresh.
- Optional: `$env:PORT = 3001` to use another port; `$env:PPG_DB_PATH = "..."` for another database file.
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

## API

| Method | Path | Who |
|---|---|---|
| POST | `/api/login` `{email, password}` → `{token, user}` | anyone |
| POST | `/api/logout` | signed in |
| GET | `/api/me` | signed in |
| GET | `/api/organizations` | signed in (members see their organizations; platform admin sees names only) |
| POST | `/api/organizations` `{name, adminEmail}` | platform admin |
| GET | `/api/organizations/{orgId}/units` | members of that organization |
| POST | `/api/organizations/{orgId}/units` `{name, code?}` | organization admin of that organization |
| GET | `/api/organizations/{orgId}/units/{unitId}` | members of that organization |

Requests send `Authorization: Bearer <token>`. Sessions last 8 hours.

## Known limitations (deliberate for this first slice)

- **Tenant boundary = organization.** FCPs are units inside an organization, as this feature specifies. Whether each FCP should itself be a tenant is still OPEN (`BR-ORG-05`, `OI-030`). The data-access layer keeps that change possible.
- No user registration, membership management, editing or deletion through the API. Users come from the seed script.
- No MFA, password policy, login rate limiting or account lockout (`OI-021` open).
- TypeScript types are stripped but **not type-checked** (no compiler installed). Lint, type checking and CI belong to Gate 6b.
- SQLite is for local development only. Production database and hosting are not decided (`OI-017`).
- No offline support yet. The established offline requirement still has to be designed (scope is open).
