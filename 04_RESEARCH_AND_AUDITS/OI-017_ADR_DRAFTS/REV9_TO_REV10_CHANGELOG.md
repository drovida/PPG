# Revision 9 → Revision 10 change log: PPG `OI-017` ADR (DRAFT)

> **Status note (10 Dec 2026, Product Owner instruction).** This is an unapproved draft document. Apart from the eight agreed principles noted below, nothing in it is an approved decision.
>
> - The "APPROVED DIRECTION" list (§2 of the draft ADR) was approved by the Product Owner on 2 Dec 2026 as a direction for further documentation and review only, not for installation or implementation (corrected 12 Dec 2026: this note wrongly said that no traceable approval existed). Item 4 was later replaced by D-053. Since 12 Dec 2026, PostgreSQL with one shared schema, and row-level security enabled and forced on every tenant-owned table, is the preferred design basis for continued technical design (D-060, `DECISION_LOG.md` §2.9). This is not final architecture adoption. It does not approve the draft ADR, installation, a version or driver, implementation, code changes, merge or deployment.
> - The eight items labelled "PO AGREED" (D1, D2, D3, D4, D12, D15, D16, D17): only the principle the Product Owner agreed on 6 Dec 2026 is CONFIRMED (`DECISION_LOG.md` §2.6). Their unresolved implementation and technical details stay OPEN. None of them is final approval of a complete design, and none approves PostgreSQL or this draft. Since 11 Dec 2026 they are recorded as D-052 to D-059.
> - `OI-017` stays OPEN. The text below is unchanged.
> - "Uncommitted" below describes 6 Dec 2026. The files were committed locally in `a8f9c47` on 12 Dec 2026.

- **Source:** `PPG_OI-017_ADR_rev9_DRAFT.md`.
- **Target:** `PPG_OI-017_ADR_rev10_DRAFT.md`.
- **Project changes (documentation-only desk work; corrected, F5):**
  - **Added:** a new documentation folder, `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/`, containing:
    - the Revision 10 ADR
    - the consistency report
    - this change log
    - the open-items list
    - the unchanged Revision 9 copy

    These are documentation-only additions. They remain uncommitted and appear as untracked in `git status`.
  - **Revision 9 fingerprint (corrected 12 Dec 2026):** the revision 10 work did not change revision 9. Before the 10 Dec 2026 status note was added, its recorded SHA-256 was `DC7B0DE6938328F12CE95573DF771E5E2B081354423B94A13BEBDF4B7CAD27FE`. The current project copy, with that status note as corrected on 12 Dec 2026, is `6C6FD6EE21B01306395AB953565252C36EA0453DF63EAA5120A6C541846248F9`. The status note is the only difference.
  - **Not modified:** no pre-existing application code, tests, database, configuration or implementation files.
  - **Not performed:** no SQL, tests, installation, migrations, commits, merges, pushes or deployments.
- **PostgreSQL behaviour:** cited from the PostgreSQL 16 documentation where marked DOCUMENTED. **Nothing has been observed on a running server.**

