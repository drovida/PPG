# PPG `OI-017`: PostgreSQL connector assessment (workstream 5, part 1)

| | |
|---|---|
| Date | 16 Dec 2026 |
| Written by | Claude, for workstream 5 of `06_EXECUTION_READINESS/OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md` |
| Status | **Recommendation APPROVED 16 Dec 2026: A-4** ("Approve all three", `DECISION_LOG.md` §2.28). Installed the same day under §6's conditions: all 14 lockfile entries equal §3, 0 advisories, no package scripts run (evidence: `06_EXECUTION_READINESS/OI-017_BUILD_PLAN_2026-12-16.md`). Earlier that day an approval recorded in error was corrected by the Product Owner (§2.23). The rest of this document is unchanged from the research |
| Scope | Compare the maintained PostgreSQL connectors for Node.js against what ADR revision 13 needs; recommend one exact version |
| What was done | Public pages read on 16 Dec 2026 (§7). **Nothing was downloaded, installed, run or integrated.** No PPG data was sent anywhere |
| Decision it builds on | D-075 (`DECISION_LOG.md` §2.19): the driver is node-postgres (`pg`), PPG's first npm package, its exact version pinned with its checksum, assessed and reviewed before use; a hand-written client is not used. Version and assessment OPEN. **This document is that assessment** |

## 1. Summary

- **Recommendation: `pg` 8.23.1**, the latest version (30 Sep 2026), as D-075 chose in principle. It meets every need in §2 that public pages can confirm; the rest is for tests to confirm.
- **Its main cost is supply chain.** `pg` brings in 13 other small packages (14 in all), all under MIT or ISC licences. Each must be pinned by its checksum (§6). The alternative, Postgres.js, has no dependencies, but choosing it would change D-075, and its 4.x line is about six weeks old (§4, §5).
- **No published security advisory affects `pg` 8.x**, `pg-pool` or `pg-protocol` (§3).
- Approving it (A-4) approves the package and version only. Installing it belongs to the move to PostgreSQL (A-7, A-8).

## 2. What PPG needs from the connector

The needs come from ADR revision 13. "Confirmed" means a public page says so; "VALIDATION REQUIRED" means a test must show it.

| Need | ADR source | `pg` 8.23.1 | Postgres.js 4.3.0 |
|---|---|---|---|
| Sign-in with `scram-sha-256` | §2 (`pg_hba`), §6 | Confirmed: supported since 7.9.0; the project's CI creates a SCRAM role | Implied (its `require_auth` option lists `scram-sha-256`); no explicit statement found |
| SCRAM channel binding, once TLS is used (pilot) | §6 | Confirmed: since 8.14.0, option `enableChannelBinding: true` | Confirmed: option `channel_binding` (`disable`, `prefer`, `require`) |
| TLS with certificate checking (pilot; development is loopback only) | §6 | Confirmed: certificate checking is on by default since 8.0.0. **Caveat:** an `sslmode` in a connection string replaces the `ssl` settings, and its meaning depends on `uselibpqcompat`. PPG should set `ssl` in code, never through `sslmode` | Not checked |
| Values sent as bind parameters, never pasted into SQL (session tokens, §6) | §6, §10 | Values go in a separate array (`client.query(text, values)`). The changelog implies queries with values use the extended protocol. VALIDATION REQUIRED | Not checked |
| Its own pool, about 5 connections | §10 | Confirmed: `pg-pool`, option `max` | Built in |
| Destroy a connection in an error or uncertain state | §10 | Confirmed: `client.release(true)` discards the connection | Not checked |
| `RESET ALL` when a connection is handed back | §10; §17 item 43 | **Not done by `pg` itself.** PPG's database helper runs it before release (PROPOSED; VALIDATION REQUIRED) | Not checked |
| Transactions `BEGIN ISOLATION LEVEL READ COMMITTED` with `set_config(…, true)` on one connection | §5, §10 | Ordinary SQL on one checked-out client | `sql.begin` |
| Node.js 26 | Portable Node v26.13.1 | Confirmed: CI tests Node 16 to 26; "Add support for node@26" in 8.21.0 | Requires Node 18 or later; Node 26 not checked |
| PostgreSQL 18 or later (D-073) | §13 | Confirmed: CI tests PostgreSQL 13 to 18 | Not checked |
| Loads in PPG's ES-module app (`app/package.json`: `"type": "module"`) | — | Confirmed: its `exports` map has an `import` entry | ES module only |
| No install scripts, no native code | §13, supply chain | Confirmed: no install scripts; pure JavaScript; the native `pg-native` is an optional peer, not installed | Confirmed: no install scripts; pure JavaScript |

## 3. Supply chain and security

**`pg` 8.23.1: 14 packages in all.** Integrity values are as the npm registry pages showed them on 16 Dec 2026, copied by a page-reading helper. They are to be read again from the registry at installation and compared with the lockfile (§6).

