# Revision 10 consistency report: PPG `OI-017` ADR (DRAFT)

> **Status note (10 Dec 2026, Product Owner instruction).** This is an unapproved draft document. Apart from the eight agreed principles noted below, nothing in it is an approved decision.
>
> - The "APPROVED DIRECTION" list (§2 of the draft ADR) was approved by the Product Owner on 2 Dec 2026 as a direction for further documentation and review only, not for installation or implementation (corrected 12 Dec 2026: this note wrongly said that no traceable approval existed). Item 4 was later replaced by D-053. Since 12 Dec 2026, PostgreSQL with one shared schema, and row-level security enabled and forced on every tenant-owned table, is the preferred design basis for continued technical design (D-060, `DECISION_LOG.md` §2.9). This is not final architecture adoption. It does not approve the draft ADR, installation, a version or driver, implementation, code changes, merge or deployment.
> - The eight items labelled "PO AGREED" (D1, D2, D3, D4, D12, D15, D16, D17): only the principle the Product Owner agreed on 6 Dec 2026 is CONFIRMED (`DECISION_LOG.md` §2.6). Their unresolved implementation and technical details stay OPEN. None of them is final approval of a complete design, and none approves PostgreSQL or this draft. Since 11 Dec 2026 they are recorded as D-052 to D-059. Statements below that these items have no Decision Log IDs are out of date.
> - `OI-017` stays OPEN. The text below is unchanged.
> - "Git state" below describes 6 Dec 2026. The folder was committed locally in `a8f9c47` on 12 Dec 2026.

This is a desk check of `PPG_OI-017_ADR_rev10_DRAFT.md`: a reading of the document against itself and against the PostgreSQL 16 documentation. **It isn't a test result. No PostgreSQL behaviour has been observed.**

## 1. Decision and issue status
| Item | Expected | Found in Revision 10 |
|---|---|---|
| D1–D18 (§19) | Until 6 Dec 2026: all OPEN. **Since the alignment (§5):** D12 and D17 PO AGREED; D1, D2, D3, D4, D15 and D16 PO AGREED in principle with named parts OPEN; D5–D11, D13, D14 and D18 OPEN | 18 rows; statuses as expected (§5) |
| D3, D4 | Not described as ADR-approved | D3 option (b) and the D4 principle are PO AGREED. T14–T16, T23, §12 step 5 and §16 now keep as pending only the parts that depend on open details. The "approved D3 and D4" text in the §21 C23 row is a historical quotation of revision 9 wording |
| D18 | OPEN until T19 evidence is complete | §4.5, T19, §17 blocker 6 and §19 consistent; T19 (i)–(iii) and (v) produce the evidence first; only (iv), the acceptance step, follows your decision (no circular dependency) |
| `OI-017` | OPEN | Header, §16 and status statement: OPEN |
| ADR status | DRAFT, NOT APPROVED | Header and status statement |
| New decision or issue IDs | None | None. New labels sit inside existing sections: C23–C31 (findings), R1–R3 (§5.1), `PENDING-D3`/`PENDING-D4`, T21(j2′)/(j3b)/(j3c), T26(d1)–(d4) |
| Authorizations | Unchanged | No installation, implementation, migration, test, merge, pilot or production authorization added. Feature 01 merge still separately blocked (§16, §17 item 8) |