| # | Finding | Sections and tests changed | Change | Reason |
|---|---|---|---|---|
| C1 | T23 said "approved D3 and D4"; §19 has both OPEN | T23; T14; T15; T16; §12 step 5; §16; §19 D3, D4; §21 C23 | **T23 split:**<br>• (a) Baseline: tests not dependent on D3/D4 pass with their current expectations.<br>• (b) `PENDING-D3`/`PENDING-D4`: listed by name during the port, current expectations kept, excluded from §16 until you decide.<br>**Other tests:** the audit-failure logout case in T14 and T16 is `PENDING-D3`. T15 tests §8.1 as the D4 proposal and decides nothing.<br>**§16:** can't be met while D3 or D4 is OPEN. | Removes the contradiction without assuming any D3/D4 outcome |
| C2 | §18 item 56 implied schema ownership might allow dropping another role's function | §18 items 56, 59; §8.5.5 single-drop row; T21(j2), new (j2′), refusal branch; §21 C24 | **Item 56 now separates:**<br>• function ownership: "must be the owner of the function" (DOCUMENTED)<br>• schema-level `DROP SCHEMA … CASCADE` authority (DOCUMENTED)<br>• owner rights through membership: `ppg_owner` isn't a member of the function-owner roles; the migrator can `SET ROLE` to them<br>**No unqualified claim:** the documentation leads us to expect the single drop to be refused; the server's behaviour is recorded, not assumed.<br>**Added:** an owner control (j2′) and a migrator-path variant. | Correct ownership model; T21(j) still tests the takeover |
| C3 | T26(d) asserted a hard refusal above `CONNECTION LIMIT` | §6.3 item 4; §10; T26(d1)–(d4); §18 item 55; §21 C25 | Quotes "only enforced approximately …" (DOCUMENTED).<br>**Oracle:**<br>• (d1) sequential: refusal expected, a different result recorded as a finding<br>• (d2) burst: recorded, with no cap asserted<br>• (d3) not a rate limit<br>• (d4) superusers aren't limited<br>`OI-021` rate limiting kept. | Test no longer asserts an undocumented guarantee |
| C4 | T19-F2 and other committed evidence was destroyed by Tier P teardown | §14.1 Tier P row (teardown precondition), Tier C row, new "Run evidence preservation before teardown", alternative note; T19-F2 cleanup; §15; §17 blocker 7a and open questions; §21 C26 | **Procedure:**<br>• what is captured: audit, `ddl_log`, test results, the drift-check catalog snapshot, metadata, and Tier C logs<br>• when: after the tests, before teardown or deletion<br>• run association: run ID plus database OID or the directory's file ID<br>• integrity: one read-only snapshot; row counts and SHA-256 re-verified; not tamper-evident<br>• exclusions: `identity_restricted` tables as counts only; no secrets<br>• on failure: no teardown or deletion; kept and listed for the operator<br>**Location and retention are OPEN** (`OI-011` related). None is invented. | Teardown can't silently destroy evidence |
| C5 | T21(j3) replacement properties were unspecified | T21(j3), (j3b), (j3c), (j4), (j5); §21 C27 | **The replacement must match §7.1:** `SECURITY DEFINER`, `SET search_path = pg_catalog, pg_temp`, full names, and the same signature, return type, language and volatility.<br>**Its body records** `current_user`, `session_user` and its reach into identity data.<br>**Variants:** (j3b) adds the policy change; (j3c) has no `search_path` pin.<br>**Privilege checks** for `ppg_app` and `PUBLIC`.<br>**Detection** must not rely on the definer flag or `search_path`. | Tests a real takeover, not a harmless stub |
| C6 | §18 item 16 mixed documented firing with undocumented output | §18 item 16; §8.3b; T25(2); §21 C28 | DOCUMENTED: `sql_drop` fires "just before" `ddl_command_end`; the firing matrix shows the PPG `DROP` commands fire both; quoted meanings of `original` and `normal`.<br>VALIDATION REQUIRED: what each function returns for each `DROP`.<br>T25(2) asserts the order and records the contents. | Separates documented from unverified |
| C7 | Revocation scope wasn't defined in one place | §5.1 (new "What revocation means"); T11 preamble; §17; §21 C29 | **R1:** new statements see the change. This is the only guarantee.<br>**R2:** running statements, cursors and transactions aren't ended; recorded as residual risk.<br>**R3:** the PROPOSED isolation check.<br>Timeouts are changeable defaults, not enforcement. Long-running monitoring and enforcement are OPEN. **The acceptable guarantee is your decision (OPEN).** T11 uses real `ppg_app` logins for role defaults (DOCUMENTED: settings apply only at login). | No claim of instantaneous revocation |
| C8 | Tier C deletion could run automatically once the checks passed | §14.1 "Validation and limits"; Tier C table; §18 item 63; §15; §21 C30 | **Automatic deletion is disabled by default** until a handle-based, no-follow deletion is shown on this machine; enabling it is part of blocker 7a.<br>The time-of-check to time-of-use risk is explicitly kept: reduced, not eliminated.<br>Refuse on any uncertainty.<br>**No safeguard weakened.** | As required |
| C9 | T19(iv) read as if D18 were decided | T19 (iv) and new "Evidence status and D18"; §4.5; §17 blocker 6; §19 D18; §21 C31 | (iv) runs only after you decide D18; until then (ii)–(iii) are observations.<br>Expectations labelled documented or source-level, not observed.<br>The F1/F2 evidence needed for completeness is listed. No option selected. | D18 stays OPEN |
| — | Bookkeeping | Header (revision 10, NOT APPROVED, scope); §21 C23–C31; new §24; status statement | — | Traceability |

**Wording addendum (after document-level acceptance):** §14.2 has a new execution-status note: no test has been executed; T1–T28 are READY FOR EXECUTION once authorized; "passes" and "expected" mean acceptance criteria. T23(a) reworded to "must pass when executed". No other change.

**Review corrections F1–F12 (after the revision 10 review):**

| # | Change |
|---|---|
| F1 | §5.1: who can change role defaults, split into (1) PostgreSQL in general: superusers for any role; `CREATEROLE` with `ADMIN OPTION` for non-superuser roles; ordinary roles for themselves. (2) The PPG design: no PPG role has `CREATEROLE` or `ADMIN OPTION` on `ppg_app`. So a superuser can change `ppg_app`'s defaults administratively, `ppg_app` can change its own as an ordinary role, and no other PPG role, including `ppg_migrator`, can. (3) T21(h)'s expected refusal for the migrator stays valid |
| F2 | §13 and the §14.1 Tier C row: Tier C run directories are deleted only under the safeguards, once enabled; otherwise left for the operator |
| F3 | §14.1 evidence item 5: interim output must be outside Tier P and Tier C targets and auto-cleaned locations, checked before export, never deleted by the harness; location and retention stay OPEN |
| F4 | §8.5.5, §18 item 56: replacement by `ppg_owner` alone treated as possible for risk purposes until T21(j2) runs; the source-level indication is labelled unverified |
| F5 | This file and the consistency report: project-change statements corrected |
| F6 | T21(j2′): separate transaction, rolled back, run only if (j2) was refused |
| F7 | T21(j1): records signature, return type, language and volatility |
| F8 | T21(j3): runs after a successful (j2) or in the migrator-path variant |
| F9 | §12 step 9: evidence export and verification before Tier P teardown and before Tier C shutdown |
| F10 | T25(2): ordering by `ddl_log.id` within the transaction, not by `logged_at`; what it proves is stated |
| F11 | §18 item 56: documented behaviour, PPG design and unverified points labelled separately |
| F12 | §5.1: "a `REPEATABLE READ`" |

