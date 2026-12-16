# Revision 10 open items: PPG `OI-017` ADR (DRAFT)

> **Status note (10 Dec 2026, Product Owner instruction).** This is an unapproved draft document. Apart from the eight agreed principles noted below, nothing in it is an approved decision.
>
> - The "APPROVED DIRECTION" list (§2 of the draft ADR) was approved by the Product Owner on 2 Dec 2026 as a direction for further documentation and review only, not for installation or implementation (corrected 12 Dec 2026: this note wrongly said that no traceable approval existed). Item 4 was later replaced by D-053. Since 12 Dec 2026, PostgreSQL with one shared schema, and row-level security enabled and forced on every tenant-owned table, is the preferred design basis for continued technical design (D-060, `DECISION_LOG.md` §2.9). This is not final architecture adoption. It does not approve the draft ADR, installation, a version or driver, implementation, code changes, merge or deployment.
> - The eight items labelled "PO AGREED" (D1, D2, D3, D4, D12, D15, D16, D17): only the principle the Product Owner agreed on 6 Dec 2026 is CONFIRMED (`DECISION_LOG.md` §2.6). Their unresolved implementation and technical details stay OPEN. None of them is final approval of a complete design, and none approves PostgreSQL or this draft. Since 11 Dec 2026 they are recorded as D-052 to D-059. Statements below that these items have no Decision Log IDs are out of date.
> - `OI-017` stays OPEN. The text below is unchanged, except for the notes dated 12 Dec 2026 in sections A, B and D.
>
> **Status note (15 Dec 2026).** Revision 11 (`PPG_OI-017_ADR_rev11_DRAFT.md`) is now the current draft. The lists below are kept as written; read them with these changes:
> - **Decided (`DECISION_LOG.md` §2.18):** D8, design L (D-071). D18, option (c) (D-072). D11 part 1: PostgreSQL 18 or later, the EDB zip checked by SHA-256, manual start for development (D-073). D13 in part: `OI-017` is split, and the hosting, storage and authentication providers move to `OI-124` (D-074). Still open: D11 part 2 (driver, branch strategy) and the ADR's identifier and location (the rest of D13).
> - **Done:** the local trial ran once on 15 Dec 2026 with synthetic data (T19 (i) to (iii) and (v); T25 (1) to (4) and (6)). The test corrections in the notes under B were observed and are in revision 11. The FCP separation draft and the missing access groups are in revision 11 §4.6 and §4.7. Codex reviewed revision 11: READY WITH CONDITIONS; its one Medium finding, R11-01, was fixed and checked.
> - **§C "Not executed" is out of date** for the trial tests above. They ran as a trial, not as the ADR's acceptance runs; T1 to T28 as a whole have not run.
> - **§D is out of date:** `--reset-passwords` is removed and the reseed refuses it (commit `b10d55d`; test `app/test/seed-dev.test.ts`). The logout response now tells the user they are signed out but the record could not be saved (commit `9096ca0`), and a separate failure record exists (commit `c83c8dc`, D-054; not yet independently verified).
> - **Still open, with recommendations:** `../../06_EXECUTION_READINESS/OI-017_RESOLUTION_AND_CLOSURE_PLAN_2026-12-15.md` §8 (P-7 to P-11).
> - **Later on 15 Dec 2026:** the Product Owner approved that answer sheet: D-075 to D-096 (`DECISION_LOG.md` §2.19). ADR revision 12 records them. Still open: the ADR's identifier and location (the rest of D13).

This is the single consolidated list of what remains before the ADR can be finalized. It was updated on 6 Dec 2026 for the Product Owner decision alignment. It uses existing IDs only, with no new decision or issue IDs. Items without a D-number are listed under their existing blocker or direction. Alternatives and consequences appear only where the ADR documents them; otherwise this says "Not documented".

## Status
- **`OI-017`:** OPEN.
- **ADR:** DRAFT, NOT APPROVED. Not implemented, not tested.
- **Three statuses kept apart:**
  - **PO AGREED:** you have agreed a principle or direction.
  - **ADR APPROVED:** not yet; the formal review and approval are still to come.
  - **IMPLEMENTED / TESTED:** nothing yet.