| Package | Version | Pinned by its parent | Licence | Integrity (sha512) |
|---|---|---|---|---|
| `pg` | 8.23.1 | — | MIT | `sha512-aL96AHANtWjPLDOLqnhx+ngp9+UK7ETEU8VJrDCGvsSSi/mGLcWYsS6Herg7lmaBJe4uwrfqsa7gTEFaSizDoQ==` (shasum `e4848051a04aa2f968fd5671d075f89e5e7918b9`) |
| `pg-pool` | 3.14.0 | range `^3.14.0` | MIT | `sha512-gKtPkFdQPU3DksooVLi9LsjZxrsBUZIpa+7aVx+LV5pNh0KzP4Zleud2po+ConrxbuXGBJ6Hfer6hdgpIBpBaw==` |
| `pg-protocol` | 1.16.1 | range `^1.16.1` | MIT | `sha512-p9VOFMiHB/ZbJATetbg+99PxssTVSQRnyuPSQ67mN1+1KBOjZaZ83ZQzltnxPhJwSsC3nwVjJ10DVJlerbFzLg==` |
| `pg-connection-string` | 2.14.1 | range `^2.14.1` | MIT | `sha512-qR3kGNPBLpCNtz0evbKA0Y/MRFXwSSdT+pTJvYp/bXTcReZbvX1kzF0IyTc1QnxqF7AZbOeBhNL8R5mYQZV/MA==` |
| `pg-types` | 2.2.0 | exact | MIT | `sha512-qTAAlrEsl8s4OiEQY69wDvcMIdQN6wdz5ojQiOy6YRMuynxenON0O5oCpJI6lshc6scgAY8qvJ2On/p+CXY0GA==` |
| `pgpass` | 1.0.5 | exact | MIT | `sha512-FdW9r/jQZhSeohs1Z3sI1yxFQNFvMcnmfuj4WBMUTxOrAyLMaTcE1aAMBiTlbMNaXvBCQuVi0R7hd8udDSP7ug==` |
| `pg-cloudflare` | 1.4.1 | range `^1.4.1`, optional | MIT | `sha512-6PQbsFWZcp9EmJEwy5cGQ2La+AMWpP46lgbb8X+U/XsHIUweYDNCpeuKck5RxL2MdVFi7krbbEi5nX4Zh7JhrQ==` |
| `split2` | 4.2.0 | range `^4.1.0` | ISC | `sha512-UcjcJOWknrNkF6PLX83qcHM6KHgVKNkV62Y8a5uYDVv9ydGQVwAHMKqHdJje1VTWpljG0WYpCDhrCdAOYH4TWg==` |
| `pg-int8` | 1.0.1 | exact | ISC | `sha512-WCtabS6t3c8SkpDBUlb1kjOs7l66xsGdKpIPZsg4wR+B3+u9UAum2odSsF9tnvxg80h4ZxLWMy4pRjOsFIqQpw==` |
| `postgres-date` | 1.0.7 | range `~1.0.4` | MIT | `sha512-suDmjLVQg78nMK2UZ454hAG+OAW+HQPZ6n++TNDUX+L0+uUlLywnoxJKDou51Zm+zTCjrCl0Nq6J9C5hP9vK/Q==` |
| `postgres-array` | 2.0.0 | range `~2.0.0` | MIT | `sha512-VpZrUqU5A69eQyW2c5CA1jtLecCsN2U/bD6VilrFDWq5+5UIEVO7nazS3TEcHf1zuPYO/sqGvUvW62g86RXZuA==` |
| `postgres-bytea` | 1.0.1 | range `~1.0.0` | MIT | `sha512-5+5HqXnsZPE65IJZSMkZtURARZelel2oXUEO8rH83VS/hxH5vv1uHquPg5wZs8yMAfdv971IU+kcPUczi7NVBQ==` |
| `postgres-interval` | 1.2.0 | range `^1.1.0` | MIT | `sha512-9ZhXKM/rw350N1ovuWHbGxnGh/SNJ4cnxHiM0rxE4VN41wsg8P8zWn9hv/buK00RP4WvlOyr/RBDiptyxVbkZQ==` |
| `xtend` | 4.0.2 | range `^4.0.0` | MIT | `sha512-LKYU1iAXJXUgAXn9URjiu+MWhyUXHsvfp7mcuYm9dSUKK0/CjtrUwFAxD82/mCWbtLsGjFIad0wIsod4zrTAEQ==` |