## 2. Cross-references checked
| Area | Check | Result |
|---|---|---|
| §8 / §8.3b | "One `DROP` fires both events" agrees with §18 item 16 and T25(2) | Consistent |
| §8.5.5 / T21(j) / §18 items 56, 59 | Ownership wording agrees: documentation expects the single drop to be refused; result recorded; migrator-path variant labelled as migrator-level; **for risk purposes treated as possible until T21(j2) runs (F4)** | Consistent |
| §7.1 / T21(j3) | The replacement uses the §7.1 `search_path` value `pg_catalog, pg_temp`. No new value invented | Consistent |
| §3.2b / T21(j4) | `ppg_app` `USAGE` on `ppg_api` exists; no `USAGE` on `ppg_identity` | Consistent; no grant added to the design |
| §6.3 / §10 / T26(d′) / §18 item 55 | `CONNECTION LIMIT` described as approximate everywhere; `OI-021` rate limiting kept. (The test was relabelled (d′) on 6 Dec 2026; (d1)–(d4) unchanged) | Consistent |
| §5.1 / T11 / §15 / §17 | R1 is the only guarantee; R2 is residual risk in §15(b); monitoring and the acceptable guarantee are OPEN in §17 | Consistent |
| §14.1 Tier P / evidence / T19-F2 / §15 / §17 | Teardown needs a verified export; F2 cleanup refers to it; location and retention OPEN | Consistent |
| §14.1 Tier C / deletion / §18 item 63 / §15 | Automatic deletion disabled by default; time-of-check to time-of-use risk stated in three places; revision 9 safeguards intact | Consistent |
| §14.1 single-database alternative | Still UNRESOLVED; the evidence export doesn't resolve its `ddl_log` rule, inventory or marker conflict | Consistent (unchanged status) |
| §16 test list | T1–T22, T23(a), T25–T28; T24 in the Restore tier as a pilot item; T23(b) and the `PENDING` parts must be empty | Consistent with §12 step 6 (T1–T28) |
| §21 | C23–C31 added; earlier rows unchanged | Consistent |
| §22, §23, §24 | Revision 8 and 9 logs unchanged; §24 matches `REV9_TO_REV10_CHANGELOG.md` | Consistent |

## 3. Residual inconsistencies or limits found
- **§4.3 has no column-level "secret" class.** The evidence exclusion therefore uses the table class `identity_restricted` (counts only). Audit rows are exported whole. Whether audit payloads ever contain sensitive values is governed by §8.1 and D4 (no raw caller text) and isn't re-examined here.
- **T15** tests §8.1 as the D4 proposal. A pass doesn't decide D4. This is stated in T15.
- **No contradiction remains** among the sections checked, as far as this desk review can tell.

## 3a. Closure pass (final consolidated review)
Checked against the current file text, not against earlier reports:
- **F1–F12:** each fix confirmed present in the ADR. The obsolete F1 sentence and "an `REPEATABLE READ`" occur zero times.
- **Corrected in this pass:**
  - T19-F2 cleanup (3) now requires the verified evidence export before teardown, matching §14.1.
  - §21 "Left open" lists §18 items 47–64.
  - T25(2) states its dependency on an identity `ddl_log.id` column (VALIDATION REQUIRED).
  - The change log's F1 row was stale and has been updated.
  - `REV10_OPEN_ITEMS.md` was restructured into decisions, validation requirements and documentation status.
- **Remaining:** no documentation corrections. Product Owner decisions and validation requirements are listed in `REV10_OPEN_ITEMS.md`.

## 4. Boundaries (see also §5)
- **Project changes (documentation only; corrected, F5):**
  - **Added:** a new documentation folder, `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/`, containing:
    - the Revision 10 ADR
    - this consistency report
    - the change log
    - the open-items list
    - the unchanged Revision 9 copy

    These are documentation-only additions and aren't yet listed in the document register.
  - **Revision 9 fingerprint (corrected 12 Dec 2026):** before the 10 Dec 2026 status note was added, SHA-256 `DC7B0DE6938328F12CE95573DF771E5E2B081354423B94A13BEBDF4B7CAD27FE` was recorded for both the source copy and the project copy `PPG_OI-017_ADR_rev9_DRAFT.md`. The current project copy, with that status note as corrected on 12 Dec 2026, is `6C6FD6EE21B01306395AB953565252C36EA0453DF63EAA5120A6C541846248F9`. The status note is the only difference.
  - **Not modified:** no pre-existing application code, tests, database, configuration or implementation files.
  - **Git state:** `git status` shows the new folder as untracked (uncommitted). Its other entries (modified and untracked files) are the same as at the start of the session and weren't caused by this work. Nothing was staged or committed.
  - **Not performed:** no SQL, tests, installation, migrations, commits, merges, pushes or deployments.