- **Decisions:**
  - **PO AGREED:** D12, D17.
  - **PO AGREED in principle, with named parts OPEN:** D1, D2, D3 (option (b)), D4, D15, D16.
  - **OPEN:** D5, D6, D7, D8, D9, D10, D11, D13, D14, D18.

## A. Product Owner agreements already made (for reference; not open)
Recorded in ADR §2a and §19 and in `DECISION_LOG.md` §2.6. That section has no Decision Log IDs yet; see D below. *(Out of date. Since 11 Dec 2026: D1 = D-052, D2 = D-053, D3 = D-054, D4 = D-055, D12 = D-056, D15 = D-057, D16 = D-058, D17 = D-059.)*

| Item | PO AGREED | Remaining part (listed in B) |
|---|---|---|
| D1 | Display names globally unique, case-insensitive, after trimming leading and trailing spaces and collapsing repeated internal spaces; the immutable `organization_id` UUID is the identity | Name reuse after disabling or soft deletion |
| D2 | Password hashing and verification in the application layer, not inside PostgreSQL. Database-side `pgcrypto`/`crypt`, bcrypt or SHA-crypt verification is not the architecture. Argon2id is a candidate only | Algorithm, work factor, configuration, input policy, upgrade strategy, operational controls; login redesign |
| D3 | Option (b): revoke the session anyway; separately try to record the failure through a secure mechanism; monitor and investigate; tell the user the session ended but the normal audit record couldn't be saved; never report false success | The failure-logging mechanism's reliability, access controls, integrity, retention and monitoring |
| D4 | Record relevant denials with actor, action, resource reference, timestamp and a standardized reason where available; no raw caller text, passwords, tokens, secrets or unnecessary sensitive data; access-controlled | Retention, monitoring, flood controls and thresholds (D5), other details |
| D12 | Fail closed on schema drift: stop affected operations; don't report healthy; resume only through the approved resolution process. A network outage isn't automatically drift; offline operation and synchronization are separate | — |
| D15 | Only authorized roles with legitimate responsibilities read `audit_events`; no automatic broad access for ordinary users; reading is auditable; least privilege, role-based | Role-to-permission matrix and detailed policy |
| D16 | Remove `--reset-passwords`; controlled reseed of base/reference data; a reseed never resets or deletes existing users' passwords; individual resets through a separate controlled, auditable process | User provisioning beyond the reseed; design of the individual reset process |
| D17 | Truncate guards adopted as deterrence and detection, not an absolute boundary; privileged owners or migrators can remove them; permissions, logging, backups, monitoring and drift detection maintained | — |

## B. Product Owner decisions still OPEN

> **Notes (12 Dec 2026):**
> - **D14:** answered in part. Review has two stages: Codex for the development design, and an outside specialist before the pilot (`DECISION_LOG.md` §2.9). No reviewer is engaged.
> - **D2 and D5 to D11:** the decision package recommendations are planning assumptions only. All stay OPEN.
> - **D8 and D18:** decided after the local trial, not before it. Order of steps: `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md` §4.
> - **Missing from this list:** separation between FCPs inside one Organization. The Product Owner decided the principle on 12 Dec 2026 (D-062, `DECISION_LOG.md` §2.11). Draft design: `PPG_OI-017_FCP_SEPARATION_rev11_INPUT_DRAFT.md`. Still to do: Codex review, merge it into revision 11, and answer the open questions in its §8.
> - **Also missing (exit review, 12 Dec 2026):** access for PFs, suppliers, public visitors and scheduled jobs, and the rules for records created offline (D-061). Revision 10 covers only signed-in members of one Organization. See §6 of the same draft. The local trial (T19, T25(6)) does not depend on these.
> - **Test corrections for revision 11 (found 12 Dec 2026 while writing the trial scripts):** the T19 fixture breaks the unit-name rule; `SET STATISTICS 0` appears not to remove statistics already collected, which matters for D18; and one T25(3) negative check expects an error that PostgreSQL 18 does not appear to raise. Details: `../OI-017_TRIAL_SCRIPTS/README.md`. From source reading, not yet observed.