- **Most of the parts are given as ranges, not exact versions**, so without a lockfile a later install could pick newer versions. D-075's "pinned with its checksum" therefore has to cover all 14 packages, not only `pg` (§6).
- `pg-cloudflare` is for Cloudflare Workers, which PPG doesn't use. It can be left out at installation (VALIDATION REQUIRED: `pg` runs without it on Node).
- **Advisories found:**
  - `pg`: GHSA-wc9v-mj63-m9g5 (CVE-2017-16082, critical, published 24 Jul 2018), remote code execution in versions before 7.1.2 and in older lines. **No 8.x version is affected.**
  - `pg-pool`, `pg-protocol`: none found. The project's own security page lists no published advisories.
  - `libpq` (the native binding used by `pg-native`): GHSA-j32j-2hxv-rqf7 (CVE-2022-25852, high, 2022). Not used by this recommendation.
  - Postgres.js: none found on the first page of results; the second page wasn't read.

**Postgres.js 4.3.0:** Unlicense, no dependencies, 335 KB unpacked, ES module only, types included.

## 4. Maintenance

- **`pg`:** 8.23.0 on 8 Aug 2026 and 8.23.1 on 30 Sep 2026. The changelog lists minor versions 8.14 to 8.23. The full count of releases over the last 12 months wasn't established (the registry's date list was too large to read). The project is a monorepo maintained on GitHub (`brianc/node-postgres`), with CI on six Node versions and six PostgreSQL versions.
- **Postgres.js:** 4.0.0 (about 29 Oct 2026, from a page summary) to 4.3.0 (8 Dec 2026): a new major line, with about five releases in six weeks.

## 5. Options considered

| Option | For | Against | Verdict |
|---|---|---|---|
| **`pg` 8.23.1** | D-075's choice; every need in §2 confirmed or testable; mature 8.x line; CI on Node 26 and PostgreSQL 18; no advisory on 8.x | 14 packages to trust and pin | **Recommended** |
| Postgres.js 4.3.0 | No dependencies: one package to trust | Choosing it would change D-075 (your decision); a 4.x line about six weeks old; fewer of §2's needs confirmed by this research; Unlicense rather than MIT | Not recommended now. Noted so that A-4 is made knowing the trade-off |
| `pg-native` | libpq behaviour | Needs the native libpq library and a build step on Windows; the advisory above was in its binding | Excluded |
| A hand-written client | No third-party code | Excluded by D-075 | Excluded |

## 6. Recommendation, and what approving it (A-4) would mean

**Recommended: `pg` 8.23.1**, under these conditions:

1. **Exactly 8.23.1**, with the integrity value in §3. If a newer version appears before installation, Claude checks it again and asks you again: A-4 covers 8.23.1 only.
2. **All 14 packages pinned** in `app/package-lock.json` with their sha512 integrity values, compared with §3 at installation and kept with the change.
3. **Installed without running any package scripts** (npm's `--ignore-scripts`), without `pg-cloudflare` and without `pg-native`.
4. **On the day of installation**, the advisories are checked again and the result recorded.
5. **How PPG uses it** (part of implementation, A-8; VALIDATION REQUIRED):
   - only the `withTenant` and `withAnonymous` helpers touch the database (§10);
   - values only as parameters, never built into SQL text;
   - `RESET ALL` before every release, and `release(true)` after any error or uncertain state;
   - `ssl` set in code, never through `sslmode` in a connection string (pilot).
6. **Any later upgrade** gets the same assessment.

**Approving A-4 doesn't approve:** installing PostgreSQL or creating the branch of D-076 (A-7), implementation or moving Feature 01 (A-8), the final ADR (A-6), or installing anything now. Installation happens at the start of phase 3.

## 7. Sources (read 16 Dec 2026)

- npm registry: `https://registry.npmjs.org/pg/latest`, and the `latest` or pinned version pages of each package in §3; `https://registry.npmjs.org/postgres/latest`; `https://registry.npmjs.org/pg` (first part only)
- `https://github.com/brianc/node-postgres` (README, tags, `packages/pg/package.json`, `packages/pg/README.md`, `packages/pg-connection-string`, `CHANGELOG.md`, `.github/workflows/ci.yml`, security advisories page)
- `https://node-postgres.com/features/ssl`, `/apis/pool`, `/apis/client`, `/features/transactions`
- `https://github.com/advisories/GHSA-wc9v-mj63-m9g5`; `https://github.com/advisories?query=ecosystem%3Anpm+pg`; `https://github.com/advisories?query=ecosystem%3Anpm+postgres`
- `https://github.com/porsager/postgres` (README, `package.json`, `CHANGELOG.md`)

## 8. Not checked

- No package code was read or run; every behaviour in §2 marked VALIDATION REQUIRED is for the tests of phase 3.
- The full 12-month release count for `pg`.
- Where `pg`'s TypeScript types live. PPG doesn't need them: the app runs TypeScript without a type checker.
- Postgres.js's TLS, pool and parameter behaviour, and the second page of its advisory search.
- The integrity values were copied by a helper from the registry pages; they are re-read at installation (§6 item 2).