**Closure pass (final consolidated review):**

| Change | Reason |
|---|---|
| ADR T19-F2 cleanup (3): teardown "still runs, but only after the run evidence export has completed and verified" | It said teardown "still drops the database", which contradicted the §14.1 evidence precondition |
| ADR §21 "Left open": §18 items 47–64 | It listed only 47–56; items 57–64 (revisions 8–9) are also unverified |
| ADR T25(2): states the dependency on an identity `ddl_log.id` column, which §3.4 implies but the ADR doesn't define | The ordering oracle relied on an unstated assumption |
| This file, F1 row | Its wording predated the final F1 correction and is now aligned with ADR §5.1 |
| `REV10_OPEN_ITEMS.md` | Restructured into Product Owner decisions, validation requirements and documentation status |
| `REV10_CONSISTENCY_REPORT.md` | Closure-pass results added |
| ADR §17 blocker 6 and §19 D18; `REV10_OPEN_ITEMS.md` D18 row and test readiness; consistency report D18 row | "D18 not decidable until T19 has run" together with "T19(iv) runs only after D18" read as circular. Now: T19 (i)–(iii) and (v) produce the evidence, D18 is decided, then (iv) is applied |

**Product Owner decision alignment (6 Dec 2026; in place, no new revision):**

Source: your instruction of 6 Dec 2026, recording decisions and directions agreed in project discussions. **PO AGREED is not ADR APPROVED and not IMPLEMENTED / TESTED.**

| Decision | Recorded | Still OPEN | ADR sections and tests changed |
|---|---|---|---|
| D1 | Global, case-insensitive uniqueness of normalized display names; UUID identity | Name reuse after disabling or soft deletion | §2a; §12 step 3; §19 |
| D2 | Hashing and verification in the application layer; database-side verification not the architecture; Argon2id candidate only | Algorithm, work factor, configuration, input policy, upgrade strategy, controls; login redesign | Labels; §2 (direction 4 replaced, rationale); §2a; §3.2b, §3.4, §3.5, §3.6 notes; §6.1–§6.3 rewritten for the application layer; §7.2 `login`/`create_user`; §11; §12 steps 0, 1, 5; §13; T5 (database password checks withdrawn); T26 redesigned (input policy, no password to the database, explicit work factor, application benchmark and exhaustion; `CONNECTION LIMIT` kept as (d′)); §15; §16; §17 blockers 1 and 3, open question; §18 items 23–25; §19 D2, D11 |
| D3 | Option (b): revoke anyway; separate failure record; monitor; inform the user; no false success | Failure-logging mechanism | §2a; §7.2 transaction row; §7.5 rewritten; T14; T16; T23; §12 step 5; §14.2 execution note; §16; §17 open question; §19 |
| D4 | Denial records with actor, action, resource reference, timestamp, standardized reason; no raw caller text or secrets; access-controlled | Retention, monitoring, flood controls (D5), other details | §2a; §8.1; T15; T23; §12 step 5; §16; §19 |
| D12 | Fail closed; not healthy; resume only through the approved resolution process; network outage isn't drift | — | §2a; §8.4; T22; §19 |
| D15 | Authorized roles only; reading auditable; least privilege | Role-to-permission matrix | §2a; §8.2; §19 |
| D16 | No `--reset-passwords`; controlled reseed never resets or deletes passwords; separate auditable individual reset | Provisioning beyond the reseed; reset-process design | §2a; §6.2; §12 step 7; T17; §19 |
| D17 | Deterrence and detection, not an absolute boundary | — | §2a; §8.3; T21(c); §19 |

**Also changed:**
- **ADR:** header row and labels (three statuses); the §19 heading and status key; the status statement; §24 (alignment row; the "Unchanged" line now says it covers only the earlier revision 10 corrections).
- **Other files:** `DECISION_LOG.md` (new §2.6 and an "Additions after v0.3" note; no ID assigned); `REV10_OPEN_ITEMS.md` (restructured); `REV10_CONSISTENCY_REPORT.md` (§1 and new §5).

**Still OPEN:** D5–D11, D13, D14 and D18, unchanged.

**Not changed (alignment):** no new roles, grants, decision IDs or issue IDs. Revision 9 is untouched. No code, SQL, test, installation or Git operation.

**Not changed by C1–C9, F1–F12 or the closure pass:** the architecture, the role model, D1–D18 (all OPEN until the 6 Dec 2026 alignment above), `OI-017` (OPEN), all approval and authorization boundaries, and every section not listed above.