### B1. Decision items (ADR §19)
| ID | Question for you | Documented alternatives | Documented consequences | Depends on it |
|---|---|---|---|---|
| D1 (remaining part) | Can an organization's display name be reused after the organization is disabled or soft-deleted? | Not documented | Fixes how the uniqueness constraint treats disabled or deleted organizations (§12 step 3) | §12 step 3; §19 D1 |
| D2 (remaining part) | Which algorithm, work factor, configuration, password-length/input policy, upgrade strategy and operational controls? Through the independent review | Argon2id is a candidate; nothing else is named. P1–P4 (database-side) are withdrawn (§6.2) | Login flood cost falls on the application's CPU and memory (§6.3 item 4); the login redesign follows (§6.2) | §6.2, §6.3, T26 (parts needing the selection), T17; §17 blocker 1 |
| D3 (remaining part) | How is a logout audit-write failure recorded, and how is that mechanism made reliable, access-controlled, integrity-protected, retained and monitored? | Not documented | Until defined, the T14/T16 failure-record assertion doesn't count toward §16 | §7.5; T14; T16; §16 |
| D4 (remaining part) | Retention, monitoring and flood controls for denial records, and other open details | Not documented (flood caps: D5) | Until decided, the T23(b) tests depending on them don't count toward §16 | §8.1; T15; T23(b); §16 |
| D5 | What are the denial flood-cap values? | Not documented | Not documented | §8.1 |
| D6 | What is the allow-list, including revoking other users' sessions? | Not documented beyond §19 | Not documented | §19 |
| D7 | Should `unit.created` be written by a trigger? | Trigger (proposed) or not | Not documented beyond §19 | §19; §3.5 (`on_unit_insert`) |
| D8 | Keep three function-owner roles? Does D8 cover a fourth, `ppg_ddl_logger` (design L)? | Design S: `log_ddl` owned by `postgres`. Design L: owned by `ppg_ddl_logger` (§8.3b) | S: a flaw in `log_ddl` runs as superuser. L: a flaw is limited to inserting into `ddl_log`; one more role, its grants and a drift item; recommended only if T25(6) proves items 1–8 (§8.3b) | §3.1, §8.3b, T25(6), T1, T22; §17 blocker 7 |
| D9 | How should `ppg_migrator` (and `ppg_backup`, `postgres`) be controlled? | M1 retain, login restricted; M2 retain, memberships also removed between windows; M3 split into narrower credentials; M4 no migrator, superuser with `SET ROLE` (§8.5.3) | M1: authority remains behind the login switch. M2: strongest reduction between windows, but windows become downtime, because the drift check fails closed (D12). M3: either credential alone is still near-total. M4: largest blast radius; against the break-glass rule (§8.5.3) | §8.5, T28, §8.4 manifest; §17 blocker 7b |
| D10 | How is session data handled in backups (plus tooling and key custody)? | (a) role reads sessions, dump excludes their rows; (b) role reads sessions, dump excludes the table; (c) narrower grants so the role can't read sessions (§9.1) | (a) restore has an empty `sessions` table. (b) restore must recreate the table. (c) `pg_dump` locking may require whole-table exclusion; every new table needs a grant (§9.1) | §9.1, T27, T24 |
| D11 | Which driver, installation method, PostgreSQL version, service or manual start, and branch strategy? | Version 16 or later | The version no longer depends on D2 (§17 blocker 3) | §12, §13 |
| D13 | ADR identifier and location; whether to split `OI-017` | Not documented | A split needs a new issue ID (OI-107 or later) with your approval (§16) | §16 |
| D14 | Who performs the independent security review? | Not documented | Required before implementation, and for the D2 selection (§16) | §16, §17 blocker 1 |
| D15 (remaining part) | What is the role-to-permission matrix for reading `audit_events`? | Not documented (`BR-ROLE-05` is PROPOSED) | No read path is designed until then (§8.2) | §8.2; §19 D15 |
| D16 (remaining part) | User provisioning beyond the reseed, and the design of the individual password-reset process | Not documented | Not documented | §12 step 7, T17 |
| D18 | How is statistics exposure handled? | (a) accept and document the `EXPLAIN` oracle, table sizes and counters; (c) `SET STATISTICS 0` on named tenant columns, only if T19 shows the oracle ((b) and (d) withdrawn) | (a) residual risk accepted. (c) planning cost to be measured. **Not decidable until T19 (i)–(iii) and (v) have run and their F1/F2 evidence is complete and exported.** T19(iv) is not needed for the decision; it's applied after it | §4.5; T19 (i)–(iii), (v) before the decision, (iv) after; §17 blocker 6 |