- **After the Product Owner decision alignment (6 Dec 2026):** `DECISION_LOG.md` was also edited (new §2.6). It already showed as modified in `git status` before this work, so the status listing looks unchanged, but its content changed. See §5.
- **After the revision 10 review:** findings F1–F12 were corrected in the ADR (see its §24). The cross-references for those corrections were re-checked: §5.1 against T21(h); §13 and §14.1 against the C8 safeguards; §12 step 9 against §14.1; T21(j1)–(j3) internally; §8.5.5 against §18 item 56. No contradiction remains among them.

## 5. Product Owner decision alignment (6 Dec 2026): desk check
Checked against the edited file text. **This is a reading, not a test. Nothing was executed.**

| Check | Result |
|---|---|
| §19 statuses | **PO AGREED:** D12, D17. **PO AGREED in principle, with named parts OPEN:** D1, D2, D3 (option (b)), D4, D15, D16. **OPEN:** D5, D6, D7, D8, D9 ("OPEN (not decided)"), D10, D11, D13, D14, D18. 18 rows |
| ADR status | DRAFT, NOT APPROVED, in the header and the status statement. The three statuses (PO AGREED, ADR APPROVED, IMPLEMENTED / TESTED) are defined in the labels and §2a. No section describes the ADR as approved or any test as executed or passed |
| D2: application-layer hashing | §2 direction 4 is marked replaced; §2a, §6.1–§6.3, §11, §12, §13, §15, §17 and §19 agree. The database-side items (`crypt`/`gen_salt`, the `login` and `create_user` designs, P1–P4, the pgcrypto clear-text warning for passwords) remain only as marked history or superseded placeholders |
| T5, T26 | T5's database password-hash checks are withdrawn. T26 no longer assumes database-side verification. It tests the input policy before hashing, that no password reaches the database, explicit work factors, and application CPU and memory. The `CONNECTION LIMIT` oracle is kept as (d′), with (d1)–(d4) unchanged for §18 item 55 |
| D3 option (b) | §7.5, T14, T16, T23, §12 step 5, §14.2, §16 and §19 agree: the session is revoked anyway; there's no false success; the user is informed; the failure-record mechanism is OPEN, so its assertion is pending |
| D4 principle | §8.1, T15, T23, §16 and §19 agree; retention, monitoring and flood controls (D5) stay OPEN |
| D1, D12, D15, D16, D17 | No longer shown as wholly undecided; each keeps its named open part (§2a, §19) |
| Cross-references | §17 blocker 3 is resolved by D2 and points to D11. §18 items 23–25 are revised with numbering kept. T26 labels (d1)–(d4) are kept, so §18 item 55 still resolves |
| Companion files | `REV10_OPEN_ITEMS.md`, `REV9_TO_REV10_CHANGELOG.md` and `DECISION_LOG.md` §2.6 agree with the ADR on every status above |
| Other governance documents searched | `SECURITY_GOVERNANCE.md`, `SYSTEM_ARCHITECTURE.md`, `BUSINESS_RULES.md`, `OPEN_ISSUES.md`, `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` and `IMPLEMENTATION_ROADMAP.md` contain no statement that passwords are verified in the database, and nothing contradicting D1, D3, D4, D12, D15, D16 or D17. `BR-ROLE-05` stays PROPOSED and is consistent with D15's principle. None of these files was edited (D-047 doesn't permit editing them under the general authorization) |
| Revision 9 | Unchanged at the time of this check; SHA-256 `DC7B0DE6938328F12CE95573DF771E5E2B081354423B94A13BEBDF4B7CAD27FE`, recorded before the 10 Dec 2026 status note was added. The current file, with that status note as corrected on 12 Dec 2026, is `6C6FD6EE21B01306395AB953565252C36EA0453DF63EAA5120A6C541846248F9` (corrected 12 Dec 2026) |

**Recorded, not resolved:**
- **Decision Log IDs:** `DECISION_LOG.md` §2.6 entries have no Decision Log IDs. §6 requires them, but you said not to invent IDs. Assigning them needs your approval.
- **Feature 01 implementation:** `app/scripts/seed-dev.ts` and `app/README.md` still offer `--reset-passwords` (D16). The Feature 01 logout response doesn't yet tell the user the audit record wasn't saved (D3). Both are implementation changes that aren't authorized here.
- **Login redesign:** application-layer verification needs the login flow redesigned. Its questions are recorded for the independent review in §6.2 and §17; none is answered.