### B2. Other decisions within existing blockers or directions (no D-number)
| Under | Question for you | Documented alternatives | Documented consequences | Depends on it |
|---|---|---|---|---|
| Approved direction 9 | What revocation guarantee is acceptable? | R1 alone, or R1 with R3 (isolation check) and an approved monitoring bound (§5.1) | R1 alone: running work and `REPEATABLE READ` transactions keep old access (R2). R3 closes the snapshot path for the context functions only (§5.1) | §5.1, T11, §15 |
| §5.1 / §17 | Long-running `ppg_app` transaction monitoring: who runs it, the threshold, and whether it alerts or also cancels or terminates | Not documented (no approved design) | Without it, R2 has no bound under compromise (§5.1) | §5.1, §15 |
| §5.1 | Adopt the isolation check in the context functions (R3)? | Adopt or reject | If rejected, Case 2 stays as described (§5.1) | §5.1, T11(g)–(i) |
| §6.3 | Give `ppg_app` a `CONNECTION LIMIT`? | Adopt or not; other options: a failed-login counter, or accept the risk for development (§6.3) | It's approximate and not a rate limit; under D2 it no longer bounds hashing (§6.3) | §6.3, T26(d′) |
| Blocker 7a | Approve the test arrangement: Tier P, the identity rule, the larger Tier C, the Tier C provisioning path, the evidence export and the deletion safeguards | Approve or amend | No harness can be built until approved (§17) | §14.1, §14.2 |
| Blocker 7a, `OI-011` | Where is run evidence stored, for how long, and is stronger integrity needed? | Not documented | Until decided, the interim output's retention is undefined (§14.1 item 5) | §14.1 evidence procedure |
| Blocker 7a | Enable Tier C automatic deletion once §18 item 63 is shown? | Enable or keep disabled | Disabled: run directories accumulate for the operator (§14.1) | §14.1, §13 |
| §14.1 | A per-run test database (Tier P), or one pre-created database? | Per-run Tier P (PROPOSED); single pre-created database (UNRESOLVED, unusable as written) | The single-database option has no safe reset procedure (§14.1) | §14.1, T19-F2 |
| §14.1 | One shared lifecycle library for Tier P and Tier C, or separate ones? | Shared or separate | Shared: less code, but a bug affects both paths. Separate: more code, independent failures (§14.1) | §14.1, §15 |
| §8.5.5 (D8/D9 scope) | Accept the schema-owner reach as detection-only, or study a different ownership layout? | Not proposed or adopted | `ppg_owner` can destroy the security-function schemas and reach identity data through its own policies (§8.5.5) | §8.5.5, T21(i)–(l) |

## C. Technical validation and design work required
**Design work for the independent review (not a PostgreSQL test; arising from PO AGREED decisions):**
- **Login redesign under D2 (§6.2):** how the application obtains the stored hash, how a session is issued only after a successful check, what a compromised application gains, and how `create_user` and the reseed store application-computed hashes. It also settles whether `pgcrypto` is still needed.
- **D3 failure-logging mechanism (§7.5).**

**Live PostgreSQL validation (needs separate installation approval):**
- **§18 items 1–64** as marked (U) or (S), especially:
  - **Item 9:** whether `ppg_app` can override its timeouts.
  - **Item 16:** what `pg_event_trigger_ddl_commands()` and `pg_event_trigger_dropped_objects()` return for each `DROP`.
  - **Item 24:** hash time, memory and CPU load in the application process (revised for D2).
  - **Item 55:** the sequential `CONNECTION LIMIT` refusal (T26(d1)).
  - **Item 56:** whether the server refuses `ppg_owner`'s single drop of another role's function (T21(j2)). Treated as possible for risk purposes until then.
  - **Item 59:** the replacement and its drift detection (T21(j3)–(j5)).
  - **Item 63:** Windows handle-based, no-follow deletion. Automatic deletion stays disabled until it's shown.
  - **Item 64:** PostgreSQL on Windows and `postmaster.pid` and junctions.
- **T25(2):** `ddl_log` has an identity `id` column, and `nextval` order within a session.
- Whether `ppg_app` can read the catalog columns the drift check uses (§8.4 limit; T21(j5)).
- Whether `PUBLIC` gets `EXECUTE` on functions `ppg_owner` creates (T21(j3)).

**Test readiness:**
- **Not executed:** none of T1–T28 (including T19b) has been executed or passed.
- **Prerequisites:** execution needs the separate PostgreSQL installation approval (§17 blocker 2) and approval of the test arrangement (blocker 7a).
- **Updated for the agreements of 6 Dec 2026:**
  - The tests that depended only on D3 option (b) or the D4 principle have their expectations updated (T14, T16, T15, T23).
  - T26 is redesigned for application-layer hashing.
  - T5 drops the database password-hash checks.
  - T17 adds the D16 reseed assertion.
  - T22 adds the D12 fail-closed assertions.
- **Still pending, and not counting toward §16:**
  - the T14/T16 failure-record assertion (D3 mechanism)
  - the T23(b) tests that depend on D4's open details
  - the T26 parts needing the D2 selection
- **D18 sequence (T19):**
  1. T19 (i), (ii), (iii) (only if (ii) showed a difference) and (v) run first. While D18 is OPEN, their results are observations, not passes or failures.
  2. The run evidence is exported and verified (§14.1). D18 evidence is complete only when it contains every item listed in T19 "Evidence status and D18".
  3. You decide D18 using that evidence.
  4. T19(iv) is then applied as the acceptance step: under (a), the (ii) observations are recorded as accepted risk; under (c), (iii) must pass for every named column.

  D18 is therefore never needed to produce its own evidence; only (iv) waits for the decision.

## D. Documentation and governance issues recorded, not resolved here

> **Note (12 Dec 2026):** The first item is resolved: IDs D-052 to D-059 were assigned on 11 Dec 2026 with Product Owner approval. In the last item, "nothing has been staged or committed" is out of date: these files were committed locally in `a8f9c47` on 12 Dec 2026, with Product Owner authorization. Nothing was pushed or merged.

- **Decision Log IDs:** `DECISION_LOG.md` §6 requires a unique ID for each entry. Your instruction said not to invent IDs, so the §2.6 entries read "Pending". Assigning IDs (next free: D-052) needs your approval.
- **Feature 01 code and README still offer `--reset-passwords`** (`app/scripts/seed-dev.ts`, `app/README.md` line 47). D16 removes it, but changing them is implementation work. It isn't authorized here and was not done.
- **Feature 01 logout response:** today it returns `500` while the user stays signed out. D3 requires telling the user the session ended but the audit record couldn't be saved. Aligning the response is implementation work, not done here.
- **D-047 review step:** D-047 requires the complete raw diff to be presented to you before any merge. Nothing has been staged or committed.

## Related open issues referenced (not changed)
- `OI-011`: retention.
- `OI-021`: login rate limiting.
- `OI-004`, `OI-022`, `OI-034`: pilot prerequisites.
- `OI-026`, `OI-041`: workstation.
