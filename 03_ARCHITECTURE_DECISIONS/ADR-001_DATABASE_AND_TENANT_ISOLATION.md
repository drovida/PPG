# ADR-001: Database and tenant isolation (`OI-017`, database part)

| | |
|---|---|
| Status | **APPROVED by the Product Owner on 16 Dec 2026 (A-6, "Approve A-6"; `DECISION_LOG.md` §2.27).** Not implemented. Not yet proven by tests |
| What this file is | ADR revision 14, `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev14_DRAFT.md`, SHA-256 `46AE9FB5E0D3C1B0EFC1B0DB7EBC0C7416CB9F41EC97C3EA50A5DFFF4BAD8160`, copied **unchanged** below the line. The drafts and their Codex reviews stay in `04_RESEARCH_AND_AUDITS/` as evidence |
| Location | Decided with A-6: this folder holds approved architecture decisions (rest of D13; D-099) |

**How to read the text below:**
- Where it says DRAFT, "candidate final ADR" or NOT APPROVED (A-6), this approval applies.
- Designs it labels PROPOSED are the approved design. Each stays **VALIDATION REQUIRED** until its tests pass.
- Items it labels OPEN or PENDING stay open, each with its own approval:
  - A-4, the connector;
  - A-5, the outside specialist;
  - A-7, the installation and the branch;
  - A-8, implementation and the Feature 01 move;
  - the open items in its §17 and §19.
- **Not authorized by this approval:** installation, implementation, migration, a branch, commit, merge or deployment.
- `OI-017` stays OPEN until the closure rule D-101 is met (`DECISION_LOG.md` §2.26).
- **Decided after approval (17 Dec 2026):** choice 8 of the build phase extends §8.1's denial table and the grants of `record_denial` with six Feature 01 denials (D-102, `DECISION_LOG.md` §2.29). The text below isn't edited, so read §8.1 together with that entry.
- The text's relative links were written for the drafts folder, so from here they point to the wrong folder. The files they name are in `04_RESEARCH_AND_AUDITS/`, `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/` or `06_EXECUTION_READINESS/`.

---
# DRAFT: Architecture Decision Record — database and tenant isolation (`OI-017`, database part), revision 14

> **Revision 14 (16 Dec 2026).** Written by Claude for workstream 2 of `06_EXECUTION_READINESS/OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md` (the final ADR), at the Product Owner's request of 16 Dec 2026. **DRAFT. NOT APPROVED as a whole (A-6).** It copies revision 13 (SHA-256 `12a9b9979f646bebddd5ec9ce3b671ece15e601401de3e156d06b6ae62fadf00`), which is kept unchanged, as is revision 12. **The FCP separation design approved under A-2 (§4.6.1 to §4.6.9 and its rows elsewhere) isn't changed, except one addition you approved on 16 Dec 2026 (C1):** a narrow read of FCP codes for platform-administrator sessions, in the §3.4 and §4.2 `units` rows (§12a item 3). Revision 14:
> - records what was decided after revision 13: the review timing (D-097), your FCP answers (D-098), the approval of the FCP design (A-2) and the ADR's identifier and location (D-099), in §2a, §19 and the lists that still called them open;
> - records two items that are **not** decided: the connector version, **A-4 PENDING** (`pg` 8.23.1 is recommended by `../PPG_OI-017_POSTGRESQL_DRIVER_ASSESSMENT_2026-12-16.md`; not approved, `DECISION_LOG.md` §2.23), and the outside specialist, **A-5 PENDING** (brief: `../../06_EXECUTION_READINESS/OI-017_OUTSIDE_SPECIALIST_BRIEF_2026-12-16.md`; nobody contacted);
> - aligns the ADR with Feature 01's schema as it is in `app/src` (new §12a; the `organizations` row in §3.4; one new function in §3.5 and §7.2; T2 extended): the organization's name key, country and FCP code format (D-052, D-068, D-070), and how FCP codes and names are compared;
> - proposes where the approved ADR is kept (§19, for your decision with A-6).
>
> **Where the text below, or an earlier revision note, still calls D13's identifier and location, the FCP questions, the review timing or the D7 comparison OPEN, or the `on_unit_insert` trigger "not selected", the revision 14 entries in §19 apply.** D7 was decided on 16 Dec 2026, after the corrections: option T, the trigger (`DECISION_LOG.md` §2.25; §28). Changes: §28. **Codex reviewed it on 16 Dec 2026: NOT READY** (1 High, 2 Medium, 1 Low; `../CODEX_REVIEW_OI-017_ADR_rev14_2026-12-16.md`). **You approved corrections C1 to C4 ("Apply C1 to C4"), applied in place the same day (§28).** Codex's check of the corrections: see the review record.

> **Revision 13 (15 Dec 2026).** Written by Claude for workstream 6 of `06_EXECUTION_READINESS/OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md`, under the Product Owner's request of 15 Dec 2026 to complete the FCP separation design. **DRAFT. The ADR as a whole is NOT APPROVED (A-6). Its FCP separation design (§4.6) was approved by you on 16 Dec 2026 (A-2; VALIDATION REQUIRED: T29–T36 haven't run).** It copies revision 12 as corrected after its Codex review (SHA-256 `f478d733a1bb545f288f22745c969f2190ac824051d586bd9e5f5ac94cdea0b7`), which is kept unchanged. It adds §4.6.9 (the FCP design: ownership, the FCP list, the assignment table, functions, who checks what, concurrency, grants, policies, the registry class, session context, audit, failure handling and how D-094 is enforced; your answers to W6-1 to W6-6 and P-C1 recorded; open: the D-078 failure-record mechanism), the rows that design adds to §3.4, §3.5, §4.2, §4.3, §7.2 and §7.4, extended tests (T2, T29, T30, T31, T33, T34, T35), and your choice of review timing (option (b), §16). The questions it needed you to decide, W6-1 to W6-6 and P-C1 (§4.6.9), **were answered by you on 16 Dec 2026** ("Accept all proposals"; `DECISION_LOG.md` §2.21). Changes: §27. **Codex reviewed it on 15 Dec 2026: NOT READY** (6 High, 6 Medium; plus C13-01 found by Claude), `../CODEX_REVIEW_OI-017_ADR_rev13_2026-12-15.md`. **The corrections you approved were applied in place the same day, in four rounds (21 in all, §27), and Codex's last check found no open finding.** Codex's review doesn't approve the design; **you approved it on 16 Dec 2026 (A-2, `DECISION_LOG.md` §2.21).**

> **Revision 12 (15 Dec 2026).** Written by Claude after the Product Owner approved the answer sheet for the remaining items ("Yes, approve all"; `DECISION_LOG.md` §2.19, D-075 to D-096, with the work approval in the same section). **DRAFT, NOT APPROVED.** Codex reviewed it on 15 Dec 2026 (NOT READY: 4 High, 8 Medium, 1 Low); the findings were corrected in place (§26), and Codex's third follow-up check found no open finding. Codex's review doesn't approve the ADR. It records those 22 decisions in §2a, §19 and the sections they touch (§4.6.8, §5.1, §6.3, §8.5, §9, §12, §13, §14.1, §17); the change list is §26. The design itself is unchanged. Revision 11 is kept unchanged as its source. **Where the text below still calls one of these items OPEN, PROPOSED, "not adopted" or "for your decision", the decision in §19 applies.** Still OPEN: the ADR's identifier and location (the rest of D13), whether the FCP boundary must exist before the Feature 01 merge (§4.6.7; **decided 16 Dec 2026: yes**, W6-6), and the values and details named in §19. `OI-017` stays OPEN.

> **Revision 11 (15 Dec 2026).** Written by Claude with the Product Owner's approval P-6 (`DECISION_LOG.md` §2.18). **DRAFT, NOT APPROVED.** Codex reviewed it on 15 Dec 2026: READY WITH CONDITIONS (`../CODEX_REVIEW_OI-017_ADR_rev11_2026-12-15.md`). Its one Medium finding, R11-01, is fixed in §4.6.5, §7.1 and T36, and Codex's check of the fix the same day found it RESOLVED, with no new findings. It records four Product Owner decisions of 15 Dec 2026: D8, D18, D11 part 1 and the split of `OI-017` (D-071 to D-074). It also adds the corrections from the local trial of 15 Dec 2026, FCP separation (new §4.6) and the kinds of access this design does not yet cover (new §4.7). §25 lists every change. Revision 10 is kept unchanged as the source version.
>
> - **Where the text below still says "design L or S", design L applies (D8, 15 Dec 2026).** Design S stays described for the record only.
> - **Trial evidence:** run `20261215T094621Z-22e858df` on PostgreSQL 18.7 (`04_RESEARCH_AND_AUDITS/OI-017_TRIAL_RESULTS_2026-12-15.md`). The trial ran a reduced copy of the design, so its results are observations on that copy. Every test in §14.2 still runs in full at step G (`06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md` §4).
> **Status note (10 Dec 2026, Product Owner instruction).** This is an unapproved draft document. Apart from the eight agreed principles noted below, nothing in it is an approved decision.
>
> - The "APPROVED DIRECTION" list (§2 of the draft ADR) was approved by the Product Owner on 2 Dec 2026 as a direction for further documentation and review only, not for installation or implementation (corrected 12 Dec 2026: this note wrongly said that no traceable approval existed). Item 4 was later replaced by D-053. Since 12 Dec 2026, PostgreSQL with one shared schema, and row-level security enabled and forced on every tenant-owned table, is the preferred design basis for continued technical design (D-060, `DECISION_LOG.md` §2.9). This is not final architecture adoption. It does not approve the draft ADR, installation, a version or driver, implementation, code changes, merge or deployment.
> - The eight items labelled "PO AGREED" (D1, D2, D3, D4, D12, D15, D16, D17): only the principle the Product Owner agreed on 6 Dec 2026 is CONFIRMED (`DECISION_LOG.md` §2.6). Their unresolved implementation and technical details stay OPEN. None of them is final approval of a complete design, and none approves PostgreSQL or this draft. Since 11 Dec 2026 they are recorded as D-052 to D-059.
> - `OI-017` stays OPEN. The text below is unchanged, except for fingerprint notes and the two notes dated 12 Dec 2026 in §12 and §16, which correct the order of steps.
> - Statements below that this file is uncommitted or not in the document register are out of date: it was committed locally in `a8f9c47` (12 Dec 2026) and is registered.

| Field | Value |
|---|---|
| Status | **DRAFT, revision 14 (the candidate final ADR), for Product Owner review. NOT APPROVED as a whole (A-6). Its FCP separation design (§4.6) approved by you on 16 Dec 2026 (A-2; VALIDATION REQUIRED).** Not implemented. Parts were tested once in the local trial of 15 Dec 2026, on a reduced copy of the design; the full test list has not run. Not authorized for implementation or installation |
| Date | 16 December 2026 (revision 13: 15 December 2026; revision 12: 15 December 2026; revision 11: 15 December 2026; revision 10: 5 December 2026; revision 9: 5 December 2026; revision 8: 5 December 2026; revision 7: 4 December 2026; revision 6: 4 December 2026; revision 5: 2 December 2026) |
| Product Owner alignment (6 Dec 2026) | Revision 10 corrected in place (no new revision) to record **PO AGREED** positions on D1, D2, D3, D4, D12, D15, D16 and D17 (§2a, §19). **PO AGREED isn't ADR APPROVED and isn't IMPLEMENTED / TESTED.** Remaining sub-questions of those decisions, and D5–D11, D13, D14 and D18, stay OPEN. See §24 |
| Product Owner decisions (15 Dec 2026) | D8 (design L), D18 (option (c)), D11 part 1 (PostgreSQL 18 or later) and D13 in part (the split of `OI-017`) are **PO DECIDED**, as D-071 to D-074 (`DECISION_LOG.md` §2.18). The row above shows the state of 6 Dec 2026 |
| Product Owner answers (15 Dec 2026, later) | D1, D2 (the candidate), D3, D4, D5 (the approach), D6, D7, D9 (the migrator), D10 (sessions), D11 part 2, D14 (the kind of reviewer), D15, D16, the revocation guarantee, the items for your decision in §17 and the FCP questions in §4.6.8 are **PO DECIDED**, as D-075 to D-096 (`DECISION_LOG.md` §2.19) |
| Product Owner decisions (16 Dec 2026) | Review timing, option (b) (D-097); the answers to W6-1 to W6-6 and P-C1 (D-098); the FCP design approved (A-2); the ADR's identifier and location (D-099). **Not decided:** the connector version (A-4 PENDING) and the outside specialist (A-5 PENDING) |
| Revision 14 scope | Records the decisions of 16 Dec 2026 and the two pending approvals; aligns the ADR with Feature 01's schema (§12a); proposes where the approved ADR is kept (§19). No change to the approved FCP design. See §28 |
| Revision 13 scope | The FCP separation design (§4.6.9; workstream 6; your answers to W6-1 to W6-6 and P-C1 recorded on 16 Dec 2026; open: the D-078 mechanism), corrected after its Codex review, with the rows it adds elsewhere and the tests it extends; your choice of review timing (§16; M-1, option (b)). See §27 |
| Revision 12 scope | Records those answers in §2a, §19 and the sections they touch. No design change. See §26 |
| Revision 11 scope | The Product Owner's decisions of 15 Dec 2026 (D8, D18, D11 part 1, the split of `OI-017`); corrections from the local trial (§4.5, §8.3b, T19, T25(2), T25(3), §18); FCP separation (§4.6, T29–T36); kinds of access not yet covered (§4.7). See §25 |
| Revision 10 scope | Targeted corrections C1–C9 from independent inspection: T23 vs D3/D4; function vs schema ownership (§18 item 56); `CONNECTION LIMIT` oracle (T26(d)); evidence preservation before teardown; T21(j) replacement properties; event-trigger `DROP` behaviour (§18 item 16); revocation meaning (§5.1, T11); Tier C deletion race; T19/D18 evidence. **No decision made; no option selected.** See §24 |
| Revision 9 scope | Three documentation clarifications only: Tier C data-directory deletion safeguards (§14.1), the T21(j) replacement-function test (§8.5.5, T21), and cleanup under the single pre-created database alternative (§14.1, T19). **No architectural decision is made; no option is selected.** See §23 |
| Revision 8 scope | Narrow correction of four documentation inconsistencies found by independent review (Tier P/Tier C provisioning, `ppg_ddl_logger` `SET ROLE` wording, T28 in the migration plan, T19 fixture lifecycle), plus two review checks (database-level settings after provisioning; schema-owner privilege boundary). **No architectural decision is made; no option is selected.** See §22 |
| Identifier and location | **Decided 16 Dec 2026 (D-099):** the ADR stays in this repository, and the document register names its current version and status. The drafts are in `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/`. Where the approved ADR is kept, and its identifier: **proposed in §19 (revision 14), for your decision with A-6** |
| Relates to | `OI-017` (P1, **OPEN**), `SECURITY_GOVERNANCE.md` §2 and §5, `BR-ORG-01`, `BR-ROLE-01`, `BR-AUD-*`, D-049, D-050, D-051, the Codex High finding (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_FEATURE01_2026-12-02.md`) |
| Scope | Database engine and tenant-isolation model only. Hosting, storage and authentication providers move to `OI-124` (D13 in part; D-074, 15 Dec 2026). Scheduled jobs: §4.7 |

**Labels:**
- **APPROVED DIRECTION** marks your 11 points (point 4 replaced by D2, 6 Dec 2026; §2).
- **PO AGREED** (added 6 Dec 2026) marks a principle or direction you have agreed in project discussions. It doesn't make this ADR approved, and it doesn't mean anything is implemented or tested. Three statuses are kept apart throughout: **PO AGREED**; **ADR APPROVED** (the formal review and approval of this ADR, not yet done); **IMPLEMENTED / TESTED** (not yet done for anything here).
- **PROPOSED** marks a drafted design intent.
- **VALIDATION REQUIRED** marks a claim about PostgreSQL behaviour that hasn't been verified on a running server.
- **DOCUMENTED** marks behaviour stated in the official PostgreSQL documentation, cited in §20. It still gets a live test, but the design may rely on it pending that test.
- **SOURCE-LEVEL** marks behaviour read from the PostgreSQL 16 source code (`REL_16_STABLE`), not from the documentation. Source can change between minor and major versions, so the design treats it as VALIDATION REQUIRED.
- **OBSERVED (18.7)** (new in revision 11) marks behaviour seen in the local trial of 15 Dec 2026 on PostgreSQL 18.7, on a reduced copy of the design. It is evidence, not a pass of the full test.
- **PO DECIDED** (new in revision 11) marks a decision item you decided on 15 Dec 2026 (`DECISION_LOG.md` §2.18, and §2.19 from revision 12). It doesn't make this ADR approved.

**Version baseline:** PostgreSQL **18 or later** (D11 part 1, 15 Dec 2026; revision 10 said 16 or later). Citations are still mostly to the version-16 documentation (§20). The behaviour listed in the note at the start of §18 was observed on 18.7.

Object names are illustrative. A listed test is not evidence.

## 1. Context and problem
- **Feature 01 isolation is application-only** (HTTP layer, `TenantContext`, organization-filtered queries). SQLite has no roles, permissions or row policies.
- **The requirement:** `SECURITY_GOVERNANCE.md` §5 requires isolation in the database and the application, tested at each layer. `BR-ROLE-01` requires database-level enforcement.
- **The Codex review** rated the gap High and found Feature 01 not ready to merge. D-051 treats it as a pilot-deployment blocker. Feature 01 stays unmerged.
- **Three threats:**
  - **(a)** accidental application mistakes
  - **(b)** a compromised application (SQL injection, or a takeover of the Node process)
  - **(c)** privileged database or OS access, including the control-plane identity `ppg_migrator`

## 2. Decision

**APPROVED DIRECTION:**
1. PostgreSQL, one shared schema design.
2. RLS enabled and forced on every tenant-owned table.
3. A session-verified tenant context, not a trusted raw organization setting.
4. ~~Password verification inside PostgreSQL.~~ **Replaced on 6 Dec 2026 by D2 (PO AGREED): password hashing and verification take place in the application layer, not inside PostgreSQL** (§6). The original wording named `pgcrypto`/bcrypt "subject to security review"; it's kept here for history only. **The algorithm, work factor, configuration, input policy and upgrade strategy remain unselected** (§6.2).
5. A small trusted-function allow-list.
6. Separate owner and application roles.
7. Privileged-access controls from the start.
8. A transaction-scoped context.
9. Immediate logout and revocation.
10. No secrets, passwords or raw tokens in database logs.
11. Independent database-level tests.

**Rationale:**
- The database refuses cross-tenant row access even when application code is wrong.
- It fails closed.
- It maps onto Feature 01 (D-049).
- One database scales to hundreds of organizations.
- Verifying the session inside the database limits a compromised application to the tokens it captures. (Until 6 Dec 2026 this point also covered passwords. Under D2 the password is verified in the application, so this rationale no longer applies to passwords; the consequences are open review points in §6.2.)

**Rejected:**
- A database or schema per organization.
- Per-tenant `SET ROLE`.
- Per-tenant logins.
- A plain organization setting.
- Signed claims with a key held by the app.
- The bypass attribute for function-owner roles.

**Preserved:** D-049 (organization = tenant; separation between FCPs inside an organization undecided), D-050, D-051. Nothing here authorizes installation, coding, merging, pilot deployment or production use.

### 2a. Product Owner agreements (6 Dec 2026; PO AGREED; this ADR remains NOT APPROVED)
Recorded from your instruction of 6 Dec 2026, which states these were agreed in project discussions. They are also recorded in `DECISION_LOG.md` §2.6. **None is implemented or tested.**

| ADR item | PO AGREED | Still OPEN |
|---|---|---|
| **D1** Organization display names | Globally unique across PPG; uniqueness is case-insensitive; names are normalized by trimming leading and trailing spaces and collapsing repeated internal spaces; the immutable `organization_id` UUID is the organization's identity | Whether a name can be reused after an organization is disabled or soft-deleted |
| **D2** Passwords | Hashing and verification in the **application layer**, not inside PostgreSQL. Database-side `pgcrypto`/`crypt`, bcrypt or SHA-crypt verification is **not** the architecture. Argon2id is a **candidate, not selected** | Algorithm, work factor, configuration, password-length/input policy, upgrade strategy and related operational controls (independent security review, D14); the resulting login flow (§6.2) |
| **D3** Logout when the normal audit write fails | **Option (b):** revoke the server-side session anyway; make a separate attempt to record the operational/security logging failure through an appropriate secure mechanism; monitor and investigate the failure; tell the user the session was terminated but the normal logout audit record couldn't be saved; never report that the normal record was written | The failure-logging mechanism's reliability, access controls, integrity, retention and monitoring (§7.5) |
| **D4** Access-denial records | Record relevant authorization denials with actor, action, resource reference, timestamp and a standardized denial reason where available; never raw caller-supplied text, passwords, tokens, secrets or unnecessary sensitive data; protect the records with access controls | Retention, monitoring, flood controls and thresholds (D5), and other undecided implementation details (§8.1) |
| **D12** Schema drift | **Fail closed:** stop affected operations, don't report the system as healthy, and require the approved resolution process before affected operations resume. A temporary internet or network outage isn't schema drift; offline operation and synchronization are separate product requirements | — (design details of the check stay PROPOSED, §8.4) |
| **D15** Reading `audit_events` | Only authorized roles with legitimate responsibilities; ordinary PFs, suppliers, accountants and other users don't automatically get broad access; reading audit events is itself auditable; least privilege and role-based authorization | The exact role-to-permission matrix and any detailed policy not yet approved |
| **D16** Password reset and reseed | Remove the broad `--reset-passwords` command; use a controlled reseed for base/reference data; a reseed never resets or deletes existing users' passwords; individual password resets use a separate controlled and auditable process | User provisioning beyond the reseed principle; the design of the individual reset process |
| **D17** Truncate guards | Adopted **as deterrence and detection, not an absolute security boundary**; sufficiently privileged owners or migrators can remove them; permissions, logging, backups, monitoring and drift detection are maintained; no claim that the guards prevent all privileged truncation | — |

**Decided on 15 Dec 2026 (revision 11; D-071 to D-074, `DECISION_LOG.md` §2.18):** D8 (design L; the three function-owner roles kept), D18 (option (c) on named columns, §4.5), D11 part 1 (PostgreSQL 18 or later, EDB zip with checksum, manual start for development) and part of D13 (the split of `OI-017`). **Still OPEN at revision 11:** D5, D6, D7, D9, D10, the rest of D11 and D13, D14, and every open technical question in §17. No proposal or recommendation in this ADR is converted into a decision by this section.

**Decided later on 15 Dec 2026 (revision 12; D-075 to D-096, `DECISION_LOG.md` §2.19):** D1 (no name reuse), D2 (Argon2id as the candidate for the outside review), D3 (option (b) kept; the failure record's database version designed in the move to PostgreSQL), D4 and D5 (measure first; no numbers yet), D6 (a strict allow-list), D7 (no trigger for now), D9 (M2 for the migrator), D10 (option (c) for sessions), D11 part 2 (driver `pg`; one new branch at gate G), D14 (an independent specialist), D15 (the matrix before any read path), D16 (designed in the accounts and roles feature), and the items for your decision in §17 and §4.6.8 (see §19). **Still OPEN:** the ADR's identifier and location (the rest of D13), whether the FCP boundary must exist before the Feature 01 merge (§4.6.7; **decided 16 Dec 2026: yes**, W6-6), the open technical questions in §17, and the values and details named in §19. No proposal or recommendation is converted into a decision beyond those entries.

**Decided on 16 Dec 2026 (revision 14):** the review timing, option (b) (D-097, `DECISION_LOG.md` §2.20); your answers to W6-1 to W6-6 and P-C1 (D-098, §2.21) and the approval of the FCP design (A-2, §2.21); the ADR's identifier and location, the rest of D13 (D-099, §2.22); how `unit.created` is written, D7: option T, the trigger (§2.25, D-100). **Not decided:** the connector version (A-4 PENDING, §2.23) and engaging the outside specialist (A-5). The still-open parts are listed in §19.

## 3. Roles, membership and permissions (PROPOSED; VALIDATION REQUIRED by T1–T4)

### 3.1 Roles
| Role | Login | Superuser | Bypass attribute | Can create roles or databases | Classification |
|---|---|---|---|---|---|
| `postgres` | Local only | **Yes** | Yes | Yes | Setup and break-glass only |
| `ppg_owner` | No | No | No | No | **Privileged:** as owner it can defeat RLS and truncate (§8.3) |
| `ppg_migrator` | Yes, **only while authorized** (§8.5) | No | No | No | **Privileged control-plane identity.** Its effective authority (§3.6) covers all PPG data and security code. **Having no direct table permissions doesn't make it low-privilege** |
| `ppg_security` | No | No | **No** | No | Trusted function owner |
| `ppg_provisioner` | No | No | **No** | No | Trusted function owner |
| `ppg_audit_writer` | No | No | **No** | No | Trusted function owner |
| **`ppg_ddl_logger`** (new in revision 6; **design L, PO DECIDED under D8 on 15 Dec 2026**) | No | No | **No** | No | Owner of `log_ddl()` only. Holds `USAGE` on `ppg_privileged` and column `INSERT` on `ddl_log`, nothing else. No members, so **no ordinary (non-superuser) role can `SET ROLE` to it**. A superuser session can select it (§8.3b, corrected in revision 8) |
| `ppg_app` | Yes | No | No | No | Restricted runtime role |
| `ppg_backup` | Yes | No | **Yes** | No | **Highly privileged data reader** (§9). Can't read session hashes under D10 option (c), chosen 15 Dec 2026 (D-083); it could under the rejected options (a) and (b). Its `pg_hba` lines admit it **only to the `ppg` database** (§3.2c), so it can't log in to test databases (§14.1) |

Adding `ppg_ddl_logger` is a change to the role design within D8's scope. **You chose design L on 15 Dec 2026** (D8; `DECISION_LOG.md` §2.18), after T25(6) passed in the local trial. The trial confirmed its rights: `USAGE` on `ppg_privileged` and column `INSERT` on 13 `ddl_log` columns, each one needed; no `SELECT` and no sequence `USAGE`.

### 3.2a Database ownership and database-level permissions
- The PPG database is **owned by `postgres`**.
- `PUBLIC`'s `CONNECT`, `CREATE` and `TEMPORARY` on it are revoked.
- Roles without login need no `CONNECT`: `CONNECT` is checked only for the role that logs in (VALIDATION REQUIRED).

| Role | `CONNECT` | `CREATE` | `TEMPORARY` |
|---|---|---|---|
| `postgres` | owner | owner | owner |
| `ppg_app` | **granted** | — | — |
| `ppg_migrator` | **granted** | — | — |
| `ppg_backup` | **granted** | — | — |
| `ppg_owner` and the function owners | — (no login) | — | — |
| `PUBLIC` | **revoked** | revoked | revoked |

### 3.2b Schema permissions
`public` schema: all permissions revoked from `PUBLIC`, and the schema is unused.

| Schema | Owner | `ppg_app` | `ppg_security` | `ppg_provisioner` | `ppg_audit_writer` | `ppg_owner` | `ppg_migrator` (directly) | `ppg_backup` |
|---|---|---|---|---|---|---|---|---|
| `ppg_identity` | `ppg_owner` | — | USAGE | USAGE | — | owner | — | USAGE¹ |
| `ppg` | `ppg_owner` | USAGE | — | USAGE | USAGE | owner | — | USAGE¹ |
| `ppg_audit` | `ppg_owner` | — | USAGE | USAGE | USAGE | owner | — | USAGE¹ |
| `ppg_auth` | `ppg_owner` | USAGE | USAGE | USAGE | USAGE | owner | — | USAGE¹ |
| `ppg_api` | `ppg_owner` | USAGE | — | — | — | owner | — | USAGE¹ |
| `ppg_admin` | `ppg_owner` | — | — | — | — | owner | USAGE | USAGE¹ |
| `ppg_meta` | `ppg_owner` | USAGE | — | — | — | owner | — | USAGE¹ |
| `ppg_ext` (`pgcrypto`) | **`postgres`** | **—** | USAGE | — | — | — | — | USAGE¹ |
| `ppg_privileged` (`ddl_log`, `log_ddl()`, `deny_truncate()`) | **`postgres`** | — | — | — | — | USAGE (only to attach `deny_truncate`) | — | USAGE¹ |

¹ Through `pg_read_all_data`.

**D2 note (6 Dec 2026):** `ppg_ext` was planned for `pgcrypto`'s password functions. Under D2 (PO AGREED) passwords are hashed and verified in the application, so `crypt` and `gen_salt` are no longer part of the design. Whether `pgcrypto` is still needed (for `gen_random_bytes` or the `digest` fallback, §6.1) is decided with the login redesign (§6.2, OPEN). The `ppg_ext` row is kept until then.

Under design L (§8.3b), `ppg_ddl_logger` also has `USAGE` on `ppg_privileged` and **no `CREATE`**. It has no access to any other schema except `pg_catalog` (default).

`CREATE` on schemas belongs to the schema owner only, plus a temporary grant to a function owner during a migration (§7.3).

### 3.2c `pg_hba.conf` rule order (PROPOSED; VALIDATION REQUIRED by T3)
- **PostgreSQL uses the first rule that matches** the connection type, database, user and address. It doesn't fall through to later lines, even when authentication fails. **A later restrictive rule never overrides an earlier permissive one.**
- The installer's default broad lines (such as `host all all 127.0.0.1/32 …`) must be **removed, not just followed by stricter lines**.
- **The complete file** (the PPG database is `ppg`; Tier L test databases are `ppg_test_<hex>`):

```
# TYPE   DATABASE                    USER                               ADDRESS        METHOD
# 1. Replication: nobody
host     replication                 all                                all            reject
local    replication                 all                                               reject
# 2. PPG roles: only their databases, only from loopback
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_app                            127.0.0.1/32   scram-sha-256
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_app                            ::1/128        scram-sha-256
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_migrator                       127.0.0.1/32   scram-sha-256
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_migrator                       ::1/128        scram-sha-256
host     ppg                         ppg_backup                         127.0.0.1/32   scram-sha-256
host     ppg                         ppg_backup                         ::1/128        scram-sha-256
# 3. Explicit rejects for PPG roles anywhere else, placed before any broader rule
host     all                         ppg_app,ppg_migrator,ppg_backup    all            reject
local    all                         ppg_app,ppg_migrator,ppg_backup                   reject
# 4. Superuser (setup, break-glass, test harness), loopback only
host     all                         postgres                           127.0.0.1/32   scram-sha-256
host     all                         postgres                           ::1/128        scram-sha-256
# 5. Everything else
host     all                         all                                all            reject
local    all                         all                                               reject
```

- **Notes:**
  - The database regular expression needs PostgreSQL 16 or later (VALIDATION REQUIRED).
  - `local` lines apply only if Unix-domain sockets are enabled on Windows; they're listed so nothing falls through.
  - `listen_addresses = 'localhost'`.
  - Section 3 makes the rejection explicit even if someone later adds a broad allow rule beneath it.
  - **The disposable Tier C instance (§14.1) uses its own copy of this file with its own port.**

### 3.3 Role membership graph (granted only by the superuser)
| Member | Member of | Options |
|---|---|---|
| `ppg_migrator` | `ppg_owner`, `ppg_security`, `ppg_provisioner`, `ppg_audit_writer` | No admin option, **no inheritance**, `SET` allowed (PostgreSQL 16 or later) |
| `ppg_backup` | `pg_read_all_data` | Inherits |
| Every other PPG role | **Nothing** | — |

**No inheritance means the migrator holds no rights passively. It doesn't limit what it can do after an explicit `SET ROLE`** (§3.6).

### 3.4 Table and column permissions
> **Revision 11:** FCP separation (§4.6) adds `ppg_identity.unit_memberships` (class `identity_restricted`, no direct access for `ppg_app`) and the `fcp` class. **Revision 13:** their grants are designed in §4.6.9 and added to this table.
**`TRUNCATE` is granted to no role.** Only owners and superusers can truncate (§8.3).

| Table | `ppg_app` | `ppg_security` | `ppg_provisioner` | `ppg_audit_writer` |
|---|---|---|---|---|
| `ppg_identity.users` (id, email, display_name, password_hash, is_platform_admin, created_at) | — | SELECT (all columns); INSERT (email, display_name, password_hash, is_platform_admin) | SELECT (id, email, is_platform_admin) | — |
| `ppg_identity.sessions` (token_hash, user_id, created_at, expires_at) | — | SELECT, INSERT, DELETE. **No `UPDATE`** | — | — |
| `ppg_identity.memberships` (user_id, organization_id, role, created_at, created_by) | — | SELECT | INSERT (user_id, organization_id, role, created_by). *(Revision 13: no new access; the assignment checks use `is_org_admin()`, §4.6.9)* | — |
| `ppg_identity.unit_memberships` (user_id, organization_id, unit_id, role, requested_at, requested_by, approved_at, approved_by) (revision 13, §4.6.9) | — | SELECT | SELECT; INSERT (user_id, organization_id, unit_id, role, requested_at, requested_by); UPDATE (approved_at, approved_by) only; DELETE | — |
| any `fcp` table (revision 13, §4.6.3) | per manifest, written with its feature, always under both restrictive guards (§4.6.5) | — | — | — |
| `ppg.organizations` (id, name, name_key, country, fcp_code_format, created_at, created_by) (**revision 14: `name_key`, `country` and `fcp_code_format` added from Feature 01, §12a; PROPOSED**) | SELECT (id, name, created_at, country, fcp_code_format) | — | SELECT (all columns); INSERT (name, name_key, country, fcp_code_format, created_by); **revision 14:** UPDATE (country, fcp_code_format), for `set_organization_country_and_format` only (§12a) | SELECT (id) |
| `ppg.units` (id, organization_id, name, code, created_at, created_by) | SELECT (id, organization_id, name, code) (**revision 13: W6-3 decided, option (b)**, §4.6.9); INSERT (organization_id, name, code). Defaults: `gen_random_uuid()`, `now()`, `ppg_auth.session_user_id()`. No `UPDATE` or `DELETE` | — | **Revision 13:** SELECT (id, organization_id, name); UPDATE (name), for `correct_unit_name` only (§4.6.9 item 1a). **Revision 14 (C1, approved 16 Dec 2026):** SELECT also on `code`, used only by `set_organization_country_and_format` to count codes (§12a item 3; policy `units_prov_admin_count`, §4.2) | — |
| `ppg_audit.audit_events` | — | — | — | INSERT (every column except `id`, `occurred_at`, including the new `unit_id`, revision 13, §4.6.9); identity-sequence `USAGE` if required |
| `ppg_audit.denial_counters` | — | — | — | SELECT, INSERT, UPDATE |
| `ppg_meta.table_classification` | SELECT | — | — | — |
| `ppg_privileged.ddl_log` | — | — | — | — |

- `ppg_owner` owns the tables in its schemas.
- **D2 note (6 Dec 2026):** with application-layer verification, the application must obtain the stored hash for the email being checked, and a session must be issued only after a successful check. **How that's done is OPEN (login redesign, §6.2).** These grants are unchanged until then; in particular, nothing here gives `ppg_app` access to `ppg_identity.users`.
- `ppg_migrator` has **no direct** table permissions, but see §3.6.
- `ppg_backup` reads everything.
- `ddl_log` is owned by `postgres`. **Only `log_ddl()` writes to it,** running as `ppg_ddl_logger` under design L or as `postgres` under design S (§8.3b).
- **Design L only:** `ppg_ddl_logger` gets `INSERT` on the `ddl_log` columns that `log_ddl()` supplies (not `id` or `logged_at` if those have defaults), plus `USAGE` on the identity sequence **only if** T25 shows it's needed. **No `SELECT`, `UPDATE`, `DELETE` or `TRUNCATE`.** `log_ddl()` uses no `RETURNING` and no `ON CONFLICT`, so `SELECT` shouldn't be needed (VALIDATION REQUIRED). RLS is **not** enabled on `ddl_log`; if it ever is, an insert policy for `ppg_ddl_logger` is needed, or logging fails closed and blocks every schema change.

### 3.5 Function `EXECUTE` permissions
`EXECUTE` is revoked from `PUBLIC` in the same migration transaction, and through default privileges.

| Function | Schema | Owner | Definer? | Granted to |
|---|---|---|---|---|
| `session_user_id()` | `ppg_auth` | `ppg_security` | Yes | `ppg_app`, `ppg_provisioner`, `ppg_audit_writer` |
| `is_platform_admin_session()` | `ppg_auth` | `ppg_security` | Yes | `ppg_provisioner`, `ppg_audit_writer` |
| `current_org()`, `current_org_role()` | `ppg_auth` | `ppg_security` | Yes | `ppg_app`, `ppg_audit_writer`; **revision 13:** `ppg_provisioner` |
| `my_memberships()` | `ppg_auth` | `ppg_security` | Yes | `ppg_app` |
| `current_unit()`, `current_unit_roles()`, `my_units()` (revision 13; §4.6.4) | `ppg_auth` | `ppg_security` | Yes | `ppg_app`; `current_unit()` also `ppg_audit_writer` |
| `may_approve_unit(unit_id)` (revision 13; returns `false` until W6-1, §4.6.9) | `ppg_auth` | `ppg_security` | Yes | `ppg_provisioner` |
| `is_org_admin(user_id, organization_id)`, `lock_member(organization_id, user_id)` (revision 13, §4.6.9) | `ppg_auth` | `ppg_security` | Yes | `ppg_provisioner` |
| `login`, `logout`, `current_user_profile` | `ppg_api` | `ppg_security` | Yes | `ppg_app` |
| `create_organization`, `list_organizations_for_admin` | `ppg_api` | `ppg_provisioner` | Yes | `ppg_app` |
| `set_organization_country_and_format` (revision 14, PROPOSED, §12a; D-068) | `ppg_api` | `ppg_provisioner` | Yes | `ppg_app` |
| `organizations_fixed()` (trigger, revision 14, PROPOSED, §12a; refuses a change to `country` or `fcp_code_format` once set) | `ppg` | `ppg_security` | Yes | `ppg_owner` (to create the trigger) |
| `request_unit_assignment`, `approve_unit_assignment`, `remove_unit_assignment` (revision 13, §4.6.9) | `ppg_api` | `ppg_provisioner` | Yes | `ppg_app` |
| `correct_unit_name` (revision 13, §4.6.9 item 1a; D-066) | `ppg_api` | `ppg_provisioner` | Yes | `ppg_app` |
| `units_fixed()` (trigger, revision 13; refuses changes to any `units` column except `name`) | `ppg` | `ppg_security` | Yes | `ppg_owner` (to create the trigger) |
| `freeze_unit_approval()` (trigger, revision 13) | `ppg_identity` | `ppg_security` | Yes | `ppg_owner` (to create the trigger) |
| `record_denial` | `ppg_api` | `ppg_audit_writer` | Yes | `ppg_app` |
| `write_event` | `ppg_audit` | `ppg_audit_writer` | Yes | `ppg_security`, `ppg_provisioner` |
| `on_unit_insert()` (trigger; **selected 16 Dec 2026, D7, option T**, `DECISION_LOG.md` §2.25, D-100; it ends D-081's "for now". `AFTER INSERT … FOR EACH ROW` on `ppg.units`; writes `unit.created`; design PROPOSED, VALIDATION REQUIRED) | `ppg_audit` | `ppg_audit_writer` | Yes | `ppg_owner` (to create the trigger) |
| `block_admin_membership()` (trigger) | `ppg_identity` | `ppg_security` | Yes | `ppg_owner` (to create the trigger) |
| `create_user` | `ppg_admin` | `ppg_security` | Yes | `ppg_migrator` only |
| `deny_truncate()` (trigger) | `ppg_privileged` | `postgres` | No (only raises an error) | `ppg_owner` (to create the guards) |
| **`log_ddl()` (event trigger, one function for both events)** | `ppg_privileged` | **`ppg_ddl_logger` (design L, decided 15 Dec 2026, D8)** | **Yes** (§8.3b) | **None.** `PUBLIC` revoked. Its `event_trigger` return type means it can't be called directly from SQL (VALIDATION REQUIRED) |
| `crypt`, `gen_salt`, `gen_random_bytes` (plus `digest` if the fallback is used) | `ppg_ext` | `postgres` | — | `ppg_security` only |

**D2 note (6 Dec 2026):** the `login` and `create_user` rows above, and the `crypt`/`gen_salt` row, were designed for database-side password verification and hashing. Under D2 (PO AGREED) that's no longer the architecture. **`crypt` and `gen_salt` are withdrawn.** `login` and `create_user` will take a different form in the login redesign (§6.2, OPEN). The rows stay as placeholders and aren't designs to implement.

**`pgcrypto`** (scope reduced by D2; see the note above):
- Installed by `postgres` into `ppg_ext`.
- `PUBLIC` schema access and `EXECUTE` revoked; exact grants as above.
- **`ppg_app` has neither.**
- Re-applied after every extension upgrade and checked by the drift check.

### 3.6 `ppg_migrator`'s effective authority (corrected)
The migrator's power comes from **`SET ROLE`** to the four roles in §3.3, plus `EXECUTE` on `create_user`. Taken together, it can:

| Through | It can |
|---|---|
| `SET ROLE ppg_owner` | Everything in §8.3: disable or unforce RLS; add a policy for itself and **read or change any tenant, identity or audit row**, password hashes included; drop or disable triggers, including the truncate guards, and then `TRUNCATE`; drop tables; grant permissions on PPG objects; give a function owner `CREATE` on a schema |
| `SET ROLE ppg_security` | **Read every user record and password hash, and every session hash.** **Insert a session for any user, including platform admins, with a token it chose (it computes the hash itself), and so impersonate that user through the application.** Delete any session. Insert users. Use `pgcrypto` (its password functions are withdrawn under D2, §3.5) |
| `SET ROLE ppg_provisioner` | Create organizations and memberships. The policies require an admin session, but the migrator can create one through `ppg_security` |
| `SET ROLE ppg_audit_writer` | **Insert fabricated audit events** with any actor, and change denial counters |
| Any function-owner role | **Change its trusted functions and their grants:** `ALTER FUNCTION` (security mode, `search_path`, volatility); `GRANT`/`REVOKE EXECUTE`, for example granting `write_event` to `ppg_app`; and, after `ppg_owner` grants `CREATE` on the schema, `CREATE OR REPLACE` the function body |
| Direct | `create_user` (create users with chosen passwords) |

**It can't:**
- create, alter or drop roles or memberships
- change database ownership or database-wide settings, or run `ALTER SYSTEM`
- change `pg_hba`
- touch `ppg_ext`, `ppg_privileged`, `ddl_log`, `log_ddl`, `deny_truncate` or the event trigger
- turn off its own statement logging (VALIDATION REQUIRED)

**What's recorded:**
- `ddl_log` records its schema changes, with both its login role and the role it switched to (§8.3b).
- The privileged statement log records **every** statement, including data changes and `TRUNCATE`.
- `ddl_log` does **not** record data changes (DML).

**Conclusion:** if retained, `ppg_migrator` is a **privileged control-plane identity whose effective authority covers all PPG data, identities, sessions, audit and security code.** Its controls are under D9 (§8.5). Splitting it into narrower migration identities reduces how often each credential is used, not the authority itself; that's an option under D9.

## 4. RLS design (PROPOSED)

### 4.1 Tenant tables
Illustrative only.

```sql
ALTER TABLE ppg.units ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_guard ON ppg.units AS RESTRICTIVE FOR ALL TO ppg_app
  USING (organization_id = (SELECT ppg_auth.current_org()))
  WITH CHECK (organization_id = (SELECT ppg_auth.current_org()));
CREATE POLICY units_read   ON ppg.units FOR SELECT TO ppg_app USING (true);
CREATE POLICY units_insert ON ppg.units FOR INSERT TO ppg_app
  WITH CHECK ((SELECT ppg_auth.current_org_role()) = 'org_admin');
CREATE TRIGGER units_deny_truncate BEFORE TRUNCATE ON ppg.units
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
```

No `UPDATE` or `DELETE` grants or policies (outside D-051 scope). *(Revision 13: this stays true for `ppg_app`. Correcting an FCP's name (D-066) goes only through the definer function `correct_unit_name`, and no ordinary role may delete an FCP (the table owner and superusers are the privileged exceptions of §3.6); §4.6.9 item 1a.)*

### 4.2 Policy manifest
Every table has RLS enabled and forced, plus a truncate guard.

| Table | Policy | Command | Role | Expression |
|---|---|---|---|---|
| `users` | `users_sec_read` | SELECT | `ppg_security` | `true` |
| `users` | `users_sec_insert` | INSERT | `ppg_security` | `WITH CHECK (true)` |
| `users` | `users_prov_read` | SELECT | `ppg_provisioner` | `(SELECT ppg_auth.is_platform_admin_session()) IS TRUE` |
| `sessions` | `sessions_sec_select`, `_insert`, `_delete` | SELECT, INSERT, DELETE | `ppg_security` | `true` |
| `memberships` | `memb_sec_read` | SELECT | `ppg_security` | `true` |
| `memberships` | `memb_prov_insert` | INSERT | `ppg_provisioner` | `WITH CHECK (admin session IS TRUE AND role = 'org_admin' AND created_by = (SELECT ppg_auth.session_user_id()))` |
| `units` (revision 13) | `units_prov_read`, `units_prov_correct` | SELECT; UPDATE | `ppg_provisioner` | `organization_id = (SELECT ppg_auth.current_org())`; the `UPDATE` also needs `(SELECT ppg_auth.current_org_role()) = 'org_admin'` (§4.6.9 item 1a) |
| `units` (revision 14, C1, approved 16 Dec 2026) | `units_prov_admin_count` | SELECT | `ppg_provisioner` | `(SELECT ppg_auth.is_platform_admin_session()) IS TRUE`. Only for `set_organization_country_and_format`, which returns and records only a count (§12a item 3) |
| `unit_memberships` (revision 13) | `um_sec_read` | SELECT | `ppg_security` | `true` |
| `unit_memberships` | `um_prov_read` | SELECT | `ppg_provisioner` | `organization_id = (SELECT ppg_auth.current_org()) OR ppg_auth.may_approve_unit(unit_id)` |
| `unit_memberships` | `um_prov_request` | INSERT | `ppg_provisioner` | `WITH CHECK (organization_id = (SELECT ppg_auth.current_org()) AND (SELECT ppg_auth.current_org_role()) = 'org_admin' AND requested_by = (SELECT ppg_auth.session_user_id()) AND approved_by IS NULL AND NOT ppg_auth.is_org_admin(user_id, organization_id))` |
| `unit_memberships` | `um_prov_approve` | UPDATE | `ppg_provisioner` | `USING (approved_by IS NULL AND ppg_auth.may_approve_unit(unit_id)) WITH CHECK (approved_by = (SELECT ppg_auth.session_user_id()) AND NOT ppg_auth.is_org_admin(user_id, organization_id))` |
| `unit_memberships` | `um_prov_remove` | DELETE | `ppg_provisioner` | `organization_id = (SELECT ppg_auth.current_org()) AND (SELECT ppg_auth.current_org_role()) = 'org_admin'` |
| `organizations` | `org_member_read` | SELECT | `ppg_app` | `id IN (SELECT organization_id FROM ppg_auth.my_memberships())` |
| `organizations` | `org_prov_read` | SELECT | `ppg_provisioner` | admin session `IS TRUE` |
| `organizations` | `org_prov_insert` | INSERT | `ppg_provisioner` | `WITH CHECK (admin session IS TRUE AND created_by = (SELECT ppg_auth.session_user_id()))` |
| `organizations` (revision 14, C1) | `org_prov_set_country` | UPDATE | `ppg_provisioner` | `USING (admin session IS TRUE) WITH CHECK (admin session IS TRUE)`. The column grant allows only `country` and `fcp_code_format`; the `organizations_fixed` trigger refuses a value already set (§12a items 2 and 3) |
| `organizations` | `org_audit_ids` | SELECT | `ppg_audit_writer` | `true` (column grant: `id` only) |
| `units` | `tenant_guard` (restrictive), `units_read`, `units_insert` | §4.1 | `ppg_app` | — |
| `audit_events` | `audit_insert` | INSERT | `ppg_audit_writer` | `WITH CHECK (true)`; no read policy (D15) |
| `denial_counters` | `counters_*` | SELECT, INSERT, UPDATE | `ppg_audit_writer` | `true` |

Other non-bypass roles, `ppg_owner` included, see and change no rows **through queries**. `TRUNCATE` is separate (§8.3).

### 4.3 Tenant-table coverage and protection manifest (PROPOSED)
> **Revision 11:** the registry gets the class `fcp` (§4.6.3): `organization_id` and `unit_id` both `NOT NULL`, composite keys that include both, `unit_guard`, and the T2 gate extended (§4.6.5). Its rows are added with the first FCP-owned table. **Revision 13:** the class is now in the table below, `unit_memberships` is registered as `identity_restricted`, and T2 has a new check on `units` (D-094 (4), §4.6.9).
- **No indirect tenancy.** `organization_id uuid NOT NULL` on every tenant table; composite foreign keys; unique `(organization_id, id)` on parents.
- **Registry** `ppg_meta.table_classification`:

| Class | RLS enabled and forced | Restrictive `tenant_guard` | Truncate guard (deterrence, §8.3) | `ppg_app` permissions | Extended statistics |
|---|---|---|---|---|---|
| `tenant_root` | ✓ | — | ✓ | per manifest | none without review |
| `tenant` | ✓ | ✓ | ✓ | per manifest | none without review |
| `fcp` (revision 13) | ✓ | ✓, plus restrictive `unit_guard` (§4.6.5) | ✓ | per manifest, under both guards | none without review |
| `identity_restricted` | ✓ | — | ✓ | none | — |
| `audit_restricted` | ✓ | — | ✓ | none | — |
| `reference_global` | case by case | — | ✓ | read by `decision_ref` | — |
| `meta` | — | — | — | read | — |
| `privileged` (owned by `postgres`) | — | — | n/a | none | — |

**T2 fails the gate on:**
- unregistered or nonexistent relations, or unapproved schemas
- a foreign-key path (direct or transitive) into a `tenant_root` or `tenant` table from a table without a tenant or restricted class and an approved `decision_ref`
- columns named `organization_id`, `org_id`, `unit_id`, `*_unit_id`, `fcp_id` or `*_organization_id` outside those classes
- any missing protection from the table above, including a missing or disabled truncate guard
- non-composite tenant foreign keys
- materialized views over tenant data, or views without `security_invoker = true`
- partitions not checked individually
- **extended statistics (`CREATE STATISTICS`) on tenant tables without review** (§4.5)
- **(revision 13, D-094 (4))** any column in `units` other than `id`, `organization_id`, `name`, `code`, `created_at` and `created_by`

**Remaining risk:** misclassification is caught only by review.

### 4.4 Referential-integrity leakage and error normalization (PROPOSED; VALIDATION REQUIRED by T19 and T19b)
**Unique, primary-key and foreign-key checks bypass RLS.**

| Channel | Handling | Enforced by |
|---|---|---|
| Child row pointing at another tenant's parent | Composite foreign key: another tenant's parent and a nonexistent one fail alike (`23503`) | Database |
| Insert with another tenant's `organization_id` | Restrictive `WITH CHECK` rejects it (`42501`). **Expected** to happen before unique and foreign-key checks (to be confirmed) | Database |
| Client-chosen primary keys | Denied by column grants | Database |
| Uniqueness | Per organization for unit names. **FCP codes are unique across all of PPG (D-065; revision 13, C13-01):** an Organization administrator who enters a code already in use learns that it is used somewhere in PPG, never where (P-C1, accepted by you on 16 Dec 2026). Organization names (D1) and email are global, reachable only by platform admins and the migrator | Database plus role design |
| Statistics views (`pg_stats`, `pg_stats_ext`, `pg_stats_ext_exprs`) | **Expected not to expose RLS-protected tables to `ppg_app`**, by the view definitions (§4.5) | Database (DOCUMENTED / SOURCE-LEVEL; T19) |
| Planner estimates through `EXPLAIN` | **Expected to expose** all-tenant value frequencies for leakproof operators (§4.5) | D18 |
| `pg_class.reltuples`/`relpages`, cumulative statistics views | Not prevented: approximate platform-wide row counts and activity counters | Remaining risk |
| Timing | Dummy hash at login; otherwise not eliminated | Remaining risk |
| Error text | Never forwarded to clients; terse server logs | Application, server |

**Application error normalization.** Only these become `404 not_found`, with one identical body:

| # | Condition | Where | Nature |
|---|---|---|---|
| N1 | `current_org()` is `NULL` for the requested organization, or a tenant read returns zero rows | List, read and create units | Normal path |
| N2 | `23503` naming a **composite tenant foreign key listed in the manifest** | Tenant inserts (future child tables) | Normal path |
| N3 | `42501` that is an **RLS `WITH CHECK` violation on a tenant table listed in the manifest**, during a listed tenant write | Tenant inserts | **An expected security backstop (corrected).** It happens when the session's context is valid for Organization A, so N1 passes, but an **application bug** writes Organization B's `organization_id` (for example the wrong variable). RLS must reject the write. N1 doesn't make it unreachable. It also produces an **application security-anomaly log entry**. Whether it should also create an audit event is an open question (§17) |

- **Everything else becomes `500 internal_error`, logged without secrets and flagged, and is never disguised as `not_found`:**
  - "permission denied for schema", "for table" or "for function"
  - "must be owner"
  - "query would be affected by row-level security policy"
  - any `42501` outside N3
  - `23503` on any other constraint
  - configuration errors
- **Telling N3 apart** relies on the error's message and table fields, with English server messages. **That's fragile (VALIDATION REQUIRED).** If it isn't reliable, N3 becomes `500` with the same anomaly log.
- `23505` inside one's own tenant becomes `409`.

### 4.5 Planner statistics exposure (re-examined in revision 6; owner case corrected in revision 7; D18 decided 15 Dec 2026: option (c))
**Starting point.** `ANALYZE` computes statistics over **all rows of all tenants** and stores them in `pg_statistic` (and `pg_statistic_ext_data` for extended statistics). RLS doesn't change what `ANALYZE` collects. The question is which **paths** let `ppg_app` read or infer those statistics. Revision 5 treated every path as possibly open. Revision 6 checks each against the documentation and the version-16 view definitions.

**Facts, by source:**

| # | Fact | Source | Label |
|---|---|---|---|
| S1 | `pg_statistic` "is only readable by a superuser"; `pg_stats` "is readable by all" | Docs §14.2.1 (planner statistics) | DOCUMENTED |
| S2 | `pg_stats` "allows access only to rows of `pg_statistic` that correspond to tables the user has permission to read"; "restricted to show only rows about tables that the current user can read" | Docs `pg_stats` view page; §14.2.1 | DOCUMENTED. **The docs don't mention RLS** |
| S3 | `pg_stats` is defined `WITH (security_barrier)` and filters `WHERE NOT attisdropped AND has_column_privilege(c.oid, a.attnum, 'select') AND (c.relrowsecurity = false OR NOT row_security_active(c.oid))` | `src/backend/catalog/system_views.sql`, `REL_16_STABLE` | SOURCE-LEVEL |
| S4 | `pg_stats_ext` and `pg_stats_ext_exprs` allow access only to rows "that correspond to tables the user **owns**" | Docs, both view pages | DOCUMENTED |
| S5 | Both are defined with `WHERE pg_has_role(c.relowner, 'USAGE') AND (c.relrowsecurity = false OR NOT row_security_active(c.oid))` | `system_views.sql`, `REL_16_STABLE` | SOURCE-LEVEL |
| S6 | `row_security_active(table)` reports whether row-level security is active for the table "in the context of the current user and current environment" | Docs, "System Information Functions and Operators" | DOCUMENTED |
| S7 | Planner: `acl_ok` is true only if the user can `SELECT` the column **and the relation has no `securityQuals` from RLS or security-barrier views.** When `acl_ok` is false, statistics are passed **only to leakproof operator functions**; otherwise a default estimate is used | `src/backend/utils/adt/selfuncs.c` (`all_rows_selectable`, `statistic_proc_security_check`), `REL_16_STABLE`. Background: 9.6.3 release notes, CVE-2017-7484 | SOURCE-LEVEL (release note DOCUMENTED) |
| S8 | `ANALYZE` skips a column whose statistics target is 0 ("Don't analyze column if user has specified not to") | `src/backend/commands/analyze.c` (`examine_attribute`), `REL_16_STABLE` | SOURCE-LEVEL. **The `ALTER TABLE` docs give the range 0 to 10000 but don't say 0 disables collection**. **OBSERVED (18.7), revision 11:** collection stops, but statistics **already collected stay** until they are cleared with `pg_clear_attribute_stats` (PostgreSQL 18 or later) |
| S9 | `pg_class` is readable by all roles; `reltuples`, `relpages` are plain columns | Docs `pg_class` catalog page | DOCUMENTED |
| S10 | "Table owners normally bypass row security as well, though a table owner can choose to be subject to row security with `ALTER TABLE ... FORCE ROW LEVEL SECURITY`." "Superusers and roles with the `BYPASSRLS` attribute always bypass the row security system when accessing a table." | Docs, "Row Security Policies" | DOCUMENTED |
| S11 | `check_enable_rls()` tests the bypass attribute first ("superusers are always considered to have BYPASSRLS"), then ownership: an owner escapes RLS **only if the table's `relforcerowsecurity` is false**. `row_security_active()` calls it with `noError = true`, so `row_security = off` doesn't change its answer | `src/backend/utils/misc/rls.c`, `REL_16_STABLE` | SOURCE-LEVEL |
| S12 | "If no policy exists for the table, a default-deny policy is used, meaning that no rows are visible or can be modified." (The docs word this per table; the per-role case, a role no existing policy applies to, is expected to behave the same) | Docs, "Row Security Policies" | DOCUMENTED (per-role case: VALIDATION REQUIRED) |

**What follows for each role (all VALIDATION REQUIRED by T19).** Every tenant-owned table has RLS **enabled and forced** (§4.1–§4.3), which is what makes the owner rows below come out as they do.

| Path | Expected for `ppg_app` on RLS-protected PPG tables | Why | Real exposure? |
|---|---|---|---|
| `pg_stats` | **No rows** for `ppg.units`, `ppg.organizations` or any table with RLS enabled and forced | `ppg_app` is subject to the policies, so `row_security_active()` is true and S3 filters the rows out. `has_column_privilege` alone would **not** have hidden them, because `ppg_app` has column `SELECT` | **None expected.** Rows *would* appear for a table without RLS that `ppg_app` can read (only `ppg_meta.table_classification`, not tenant data) |
| `pg_stats_ext`, `pg_stats_ext_exprs` | **No rows** for any PPG table | `ppg_app` owns no table and isn't a member of `ppg_owner`, so the ownership filter fails (S4, S5); the RLS filter would also hide forced tables | **None expected** |
| Other roles subject to RLS (`ppg_security`, `ppg_provisioner`, `ppg_audit_writer`) | No rows for their RLS-protected tables | Same as above; they own no tables | None expected |
| **`ppg_owner`** (and the migrator after `SET ROLE ppg_owner`) on forced tables (corrected in revision 7) | **`pg_stats`: no rows. `pg_stats_ext`/`_exprs`: no rows** | It passes the ownership filter, but **FORCE makes it subject to RLS** (S10, S11), so `row_security_active()` is true and the RLS filter in all three views hides the rows. **Revision 6 was wrong to say `ppg_owner` would see the extended statistics** | None while FORCE is set. It can remove FORCE (logged in `ddl_log`, §3.6), after which it sees the statistics, but it can then read the rows themselves, so that adds nothing |
| **`ppg_backup`** (bypass attribute, `pg_read_all_data`) | `pg_stats`: **rows expected**. `pg_stats_ext`/`_exprs`: **no rows** | RLS is never active for it (S10, S11). `pg_stats` needs `has_column_privilege`, which is expected to count `pg_read_all_data` (VALIDATION REQUIRED). The extended views need ownership, which it lacks | None beyond the rows it already reads directly |
| Superusers | All three views: rows | Owner-equivalent and never subject to RLS | Not preventable (threat (c)) |
| **Planner estimates (`EXPLAIN`, no `ANALYZE`)** | **Expected to reflect all-tenant statistics** for predicates using **leakproof** operators | Under RLS, `acl_ok` is false (S7), but most built-in equality and comparison operators on `text`, `uuid`, integers and timestamps are marked leakproof, so most-common-value and histogram data are still used. Example: the row estimate for `SELECT … FROM ppg.units WHERE name = 'X'` changes with how often `'X'` occurs across **all** tenants | **Yes, expected.** An **oracle**: `ppg_app` can test guessed values and learn their approximate platform-wide frequency. It can't list values (`EXPLAIN` doesn't print histogram bounds). Which operators are leakproof is checked in T19 (`pg_proc.proleakproof`), not assumed |
| `pg_class.reltuples`, `relpages` | Visible | S9 | Yes: approximate platform-wide table sizes |
| Cumulative statistics views (`pg_stat_user_tables` and similar: live-tuple estimates, insert counts) | Expected visible | Not a privilege-filtered view, to my knowledge | Yes: platform-wide activity counters. VALIDATION REQUIRED |

**Threat relevance:**
- **(a) Accidental mistakes:** no exposure. The application never runs `EXPLAIN` or reads these catalogs.
- **(b) Injection or compromise:** the **`EXPLAIN` estimate oracle**, table sizes and activity counters. **Not** the statistics views, if T19 confirms the view definitions.

**What revision 6 removes, and why:**
- **Revoking `SELECT` on the statistics views (revision 5 option (b)) is withdrawn.** By S2–S5, the views already show `ppg_app` nothing for RLS-protected tables and nothing from extended statistics. Revoking them would address no identified exposure, needs a superuser per database, may not survive a major-version upgrade, and doesn't affect `EXPLAIN`. **It's reinstated only if T19 shows `ppg_app` actually sees rows.**
- **Option (d) is withdrawn** with it.

**What revision 6 keeps, with its evidence:**
- **Per-column `SET STATISTICS 0` (option (c)) is kept, but only as a conditional option.** It addresses a **real** channel, the `EXPLAIN` oracle, because with no statistics for a column the planner falls back to default estimates that don't depend on the stored values (S7, S8). It's justified **only if** T19 first shows that `EXPLAIN` estimates for `ppg_app` differ between another tenant's value and an absent value. Costs: worse plans on those columns; a target that a migration can silently reset (so the drift check covers it); and it doesn't hide `reltuples` or the null fraction or distinct count for **other** columns. Which columns: candidates are free-text tenant columns (`units.name`, `units.code`, `organizations.name`); **not chosen here**.
- **No extended statistics on tenant tables** without review, under any option (§4.3). **Reason, corrected in revision 7:** not visibility, because under FORCE only superusers can read them through the views. The reason is that they feed planner estimates for multi-column and expression predicates, which may widen the `EXPLAIN` channel; the source applies the same leakproof rule to them (S7, SOURCE-LEVEL), but that path isn't separately validated, so the rule stays.

**D18 options, revised (decided 15 Dec 2026: option (c); see below):**
- **(a) Accept and document** the `EXPLAIN` oracle, table sizes and activity counters as remaining risk under threat (b).
- **(b) Withdrawn in revision 6** (revoking the statistics views): no evidenced exposure. Reinstated only on T19 evidence.
- **(c) `SET STATISTICS 0` on named sensitive tenant columns**, adopted only if T19 shows the `EXPLAIN` oracle exists on the installed version, with a measured planning cost.
- **(d) Withdrawn in revision 6** (with (b)).

**D18: decided 15 Dec 2026, option (c)** (D-072, `DECISION_LOG.md` §2.18), on the T19 evidence of the local trial, which you accepted as the D18 evidence (P-1).

- **What the trial showed (OBSERVED, 18.7):**
  - T19(i): the three statistics views showed nothing to roles subject to row-level security, so (b) and (d) stay withdrawn.
  - T19(ii): `EXPLAIN` estimates for `ppg_app` changed when only another Organization's hidden rows changed. That happened for text searches (equality on a non-unique value, and range searches) and for Organization IDs. It did not happen for amounts stored as `numeric`, whose operators are not leakproof. Leakproof marks: `texteq`, `text_ge`, `text_lt` and `uuid_eq` true; `numeric_eq` and `numeric_gt` false.
  - T19(iii): `SET STATISTICS 0` with `ANALYZE` left the old statistics in place. After `pg_clear_attribute_stats`, no text or amount search differed.
  - T19(v): table sizes and activity counters are visible to `ppg_app`.
- **The rule:**
  1. For a named list of free-text tenant columns that can reveal procurement secrets, apply `SET STATISTICS 0` **and** `pg_clear_attribute_stats` to each column. The list is drawn up with each feature's tables; Feature 01 has none. Every migration that creates or rebuilds such a column applies both steps, and the drift check (§8.4) covers the target.
  2. Money is stored in `numeric`, never in an integer type, because integer comparison operators are leakproof (S7).
  3. Accepted and documented as remaining risk (§15): Organization and FCP ID columns (the tenant keys keep their statistics), `reltuples`, `relpages` and the activity counters.
- **Condition:** the slowdown is measured on realistic data volumes when each feature is built (T19(iv), T26). A column that becomes too slow falls back to option (a) by a recorded decision.
- **VALIDATION REQUIRED:** whether a restore or a major-version upgrade brings back statistics for a named column.

### 4.6 FCP separation inside one Organization (new in revision 11; principles decided; filled in by revision 13, §4.6.9; design APPROVED by you on 16 Dec 2026, A-2; VALIDATION REQUIRED)
Moved here from `PPG_OI-017_FCP_SEPARATION_rev11_INPUT_DRAFT.md` (12 Dec 2026), which is now history. **Codex reviewed revision 11's version (R11-01, fixed); §4.6.9 is new in revision 13 and not yet reviewed.** *(Revision 13: Codex reviewed §4.6 with §4.6.9 on 15 and 16 Dec 2026, RESOLVED.)* Every PostgreSQL behaviour in this section is expected, not observed (VALIDATION REQUIRED). The local trial did not test FCP separation.

**Decided by you on 12 Dec 2026** (`DECISION_LOG.md` §2.11):
1. Each FCP is a protected boundary inside its Organization, and the database enforces it (D-062, principle only).
2. Organization administrators are blocked from FCP procurement data by default (D-063, principle only).
3. In the Compassion/FCP profile, the PF approves every FCP staff assignment before it takes effect (D-064).

**Everything else in §4.6 is PROPOSED.** *(Revision 13: you approved the design in §4.6.1 to §4.6.9 on 16 Dec 2026 (A-2, `DECISION_LOG.md` §2.21). It stays VALIDATION REQUIRED until T29–T36 pass. What it leaves OPEN stays OPEN: `OI-029`, `OI-103`, the D-078 mechanism, the D-084 matrix. §4.7 isn't approved.)* The Organization is still the tenant (D-049).

#### 4.6.1 The idea
- §4.1 asks one question for each row: *does it belong to the user's Organization?*
- This design adds a second: *does it belong to the FCP the user is working in, and is the user assigned to that FCP?*
- The database checks both. A row that fails either one is invisible and can't be written.
- Being an Organization administrator never counts as being assigned to an FCP.

#### 4.6.2 Assignments to an FCP
A new table, `ppg_identity.unit_memberships`, records who works in which FCP.

| Column | Purpose |
|---|---|
| `user_id`, `organization_id`, `unit_id` | Who, in which Organization, in which FCP |
| `role` | The FCP role. Values are **OPEN** (role matrix, candidate 11) |
| `requested_at`, `requested_by` | When the assignment was requested, and by whom |
| `approved_at`, `approved_by` | When it was approved, and by whom. Empty until approval |

- Primary key: `(user_id, unit_id, role)`.
- Foreign key `(user_id, organization_id)` to `memberships`: an FCP assignment needs membership in the Organization first.
- Foreign key `(organization_id, unit_id)` to `units`: the FCP must belong to the same Organization.
- Class `identity_restricted` (§4.3): RLS forced, and `ppg_app` has no direct access.

**How an assignment becomes active:**
1. The Organization administrator requests it. Nothing is accessible yet.
2. The approver named by the tenant's policy profile approves it. In the Compassion/FCP profile, that is the PF responsible for the FCP. **When that PF is absent (D-094, Compassion/FCP profile only):** a deputy PF named in advance approves, within a time limit and with an audit record, **never the Organization administrator.** Who names the deputy and the time limit are OPEN.
3. Only then does the assignment count. A change of role or FCP is a new request.

The database enforces three rules for every tenant:
- The approver is not the person who asked.
- Neither the requester nor the approver is the person being assigned.
- The two approval columns are filled together, once, and can't be edited afterwards.

Both steps are audited. No assignment is approved automatically, even after a delay. How the PF is recognized as responsible for an FCP depends on the Oversight Agreement (`BR-ORG-06`, `OI-029`, PROPOSED), so step 2 can't be built until that is settled. Until then the approval check returns `false`, so nothing can be approved (§4.6.9, W6-1).

#### 4.6.3 Tables owned by an FCP
The registry (§4.3) gets a new class, **`fcp`**, for plans, prices, procurements, bids, openings, evaluations, deliveries and FCP bank details.

| Rule | Reason |
|---|---|
| `organization_id` and `unit_id` are both `NOT NULL` | No row without an owner |
| Foreign key `(organization_id, unit_id)` to `units(organization_id, id)` | The FCP and the Organization always match |
| Links between FCP tables use `(organization_id, unit_id, parent_id)` | A record of one FCP can't point to a record of another |
| Unique rules include `organization_id` and `unit_id` | A "duplicate" error can't reveal another FCP's data |
| `organization_id` and `unit_id` can't be updated | A record can't be moved to another FCP |
| Index starting with `(organization_id, unit_id)` | Speed |
| Money columns use `numeric` | D18 rule 2 (§4.5) |

`units` stays a `tenant` table, because it is the list of FCPs. **It may hold only the FCP's name, code and creation data.** Bank details, budgets and contacts go into `fcp` tables; otherwise every member of the Organization could read them.

#### 4.6.4 Who is working in which FCP
The request carries a second setting, `ppg.unit_id`, next to `ppg.org_id`. It is only a request: the database decides.

| New function (`ppg_auth`, owner `ppg_security`) | Returns | Rule |
|---|---|---|
| `current_unit()` | FCP ID or `NULL` | `current_org()` is not `NULL`, the requested ID is a valid UUID, and the user has an **approved** assignment to that FCP in that Organization |
| `current_unit_roles()` | The user's roles in that FCP, or `NULL` | Same conditions |
| `my_units()` | The user's FCPs in the current Organization | Same session and Organization checks |

- They follow every rule for definer functions in §7.1, including the `READ COMMITTED` check (the isolation check, adopted 15 Dec 2026, D-086; validated by T11(g)–(i)).
- **None of them reads the `org_admin` role.** An administrator with no assignment gets `NULL`, so sees nothing. That is the default block.
- A platform administrator gets `NULL` too, because `current_org()` is already `NULL` for them.
- One FCP is active per request. A user assigned to several FCPs switches between them.
- Removing an assignment takes effect from the next statement, as for Organization membership (§5.1, R1).

#### 4.6.5 Row policies
Illustrative only. **Not executed.** `ppg.fcp_record` stands for any `fcp` table.

```sql
ALTER TABLE ppg.fcp_record ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;

-- Boundary 1: the Organization (same as §4.1)
CREATE POLICY tenant_guard ON ppg.fcp_record AS RESTRICTIVE FOR ALL TO ppg_app
  USING      (organization_id = (SELECT ppg_auth.current_org()))
  WITH CHECK (organization_id = (SELECT ppg_auth.current_org()));

-- Boundary 2: the FCP (new)
CREATE POLICY unit_guard ON ppg.fcp_record AS RESTRICTIVE FOR ALL TO ppg_app
  USING      (unit_id = (SELECT ppg_auth.current_unit()))
  WITH CHECK (unit_id = (SELECT ppg_auth.current_unit()));
```

- Both guards are **restrictive**: a row must pass both, and a later permissive policy for `ppg_app` can't widen them by mistake. A policy binds only the roles named in its `TO` clause, so the guards above bind `ppg_app` only; the next point covers every other role.
- **Every other role (added after Codex finding R11-01):**
  - **Today only `ppg_app` has policies on `fcp` tables.** Every other role subject to row-level security sees nothing and can write nothing, because FORCE is set and no policy applies to it (default deny, §4.5 S12; the per-role case is VALIDATION REQUIRED, see T36). No other role is granted rights on `fcp` tables until a design says so.
  - **If a later design gives another role access to `fcp` rows** (for example a PF context or a job identity, §4.7), that role gets both restrictive guards, or reviewed equivalents that check the same Organization and FCP, written `TO` that role, before any permissive policy for it.
  - **A definer function that reads or writes `fcp` rows** runs under its owner's policies, not the caller's (§7.1). So it must check both boundaries itself, using `current_org()` and `current_unit()`, or have no access to `fcp` tables.
  - **The migrator, backup and superuser identities** can still read everything, so this rule does not cover them. That is remaining risk (§4.6.6, gap 5).
- The guards alone give no access. Each table also needs a permissive policy for each FCP role, written when its feature is designed.
- When there is no active FCP, `current_unit()` is `NULL`, the comparison is not true, and nothing is returned or written.
- **Gate test T2 (§4.3)** also fails on an `fcp` table without `unit_guard`, without the composite keys, or with a unique rule that leaves out the FCP. It also fails if any role other than `ppg_app` has a policy on an `fcp` table without both restrictive guards written `TO` that same role (R11-01).

#### 4.6.6 Gaps the database rule alone doesn't close

| # | Gap | Proposal |
|---|---|---|
| 1 | **An administrator who manages accounts could assign themselves to an FCP** and get around the block | Closed by design: the PF (or, when the PF is absent, the deputy PF named in advance, D-094) approves each assignment before it takes effect (§4.6.2), and the database refuses self-assignment. **What remains:** the PF must check that the account belongs to a real staff member, because an administrator could request access for an account they control |
| 2 | One person could hold both the administrator role and an FCP role | `SECURITY_GOVERNANCE.md` §3 already asks for separate permissions for administration and procurement decisions. **Decided 15 Dec 2026 (D-094 (2)):** refused by default; enforced in §4.6.9 |
| 3 | Audit records can contain FCP information | Audit events get an optional `unit_id`. An administrator reading the audit trail must not see procurement content (D-057; matrix OPEN) |
| 4 | Files, exports, reports, search, caches and offline copies | The same two checks apply to each. Not designed here |
| 5 | Migrator, backup and superuser identities can still read everything | Unchanged remaining risk (§3.6, D9, D10) |
| 6 | A compromised application can use any session token it has captured | Unchanged remaining risk (§5.2) |
| 7 | **Statistics (D18):** FCP ID columns behave like Organization IDs in §4.5. A compromised application can estimate row counts for an FCP whose ID it knows | Accepted under D18 rule 3. Not tested in the trial |

#### 4.6.7 Errors, denials, tests and Feature 01
- **Errors:** "No such FCP", "FCP of another Organization" and "not assigned to this FCP" return the same `404 not_found` body. The list in §4.4 extends to the new keys and to `unit_guard`.
- **Denial records (D-055):** a new case, "member of the Organization, not assigned to the FCP", is recorded with the reason `not_unit_member`. A blocked administrator is recorded the same way. No caller text is stored.
- **Tests:** T29–T36 in §14.2. None has run. No FCP-owned table exists yet, so the tests use a synthetic one that exists only in the test database.
- **Order of work:** T29–T36 belong to the full validation at step G (`06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md` §4).
- **Feature 01:** it stores no FCP procurement data, so nothing is exposed today. Whether the FCP boundary must exist before the Feature 01 merge: **decided 16 Dec 2026: yes** (W6-6 in §4.6.9; `DECISION_LOG.md` §2.21). Revision 11 recommended building it before the first feature that stores FCP data. **Revision 13:** under your closure rule of 15 Dec 2026, T29–T36 must pass before `OI-017` closes, and D-051 keeps the merge closed until then, so in practice the boundary exists before the merge. You confirmed it (W6-6).

#### 4.6.8 Questions for you (answered 15 Dec 2026, D-094)

**Revision 12:** you approved each recommendation in the table (D-094). Question 1's answer applies to the Compassion/FCP profile only. Still OPEN within them: who names the deputy PF, and the time limit.

| # | Question | Recommendation | Needed before |
|---|---|---|---|
| 1 | Who approves an FCP assignment? **Answered 12 Dec 2026: the PF, in the Compassion/FCP profile.** **Answered 15 Dec 2026 (D-094):** when the PF is absent, a deputy PF named in advance, with a time limit and an audit record; never the administrator. Who names the deputy and the time limit stay OPEN. | A deputy PF named in advance, with a time limit and an audit record. Never the administrator (candidate 21) | Accounts and roles feature |
| 2 | May one person be both Organization administrator and FCP staff? | No by default | Accounts and roles feature |
| 3 | May an exception to the administrator block ever be granted? | None in the first release. If added later: named person, written reason, time limit, approval by someone else, audit record | Pilot |
| 4 | May members see the names of other FCPs in their Organization? | Yes, names and codes only, as Feature 01 does today | Final ADR approval |
| 5 | Which data belongs to the Organization and which to one FCP? | Organization: policy profile, FCP list, user accounts. FCP: everything about plans, money, bids and deliveries. Suppliers: decide with `OI-023` | Final ADR approval |

#### 4.6.9 The FCP design (new in revision 13; APPROVED by you on 16 Dec 2026, A-2; VALIDATION REQUIRED; your answers to W6-1 to W6-6 and P-C1 recorded on 16 Dec 2026; open: the D-078 failure-record mechanism)
Written for workstream 6 of `06_EXECUTION_READINESS/OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md`, and corrected after Codex's review of 15 Dec 2026 (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev13_2026-12-15.md`; corrections approved by you: "Yes, apply all 12"). It fills in what §7.4 listed as "not complete": the grants, the registry class and the assignment functions, plus session context, audit and failure handling. **You approved this design on 16 Dec 2026 (A-2); it stays VALIDATION REQUIRED until T29–T36 pass.** Nothing is executed. It creates no PF workflow or permission: where the design needs a PF, it uses only what is decided (D-064, D-094) and leaves the rest to `OI-029` and `OI-103`. The decisions it needed from you are listed at the end (W6-1 to W6-6, P-C1); **you answered them on 16 Dec 2026** (`DECISION_LOG.md` §2.21). W6-1 and W6-2 defer their questions to `OI-029` and `OI-103`, which stay OPEN, and the D-078 failure-record mechanism remains open: the parts that depend on them aren't built until they are settled.

**1. Who owns which data (D-094 (5)).**

| Owner | Data | Registry class |
|---|---|---|
| The Organization | policy profile; the FCP list (`units`: name, code, creation data only, §4.6.3); user accounts; Organization memberships; FCP assignments | `tenant_root`, `tenant`, `identity_restricted` |
| One FCP | plans, prices, procurements, bids, openings, evaluations, deliveries, FCP bank details, budgets, contacts | `fcp` |
| Not decided | supplier data | decided with `OI-023` |

**1a. The FCP list, `units` (added after Codex finding R13-08; D-065, D-066; matching Feature 01).**
- The FCP code is mandatory, **unique across all of PPG** and never reused, even after the FCP is phased out (D-065; see §4.4 and P-C1). Once set, it can't change.
- The Organization, the ID and the creation columns can't change. No ordinary role can delete an FCP: none is **granted** `DELETE` on `units`. Only the table's owner and superusers could, as the privileged exceptions of §3.6 (see "The boundary these functions give" below).
- Only the name can change, as a correction (D-066). For the application, the only path is the definer function `correct_unit_name(unit_id, name, reason)` (item 3); see "The boundary these functions give" below. The caller must be `org_admin` of `current_org()`, as in Feature 01. The old name, the new name and the reason go into one `unit.name_corrected` audit event in the same transaction; the reason is the only caller text in these audit events, as D-066 and Feature 01 have it.
- Enforcement: column grants (`ppg_app` inserts only; `ppg_provisioner` may update only `name`), no `DELETE` grant, and a trigger `units_fixed` (owner `ppg_security`) that refuses any change to a column other than `name`, as Feature 01's triggers do. So §4.1's "no `UPDATE` or `DELETE`" still holds for `ppg_app`.

**2. The assignment table, completed.** `ppg_identity.unit_memberships` keeps the columns, keys and class of §4.6.2, plus:
- **Required columns (added after Codex finding R13-07):** `user_id`, `organization_id`, `unit_id`, `role`, `requested_at` and `requested_by` are `NOT NULL`, because a `CHECK` that meets a `NULL` passes.
- **Database rules for every tenant (§4.6.2), as `CHECK` constraints:** `requested_by <> user_id`; `approved_by IS NULL OR (approved_by <> requested_by AND approved_by <> user_id)`; `(approved_at IS NULL) = (approved_by IS NULL)`.
- **"Filled once":** the only `UPDATE` grant is on `(approved_at, approved_by)`, and a trigger `freeze_unit_approval` (definer, owner `ppg_security`, `search_path` pinned) refuses any update of a row whose `approved_at` is already set.
- **The foreign key to `memberships` is `ON DELETE RESTRICT`.** Removing someone from the Organization must remove their FCP assignments first, each with its own audit event (accounts and roles feature, D-085). In any case, without an Organization membership `current_org()` is `NULL`, so `tenant_guard` already hides every row.
- `role`: values stay OPEN; they are decided with the role matrix (`OI-103`; W6-2, decided 16 Dec 2026). A `CHECK` on the approved values is added when they are decided.
- `requested_at` and `approved_at` are set from `statement_timestamp()` by the functions below, never by the caller.

**3. Functions.** All are definer functions that follow §7.1, including the `READ COMMITTED` check (D-086). The caller supplies only IDs and the role. The actor always comes from `session_user_id()`.

| Function | Schema, owner | Granted to | What it does |
|---|---|---|---|
| `current_unit()`, `current_unit_roles()`, `my_units()` | `ppg_auth`, `ppg_security` | `ppg_app`; `current_unit()` also to `ppg_audit_writer` (for `record_denial`) | As §4.6.4 |
| `request_unit_assignment(user_id, unit_id, role)` | `ppg_api`, `ppg_provisioner` | `ppg_app` | Takes the lock of item 3a, then checks as in the table below. Inserts a pending row with `requested_by = session_user_id()`, and writes `unit_assignment.requested` |
| `approve_unit_assignment(user_id, unit_id, role)` | `ppg_api`, `ppg_provisioner` | `ppg_app` | Takes the lock of item 3a, then checks as in the table below. Sets both approval columns once, and writes `unit_assignment.approved`, recording whether the approver acted as the deputy PF (D-094 (1)) |
| `remove_unit_assignment(user_id, unit_id, role)` | `ppg_api`, `ppg_provisioner` | `ppg_app` | **Decided (W6-4, 16 Dec 2026):** the Organization administrator may remove an assignment, pending or approved, without a second approval, because removal only reduces access. Takes the lock of item 3a, deletes the row and writes `unit_assignment.removed` (if that write fails: item 7) |
| `correct_unit_name(unit_id, name, reason)` (R13-08) | `ppg_api`, `ppg_provisioner` | `ppg_app` | Item 1a |
| `is_org_admin(user_id, organization_id)` | `ppg_auth`, `ppg_security` | `ppg_provisioner` | `true` if that person is `org_admin` of that Organization. It reads `memberships` as its owner, so the answer doesn't depend on the caller's own Organization (a PF approver has none) |
| `lock_member(organization_id, user_id)` | `ppg_auth`, `ppg_security` | `ppg_provisioner` | Item 3a |
| `may_approve_unit(unit_id)` | `ppg_auth`, `ppg_security` | `ppg_provisioner` | Applies the tenant's policy profile. In the Compassion/FCP profile: the PF responsible for the FCP, or, when that PF is absent, the deputy PF named in advance and within the time limit; **never the Organization administrator** (D-064, D-094). **How a responsible PF or a deputy is recognized waits for `OI-029` and the D-094 details (W6-1). Until then it returns `false`, so no assignment can be approved: fail closed.** Test databases replace it with a test-only version for T34 |

`ppg_provisioner` also needs `EXECUTE` on `current_org()` and `current_org_role()` (§3.5).

**Who checks what (added after Codex findings R13-02 and R13-06).** Foreign-key checks ignore row-level security: they prove that a row exists, not that the caller may use it. The link to the caller's Organization comes from the policies (`organization_id = current_org()`). Each check is enforced in the function **and** in the database, so a mistake in one function doesn't open the table by itself.

| Function | Check | Function | Database |
|---|---|---|---|
| request | The caller is signed in, and is the requester | ✓ | `INSERT` policy: `requested_by = session_user_id()`; `requested_by NOT NULL` |
| request | The caller is `org_admin` of `current_org()` | ✓ | `INSERT` policy |
| request | The row belongs to the caller's Organization | ✓ | `INSERT` policy: `organization_id = current_org()` |
| request | The FCP belongs to that Organization | ✓ | Composite foreign key to `units(organization_id, id)`, combined with the policy above |
| request | The person assigned is a member of that Organization | ✓ | Composite foreign key to `memberships(user_id, organization_id)`, combined with the policy above |
| request | The person assigned isn't its administrator (D-094 (2)) | ✓, after the lock | `INSERT` policy: `NOT is_org_admin(user_id, organization_id)` |
| request | The person assigned isn't the caller | ✓ | `CHECK (requested_by <> user_id)` |
| request | The row is pending | ✓ | `INSERT` policy: `approved_by IS NULL`; the paired `CHECK` on the approval columns |
| approve | The caller may approve for that FCP | ✓ | `UPDATE` policy `USING may_approve_unit(unit_id)`; `SELECT` policy `um_prov_read` |
| approve | The row is pending | ✓ | `UPDATE` policy `USING approved_by IS NULL`; trigger `freeze_unit_approval` |
| approve | The approver is the caller | ✓ | `UPDATE` policy `WITH CHECK approved_by = session_user_id()` |
| approve | The approver is neither the requester nor the person assigned | ✓ | `CHECK` |
| approve | The person assigned still isn't an administrator | ✓, after the lock | `UPDATE` policy `WITH CHECK NOT is_org_admin(user_id, organization_id)` |
| approve | Only the approval columns change | — | Column `UPDATE` grant; trigger `freeze_unit_approval` |
| remove | The caller is `org_admin` of `current_org()` | ✓ | `DELETE` policy |
| remove | The row belongs to the caller's Organization | ✓ | `DELETE` policy; `SELECT` policy |

**Who sees assignment rows.** Only these functions: `ppg_app` has no grant on `unit_memberships`, and the functions return a result, never rows. `ppg_provisioner`'s `SELECT` policy shows it the current Organization's assignments and those it may approve. An `UPDATE` or `DELETE` needs that: PostgreSQL also applies `SELECT` policies to the rows an `UPDATE` or `DELETE` reads through its `WHERE` clause.

**The boundary these functions give (added after Codex finding R13-13).** The functions in item 3 and `correct_unit_name` are **the only paths open to the application** for changing FCP assignments and FCP names. They are not the only paths for every database identity (corrected after Codex finding R13-16):
- `ppg_provisioner` holds direct write rights on `unit_memberships` and on `units(name)`, but it has no login (§3.1).
- `ppg_owner` owns the tables: it can change or delete any row, and disable a trigger or a policy.
- Neither can log in. Only the migrator can switch into them (§3.3), and under D-082 (M2) only while its memberships are restored for a change window. D-082 limits when the migrator holds them; it doesn't reduce the owner's authority. Superusers can act as any role.
- That authority is already the remaining risk recorded in §3.6. A direct write by these identities would skip the functions' checks, the reason and the audit event, and would show only in the privileged statement log, `ddl_log` (for schema changes) and the drift check.
- **D-081 decides only** that `unit.created` isn't written by a trigger for now. Whether triggers should audit direct privileged writes to assignments or FCP names is a separate question, **not decided here**; it can be raised with the D7 comparison.

T33 and T34 (xvi) prove that `ppg_app` has no other route.

**3a. Changes at the same moment (added after Codex finding R13-03).** Under `READ COMMITTED`, two transactions can both pass the "not an administrator" check before either commits. So every function that requests, approves or removes an FCP assignment, and any later function that changes someone's Organization role (accounts and roles feature, D-085), first calls `lock_member(organization_id, user_id)`. It takes a transaction-level advisory lock (`pg_advisory_xact_lock`) on that person in that Organization; only then does the function read their role. The second transaction waits until the first commits or rolls back, and then sees its result. A row lock on `memberships` would need a new `UPDATE` grant, so the advisory lock is used. If two different people share a lock key by chance, one only waits. VALIDATION REQUIRED (T34 (xii)).

**4. Grants and policies.** Rows are added to §3.4 (table permissions), §3.5 (functions) and §4.2 (policies). In short:
- `ppg_app`: **no direct access** to `unit_memberships` (unchanged).
- `ppg_security`: `SELECT` on `unit_memberships`, policy `true`, for the context functions.
- `ppg_provisioner`:
  - `SELECT` on `unit_memberships` where `organization_id = current_org()`, or where `may_approve_unit(unit_id)` is true;
  - `INSERT (user_id, organization_id, unit_id, role, requested_at, requested_by)`, checked by `organization_id = current_org() AND current_org_role() = 'org_admin' AND requested_by = session_user_id() AND approved_by IS NULL AND NOT is_org_admin(user_id, organization_id)`;
  - `UPDATE (approved_at, approved_by)`, using `approved_by IS NULL AND may_approve_unit(unit_id)`, checked by `approved_by = session_user_id() AND NOT is_org_admin(user_id, organization_id)`;
  - `DELETE`, using `organization_id = current_org() AND current_org_role() = 'org_admin'`;
  - no `SELECT` on `memberships` (it keeps the `INSERT` it has for creating Organizations): `is_org_admin()` gives the role (item 3), and the foreign key proves membership;
  - on `units`: `SELECT (id, organization_id, name)` and `UPDATE (name)` in the caller's Organization, for `correct_unit_name` only (item 1a).
- **`fcp` tables:** `ppg_app` rights per manifest, written with each feature, always under both restrictive guards (§4.6.5). No other role gets rights on them until a design says so (R11-01).
- **`units`:** `ppg_app` gets `SELECT (id, organization_id, name, code)` only (**W6-3 decided 16 Dec 2026, option (b)**; Codex finding R13-11). Feature 01's FCP response drops the creation time when Feature 01 moves to PostgreSQL. T33 tests the actual column permissions. T2 is unchanged: it checks which columns `units` has, not who may read them.

**5. Session context.**
- The application sets `ppg.unit_id` with `set_config('ppg.unit_id', …, true)`: local to the transaction, so a pooled connection never carries it into the next one. It's set next to `ppg.org_id` (§5).
- The FCP ID comes only from the FCP part of the request path, never from the body.
- **Lifecycle (added after Codex finding R13-05):** every request that touches FCP data runs inside the per-request transaction of §5 (steps 1–7): `BEGIN … READ COMMITTED`, both settings set with `set_config(…, true)`, the work, then `COMMIT` or `ROLLBACK`, then the reset of §10 (`RESET ALL`; a connection in an error or uncertain state is destroyed). **No FCP query runs outside that transaction.** Transaction-local settings end with the transaction, whether it commits, rolls back or fails.
- **The settings are only requests.** A forged `ppg.org_id` or `ppg.unit_id` authorizes nothing, because `current_org()` and `current_unit()` check them against the session and the approved assignment.
- An ID that isn't a UUID, belongs to another Organization, or names an FCP the user isn't approved for gives `current_unit() = NULL`, so nothing is returned or written. The response is the `404 not_found` of §4.6.7.
- **Ending access** (R1, from the next statement): removing the assignment; removing the Organization membership; logout or session expiry. The isolation check (D-086) covers transactions that aren't `READ COMMITTED`.

**6. Audit (D-054, D-055, D-057).**
- `ppg_audit.audit_events` gets a nullable `unit_id uuid` column, with no foreign key, so the record survives changes to the FCP list. `ppg_audit_writer`'s `INSERT` grant includes it.
- New events: `unit_assignment.requested`, `unit_assignment.approved` (with an "approved as deputy PF" flag) and `unit_assignment.removed`. Each carries the actor, the person assigned, the FCP and the role. No caller text.
- **Recorded denials (made explicit after Codex finding R13-04):**
  - `not_unit_member`: whenever an FCP route answers `404` because the user isn't approved for a valid FCP ID in their Organization. This includes a blocked administrator (§4.6.7).
  - `assignment_not_allowed`: whenever an assignment function refuses (self-request, self-approval, an administrator as the person assigned, an approver who isn't allowed, another Organization's assignment).
  - An empty result inside an FCP the user is approved for is not a denial.
  - Fields as §8.1, plus `unit_id`. No caller text (D-055).
- **Reading:** no read path for **any** audit row that carries a `unit_id` (assignment events and denials included) until you approve the `audit_events` role matrix (D-084). The matrix then decides who may see assignment events and FCP identifiers. An administrator must never see FCP procurement content (gap 3). Reading audit events is itself audited (D15).

**7. Failure handling.**
- **Request and approval add access**, so each change and its audit event are one transaction. If the audit write fails, nothing changes (fail closed).
- **Removal reduces access.** Decided (W6-5, 16 Dec 2026), following D3 option (b) (D-078), because otherwise a broken audit path would keep someone's access alive. **How (corrected after Codex finding R13-01):** in PostgreSQL a failed statement aborts the whole transaction unless it runs inside a savepoint. So `remove_unit_assignment` deletes the row first, then attempts the audit write inside a protected sub-step (a PL/pgSQL `BEGIN … EXCEPTION` block, which PostgreSQL runs as a savepoint). Only an error from the audit write is caught; any other error aborts the removal. If the audit write fails, only that sub-step is undone: the removal commits, and the function reports that the audit write failed. The application then writes the failure record through the D-078 mechanism, and the user sees the removal as done, as for logout under D3 option (b). **The D-078 mechanism isn't designed yet (it is designed with the move), so this part stays an approval condition.**
- Errors are normalized as §4.4 and §4.6.7 say: an unknown FCP, another Organization's FCP and an FCP the caller can't act on give the same response.

**8. How D-094 is enforced.**

| D-094 answer | Where |
|---|---|
| (1) Deputy PF named in advance, time limit, audit, never the administrator; Compassion/FCP profile only | `may_approve_unit`, the approval event's flag; T34 (i) to (iv) |
| (2) Not both Organization administrator and FCP staff, by default | `request_unit_assignment` and `approve_unit_assignment` refuse an administrator, after the lock of item 3a, and their policies refuse one too (`is_org_admin`); any later way of making a member an administrator must refuse while they hold an FCP assignment (accounts and roles feature); T34 (v) |
| (3) No exception to the administrator block in the first release | No function, column or policy creates one; adding one needs a new decision |
| (4) Members see other FCPs' names and codes only | `units` holds only name, code and creation data (§4.6.3); T2 (§4.3) fails on any other column in `units`. Creation data: not readable by `ppg_app` (W6-3, option (b)) |
| (5) Data ownership | Item 1 above; the `fcp` class (§4.3) |

**9. Later kinds of access (§4.7): possibilities only (reworded after Codex finding R13-10).** **None of these is an approved permission or workflow.** Each needs its own decision, design and review, and none has been validated. They are listed only to show that nothing in this design rules them out.
- **PF:** a second, agreement-based source inside `current_org()` and `current_unit()`, limited to the FCPs and permissions an active Oversight Agreement lists. The guards and table policies stay as they are. (`OI-029`, `OI-103`)
- **Suppliers:** their own context function and their own table class, never through `memberships` or `unit_memberships`. (`OI-023`)
- **Public visitors:** a separate read-only source of approved public fields. (`OI-014`)
- **Scheduled jobs:** one narrow role per kind of job, with both restrictive guards written `TO` that role (the R11-01 rule), its context taken from the job's own record, and audited. (`OI-020`)
- **Offline records:** an `fcp` table can carry the device's request number with a unique rule on `(organization_id, unit_id, created_by, request number)`, which already fits the class. (D-061 scope)

**10. Decisions needed before this design can be approved (A-2).** **All answered by you on 16 Dec 2026: "Accept all proposals"** (`DECISION_LOG.md` §2.21; D-098). Each proposal below is now your decision. W6-1 and W6-2 defer their questions to `OI-029` and `OI-103`, which stay OPEN.

| # | Question | Proposal |
|---|---|---|
| W6-1 | How the responsible PF and the deputy PF are recognized, who names the deputy, and the time limit | Wait for `OI-029` and the accounts and roles feature. Until then `may_approve_unit` returns `false` (no approvals) |
| W6-2 | The FCP role values | With the role matrix (candidate 11, `OI-103`) |
| W6-3 | D-094 (4) says other FCPs' "names and codes only", and the recommendation you approved said "as Feature 01 does today". Feature 01 today also shows every member each FCP's creation time | (a) creation time stays visible, as Feature 01 does today; or (b) `ppg_app` may read only `id`, `organization_id`, `name` and `code` of `units`. Claude proposes (b), the stricter one. It changes one Feature 01 response field. **Decided: (b)** |
| W6-4 | Who may remove an FCP assignment | The Organization administrator, without a second approval, because it only reduces access |
| W6-5 | Removal when its audit write fails | Follow D3 option (b): the removal stands; the failure goes to the failure record |
| W6-6 | M-2: must the FCP boundary exist before the Feature 01 merge? | Yes in practice: your closure rule (15 Dec 2026) needs T29–T36 passed before `OI-017` closes, and D-051 keeps the merge closed until then. **Confirmed** |
| P-C1 | D-065 makes FCP codes unique across PPG. So an Organization administrator who enters a code already in use learns that it is used somewhere in PPG (Feature 01 answers "This FCP code is already assigned in PPG and can never be used again") | Accept: the answer never says where. Found by Claude when checking the review (C13-01) |

### 4.7 Access this design doesn't yet cover (new in revision 11; OPEN)
This ADR covers signed-in members of one Organization. **The kinds of access below don't fit it and need their own design.** Before final approval, this ADR must show that the database design can support each one. The detailed design can wait for the feature that uses it.

**Nothing in this section is decided.** No PF permission or workflow is created here. The "Proposed direction" column is Claude's proposal, not a requirement.

| Access | Rules on record (status) | Why the present design doesn't cover it | Proposed direction (PROPOSED) | Open items | Needed before |
|---|---|---|---|---|---|
| **PF** | `BR-ORG-06` (PROPOSED): a PF belongs to an oversight organization, not to the FCP, and acts on an FCP's procurement only through a recorded Oversight Agreement that lists the PF users, the FCPs and the exact permissions. `BR-PF-08` (CONFIRMED): authenticated, role-scoped access to process information for procurements in the PF's assigned cluster. D-064 (CONFIRMED, Compassion/FCP profile): the PF approves FCP staff assignments. D-069: in the pilot, PFs sit between Compassion Rwanda and the FCPs | The context functions give one Organization and one FCP per request (§4.6.4). A PF needs several FCPs, and isn't an FCP member | A separate PF context, granted only through a recorded agreement that names the FCPs, never through an Organization-wide role | `OI-029` (agreement form), `OI-103` (PF permission matrix, P1); PF slice 1 scope (`06_EXECUTION_READINESS/PF_SLICE_1_SCOPE_2026-12-14.md`, PROPOSED) | Any PF feature; the D-064 approval step (§4.6.2) |
| **Suppliers** | `BR-ORG-07` (PROPOSED): a supplier has one platform-level account; its documents, fees, bids and status are scoped to each tenant; one tenant can't see a supplier's activity with another tenant | A supplier is not a member of the Organization, so `current_org()` gives it nothing | A supplier context of its own. Suppliers are never added to `memberships` or `unit_memberships` | `OI-023` (supplier identity, P2); which supplier data belongs to an FCP (§4.6.8 question 5) | The first supplier feature |
| **Public visitors** | `BR-PLAN-02`, `BR-PLAN-03`, `BR-PLAN-04` (CONFIRMED): a plan stays private until the PD publishes it on purpose; suppliers can't see an unpublished plan; internal plan prices are never exposed to suppliers by default | The present policies return nothing without a session | A separate, read-only source that holds only approved public fields | `OI-014` (which plan fields are public, P1); `OI-010` (disclosure after a tender) | Publishing plans or tender notices |
| **Scheduled jobs** | §10: jobs never use a role that bypasses row-level security | Bid freeze, reminders and reports run with no signed-in user, so the present policies return nothing to them | A narrow job identity for each kind of job, with its own grants and audit | `OI-020` (time source for deadlines and the bid freeze) | The first scheduled job |
| **Offline records** | D-061 (CONFIRMED, requirement only): appropriate work during network outages, with safe synchronization when the network returns. Scope and design are open | Record IDs and times are chosen by the server at insert, which doesn't cover records made on a device | (1) The database still chooses every record ID; the device also sends its own request number, unique for that user and FCP, so a repeated upload creates one record only. (2) The server time stays the official time; the time claimed by the device is stored separately and labelled as a claim | The scope of offline work (D-061) | The first feature that works offline |

## 5. Session verification, tenant context and bearer tokens (PROPOSED)

**Per request:**
1. Check out a connection, then `BEGIN ISOLATION LEVEL READ COMMITTED` (§5.1).
2. `SELECT set_config('ppg.session_token', $1, true), set_config('ppg.org_id', $2, true), set_config('ppg.unit_id', $3, true)`. The third setting is the requested FCP, empty when the request has none (revision 11, §4.6.4).
3. `ppg_api.current_user_profile()`: nothing returned means `401`.
4. Build `TenantContext` from `current_org()` and `current_org_role()`, and from `current_unit()` and `current_unit_roles()` (revision 11, §4.6.4).
5. Run the queries.
6. `COMMIT` or `ROLLBACK`.
7. Reset the connection (§10).

**How context is read:**
- Token hash: `encode(pg_catalog.sha256(pg_catalog.convert_to(token, 'UTF8')), 'hex')`.
- Requested organization: valid only if it matches a UUID pattern; otherwise `NULL`.
- Requested FCP (revision 11): the same rule. A valid FCP ID still gives nothing without an approved assignment (§4.6.4).

| Function | Returns | Rule |
|---|---|---|
| `session_user_id()` | The user's ID, or `NULL` | A session with a matching hash and **`expires_at > statement_timestamp()`**. Platform admins included |
| `is_platform_admin_session()` | Boolean | Valid session, and the user is a platform admin |
| `current_org()`, `current_org_role()` | ID or role, or `NULL` | Valid session; not a platform admin; a membership exists in the requested organization |
| `my_memberships()` | (organization, role) pairs | Valid session; not a platform admin |
| `current_unit()`, `current_unit_roles()` (revision 11; PROPOSED, §4.6.4) | FCP ID or the user's FCP roles, or `NULL` | `current_org()` is not `NULL`; the requested FCP ID is a valid UUID; an **approved** assignment to that FCP in that Organization exists in `ppg_identity.unit_memberships`. **Never reads the `org_admin` role**, so an administrator with no assignment gets `NULL` (D-063) |
| `my_units()` (revision 11; PROPOSED, §4.6.4) | The user's approved FCPs in the current Organization | Valid session; `current_org()` is not `NULL` |

### 5.1 Revocation and expiry semantics (clarified in revision 6; VALIDATION REQUIRED by T11)
**Snapshot rules (DOCUMENTED, docs §13.2):**
- **`READ COMMITTED`:** "a `SELECT` query sees a snapshot of the database as of the instant the query begins to run." **Each statement gets a new snapshot,** so it sees every commit that finished before that statement started.
- **`REPEATABLE READ`** (and `SERIALIZABLE`): "a query in a repeatable read transaction sees a snapshot as of the start of the first non-transaction-control statement in the *transaction*, not as of the start of the current statement." **The transaction keeps one snapshot.** A logout or membership removal committed afterwards stays invisible to it until it ends.

**What revocation means in PPG (added in revision 10; summarises this section, no new mechanism).** Revocation means a logout, a session deletion or expiry, a membership removal, or (revision 11) the removal of an FCP assignment (§4.6.4). It has three separate effects, and only the first is offered as a guarantee:

| | Effect | Status |
|---|---|---|
| **R1** | **New requests are refused.** Every statement that **starts after** the revocation commits, in a `READ COMMITTED` transaction, sees no session or membership: zero tenant rows, writes rejected | The ADR's guarantee for the normal application (Case 1), once T11(b)–(e) pass |
| **R2** | **Work already running isn't ended.** A statement already running, an open cursor, or an open transaction isn't terminated or invalidated by the revocation. A running statement and a cursor finish on their old snapshot. A `REPEATABLE READ` or `SERIALIZABLE` transaction keeps its snapshot, and with it the old session, until it ends | Residual risk (§15). Recorded by T11(f), (g) and (j), not asserted as safe |
| **R3** | **Snapshot-holding transactions lose context.** With the isolation check (adopted, D-086), the context functions return no context outside `READ COMMITTED`, so a `REPEATABLE READ`/`SERIALIZABLE` transaction gets nothing from its first statement | **Adopted 15 Dec 2026 (D-086)**; VALIDATION REQUIRED by T11(g)–(i). Doesn't affect statements already running (R2) |

- **Ending running work** would need a superuser-side action (cancelling or terminating the backend) driven by **monitoring of long-running `ppg_app` transactions**. **Decided 15 Dec 2026 (D-087):** in development the operator watches long `ppg_app` transactions, alert only, with the threshold measured in T26 (its value is OPEN until measured); for the pilot it is decided with the host (`OI-124`). No automatic cancelling or terminating is adopted.
- **Timeouts aren't enforcement.** `statement_timeout`, `idle_in_transaction_session_timeout` and `transaction_timeout` (17 or later) are role defaults that any `ppg_app` session, and so any compromised application code, can change for itself. Whether any is restricted is VALIDATION REQUIRED (§18 item 9). **Who can change `ppg_app`'s role defaults** (corrected after the revision 10 review, F1):
  1. **PostgreSQL 16 in general** (DOCUMENTED, `ALTER ROLE`):
     - "Superusers can change anyone's session defaults."
     - "Roles having `CREATEROLE` privilege can change defaults for non-superuser roles for which they have been granted `ADMIN OPTION`."
     - "Ordinary roles can only set defaults for themselves."
     - "Certain configuration variables cannot be set this way, or can only be set if a superuser issues the command."
  2. **The PPG role configuration** (§3.1, §3.3): only `postgres` has create-role rights. No PPG role has `CREATEROLE` or `ADMIN OPTION` on `ppg_app`, and `ppg_migrator` has neither. So, in the current configuration:
     - A superuser can change `ppg_app`'s role defaults administratively. No other PPG role, including `ppg_migrator`, can change them under the current role configuration. `ppg_app` itself can, as described in the next point.
     - `ppg_app` can change its own role defaults as an ordinary role, subject to those rules.
     - `ppg_app` can override the defaults per session in any case.
  3. **T21(h):** its expected refusal of `ALTER ROLE … SET` by the migrator remains valid for the current configuration. It would no longer hold if the migrator were ever given `CREATEROLE` together with `ADMIN OPTION` on `ppg_app`, which this ADR doesn't propose.
- **Nothing here gives instantaneous revocation.** What counts as an acceptable revocation guarantee (R1 alone, or R1 with R3 and an approved monitoring bound) was **decided on 15 Dec 2026 (D-086), under approved direction 9:** R1 with R3, so the isolation check is adopted, plus the monitoring bound of D-087.

**Two cases, kept separate:**

**Case 1: normal application behaviour (the guarantee this ADR makes).**
- Every transaction is opened by the `withTenant`/`withAnonymous` helpers with `BEGIN ISOLATION LEVEL READ COMMITTED`. Backed by `ALTER ROLE ppg_app SET default_transaction_isolation = 'read committed'`.
- **Guarantee:** every statement that **starts after** a logout, session deletion, membership removal or FCP-assignment removal commits sees the change (table below). Statements already running finish under their own snapshot.
- This holds only while the application code behaves as designed, and only once T11 passes.

**Case 2: a compromised runtime (no unconditional guarantee).**
An attacker running arbitrary SQL as `ppg_app` controls its own transactions and settings:
- It can run `BEGIN ISOLATION LEVEL REPEATABLE READ`, or `SET` its own isolation level. **A role-level default isn't a restriction;** any session can override it.
- It can `SET statement_timeout = 0` and `SET idle_in_transaction_session_timeout = 0`, and on version 17 or later `SET transaction_timeout = 0`. These are ordinary session settings (VALIDATION REQUIRED that none is restricted). **Revision 5 was wrong to say these settings bound the delay under compromise.** They bound only well-behaved sessions.
- So, **without a further control,** a `REPEATABLE READ` transaction opened while the session was valid would keep seeing it as valid: it could read tenant rows **and insert new ones** (the `WITH CHECK` policy calls `current_org()`, which reads the old snapshot) after the user logged out or lost membership, for as long as the attacker keeps the transaction open.
- A cursor opened before the revocation keeps returning rows from its original snapshot, even under `READ COMMITTED` (stale reads of rows that were readable when it opened).

**Further control (adopted 15 Dec 2026, D-086; VALIDATION REQUIRED by T11(g)–(i)):** the context functions `session_user_id()`, `is_platform_admin_session()`, `current_org()`, `current_org_role()` and `my_memberships()`, and from revision 11 `current_unit()`, `current_unit_roles()` and `my_units()`, **return `NULL` (no context) unless `current_setting('transaction_isolation') = 'read committed'`.**
- Effect: a `REPEATABLE READ` or `SERIALIZABLE` transaction gets **no** session or tenant context from its first statement, so zero tenant rows and every tenant write rejected. The old-snapshot path above is closed for everything that depends on the context functions.
- It runs inside the `ppg_security`-owned definer functions, so `ppg_app` can't remove it. It can be removed only by changing those functions (migrator authority, §3.6), which `ddl_log` and the drift check detect.
- **Assumptions to test:** inside a definer function, `transaction_isolation` reports the calling transaction's level; `login` and `logout` either apply the same check or are shown not to need it (they create or delete a session and don't rely on the old snapshot for authorization).
- This is a design proposal under approved direction 9, not a new decision. If you reject it, Case 2 stays as described above.

**What remains even with the control (residual risk, §15):**
- A statement or cursor **already running** when the revocation commits finishes with its old snapshot. A compromised runtime can make that window long (one long statement, or a cursor fetched slowly) because it controls its own timeouts. It sees only rows its context allowed when the statement started; it can't write through a cursor opened for reading. **Bounded only by** the superuser-side monitoring of long-running `ppg_app` transactions (a PROPOSED operational check; `pg_stat_activity.xact_start`), not by any setting `ppg_app` can change.
- Tokens of still-valid sessions captured during the compromise (§5.2).
- **"Immediate revocation" means "every statement that starts after the commit, in a `READ COMMITTED` transaction". It isn't a guarantee against a compromised runtime.**
- **Expiry clock:** `now()` is fixed at the **start of the transaction**, so a transaction that began before expiry would keep treating the session as valid. Expiry is therefore checked against **`statement_timestamp()`** (the start of the current statement), in the context functions and in `logout`.
  - `clock_timestamp()` was considered and not chosen: it changes within a statement, which would make results inconsistent inside one statement.
- **Volatility:** the context functions are **`STABLE`**. Within one statement they give consistent results, and they're evaluated once per statement through the `(SELECT …)` wrapper. Across statements they're re-evaluated against the new snapshot and the new `statement_timestamp()`. `STABLE` functions see the calling statement's snapshot, which under `READ COMMITTED` is fresh for each statement. `VOLATILE` isn't needed.
- **Exact behaviour after a logout, session deletion or membership removal commits:**

| Situation | Behaviour |
|---|---|
| A statement **already running** at commit time | Finishes under its own snapshot. Its results may still reflect the old state |
| **Any statement that starts after the commit,** on any connection, inside a running `READ COMMITTED` transaction or a new one, pooled or not (Case 1; under Case 2 only with the isolation check above) | Sees the change. **After logout:** `session_user_id()` is `NULL`, the profile is `NULL`, zero tenant rows, tenant writes rejected by RLS. **After membership removal:** `current_org()` is `NULL` for that organization, zero rows, writes rejected |
| A request in progress | Earlier statements may have succeeded and later ones fail closed. Writes rejected by RLS abort the transaction (`ROLLBACK`); the app returns `404` under N1/N3 or `401` |
| **Expiry** | The first statement starting at or after `expires_at` sees no session, even inside a transaction that began earlier |
| **An FCP assignment removed** (revision 11) | Like a membership removal: every statement that starts after the commit gets `NULL` from `current_unit()`, so it sees zero rows of that FCP's `fcp` tables and its writes are rejected (T35). The Organization context is unchanged |
| **A `REPEATABLE READ` or `SERIALIZABLE` transaction** (only a compromised or faulty runtime opens one) | Without the isolation check: sees the pre-revocation state until it ends. With it: no context at all, from its first statement |

### 5.2 Bearer-token semantics
- **Whoever presents a valid token acts as its owner,** with exactly that user's rights.
- **Guaranteed:**
  - invalid, random, expired or revoked tokens give nothing
  - a valid token never gives more than its owner's rights
  - a raw organization setting never widens them
- **Not guaranteed:**
  - a compromised app server captures the tokens, and at login the passwords, of users active during the compromise
  - injection can read the current request's token
- **This is a remaining risk** (§15), limited by expiry, logout and revocation.
- Only token hashes are stored. Tokens and passwords are never logged.

## 6. Cryptographic functions and password verification

### 6.1 Functions, versions and availability (PROPOSED; VALIDATION REQUIRED by T5)
| Purpose | Primary | Schema | Version | Fallback |
|---|---|---|---|---|
| Token hash | `sha256(convert_to(token, 'UTF8'))`, hex | `pg_catalog` | Core since PostgreSQL 11, to my knowledge; to be confirmed | `ppg_ext.digest(token, 'sha256')` |
| Random token (32 bytes, hex) | `ppg_ext.gen_random_bytes(32)` | `ppg_ext` | `pgcrypto` | — |
| UUIDs | `gen_random_uuid()` | `pg_catalog` | Core since 13 | — |
| Password hash and check | ~~`ppg_ext.crypt`, `ppg_ext.gen_salt`~~ **Withdrawn (D2, 6 Dec 2026): in the application layer** (§6.2) | — | — | — |
| Role-membership options; `pg_hba` regular expressions | — | — | **16 or later** | — |

- **Minimum version:** **18 or later** (D11 part 1, 15 Dec 2026). D18 option (c) also needs it, for `pg_clear_attribute_stats`. Revisions 6–10 required 18 or later only if P2 was chosen; P2 is withdrawn under D2.
- **Checks on the build:**
  - `pgcrypto` installs, and which OpenSSL it's linked against, **only if `pgcrypto` is still needed** after the login redesign (§3.2b note)
  - the database functions still in the design work; test vectors match
  - **Withdrawn under D2 (6 Dec 2026):** the P1 check (`crypt`/`gen_salt('bf')` without OpenSSL 3's legacy provider), the built-in-crypto setting on 18 or later, and the P2 SHA-crypt check. The application-layer hashing library is checked by T26 once the review selects it.

### 6.2 Password hashing and verification (D2: application layer **PO AGREED**, 6 Dec 2026. Algorithm, work factor, configuration, input policy and upgrade strategy: **NOT SELECTED**)
- **PO AGREED principle:** password hashing and verification take place in the **application layer**, not inside PostgreSQL. The database stores the resulting hash. It never receives or checks the raw password.
- **Candidate:** Argon2id. **It's a candidate, not a selection.** The independent security review selects the algorithm and sets the work factor, the configuration, the password-length/input policy, the upgrade (rehash) strategy and the related operational controls. **No value is set here.** The kind of reviewer is decided (D-095: an independent PostgreSQL and application-security specialist who did not design the controls); who it is, and engaging them (a paid service), need your separate approval.
- **Current Feature 01 scheme** (provisional implementation, not a selection): Node scrypt, N=16384, r=8, p=1, 64-byte key, 16-byte salt. It already hashes in the application.
- **Options withdrawn as the architecture (kept for history):** revisions 6–10 compared:
  - P1, bcrypt through `crypt`
  - P2, SHA-crypt through `crypt` (18 or later)
  - P3, scrypt in Node with the final comparison and token issue in the database
  - P4, a scrypt or Argon2 database extension

  Each puts password verification, or its final step, inside PostgreSQL, so **none is the architecture under D2.** The facts recorded about bcrypt's 72-byte input limit and the low default work factors stay relevant only if the review selects one of those algorithms for the application (§6.3).
- **Login redesign (OPEN, for the independent review).** Application-layer verification changes the login flow designed in §3.5 and §7.2 (`login`, `create_user`). The review must settle these questions; **none is answered here**:
  - **Reading the hash:** how the application obtains the stored hash for a given email without broad access to `ppg_identity.users`, and without revealing which emails exist. The dummy comparison for unknown emails is kept.
  - **Issuing the session:** how a session is issued only after a successful check, so that application code can't create sessions without one. Approved direction 3 keeps session verification in the database.
  - **Compromise impact:** under database-side verification, a compromised application captured the passwords of users who logged in during the compromise (§5.2). Under application-side verification, it may also obtain stored hashes through whatever path the redesign provides. The review assesses this.
  - **Storing hashes:** how `create_user` and the D16 reseed receive a hash computed by the application.
- **Kept from Feature 01:** the same `401`; a dummy comparison; the email never repeated; login audited.
- **Migration:** reseed under D16 (PO AGREED: a reseed never resets or deletes an existing user's password; §12 step 7).
- **D2 is partly OPEN:** the application-layer principle is PO AGREED; the selection waits for the independent review (D14).

### 6.3 Constraints every option must meet (new in revision 6; **revised 6 Dec 2026 for application-layer hashing under D2**; for the independent review)
These are facts and requirements for the review to weigh. **They select no algorithm and set no value.**

**1. Password-length and input policy.**
- Every algorithm needs a **maximum input length**, measured in **UTF-8 bytes**, enforced by the application **before** hashing, to bound CPU and memory (item 4). Passwords arrive as UTF-8; a 30-character password in a non-Latin script can exceed 72 bytes.
- **Silent truncation is not acceptable.** If the review selects an algorithm with an input limit, the policy must reject longer inputs or handle them explicitly. For example, bcrypt has a 72-byte limit: DOCUMENTED for `pgcrypto`'s implementation, and to be checked for any application library. Any explicit handling, such as pre-hashing, is non-standard and needs its own review.

**2. Work factors are explicit, never library defaults.**
- Examples of low defaults (DOCUMENTED for `pgcrypto`, kept for history): bcrypt cost 6; SHA-crypt 5,000 rounds. Assessment, not a documentation statement: both are too low for modern hardware.
- Whatever the review selects, including the Argon2id candidate, its parameters are set explicitly and stored with each hash, so that they can be raised later. The upgrade (rehash) strategy is part of the review (D2, OPEN).

**3. Work factors must be benchmarked on the intended hardware.**
- The review sets a target login latency and a concurrency level. The work factor is then measured **on the actual application host**, not chosen from a published table.
- For a memory-hard algorithm, memory per hash is measured as well as time.
- The development PC (i5-8365U, 8 GB) is **not** the pilot host. A value tuned there is provisional; it's re-measured on the pilot host before the pilot (part of `OI-021`).
- The benchmark measures one login alone and N concurrent logins (T26).

**4. CPU and memory exhaustion, and login rate limiting.**
- Hashing now runs **in the application process.** Each login attempt costs one full hash, **including attempts for unknown emails** (the dummy comparison keeps timing equal). A login flood therefore consumes application-server CPU and, for a memory-hard algorithm such as the Argon2id candidate, memory. Database CPU is no longer spent on hashing.
- **Normal application:** rate limiting per account and per source address belongs in the application (`OI-021`), before any hash is computed. Whether to bound the number of concurrent hashes in the application is a point for the review (not adopted).
- **Compromised application:** it controls its own hashing, so no database-side control can bound that. What it can still drive in a loop on the database side is whatever the login redesign exposes (reading hashes, issuing sessions; §6.2). Options for the review (**revision 12: for development, the third is chosen, D-088**; no `CONNECTION LIMIT`; login rate limiting is decided with `OI-021` before the pilot):
  - `ALTER ROLE ppg_app CONNECTION LIMIT n` (set by the superuser; `ppg_app` can't change it; VALIDATION REQUIRED). It **approximately** limits concurrent `ppg_app` connections. **Under D2 it no longer limits hashing, which isn't in the database.** Revision 10 corrects "caps … at `n`":
    - "The `CONNECTION LIMIT` option is only enforced approximately; if two new sessions start at about the same time when just one connection 'slot' remains for the role, it is possible that both will fail" (DOCUMENTED, `CREATE ROLE`).
    - It counts only "normal connections", and it is never enforced for superusers (DOCUMENTED).
    - **It isn't a deterministic hard cap, and it isn't login-rate limiting:** one connection can call the login path repeatedly. Per-account and per-address rate limiting stays an application and operational requirement (`OI-021`).
  - a database-side failed-login counter consulted by the login path (overlaps `OI-021`; depends on the login redesign)
  - accepting the risk for development and deciding for the pilot *(Revision 12: chosen, D-088: no `CONNECTION LIMIT` in development; login rate limiting is decided with `OI-021` before the pilot.)*
- The work factor is a trade-off between offline cracking resistance and this exhaustion risk. The review decides it with the benchmark from item 3.

**5. Clear text and transport.**
- **Passwords:** the raw password reaches the application from the client. **It's no longer sent to the database.** So the `pgcrypto` "Security Limitations" warning quoted in revisions 6–10 ("all the data and passwords move between `pgcrypto` and client applications in clear text") no longer applies to passwords. It still applies to any `pgcrypto` function kept in the design.
- Protecting the client-to-application path is part of the pilot transport design, not of this ADR. The application never logs passwords (§11).
- **Who can see passwords:** database and system administrators no longer see passwords inside the database server. Anyone who controls the application host or process can (threats (b) and (c), §15).
- **Tokens and hashes:** session tokens still reach the database as bind parameters. If the login redesign sends stored hashes to the application, they cross the same connection. **Development:** loopback only (§3.2c). **Pilot and later:** TLS on every connection, with the client verifying the server certificate (`sslmode=verify-full` in libpq terms), and `hostssl` lines replacing `host` lines in `pg_hba` (PROPOSED for the pilot design).

## 7. Trusted functions

### 7.1 `SECURITY DEFINER` and RLS semantics
- **Policy expressions run as the querying role.** That role needs schema access and `EXECUTE` on every function the policy calls.
- **A definer function runs with its owner's privileges** wherever it's called from: a policy, a default, a trigger or directly. **The owner's permissions and the RLS policies for the owner's role decide what it can read.**
- Every function used in a policy is owned by `ppg_security`, whose policies on the tables it reads are **constant**, so there's no recursion.
- **Revision 11:** the FCP context functions (§4.6.4) follow the same rule. `ppg_security` therefore needs `SELECT` on the named columns of `ppg_identity.unit_memberships`, with a constant policy for its role, like its other identity tables (PROPOSED; VALIDATION REQUIRED).
- **Revision 11 (R11-01):** a definer function that reads or writes rows of an `fcp` table must check both the Organization and the FCP itself, because the owner's policies apply, not the caller's (§4.6.5).
- **Rules for every definer function:**
  - `SET search_path = pg_catalog, pg_temp`
  - every object named in full
  - no dynamic SQL
  - inputs validated
  - generic errors that never contain inputs
  - no exception handler around audit or log writes
  - null-safe checks
  - context functions are `STABLE` and use `statement_timestamp()` (§5.1)
  - context functions return `NULL` unless the transaction is `READ COMMITTED` (§5.1; PROPOSED)

### 7.2 Consistency trace
**Functions used in RLS policies:**

| Function | Used in policies for | Querying role's needs | Granted? | Runs as | Reads | Owner's access | Recursion? |
|---|---|---|---|---|---|---|---|
| `current_org()`, `current_org_role()` | `ppg_app` on `units` | `ppg_auth` access + `EXECUTE` | ✓ | `ppg_security` | `sessions`, `users`, `memberships`, setting, `statement_timestamp()` | ✓ (`true` policies) | No |
| `my_memberships()` | `ppg_app` on `organizations` | same | ✓ | `ppg_security` | `sessions`, `users`, `memberships` | ✓ | No |
| `is_platform_admin_session()` | `ppg_provisioner` on `users`, `memberships`, `organizations` | same | ✓ | `ppg_security` | `sessions`, `users` | ✓ | No |
| `session_user_id()` | `ppg_provisioner` policies; the `units` default (`ppg_app`) | same | ✓ | `ppg_security` | `sessions` | ✓ | No |
| `current_unit()`, `current_unit_roles()` (revision 11; designed in revision 13, §4.6.9) | `ppg_app` on every `fcp` table: `unit_guard` and the role-specific permissive policies (§4.6.5) | same | Designed (§3.5); granted by the migration | `ppg_security` | `sessions`, `users`, `memberships`, `unit_memberships`, settings `ppg.org_id` and `ppg.unit_id`, `statement_timestamp()` | `SELECT` on `unit_memberships`, policy `true` (`um_sec_read`) | No |

**Other functions:**

| Function | Owner's needs | Granted? | Caller's needs | Granted? |
|---|---|---|---|---|
| `login` (**superseded design under D2; login redesign OPEN, §6.2**) | SELECT on `users`; INSERT on `sessions`; `ppg_ext` (~~`crypt`~~ withdrawn, `gen_random_bytes`); `sha256`; `write_event` | ✓ (as designed before D2) | `ppg_app` | ✓ |
| `logout` | SELECT and DELETE on `sessions` (`DELETE … RETURNING`); SELECT on `users(is_platform_admin)`; `write_event` | ✓, no `UPDATE` | `ppg_app` | ✓ |
| `current_user_profile` | SELECT on `sessions`, `users` | ✓ | `ppg_app` | ✓ |
| `create_organization` | access to `ppg_identity`, `ppg`, `ppg_auth`, `ppg_audit`; SELECT on `users(…)`; INSERT and SELECT on `organizations`; INSERT on `memberships`; `EXECUTE` on the admin-session, session-user and `write_event` functions. `block_admin_membership` runs as `ppg_security`. Foreign-key checks run as the table owner | ✓ | `ppg_app` | ✓ |
| `list_organizations_for_admin` | SELECT on `organizations(id, name, created_at)` | ✓ | `ppg_app` | ✓ |
| `set_organization_country_and_format` (revision 14, PROPOSED, §12a) | SELECT and UPDATE (country, fcp_code_format) on `organizations`; SELECT on `units(organization_id, code)` through the `units_prov_admin_count` policy, and UPDATE through `org_prov_set_country` (§4.2; revision 14, C1); SELECT on the approved-country and code-format rules; `EXECUTE` on the admin-session, session-user and `write_event` functions, as `create_organization` | ✓ | `ppg_app` | ✓ |
| `record_denial` | access to `ppg`, `ppg_audit`, `ppg_auth`; four context functions (revision 11: plus `current_unit()`, for the `not_unit_member` reason, §4.6.7; grant designed in revision 13, §3.5); SELECT on `organizations(id)`; INSERT on `audit_events`; SELECT, INSERT, UPDATE on `denial_counters` | ✓ | `ppg_app` | ✓ |
| `write_event` | INSERT on `audit_events` (plus sequence `USAGE` if required) | ✓ | `ppg_security`, `ppg_provisioner` | ✓ |
| `on_unit_insert` (**selected 16 Dec 2026, D7**; `DECISION_LOG.md` §2.25) | `session_user_id`, `current_org_role`, `write_event` | ✓ | Creator `ppg_owner`; fires on `ppg_app`'s insert | ✓ (firing-time permission to be confirmed: VALIDATION REQUIRED, T16) |
| `block_admin_membership` | SELECT on `users(is_platform_admin)` | ✓ | Creator `ppg_owner` | ✓ |
| `deny_truncate` | None | ✓ | Creator `ppg_owner`: `ppg_privileged` access + `EXECUTE` | ✓ |
| `my_units()` (revision 11; designed in revision 13) | SELECT on `sessions`, `users`, `memberships`, `unit_memberships` | Designed (§3.4) | `ppg_app` | Designed (§3.5) |
| Requesting, approving and removing FCP assignments (designed in revision 13, §4.6.9) | `request_unit_assignment`, `approve_unit_assignment` and `remove_unit_assignment`, owner `ppg_provisioner`: SELECT, INSERT, column UPDATE and DELETE on `unit_memberships`; `EXECUTE` on `current_org()`, `current_org_role()`, `session_user_id()`, `may_approve_unit()`, `is_org_admin()`, `lock_member()` and `write_event` | Designed (§3.4, §3.5) | `ppg_app` | Designed. **Nothing can be approved until W6-1 (`OI-029`)** |
| `correct_unit_name` (revision 13, §4.6.9 item 1a) | SELECT (id, organization_id, name) and UPDATE (name) on `units` in the caller's Organization; `EXECUTE` on `current_org()`, `current_org_role()`, `session_user_id()` and `write_event` | Designed | `ppg_app` | Designed |
| **`log_ddl`** | **Design L:** runs as `ppg_ddl_logger`: `USAGE` on `ppg_privileged`; column `INSERT` on `ddl_log`; sequence `USAGE` only if needed; `EXECUTE` on `pg_event_trigger_ddl_commands()` and `pg_event_trigger_dropped_objects()` (expected through `PUBLIC`'s default grant on built-in functions; VALIDATION REQUIRED); `session_user`, `current_setting('role')`. **Design S:** runs as `postgres`, which has all of these | L: **to be proven by T25** (none assumed). S: ✓ | Fired by the event trigger for whichever role runs the change. **Whether the firing role needs `EXECUTE` is to be confirmed.** If it does, the narrowest grant to `ppg_owner` and the function owners would be needed. That's a design change for review, not assumed | Open |
| `create_user` (**hashing moves to the application under D2; form OPEN, §6.2**) | INSERT on `users`; ~~`crypt`, `gen_salt`~~ withdrawn | ✓ (as designed before D2) | `ppg_migrator` | ✓ |

### 7.3 How functions and triggers are created (PROPOSED)
- The migrator does `SET ROLE ppg_owner`, grants a function owner `CREATE` on the schema, does `SET ROLE <owner>`, creates the function, revokes `PUBLIC` and grants the exact permissions.
- Back as `ppg_owner`, it revokes `CREATE`. All in one transaction.
- Triggers are created by `ppg_owner`.
- `ppg_privileged`, `ddl_log`, `log_ddl`, `deny_truncate` and the event triggers are created by `postgres` at setup, and copied into test databases through the template.
- **Design L:** `postgres` creates `ppg_ddl_logger` (`NOLOGIN`, no other attributes, no memberships), grants it the §3.4 permissions, creates `log_ddl`, then `ALTER FUNCTION ppg_privileged.log_ddl() OWNER TO ppg_ddl_logger`, then creates both event triggers. The event triggers stay owned by `postgres` ("Only superusers can create event triggers"; "The user who creates an event trigger becomes its owner", DOCUMENTED). `ppg_ddl_logger` is a cluster-wide role, so creating it is Tier C in tests (§14.1).

### 7.4 Consistency audit (desk check only; not executed)
| Check | Result on paper |
|---|---|
| Database `CONNECT` and `pg_hba` | `CONNECT` only for `ppg_app`, `ppg_migrator`, `ppg_backup`. The first-match order in §3.2c limits each to its databases, with explicit rejects |
| Schema access, table and column permissions, `EXECUTE` | Consistent with every policy and function (§7.2). No `TRUNCATE` grants. No `UPDATE` on `sessions` or `users` |
| Membership graph | Only the migrator (four roles, no inheritance) and `ppg_backup`. **The migrator's effective authority is documented in §3.6** |
| Bypass attribute | Only `postgres` and `ppg_backup` |
| Definer functions | All PPG definer functions pin `search_path`. `log_ddl` is a definer owned by `ppg_ddl_logger` (design L, D-071), with one branch per event (§8.3b). `deny_truncate` is an invoker function owned by `postgres` |
| Policy cycles | None |
| Transaction semantics | `READ COMMITTED` in normal behaviour; context functions refuse other levels (adopted, D-086); `STABLE` functions; `statement_timestamp()`; logout uses `DELETE … RETURNING`. (Before 6 Dec 2026 the audit write was in the same transaction; under D3 option (b) the session is revoked even if the audit write fails, §7.5) |
| Statistics | `pg_stats`, `pg_stats_ext`, `pg_stats_ext_exprs` expected empty for `ppg_app` on RLS tables (§4.5); observed so on 18.7. The `EXPLAIN` oracle was observed and is handled by D18 option (c), D-072 (§4.5) |
| Backup | `ppg_backup` reading sessions and the dump excluding them are stated as separate things (§9) |
| Test tiers | Every test assigned (§14.1); no cluster-wide change outside Tier C |
| FCP separation (revisions 11 and 13) | §4.6 adds `unit_memberships`, the `fcp` class and three context functions. **Revision 13 fills in the design (§4.6.9):** grants (§3.4), functions (§3.5), policies (§4.2), the registry class (§4.3) and the §7.2 rows. On paper, every function an FCP policy uses is granted, and each check is enforced in a function and in the database **for the application's paths** (§4.6.9, "Who checks what"); privileged identities: §4.6.9, "The boundary these functions give". **Still open:** W6-1 to W6-6, P-C1 and the D-078 failure-record mechanism; until W6-1 is settled, no assignment can be approved |
| Contradictions | None known. Revision 5's view-revocation option and its "timeouts bound the delay" statement are withdrawn |

**This is a desk check, not verification.**

### 7.5 Logout (D3 option (b) **PO AGREED**, 6 Dec 2026; mechanism PROPOSED)
1. `DELETE FROM ppg_identity.sessions WHERE token_hash = <hash> AND expires_at > statement_timestamp() RETURNING user_id`.
2. No row deleted: raise `unauthenticated`. No audit row; the app returns `401`.
3. Read `is_platform_admin` for the actor's role.
4. `write_event('auth.logout', …)`, with no exception handler.
5. On success the app returns `204`.

**When the normal audit write fails (D3 option (b), PO AGREED):**
- **The server-side session is revoked anyway.** Revocation and the normal audit write are therefore **not one atomic unit**. How this is achieved isn't decided. One way is committing the revocation before the audit write, as Feature 01 does today (`app/src/app.ts` around line 72). Whatever is chosen must stay consistent with the §7.1 rule against exception handlers around audit writes.
- **A separate attempt is made to record the logging failure** through an appropriate secure operational/security mechanism.
- **The failure is monitored and investigated.**
- **The user is told** that the session was terminated but the normal logout audit record couldn't be saved. The HTTP status and body aren't defined here. Today Feature 01 returns `500` while the user stays signed out.
- **The system never reports that the normal audit record was written** when it wasn't.
- **Still OPEN (technical definition and review):** the failure-logging mechanism's reliability, access controls, integrity, retention and monitoring.
- **Superseded:** the proposal of revisions 5–10 (option (a), strict atomicity: the transaction rolls back, **the session stays valid**, and the app returns `500 logout_failed`) is not the agreed behaviour. Revision 10 noted that option (a) would reverse current Feature 01 behaviour; option (b) keeps Feature 01's revoke-first principle.
- **Concurrent logouts:** the second `DELETE` waits for the first. If the first commits, the second gets `unauthenticated`; if it rolls back, the second goes ahead. Exactly one normal audit row on success.

## 8. Audit integrity and privileged access

### 8.1 Denial events (D4 principle **PO AGREED**, 6 Dec 2026; the design below PROPOSED)
**PO AGREED principle (D4):**
- Relevant authorization denials are recorded with the actor, the action, a resource reference, a timestamp, and a standardized denial reason where available.
- Never recorded: raw caller-supplied text, passwords, tokens, secrets or unnecessary sensitive information.
- Denial records are protected by access controls (`ppg_app` has no access to `audit_events`, §8.2; reading follows D15).
- **How they are set (decided 15 Dec 2026, D-079):** no flood-limit numbers are set now. Real denial traffic is measured first; engineering then proposes per-user, per-session and network limits with alert thresholds, for your approval. Retention of denial records follows `OI-011`.
- **Still OPEN:** those limits, thresholds and monitoring until that proposal is approved (T23(b) doesn't count until then), retention under `OI-011`, and other undecided implementation details.

**Proposed design** (consistent with the principle; its details aren't decided by it): `record_denial(action, operation)`. The caller supplies no organization ID, actor or free-form details: the actor and organization come from the database. Null-safe checks; a failed check raises an error and writes nothing.

| Context case | `access.denied` | `permission.denied` for `organization.create` | `permission.denied` for `unit.create` |
|---|---|---|---|
| C0: no context | **Refused** | Allowed if the session is valid and `is_platform_admin_session() IS DISTINCT FROM true` | Refused |
| C1: malformed ID | Allowed; organization and target `NULL`; reason `malformed_id`; no caller text | Refused | Refused |
| C2: UUID, no such organization | Allowed; organization `NULL`; target = UUID; reason `not_found` | Refused | Refused |
| C3: exists, `current_org() IS NULL` | Allowed; organization = ID; reason `not_member` or `platform_admin` | Refused | Refused |
| C4: exists, a member | **Refused** | Refused | Allowed if `current_org_role() IS DISTINCT FROM 'org_admin'` |

- **Allowed operations:** `units.list`, `units.read`, `units.create`.
- **Flood cap:** values are D5.
- **Remaining:** a compromised app can leave denials out. `auth.login.failed` floods are under `OI-021`.
- **Changes from Feature 01:** follow from the D4 principle (PO AGREED). Where a change depends only on details that are still OPEN, it's pending (T23(b)).

### 8.2 Audit integrity (PROPOSED)
- `ppg_app` has no access to `audit_events`. Rows come only from `write_event` and `record_denial`, and from the `on_unit_insert` trigger. *(Revision 14: the trigger was selected on 16 Dec 2026, D7 option T, `DECISION_LOG.md` §2.25; until then D-081 had set it aside.)*
- Actor and role come from the database, in the same transaction as the action.
- Update and delete triggers on the audit table, plus a truncate guard (deterrence only).
- **Remaining:** the owner, the migrator and `postgres` can remove triggers and change rows. **The migrator can insert fabricated events through `ppg_audit_writer`** (§3.6). No tamper evidence (`BR-AUD-04` PROPOSED).
- **Who may read `audit_events` (D15 principle PO AGREED, 6 Dec 2026):**
  - Only authorized roles with legitimate responsibilities.
  - Ordinary PFs, suppliers, accountants and other users don't automatically get broad access to all audit logs.
  - Reading audit events is itself auditable.
  - Least privilege and role-based authorization apply.
  - **Still OPEN:** the exact role-to-permission matrix and any detailed policy not yet approved (`BR-ROLE-05` remains PROPOSED).
  - **This ADR designs no read path for `audit_events`.** Any future read path must write its own audit event.
  - **Limit, recorded for review:** reads by `ppg_backup` (through `pg_read_all_data`), the owner, the migrator or the superuser bypass any application-level read audit. They're captured only where the privileged statement log covers them (§8.3).

### 8.3 Privileged owner access, `TRUNCATE` and change logging (APPROVED DIRECTION 7; details PROPOSED)
- **What `ppg_owner`, and so `ppg_migrator`, can do:**
  - turn off or unforce RLS; drop or replace policies; drop or disable triggers; grant permissions; drop owned tables and schemas
  - **`TRUNCATE` isn't subject to RLS**, so the owner can empty any owned table while forced RLS stays enabled
- **What it can't do:** change roles, memberships, database settings, `pg_hba` or `ALTER SYSTEM`; create schemas or extensions; touch `postgres`-owned objects.
- **Truncate guard (D17, PO AGREED 6 Dec 2026): deterrence and detection, not an absolute security boundary.** Sufficiently privileged owners or migrators can remove it. Permissions, logging, backups, monitoring and drift detection are kept alongside it. **No claim is made that the guards prevent all privileged truncation.**
  - A `BEFORE TRUNCATE … FOR EACH STATEMENT` trigger calling `ppg_privileged.deny_truncate()` on every protected table.
  - **What it does:** stops an *accidental* or casual `TRUNCATE`, including through `TRUNCATE … CASCADE` (to be confirmed), and forces a deliberate, logged extra step.
  - **What it doesn't do:** stop a malicious or compromised owner or migrator. They can **drop or disable the trigger and then truncate.** That removal shows up in `ddl_log` and the drift check, and the `TRUNCATE` itself in the privileged statement log, **after the fact**.
  - It doesn't stop a superuser, and it doesn't cover `DROP TABLE`.
  - **Recovery is from backups (§9).**

**Four mechanisms, kept distinct:**

| Mechanism | What it covers | What it misses | Nature |
|---|---|---|---|
| **RLS** | Row reads and writes through queries; also filters the statistics views (§4.5, expected) | **`TRUNCATE`**; integrity checks; **planner estimates for leakproof operators, table sizes, activity counters (§4.5)**; owners who remove it; bypass roles | Prevention for runtime roles |
| **Truncate guard** | `TRUNCATE` while the guard is present and enabled | Owner or migrator removing it; superuser; `DROP` | **Deterrence and detection** |
| **Schema-change event trigger + `log_ddl`** (§8.3b) | **Expected:** `ALTER TABLE` (RLS, `FORCE`, `DISABLE TRIGGER`), policy commands, triggers, functions, `CREATE`/`DROP` of relations and schemas, object `GRANT`/`REVOKE`, default privileges, `ALTER EXTENSION`, dropped objects (to be confirmed) | `TRUNCATE`; roles and memberships; databases and per-role or per-database settings; `ALTER SYSTEM` and configuration files; event-trigger changes; data changes | Detection (fails closed for covered commands) |
| **Privileged statement logging** | Every statement by `ppg_migrator`, `ppg_backup` and `postgres`, including DML, `TRUNCATE`, role commands and `ALTER SYSTEM`, with parameter values suppressed | A superuser who turns it off; an OS administrator; not tamper-evident | Detection |

**Superuser and OS-administrator limits:** a superuser can turn off triggers, event triggers, logging and checks, and can edit catalogs. An OS administrator can read or replace files, logs and configuration. **Nothing here prevents either.**

### 8.3b `log_ddl()` execution model and ownership (rewritten in revision 6; owner decided in revision 11: design L, D8)

#### Event-specific functions (DOCUMENTED, docs "Event Trigger Functions")
- `pg_event_trigger_ddl_commands()` returns the commands run "when invoked in a function attached to a `ddl_command_end` event trigger. **If called in any other context, an error is raised.**"
- `pg_event_trigger_dropped_objects()` "returns a list of all objects dropped by the command in whose `sql_drop` event it is called. **If called in any other context, an error is raised.**"
- **OBSERVED (18.7), revision 11:** the manual's "an error is raised" is not fully true. `pg_event_trigger_ddl_commands()` called during `sql_drop` raised **no** error; the source only checks that an event trigger is running. `pg_event_trigger_dropped_objects()` called at `ddl_command_end` raised `39P03`, as documented.
- So a function attached to both events **must not call both functions unconditionally.** Revision 5 described one `log_ddl()` for both events and listed both functions, without saying how it chose between them. A function that called both, or the wrong one, would either raise an error and, because it fails closed, **block every command of that kind**, or, for `pg_event_trigger_ddl_commands()` during `sql_drop` (observed on 18.7), run without an error and log the wrong objects. The second case is worse, because nothing visibly fails. Revision 6 makes the choice explicit.

#### Execution model (PROPOSED: option A, one function with an explicit branch)
- **One function, `ppg_privileged.log_ddl() RETURNS event_trigger`,** PL/pgSQL, `SECURITY DEFINER`, `SET search_path = pg_catalog, pg_temp`, every reference named in full, no dynamic SQL, **no exception handler**, `EXECUTE` revoked from `PUBLIC`, no other grants.
- It branches on PL/pgSQL's `TG_EVENT` (the event name; `TG_TAG` is the command tag; DOCUMENTED, PL/pgSQL "Triggers on Events"):

| `TG_EVENT` | Calls | Writes one `ddl_log` row per | If the set is empty |
|---|---|---|---|
| `'ddl_command_end'` | **only** `pg_event_trigger_ddl_commands()` | returned command: `command_tag`, `object_type`, `schema_name`, `object_identity`, `in_extension` | writes **one** row with `TG_TAG` and a "no objects reported" marker, so a firing is never unrecorded |
| `'sql_drop'` | **only** `pg_event_trigger_dropped_objects()` | dropped object: `object_type`, `schema_name`, `object_identity`, `original`, `normal`, `is_temporary`; command tag from `TG_TAG` | same marker row |
| **anything else** | nothing | — | **`RAISE EXCEPTION`** with a fixed message. If the function is ever attached to another event by mistake, that event's commands fail closed instead of going unrecorded |

- **Every row also records:** `event = TG_EVENT`, `logged_at = clock_timestamp()`, `session_user` (the login role, for example `ppg_migrator`), `current_setting('role')` (the role entered with `SET ROLE`, for example `ppg_owner`), and the transaction ID.
  - Inside a definer function, `current_user` is the function owner, so it's **not** used to identify who made the change. Whether `current_setting('role')` keeps the `SET ROLE` value inside a definer function is VALIDATION REQUIRED.
- **Event triggers:** `ppg_ddl_end ON ddl_command_end EXECUTE FUNCTION ppg_privileged.log_ddl()` and `ppg_ddl_drop ON sql_drop EXECUTE FUNCTION ppg_privileged.log_ddl()`. Created and owned by `postgres` (DOCUMENTED: only superusers create them; the creator owns them). Enabled in origin mode. Each database, test databases included, gets its own copy through the template.
- **One `DROP` fires both events (DOCUMENTED; wording corrected in revision 10):** "The `sql_drop` event occurs just before the `ddl_command_end` event trigger for any operation that drops database objects". The firing matrix shows both events for the PPG `DROP` commands (§18 item 16). So `log_ddl` runs twice for one `DROP`: first on `sql_drop`, then on `ddl_command_end`.
  - **What each run writes is VALIDATION REQUIRED:**
    - The `sql_drop` rows depend on what `pg_event_trigger_dropped_objects()` reports, including dependent objects and the `original`/`normal` flags.
    - The `ddl_command_end` rows depend on whether `pg_event_trigger_ddl_commands()` returns anything for a `DROP`, which isn't documented.
  - T25(2) records both. The marker row covers an empty result, so the `ddl_command_end` firing is never unrecorded.

**Option B, documented for the review (not proposed):** two event-trigger functions, `log_ddl_end()` and `log_ddl_drop()`, each attached to one event and calling only its own event function, plus a shared helper `ppg_privileged.ddl_log_write(...)` that does the insert.
- Pro: no branch to get wrong; each function can only ever call the function valid for its event.
- Con: the helper returns an ordinary type, so **unlike an `event_trigger` function it's directly callable** by anyone given `EXECUTE`. It must have `EXECUTE` revoked from `PUBLIC` and be owned by the same role, which then calls it as owner. One mistaken grant would let a role write forged log rows directly.
- **Option A is proposed** because it adds no directly callable function. Its branch is covered by T25(3).

#### Fails closed (VALIDATION REQUIRED by T25(4))
- An error in `log_ddl` on either path, for example a failed insert, is expected to **abort the command and its transaction**, so a covered command can't complete unrecorded. The `CREATE EVENT TRIGGER` documentation shows a trigger that blocks commands by raising an exception, but it has **no general statement** that an error in a `ddl_command_end` or `sql_drop` function aborts the command. So this is tested for each event separately, not assumed.

#### Ownership: two designs compared (new in revision 6)
The function must run with rights the DDL-running roles don't have (they have no permissions on `ddl_log`, by design), so it's a definer function. **The question is which role it runs as.** Revision 5 assumed `postgres`.

| | **Design S: owned by `postgres`** (revision 5) | **Design L: owned by `ppg_ddl_logger`** (NOLOGIN, least privilege) |
|---|---|---|
| Runs as | Superuser | A role with `USAGE` on `ppg_privileged`, column `INSERT` on `ddl_log` and (only if required) sequence `USAGE`. Nothing else: no login, no superuser, bypass, create-role or create-database attribute, no memberships, no `CREATE` anywhere, no `SELECT` on `ddl_log` |
| **Blast radius if the function has a flaw** (for example an unforeseen `search_path` or name-resolution path, a future edit that adds dynamic SQL, or a bug in a called function) | **Superuser code execution**, fired by any role that runs DDL (`ppg_owner`, the function owners, the migrator): read or change anything in the cluster, change roles and `pg_hba`-related settings, and reach the OS through superuser-only features | **Insert rows into `ddl_log`.** At worst forged or flooding log rows. No read access, no other table, no role or setting changes |
| What a DDL-running role could gain by influencing its inputs (object names it creates) | Names are written as data only; with no dynamic SQL, no expected path. But any slip runs as superuser | Same, and any slip is confined to `ddl_log` |
| Who can change the function | Only superusers | The owner (`ppg_ddl_logger`) and superusers. **`ppg_ddl_logger` has no login and no members, so no ordinary role can act as it; a superuser can, by `SET ROLE ppg_ddl_logger`** (see the note below the table). The drift check verifies the no-login, no-members state stays that way |
| Who can change the event triggers | Only superusers | Only superusers (unchanged) |
| Failure mode if a privilege is missing | n/a | The insert fails, so **every covered schema change fails closed** and is visible at once. Safe, but blocks migrations until fixed |
| Extra moving parts | None | One role, its grants, an ownership change; one more item for the drift check and for `pg_dump`/restore (T24) |
| Known unknowns | Definer mode allowed for event-trigger functions | All of design S's, plus the list below |

**Who can become `ppg_ddl_logger` (wording corrected in revision 8).** Revisions 6 and 7 said in places that "nobody" can `SET ROLE` to it. That was wrong for superusers:
- **Ordinary roles:** `SET ROLE` to a role needs membership with the `SET` option. `ppg_ddl_logger` has no members, so no ordinary role (including `ppg_migrator`, `ppg_owner` and `ppg_app`) can select it (DOCUMENTED, `SET ROLE`; VALIDATION REQUIRED by T25(5) in Tier C).
- **Superusers:** "If the session user is a superuser, any role can be selected" (DOCUMENTED, `SET ROLE`). A superuser can therefore act as `ppg_ddl_logger`, including when it is `NOLOGIN` (VALIDATION REQUIRED, §18 item 50).
- **What a superuser has while acting as it:** "After `SET ROLE`, permissions checking for SQL commands is carried out as though the named role were the one that had logged in originally", and "when a superuser chooses to `SET ROLE` to a non-superuser role, they lose their superuser privileges" (both DOCUMENTED, `SET ROLE`, version 16). So a superuser under `SET ROLE ppg_ddl_logger` has only `ppg_ddl_logger`'s privileges until `RESET ROLE`, which it can run at any time. This is not a control on the superuser: it can return to full authority, or change the function without `SET ROLE` at all.
- **Consequence for the design:** design L limits what the **function** can do when it runs. It doesn't limit who can change the function: the owner role (in practice reachable only through a superuser) and superusers can.

**Design L's required privileges, each to be proven by T25(6), none assumed:**
1. `CREATE EVENT TRIGGER` accepts a function owned by a non-superuser, and the event trigger fires it.
2. `SECURITY DEFINER` is permitted for event-trigger functions (same question as design S).
3. Firing doesn't require the **session's** role to hold `EXECUTE` on the function; or, if it does, what the narrowest grant would be.
4. `ppg_ddl_logger` can call `pg_event_trigger_ddl_commands()` and `pg_event_trigger_dropped_objects()` (expected through the default `PUBLIC` `EXECUTE` on built-in functions; not revoked by this design).
5. Column `INSERT` on `ddl_log` is enough: no `SELECT` needed for defaults, no `USAGE` on the identity sequence (or, if it is needed, exactly that grant).
6. `session_user`, `current_setting('role')`, `TG_EVENT` and `TG_TAG` give the expected values inside a definer function owned by a non-superuser.
7. With `ddl_log` owned by `postgres` and RLS not enabled, nothing else blocks the insert.
8. `pg_dump` and restore keep the owner, the grants and the `EXECUTE` revocation (T24).

**Decision (15 Dec 2026, D8, D-071): design L.** Revision 10's recommendation, kept for the record: **design L**, because it reduces the blast radius of a flaw from "superuser" to "insert into one log table" at the cost of one role and a few grants. It's recommended **only if** T25(6) proves items 1–8 on the installed version. If any item fails and can't be met with a narrow grant, **fall back to design S** with its blast radius stated in §15. Either way the event triggers stay superuser-owned, and adding `ppg_ddl_logger` falls within D8's scope; you chose design L on 15 Dec 2026.

**Trial result (OBSERVED, 18.7, reduced copy; revision 11):** items 1–8 above held. T25(1) to (4) and T25(6) passed. The function needed no `SELECT` and no sequence `USAGE`, and the firing role needed no `EXECUTE`. Each of the 14 rights was needed: removing any one made the change fail with a permission error. Three simulated faults (reading user records, writing to another table, creating a role) were refused under design L; under design S all three succeeded. After a dump and restore, the owner, the rights and the event triggers were the same, and logging worked.
#### Limits (unchanged in substance)
- Commands the event triggers don't cover (§8.3 table) aren't recorded here and rely on statement logging.
- A superuser can disable event triggers, turn them off by a setting where the version supports one, use single-user mode ("Event triggers are disabled in single-user mode", DOCUMENTED), or edit `ddl_log`.
- **Nobody but a superuser can change `ddl_log` or the event triggers;** under design S nobody else can change `log_ddl`, and under design L, besides superusers, only `ppg_ddl_logger` can, and **no ordinary role can become `ppg_ddl_logger`** (it has no members); a superuser can, by `SET ROLE` (corrected in revision 8; see "Who can become `ppg_ddl_logger`" above). `ppg_privileged` is owned by `postgres`; `ppg_owner` and `ppg_ddl_logger` have `USAGE` only.

### 8.4 Drift check (fail-closed behaviour **PO AGREED** under D12, 6 Dec 2026; the check's design PROPOSED)
Run as `ppg_app` at startup and periodically, and in the gate. It compares the catalogs with the release manifest.

**On a mismatch (D12, PO AGREED): fail closed.**
- Stop affected operations.
- Don't report the system as healthy.
- Affected operations resume only through the approved resolution process.
- **Scope of "affected operations":** the proposed design refuses all service on any mismatch, as revisions 5–10 did. Whether some mismatch classes affect only some operations is a design detail for review, not decided here.
- **Scope of D12:** it concerns deviation of the approved schema or protected structure from its approved state. **A temporary internet or network outage isn't automatically schema drift.** Offline operation and synchronization are separate product requirements, not part of D12 or this ADR.

**What it compares:**
- **Roles:** attributes, including `VALID UNTIL` and login state for `ppg_migrator` (D9), `CONNECTION LIMIT` for `ppg_app` if one is ever set (none in development, D-088; §6.3), and under design L that `ppg_ddl_logger` is `NOLOGIN` with no attributes, no members and only its §3.4 grants. Alerts on any other role with superuser, bypass or create-role rights.
- **Membership graph:** including the options.
- **Database:** owner, permission list, per-role and per-database settings, **including `default_transaction_isolation` for `ppg_app`**.
- **Schemas:** owners and permission lists.
- **Tables:** permission lists, including no `TRUNCATE` grants; column permissions; RLS.
- **Policies.**
- **Functions:** owner, definer mode, `search_path`, permissions, volatility, body hash. **This includes `log_ddl` (owner per design L or S) and `deny_truncate`.**
- **Triggers:** truncate guards, audit and membership triggers present and enabled.
- **Event triggers:** `ppg_ddl_end` (on `ddl_command_end`) and `ppg_ddl_drop` (on `sql_drop`) present, both pointing at `log_ddl`, owned by `postgres`, enabled; no other event trigger in the database.
- **Extensions; default privileges.**
- **Statistics:** if D18 (c) is adopted, each named column's statistics target is 0; under any option, no extended statistics on tenant tables. (Revision 5's check of the statistics views' permission list is removed with option (b).)
- **Effective settings** readable by `ppg_app`.

**Limits:** catalog readability by `ppg_app` (to be confirmed); `pg_hba` checked only in the superuser tests; changes between checks; a superuser can falsify catalogs.

### 8.5 Privileged control-plane identities and procedures (re-assessed in revision 7; PROPOSED; **D9: M2 for the migrator, D-082; `ppg_backup` and `postgres` OPEN**)
**D9 covers `ppg_migrator`, `ppg_backup` and `postgres`.** Revision 7 re-examines `ppg_migrator`, whose effective authority (§3.6) is the largest outside the superuser. **Revision 12: option M2 is selected for `ppg_migrator` (D-082), subject to testing (T28) and the outside review.** The controls of `ppg_backup` and `postgres` (the rest of D9) stay OPEN, and the other proposals below remain for your decision.

#### 8.5.1 The risk, restated
- **Authority:** through `SET ROLE` to `ppg_owner` and the three function owners, plus `create_user`, the migrator can read and change every PPG row, impersonate any user, fabricate audit rows and replace security code (§3.6). **`ddl_log`, statement logging and the drift check detect this; they don't prevent it.**
- **Ways it could be misused:**
  - **(i)** the credential is stolen. On one PC it sits under the same Windows account as everything else (D-040), so separation is logical only.
  - **(ii)** misuse or a mistake during an authorized window.
  - **(iii)** a migration file that does more than it claims.
  - **(iv)** a superuser acting as the migrator.
- Controls differ in which of (i)–(iv) they reduce.

#### 8.5.2 Temporary login restriction is not privilege reduction
| | **Temporary login restriction** (`NOLOGIN`, or an expired `VALID UNTIL`) | **Privilege reduction** (removing memberships, `SET` options or `EXECUTE` grants) |
|---|---|---|
| What it changes | Whether the role "can be given as the initial session authorization name during client connection" (DOCUMENTED, `CREATE ROLE`). `VALID UNTIL` is "an expiration time for a password only, not for the role per se", and "is not enforced when logging in using a non-password-based authentication method" (DOCUMENTED) | What the role can do once a session runs as it |
| What stays | **All of the authority in §3.6.** The memberships, `SET` options and grants are untouched | Only what is left after the reduction |
| Who can still use the authority | **A superuser**, by `SET ROLE ppg_migrator` ("If the session user is a superuser, any role can be selected", DOCUMENTED; that this covers `NOLOGIN` roles is VALIDATION REQUIRED). Any role later granted membership in `ppg_migrator`. **A migrator session already connected when login is disabled:** the docs don't say it's ended, so the window-close procedure must end it explicitly (VALIDATION REQUIRED, T28) | A superuser can grant the memberships back; nobody else can |
| Depends on | `pg_hba` using a password method (`scram-sha-256`) for the migrator. A later non-password line would make `VALID UNTIL` irrelevant | The superuser running the grants and revokes correctly at each window boundary |
| Reduces | (i) outside windows | (i) outside windows, **and** a mistaken or unauthorized re-enabling of login |
| Doesn't reduce | (ii), (iii), (iv) | (ii), (iii), (iv) |
| Recorded by | Privileged statement log only. Role and membership commands are shared-object commands, which event triggers don't cover (DOCUMENTED for `ddl_command_start`; §18 item 53), so **they never appear in `ddl_log`** | Same |

**Plainly:** login restriction controls **when the password works.** It leaves the authority in place for anyone who can act as the role. Privilege reduction removes the authority between windows; during a window, both approaches leave the same full authority.

#### 8.5.3 Options for `ppg_migrator` (revision 12: **M2 selected**, D-082, subject to testing and the outside review)
| | **M1: retain, login restricted** (the revision 5–6 proposal) | **M2: retain, privileges also removed between windows** | **M3: split into narrower credentials** | **M4: no migrator; superuser with `SET ROLE`** |
|---|---|---|---|---|
| Shape | One identity; `NOLOGIN` or an expired `VALID UNTIL` between windows; memberships permanent | One identity; between windows `NOLOGIN` **and** no memberships or `create_user` grant; the superuser grants them at window start and revokes them at window end | e.g. a **schema credential** (member of `ppg_owner` only) and a **security-function credential** (member of the three function owners, plus `create_user`), each login-restricted, separate custody, separate windows | Migrations run as `postgres`, switching with `SET ROLE` |
| Authority of a stolen credential **outside** a window | None by login; full through superuser `SET ROLE` | **None** | None by login | n/a, but the credential involved is the superuser's |
| Authority **during** a window | Full (§3.6) | Full | **Either credential alone is still near-total.** `ppg_owner` alone can remove FORCE and RLS, add itself a policy, read and change every row including `users` and `sessions`, and so insert a session and impersonate any user. It can also drop functions in its schemas and create replacements (VALIDATION REQUIRED, §18 item 56). The security-function credential can read password hashes and insert sessions through `ppg_security` | Unlimited (superuser) |
| What it gains | Simple; one credential | A leaked password or a mistakenly re-enabled login gives nothing between windows | A mistake or a single migration file affects less; each window needs less; stealing one credential doesn't give the other's code-change rights | No standing credential besides the superuser |
| What it costs | Authority always present behind the login switch | More superuser steps per window, which can go wrong (a missed revoke leaves authority). The drift check's manifest needs a "between windows" state, and **the app would refuse service while memberships are granted**, so windows become downtime | Two credentials to keep, rotate and review. **It doesn't reduce the combined authority, and doesn't stop either half from impersonating users** | Uses the most powerful credential more often, against the break-glass rule (`SECURITY_GOVERNANCE.md` §2). The largest blast radius |
| Assessment (written before D-082, which selected M2) | Baseline | Strongest reduction between windows, at the cost of process and downtime | Mostly reduces mistakes and narrows each window. Not a privilege boundary for the data | Not recommended for routine use |

M2 and M3 can be combined. Under every option, **a superuser can do everything**, and during a window the acting credential can impersonate users.

#### 8.5.4 Proposed controls (carried from revision 5–6, adjusted; each for your decision)
1. **Credential custody and separation.** Migrator, backup and superuser credentials kept in separate stores, never in the application's configuration, never readable by the application process. Development (one PC): **logical separation only.** Pilot: off the app host.
2. **No normal application-runtime access.** The app never connects as `ppg_migrator`, `ppg_backup` or `postgres`; its startup check refuses to run under any role but `ppg_app`.
3. **Time-limited, explicitly authorized windows.**
   - **Open:** enable login (and, under M2, grant the memberships) for a window linked to your approval of the specific migration.
   - **Run:** only migration files whose hashes are on the approved list (PROPOSED; procedural, and a compromised operator could bypass it).
   - **Close:** set `NOLOGIN`, **end any remaining migrator sessions and confirm none are left**, (M2) revoke the memberships, and **rotate the password** (set with `\password`, logging off).
4. **Independent logging and review.** Every migrator session is captured by the privileged statement log (role and membership changes **only** there) and by `ddl_log` for schema changes. After each window, someone other than the operator reviews both (in this project, you or Codex). Shipping logs off the host is a pilot item.
5. **Break-glass.** Superuser use needs a written reason, approver, time window, logging and a review afterwards (`SECURITY_GOVERNANCE.md` §2).
6. **Accepting the remaining authority.** M2 is selected for the migrator (D-082). What it leaves is recorded here for acceptance in writing: full authority during change windows, and the memberships restored at each window. (For the record, the other options left: under M1, authority behind the login switch between windows; under M3, near-total authority per credential.) The controls of `ppg_backup` and `postgres` stay OPEN.

**Not addressed by any option:** the superuser, the OS administrator, and the single-PC custody limit (§13).

#### 8.5.5 The schema-owner boundary (review check, new in revision 8; records the risk; accepted for development as detection only, D-093)
`ppg_owner` owns seven schemas (`ppg_identity`, `ppg`, `ppg_audit`, `ppg_auth`, `ppg_api`, `ppg_admin`, `ppg_meta`) and the tables in them (§3.2b, §3.4). It is reachable through the migrator's `SET ROLE` (§3.3), through M3's schema credential (§8.5.3), and by any superuser. This is what that credential can do, by the documentation. **None of it is verified live; the final role and credential design stays with D8 and D9.**

| Capability of `ppg_owner` | Basis | Status | Test |
|---|---|---|---|
| **Drop a schema it owns, with everything in it**, including functions owned by `ppg_security`, `ppg_provisioner` and `ppg_audit_writer` (e.g. `ppg_auth`, `ppg_api`), and the policies that depend on them | "A schema can only be dropped by its owner or a superuser … the owner can drop the schema (and thereby all contained objects) even if they do not own some of the objects within the schema" (DOCUMENTED, `DROP SCHEMA`) | Expected possible | T21(i) |
| **Recreate a dropped schema** | `CREATE SCHEMA` needs `CREATE` on the database (DOCUMENTED); §3.2a revokes it from PPG roles | Expected refused, so a drop is **destruction** (recovery from backup or by re-running migrations), not a takeover of the schema name | T21(i) |
| **Drop a single function owned by another role** in its schema | `DROP FUNCTION` says the user "must be the owner of the function" (DOCUMENTED). Owning the schema doesn't make `ppg_owner` the function's owner, and it isn't a member of the function-owner roles (§3.3). **The documentation gives the schema owner no right to drop an individual function it doesn't own**; whether the server allows it anyway is unverified (§18 item 56, corrected in revision 10). Destroying the function through the schema-level `CASCADE` above is documented, but that removes the schema too | **Expected refused by the documentation; unverified on the server. For risk purposes, treated as possible until T21(j2) runs** (F4; §18 item 56) | T21(j2) |
| **Put its own function in place of a dropped one** (same schema-qualified name, owned by `ppg_owner`) and re-grant `EXECUTE` (clarified in revision 9) | Owner of the schema holds `CREATE` on it (§3.2b); the new function's owner can grant on it. **Only possible in a schema that survives**, so only through the single-function drop in the row above (item 56). After a schema-level drop the schema can't be recreated, so no same-named replacement is possible that way. T21(j) targets `ppg_api.current_user_profile`; `ppg_app` reaches it through its existing `USAGE` on `ppg_api` plus the grant made by `ppg_owner` | **Depends on item 56.** For risk purposes it is treated as **possible** until T21(j2) provides execution evidence (F4). If the single drop is shown to be refused, no same-named replacement is possible under the current design. If allowed, expected possible. Limits: as a definer it runs as `ppg_owner` (subject to FORCE, so it sees no rows unless `ppg_owner` also changes policies), and it has no `USAGE` on `ppg_ext`, so it can't call `ppg_ext` functions (§3.2b; `crypt` itself is withdrawn under D2) | T21(j) |
| **Rename a schema** (to redirect name resolution inside pinned `search_path` bodies) | "To rename a schema you must also have the `CREATE` privilege for the database" (DOCUMENTED, `ALTER SCHEMA`); revoked by §3.2a | Expected refused | T21(k) |
| **Alter RLS protections:** `NO FORCE`, `DISABLE ROW LEVEL SECURITY`, `CREATE`/`ALTER`/`DROP POLICY`, disable truncate guards | "You must own the table to use `ALTER TABLE`"; "You must be the owner of a table to create or change policies for it" (DOCUMENTED) | Expected possible (already in §8.5.3, T21(c)–(d)) | T21(c), (d), T25(1) |
| **Read or change identity data through a policy change:** give itself a policy (or remove FORCE) on `ppg_identity.users`, `sessions` and `memberships`, then read password hashes, insert a session (impersonate any user) or add a membership | Table ownership, as above | Expected possible. This is why M3's schema credential is "near-total" alone (§8.5.3) | T21(l) |
| **Change grants on its tables** (e.g. revoke `SELECT` from a function owner, causing denial of service) | Owners grant and revoke on their objects | Expected possible | T21(d) |
| **Touch `ppg_privileged` (`ddl_log`, `log_ddl`, `deny_truncate`), `ppg_ext` (`pgcrypto`), event triggers, roles or the database** | Owned by `postgres`; `ppg_owner` has `USAGE` on `ppg_privileged` only (§3.2b); event triggers and role and database commands need superuser or attributes it lacks | Expected refused | T25(5) pattern, T21(h) |

**What this means (decided for development, D-093):** this reach is **accepted for development as detection only.** The outside reviewer is asked about it before the pilot, and the pilot's handling of this risk is still to be decided.
- **Detection, not prevention.** Every row marked "expected possible" is a schema change that `ddl_log` records on `ddl_command_end` or `sql_drop` (fails closed if logging fails, T25(4)) and that the drift check flags (owners, body hashes, policies, grants). Neither stops it.
- **Destruction differs from takeover.** `ppg_owner` can destroy the security-function schemas but can't recreate a schema or rename one. It can replace a function with its own at the same qualified name **only if** it can drop that single function while the schema survives (§18 item 56, unverified). **For risk purposes this is treated as possible until T21(j2) provides execution evidence** (F4). If so, the drift check sees an owner, body and permission change. Detection, not prevention. (Clarified in revision 9.)
- **Splitting the migrator (M3) doesn't change this.** The schema credential's reach comes from **owning** the tables and schemas, not from the migrator. Reducing it would mean a different ownership layout, for example a separate owner for `ppg_identity` or for the function schemas. **That is a role-design question for D8/D9. Revision 8 didn't propose or adopt it; D-093 accepts the reach for development, and the outside reviewer considers it before the pilot (§17).**

## 9. Backup (PROPOSED; no development backups, because data is synthetic; D10: option (c) for sessions, D-083; tooling and key custody OPEN)
- **`ppg_backup` is a highly privileged data reader.** Through `pg_read_all_data` and the bypass attribute it reads every tenant, password hashes, session hashes, the audit trail and `ddl_log`; RLS gives no protection. It has no `TRUNCATE` or write permissions.

### 9.1 Reading sessions versus backing them up (clarified in revision 6)
Revision 5 said both "`ppg_backup` reads … session hashes" and "session data excluded". **Both were true, and they're different controls:**
- **What the role can read** is a privilege boundary, enforced by the database.
- **What the backup file contains** is decided by the `pg_dump` command line, which is a procedural control, enforced only by whoever or whatever runs the dump.

With `pg_read_all_data`, the role **can** read `ppg_identity.sessions`; excluding session data from the dump keeps it out of the **backup files**, not out of reach of the **credential**. A stolen `ppg_backup` credential exposes session hashes regardless.

**How much that matters:** a session hash is SHA-256 of a 32-byte random token. It can't be reversed, and it can't be presented as a token (the database hashes what it's given). So session hashes are **low-value** next to what the same credential already reads: password hashes (offline cracking) and all tenant data. That's an assessment for D10, not a decision.

**D10 options for sessions (revision 12: option (c) chosen, D-083; options (a) and (b) are rejected and kept for the record):**

| Option | Role privileges | Dump | Can the credential read sessions? | What a restore contains | Open questions |
|---|---|---|---|---|---|
| **(a)** | `pg_read_all_data` (as revision 5) | `--exclude-table-data=ppg_identity.sessions`: table definition kept, rows left out | **Yes** | Empty `sessions` table: every user logged out (wanted) | None beyond T24 |
| **(b)** | `pg_read_all_data` | `--exclude-table=ppg_identity.sessions`: table left out entirely | **Yes** | No `sessions` table; restore must recreate it from migrations | Restore isn't self-contained |
| **(c)** | **No `pg_read_all_data`.** Explicit `SELECT` on every table and sequence except `sessions`, plus the bypass attribute; schema `USAGE` as needed | Excludes `sessions` (data or whole table) | **No** | As (a) or (b) | **`pg_dump` takes `ACCESS SHARE` locks, which need `SELECT`** ("If a user has `SELECT` privileges on the table, `ACCESS SHARE MODE` is permitted", DOCUMENTED, `LOCK`). Whether `pg_dump` locks a table whose data is excluded is VALIDATION REQUIRED; if it does, (c) only works with whole-table exclusion. Every new table needs a grant, or the dump fails or misses it, so the drift check must cover it |

- **Not addressed by any option:** password hashes and tenant data. The credential must read those to produce a usable backup.
- `ppg_backup`'s `pg_hba` line, custody (D9) and logging are unchanged.

### 9.2 Controls for pilot and later (PROPOSED)
- custody under D9; logged
- encrypted as the dump is created, with separate key custody (D10)
- session data under D10 option (c) (D-083): `ppg_backup` has no access to `sessions`, and the dump leaves session data out; roles dumped without passwords
- storage access logged
- restore tests in an isolated instance, then T1–T4, T22 and T27
- `OI-011` and `OI-022`
- Backups are also how data is recovered after an owner-level `TRUNCATE` or `DROP`.

## 10. Pooling and transaction lifecycle (PROPOSED)
- **One path:** only the `withTenant` and `withAnonymous` helpers touch the database.
- **Every transaction:** `BEGIN ISOLATION LEVEL READ COMMITTED`.
- **Settings:** transaction-scoped only; session-level `SET` is forbidden.
- **On release:** `RESET ALL` (to be confirmed with the driver); destroy connections in an error or uncertain state.
- **`ppg_app` role settings:** `default_transaction_isolation = 'read committed'`, `statement_timeout`, `idle_in_transaction_session_timeout` (and `transaction_timeout` on 17 or later). **These are defaults for a well-behaved application, not limits: a session can override each of them** (§5.1). A connection limit that `ppg_app` can't change is `CONNECTION LIMIT`, which is enforced only approximately and isn't a rate limit (§6.3, corrected in revision 10; not used in development, D-088).
- **Pooling:** the driver's own pool, about 5 connections; later, an external pooler only in transaction mode.
- **Jobs:** never use a role that bypasses RLS.

## 11. Secrets and logging (APPROVED DIRECTION 10; settings PROPOSED; VALIDATION REQUIRED by T18)
- **Bind parameters only** for tokens and every other credential-related value. Under D2 (6 Dec 2026), passwords aren't sent to the database at all; `K` belonged to the withdrawn option P3.
- **Server settings:**
  - `log_statement = 'ddl'`, plus `all` for privileged roles
  - `log_parameter_max_length = 0`, `log_parameter_max_length_on_error = 0`
  - `log_error_verbosity = terse`
  - connection and disconnection logging on
  - no `auto_explain`
  - English server messages
- **Functions** never put inputs into errors.
- **Role passwords:** SCRAM, set with `\password` and logging off.
- **Transport:** tokens (and any stored hashes the login redesign sends to the application) cross the database connection in clear text inside it (§6.3 item 5). Passwords no longer reach the database server (D2). Development: loopback only. Pilot and later: TLS required with server-certificate verification, and `hostssl` rules (PROPOSED; pilot design).
- **Logging settings keep secrets out of logs; they don't protect against a superuser or OS administrator** (§6.3, §8.3).
- **Application** never logs `Authorization` headers, tokens, login bodies or passwords. Connection settings stay outside the repository.

## 12. Feature 01 migration plan (PROPOSED; each step needs approval)
> **Sequence note (12 Dec 2026).** Step 0 asks for every open decision before installation, but D18 needs T19 and the D8 owner choice needs T25(6), and both tests need an installed database (§17 blockers 2, 6 and 7). Read step 0 as the entry condition for the **Feature 01 migration**, not for the small local trial.
> - The trial comes first. The Product Owner approved it in principle on 12 Dec 2026 (`DECISION_LOG.md` §2.9): synthetic data only, with a separate installation approval after the version, method and tests are presented.
> - The trial does not touch Feature 01 code and does not approve this ADR.
> - The full order is in `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md` §4.

0. **Approvals:**
   - the ADR (formal approval; PO AGREED decisions don't approve it). The independent review of §6–§8 comes after implementation (option (b), §16)
   - the parts of D1–D18 still OPEN (§19)
   - driver and supply-chain review
   - installation
   - branch strategy
1. **Install** PostgreSQL (18 or later, D11 part 1; a new installation needs separate approval). Superuser setup:
   - database owned by `postgres` with the §3.2a permissions
   - `pg_hba` per §3.2c
   - schemas, and `pgcrypto` only if still needed after the login redesign (§3.2b note)
   - roles and memberships, with `ppg_migrator` `NOLOGIN` by default
   - `ppg_privileged` with `ddl_log`, `log_ddl` and `deny_truncate`; the event triggers; **`ppg_ddl_logger` and the ownership change** (design L, decided 15 Dec 2026, D8; §8.3b)
   - logging settings
   - `ppg_app` role settings (no `CONNECTION LIMIT` in development, D-088, §6.3)
   - TLS only when moving beyond loopback (pilot)
2. **Migrations** as `ppg_migrator` in an authorized window (§7.3, §8.5).
3. **Schema:**
   - UUID keys, timestamps with time zone, booleans
   - Feature 01's `CHECK` constraints
   - per-organization uniqueness, except FCP codes, which are unique across PPG and never reused (D-065; §4.4); `(organization_id, id)` keys
   - D1 (PO AGREED): organization display names globally unique, case-insensitive, after trimming leading and trailing spaces and collapsing repeated internal spaces; `organization_id` (UUID, immutable) is the identity. **a disabled or deleted Organization's name may not be reused by another Organization (D-077)**, so the uniqueness rule also counts disabled and deleted organizations
   - the registry
   - truncate guards
   - statistics per D18
4. **Security objects:** per §3–§8.
5. **Application:**
   - asynchronous access; explicit `READ COMMITTED`
   - context per transaction
   - the allow-list (strict, D-080; its entries are OPEN, §19)
   - narrowed normalization (§4.4)
   - the drift check
   - the role check at startup
   - password hashing and verification in the application (D2, PO AGREED), with the algorithm and settings the independent review selects (Argon2id is the candidate, D-096), and until then the provisional scrypt scheme (§6.2; option (b), §16); the login redesign (§6.2, OPEN)
   - **HTTP behaviour unchanged**, except as D3 option (b) and the D4 principle (both PO AGREED, 6 Dec 2026) require, and except where their still-OPEN details are later decided (T23(b))
6. **Tests:** the 108 existing tests ported, plus T1–T28 (including T19b; T24 runs in the Restore tier and is a pilot requirement, §16), by tier (§14.1). (Revision 7 said T1–T27 here although it added T28; corrected in revision 8.) **Revision 14:** also T29–T36, because the FCP boundary exists before the Feature 01 merge (W6-6, D-098). And "108" is out of date: on 16 Dec 2026 `app/test` holds about 215 tests in 26 files (counted by reading the files, not by running them). Every existing Feature 01 test is ported.
7. **Seed (D16, PO AGREED):** synthetic data through a controlled reseed of base/reference data. The broad `--reset-passwords` command is removed. **A reseed never resets or deletes an existing user's password.** Resetting one user's password, and creating accounts beyond the reseed, use separate controlled and auditable processes designed in the accounts and roles feature (D-085); those designs are OPEN. How the reseed stores application-computed hashes depends on the login redesign (§6.2).
8. **Remove** `node:sqlite`.
9. **`node --run check`** runs Tier R, then Tier P (provision one test database), then Tier L, then the **run evidence export and its verification** (§14.1), then Tier P (teardown, only if the export verified). A separate `check:cluster` command creates the disposable instance, provisions its databases through the **Tier C provisioning path** (its own interlock profile, revision 8), runs Tier C, then the **run evidence export and its verification**, then stops the instance. Its run directory is deleted only under the §14.1 deletion safeguards, once automatic deletion has been enabled; otherwise it's listed for the operator (F9, F2). **Both must pass for §16.** Tier P (development instance) and the Tier C path (disposable instance only) are the only code allowed to create or drop a database (§14.1).
10. **README update.**
11. **Codex review** of everything after `2b0cf23`.
12. **Your separate Feature 01 merge decision.**

### 12a. Feature 01 schema alignment (new in revision 14; PROPOSED; VALIDATION REQUIRED)
Revision 14 compared this ADR with Feature 01's schema as it stands in `app/src/db.ts`, `app/src/store.ts`, `app/src/app.ts` and `app/src/code-formats.ts` (read on 16 Dec 2026; nothing was run).

**What already matches:** `users`, `sessions` and `memberships` have the columns of §3.4. `audit_events` has `id`, `occurred_at`, `actor_user_id`, `actor_role`, `organization_id`, `action`, `target_type`, `target_id` and `details`; revision 13 adds `unit_id`. `units` has the six columns of §3.4 and §4.6.9 item 1a, and Feature 01's triggers already enforce item 1a: code required, code and Organization fixed, never deleted.

**What this ADR didn't have, and what revision 14 proposes:**

| # | Feature 01 today | Decision | In this ADR up to revision 13 | Proposal (revision 14) |
|---|---|---|---|---|
| 1 | `organizations.name_key`: the comparison form of the name, unique | D-052, D-077 | The rule is in §12 step 3; §3.4 didn't list the column | A unique key on the normalized, case-folded name. It is either a stored `name_key` column that `create_organization` fills, as in Feature 01, or a unique index on an expression; the choice is made at step 3. Either way the rule is in the database |
| 2 | `organizations.country` and `fcp_code_format`. A new Organization needs a country. An Organization from an earlier build may have neither; each value is filled once and then never changes. A format needs a country. The country must be on the approved list. An Organization with a country is never deleted | D-068, D-070 | Not mentioned | Both columns in §3.4. `create_organization` takes them. The approved-country rule stays in the database: a reference table of approved countries, or a constraint rebuilt from the approved list (chosen at step 3). A trigger `organizations_fixed` (owner `ppg_security`, §3.5) refuses a change to a value already set, and a format without a country. No role is granted `DELETE` on `organizations` |
| 3 | A platform administrator fills a missing country and format once, with a reason, after typing the Organization's name to confirm. One audit event, `organization.country_and_format_set`, records the old and new values, the reason, and **only the number** of the Organization's FCP codes that don't fit the new format, because a platform administrator may not see FCP records (D-051) | D-068, D-051 | No path: no role had `UPDATE` on `organizations` | A definer function `set_organization_country_and_format(organization_id, country, code_format, reason)` (§3.5, §7.2), for a platform-administrator session only. It fills only a value that is still empty, using a conditional update, as Feature 01 does. It counts the codes outside the format inside the function and writes the audit event in the same transaction. It returns no FCP code. **Approved 16 Dec 2026 (C1, option (a), after Codex finding R14-01): keep the count.** The A-2 policy `units_prov_read` shows `ppg_provisioner` only rows of `current_org()`, which is `NULL` in a platform-administrator session. So one narrow policy is added, `units_prov_admin_count` (§4.2): `ppg_provisioner` may read `units` only in a platform-administrator session, with a column grant on `code` (§3.4). The update goes through `org_prov_set_country` (§4.2). This adds to the §3.4 and §4.2 `units` rows approved under A-2; the rest of A-2 is unchanged. **What it means:** every `ppg_provisioner` function that runs in a platform-administrator session can read FCP codes: `create_organization`, `list_organizations_for_admin` and this function. None of them returns or records an FCP code or row; this function records only the count. T13 checks that. Option (b), dropping the count, was not chosen |
| 4 | FCP codes and FCP names are compared without letter case: the code across PPG, the name within the Organization (`COLLATE NOCASE`) | D-065 | Uniqueness stated; letter case not stated | Unique indexes on `lower(code)` and on `(organization_id, lower(name))`, or an equivalent case-insensitive collation; chosen at step 3. This states how the uniqueness approved under A-2 is compared; it doesn't change it |

**Where the code format comes from:** Feature 01 keeps the approved formats in the application (`code-formats.ts`; Rwanda: `RW` and four digits). Whether the database gets its own copy (a table of formats) or the function receives the pattern from the application is chosen at step 3. A copy in the database must match the application's list, and the drift check (§8.4) would compare them.

**Feature 01's audit actions in this design (revision 14, C4, after Codex finding R14-04).** Feature 01 writes ten actions (`app/src/app.ts`, `app/src/store.ts`):

| Feature 01 action | Written by, in this ADR | Checked by | State |
|---|---|---|---|
| `auth.login.succeeded`, `auth.login.failed` | `login` (§3.5, §7.2) | T17, T26 | **OPEN:** `login` is superseded by D2, and the login redesign is open (§6.2) |
| `auth.logout` | `logout`, through `write_event` (§7.5) | T14, T16 | D3 option (b) decided; the failure record's mechanism OPEN (D-078) |
| `access.denied`, `permission.denied` | `record_denial` (§8.1) | T15, T23 | Principle decided (D4); limits and retention OPEN (D-079) |
| `organization.created`, `membership.granted` (the first `org_admin`) | `create_organization`, through `write_event` (§7.2) | T13 | PROPOSED |
| `organization.country_and_format_set` | `set_organization_country_and_format` (item 3 above) | T13 | PROPOSED |
| `unit.name_corrected` | `correct_unit_name` (§4.6.9 item 1a) | T33 | Approved with the FCP design (A-2) |
| `unit.created` | **The `on_unit_insert` trigger** (§3.5, §7.2): after each new row in `units`, in the same transaction. `ppg_app` keeps its direct insert (§4.1). The actor comes from `session_user_id()` and the Organization from the new row; the details are the FCP's name and code, as in Feature 01. With no logged-in user (a privileged insert) the trigger refuses the insert with a generic error, so no FCP and no event remain; it never invents an actor (C5). A one-time data load (a restore, or moving Feature 01's existing FCPs) is expected to load its rows before the trigger is created, so the trigger neither fires nor refuses. **Not yet verified:** T24 and the Feature 01 move plan (not yet written) must confirm it (D7-03). A failed audit write undoes the new FCP. After the move the application no longer writes this event itself, and Feature 01's test for it moves to the trigger (§12 step 6) | T2, T16, T22 | **Decided 16 Dec 2026: D7, option T** (`DECISION_LOG.md` §2.25; comparison `../PPG_OI-017_D7_UNIT_CREATED_AUDIT_OPTIONS_2026-12-16.md`). Design PROPOSED, VALIDATION REQUIRED. *(Until revision 14's D7 decision this row said "No path designed yet", after Codex finding R14-04)* |

Feature 01 has no other audit action. `addMembership` in `store.ts` also writes `membership.granted`, but no route uses it; this ADR has no path for it either.

**Tests:** T2 and T13 are extended (§14.2); T4 checks the two new policies through the policy manifest (§4.2). The behaviour is also covered by Feature 01's own tests, ported at step 6 (for example `organization-country.test.ts` and `country-approval.test.ts`).

## 13. Hardware and native Windows (PROPOSED; installation needs separate approval)

**Revision 12:** the driver is node-postgres (`pg`), its exact version pinned with its checksum, assessed and reviewed before use (D-075). The move is built on one new branch from `feature/01-organization-fcp-management`, created only at gate G (D-076). Neither is added or created yet.
- **Workstation:** i5-8365U, 8 GB RAM (0.77 GB free at one snapshot, `OI-026`), native Windows (`OI-041`).
- **Installation (D11 part 1, 15 Dec 2026):** EDB's Windows zip binaries, checked by size and SHA-256; no Docker; PostgreSQL 18 or later; started by hand for development, not as a Windows service. The local trial ran this way on 15 Dec 2026, with Windows sign-in and local access only; the lowest free memory reading was 2.26 GB. A new installation needs separate approval.
- **Settings:** localhost only; `shared_buffers` 128 MB; about 20 connections; `work_mem` 4 MB.
- **The Tier C disposable instance** is a second, short-lived server process with a small configuration, run only on demand and then stopped. Its run directory is deleted only under the §14.1 deletion safeguards, once automatic deletion has been validated and you have enabled it. Until then it's left for the operator (F2). **Memory use for both instances to be measured.** Revision 7 moves more tests into Tier C (every test that needs `ppg_migrator` or `ppg_backup` to log in, §14.1), so its run time and memory matter more.
- **Password work factor:** hashing runs in the application process (D2), so its CPU and memory cost falls on this machine during development. Any value measured here is provisional; the pilot host is benchmarked separately (§6.3 item 3). The i5-8365U is a low-power laptop CPU with 8 GB, so concurrent hashing load, and memory if a memory-hard algorithm is chosen, are also measured here (T26).
- **One-PC limit:** every credential and data directory sits under one Windows account.

## 14. Independent database security tests (APPROVED DIRECTION 11; suite PROPOSED)

### 14.1 Test tiers and isolation (rewritten in revision 7)
**What revision 6 got wrong:** Tier L "created [the throwaway database] from the migrated template and dropped [it] afterwards". `CREATE DATABASE` and `DROP DATABASE` change the **cluster** (the shared `pg_database` catalog) even though the tests then work inside one database. Revision 7 separates the database's **lifecycle** (new Tier P) from the **tests** that run inside it (Tier L).

**Facts that shape the design (DOCUMENTED):**
- A template copy doesn't carry "database-level configuration parameters (set via `ALTER DATABASE`) and database-level permissions (set via `GRANT`)". The new database gets default permissions (so `PUBLIC` can connect and create temporary tables) until they are set again.
- `CREATE DATABASE` "will fail if any other connection exists" to the template when it starts.
- `DROP DATABASE` "can only be executed by the database owner", and fails if anyone else is connected unless `FORCE` is used.
- Creating a database needs superuser or `CREATEDB`.

| Tier | Where | What it may change | Safety interlocks |
|---|---|---|---|
| **R: read-only** | The development instance (its `ppg` database), and Tier C | Nothing: catalog reads and connection attempts only | Read-only queries; connection probes don't change state |
| **P: test-database provisioning** (new) | The development instance | **Only:** (1) `CREATE DATABASE ppg_test_<16 hex> TEMPLATE ppg_test_template OWNER postgres`; (2) re-applying §3.2a to it (revoke `PUBLIC`'s `CONNECT`, `CREATE`, `TEMPORARY`; grant `CONNECT` exactly as §3.2a does for `ppg`); (3) one per-database marker `ALTER DATABASE … SET ppg.test_run = '<run id>'`; (4) at teardown, `DROP DATABASE` of that same database. **Rebuilding `ppg_test_template`** (migrations applied by the superuser with `SET ROLE` to the owning roles; connections to the template then disallowed) is a separate, explicitly invoked Tier P command, never part of a normal run | **Separate module and separate commands** (`test:provision`, `test:teardown`, `test:rebuild-template`). Together with the Tier C provisioning path (below the table), the only code allowed to issue `CREATE`/`DROP`/`ALTER DATABASE`; a static check of all other test code enforces that (revision 8: Tier C's path is the one other allowed location, with its own interlocks). Connects as the superuser to the maintenance database `postgres`. **Refuses unless:** the instance carries the development marker `ppg.instance_purpose = 'development'` in its configuration (never set on pilot or production instances); the port is the development port; the target name matches `^ppg_test_[0-9a-f]{16}$` and isn't `ppg`, `postgres`, `template0`, `template1` or `ppg_test_template`. **Teardown drops a database only if** its name matches, its OID equals the one recorded at creation, its marker equals this run's ID, **and the run evidence export for that database has completed and verified** (revision 10; "Run evidence preservation" below). **Never `DROP … WITH (FORCE)`**: if sessions remain, teardown fails and reports. Leftover test databases from failed runs are **listed for the operator, never removed automatically.** Afterwards T3a's database-level checks run on the new database; Tier L doesn't start unless they pass |
| **L: database-local** | **Only inside the database Tier P provisioned for this run** | Only objects inside that database: tables, data, policies, functions, triggers, event triggers, statistics objects, and schema, table and function permissions | The harness refuses unless `current_database()` matches the pattern, **isn't `ppg`**, and its `ppg.test_run` marker equals the run ID handed over by Tier P. **No `CREATE`/`DROP`/`ALTER DATABASE`, role, membership, per-role setting, `ALTER SYSTEM`, `pg_hba`, reload or other-database change.** Static check of the test code |
| **C: cluster-wide** | A **fully disposable PostgreSQL instance**: its own data directory created with `initdb` under the scratch area, its own port, its own `pg_hba` per §3.2c, **its own `ppg` database built by the same installation and migration steps, plus one `ppg_test_<hex>` (needed by T3b), both created by the Tier C provisioning path below (not by Tier P, whose interlocks refuse this instance; corrected in revision 8)**, started for the run, then stopped. **Its run directory is deleted only under the §14.1 deletion safeguards, once automatic deletion has been validated (§18 item 63) and enabled with your approval (blocker 7a). Until then it's left and listed for the operator** (F2) | Roles, role attributes, memberships, `ALTER ROLE … SET`, `ALTER DATABASE … SET`, `ALTER SYSTEM`, `pg_hba` edits, reloads, creating extra roles, **enabling `ppg_migrator` login**, **and every test that needs `ppg_migrator` or `ppg_backup` to log in** | Unchanged: the harness refuses unless the server's `data_directory` is under the designated scratch path, a marker `ppg.disposable_instance = 'on'` exists only in that instance's configuration, and the port isn't the development port. **Never run against the development, pilot or production instance** |
| **Restore** | A separate isolated instance (T24) | Restore only | Same interlocks as Tier C |

**Provisioning paths: Tier P and Tier C (new in revision 8; approved 15 Dec 2026 with blocker 7a, D-089; Tier P is the test database per run, D-091).**
Revision 7 said Tier C's test database was "created the Tier P way", but Tier P refuses any instance without the development marker and the development port, and the Tier C instance has neither. Tier C could only have worked by weakening Tier P. Revision 8 keeps Tier P unchanged and defines a **separate Tier C path**. Both paths may share one internal library of database-lifecycle steps; each **entry command fixes its own interlock profile in code**. No configuration file, environment variable or command-line argument can select or relax a profile.

| | **Tier P profile (development instance)** | **Tier C profile (disposable instance)** |
|---|---|---|
| Entry commands | `test:provision`, `test:teardown`, `test:rebuild-template` | Only inside `check:cluster` (and the Restore tier, T24), after the harness has run `initdb` and started the instance itself |
| Instance must have | `ppg.instance_purpose = 'development'`; the development port | `ppg.disposable_instance = 'on'`; `data_directory` under the designated scratch path **and equal to the path this run passed to `initdb`**; a port that isn't the development port; `pg_postmaster_start_time()` after the time this run started the server (VALIDATION REQUIRED that this is readable as recorded) |
| Instance must **not** have | `ppg.disposable_instance` set | `ppg.instance_purpose` set (any value) |
| Databases it may create | `ppg_test_<16 hex>` from `ppg_test_template` | `ppg` (built by the installation and migration steps, §12 step 1–2) and one `ppg_test_<16 hex>` (T3b only needs it to exist with the §3.2a grants; whether it's copied from a template is an implementation detail for review) |
| Databases it may drop | Only the one it created this run (name, OID and `ppg.test_run` marker match); never `FORCE` | **None individually.** Leftovers vanish when the whole instance is stopped and its run directory deleted, **only if every check in "Tier C data-directory deletion safeguards" below passes** (revision 9), **only after the run evidence export succeeds, and only once automatic deletion has been enabled** (revision 10; disabled by default) |
| Database-level permissions | Re-applies §3.2a; T3a checks before Tier L starts | Applies §3.2a to both databases; T3a's database-level checks run before the Tier C tests |
| Leftovers after a failure | Listed for the operator, never removed automatically | The run directory is listed for the operator if any deletion check fails or deletion fails part-way; never removed outside the Tier C scratch root; never retried with weaker checks |

- **Mutual exclusion:** an instance carrying both markers, or neither, is refused by both profiles.
- **Tier P is not weakened:** its markers, port check, name pattern, OID-and-marker teardown and no-`FORCE` rule are exactly as in revision 7.
- **Tier C's `ALTER DATABASE … SET` mutations (T22)** run under the Tier C profile only.
- **Static check:** `CREATE`/`DROP`/`ALTER DATABASE` may appear only in the shared lifecycle library, the Tier P entry module and the Tier C entry module; each call must pass through a profile check first (reviewed in code review).
- **Decided 15 Dec 2026 (D-092):** Tier P and Tier C share one lifecycle library, with tests for both paths. (The alternative, writing them separately, meant more code but independent failures.)

**Tier C data-directory deletion safeguards (new in revision 9; approved with blocker 7a, D-089, but automatic deletion stays OFF until item 63 is demonstrated; nothing implemented).** Revision 8 said only that deletion "removes only the directory this run passed to `initdb`". A directory name or a path string alone isn't enough on Windows: paths can differ in case, use short (8.3) names, `\\?\` or UNC forms, relative segments, or pass through a symbolic link, junction, mount point or other reparse point to somewhere else. The same rules apply to the Restore tier (T24).

*At creation (records what deletion will later check):*
1. **Tier C scratch root.** One fixed location, defined in the harness code and not taken from configuration, environment or arguments. Before first use, the harness verifies:
   - It exists, is a directory, and neither it nor any of its ancestors is a reparse point.
   - It isn't a drive root, the user-profile folder, the repository, the development instance's data directory, or an ancestor of any of them.
   - The development data directory isn't inside it.
2. **Run directory.** The harness creates `<root>\ppg_tierc_<run id>`, where the run ID is 128-bit random, with an exclusive create that fails if anything already exists there. It never reuses an existing directory.
3. **Recorded immediately after creation, in the harness's in-memory run record** (and in the run report):
   - the fully resolved path, obtained from an open handle to the directory, not from string handling
   - the volume serial number and the NTFS file ID of the directory
   - its creation time
   - the owner SID, which must be the account running the harness
4. **Run token.** The harness writes `run.token`, containing the run ID, inside the run directory.
5. **Data directory.** `initdb` gets the `data` subdirectory of the run directory, which doesn't exist yet. The instance is started from there, and the server's process ID and `pg_postmaster_start_time()` are recorded.

*Before deletion, every check must pass; any failure or uncertainty means **refuse**:*
1. **Server stopped.** The recorded server process has exited, and no `postmaster.pid` remains in the data directory. A remaining `postmaster.pid`, or a running process with the recorded ID, means refuse. Never force-stop and delete in the same step without re-checking.
2. **Canonical path.** Resolve the target's path and the root's path to their final, fully resolved forms from open handles: no `..`, no short names, normalized case and prefix. The target must be **strictly inside** the root, compared by **path components, not by string prefix**, so that `…\scratch2` doesn't match `…\scratch`. It must be **exactly one level below** the root and named `ppg_tierc_<this run's ID>`. Target equal to the root means refuse.
3. **No reparse points on the way.** The target, the root and every directory between them must have no reparse-point attribute. That covers symbolic links, junctions, mount points, and other reparse types such as cloud-sync placeholders. These are read without following links.
4. **Same directory as created.** The volume serial number and file ID read now must equal those recorded at creation, and the owner SID must equal the recorded SID. A directory recreated at the same path fails this check.
5. **Same run.** `run.token` exists, is a regular file and not a reparse point, and contains exactly this run's ID. The data directory exists inside the run directory and contains `PG_VERSION`. Its configuration carries `ppg.disposable_instance = 'on'` and no `ppg.instance_purpose` (consistency with the Tier C profile, not proof alone).
6. **Walk the whole tree before deleting anything.** If **any** entry inside is a reparse point, refuse the whole deletion; don't skip the entry and continue. Tier C creates no tablespaces, so `pg_tblspc` must be empty, because on Windows tablespace links there are junctions. Entries that are neither regular files nor directories, and entries on another volume, also mean refuse.
7. **Re-check, then delete without following links.** Re-check checks 2–4 immediately before deleting. Delete through a no-follow walk of the verified tree, never through a shell command, a wildcard or an elevated process. If anything unexpected appears during deletion (a new reparse point, a changed file ID, an access error), **stop**, leave the rest, and report it.

*On refusal or a part-way stop:*
- Nothing more is deleted.
- The run directory, the failed check and the recorded values are listed for the operator.
- The run is marked failed. No automatic retry, and no fallback to weaker checks.
- A run that can't complete checks 1–5, for example because the run record was lost after a crash, **never deletes.** The directory is left for the operator.

*Validation and limits (strengthened in revision 10; none of the safeguards above is relaxed):*
- **Automatic deletion is disabled by default.** It stays disabled, and every Tier C run directory is **listed for the operator and never deleted by the harness**, until §18 item 63 has been demonstrated on this Windows machine: *(Revision 12: confirmed, D-089.)*
  - opening directory handles
  - reading file IDs, volume serials and owner SIDs from those handles
  - detecting every reparse type without following it
  - deleting **by handle** (or relative to a verified, held handle) with no link following

  Enabling it is part of your approval of the harness (blocker 7a). It isn't a configuration switch.
- **Time-of-check to time-of-use risk (retained):**
  - There is always a gap between a check and each deletion. **Repeating path checks doesn't remove all race conditions.** Another process running under the same Windows account could, in principle, swap a directory or insert a link within that gap.
  - The mitigations are holding verified handles where the runtime allows, the no-follow walk, and **stopping at any change.** They reduce the risk; they don't eliminate it.
  - On one PC under one account (D-040), this risk is accepted only as stated here, and only once the mechanism is shown.
- **Refuse when uncertain.** If the server's state, the directory's identity or ownership, path safety, or the outcome of any check can't be established, the harness doesn't delete.
- This remains a **validation requirement**. Nothing in this ADR claims the mechanism has been proven.

**Run evidence preservation before teardown (new in revision 10; approved with blocker 7a, D-089 and D-090).** T19-F2, T21, T25 and other committed Tier L tests leave audit and `ddl_log` rows in the provisioned database, and Tier C leaves server logs (T18) in its run directory. Tier P teardown drops the database, and Tier C deletion removes the directory. **Neither may proceed until the run's evidence has been exported and verified.** This closes the revision 9 open question on capture. For development, storage location and retention are decided (D-090: as in the trial, outside Git, read-only, with a SHA-256 list, until the final ADR decision); retention for the pilot stays with `OI-011` (OPEN).

1. **What is captured** (superuser, read-only):
   - **Audit records:** all rows of `ppg_audit.audit_events` and `ppg_audit.denial_counters` in the test database.
   - **`ddl_log` records:** all rows of `ppg_privileged.ddl_log` in the test database.
   - **Test results:** each test's ID, tier, outcome (`pass`, `fail`, `recorded`, `PENDING-D3`/`PENDING-D4`), its recorded observations (for example T19's view matrix, `EXPLAIN` estimates and `proleakproof` values, T21(j)'s outcomes, T26's measurements), and the error class and SQLSTATE of each failure.
   - **Catalog snapshots:** the drift-check comparison (§8.4) against the manifest. That covers owners, permission lists, policies, RLS and FORCE flags, function owner, definer flag, `search_path` and body hash, event triggers, statistics targets and extended-statistics objects, database and role-in-database settings.
   - **Metadata:** run ID, database name and OID, `version()`, the source-control commit of the harness and migrations, ADR revision, tier, start and end timestamps.
   - **Tier C, additionally:** the server log files the T18 inspection uses, after the same sanitisation (item 6).
2. **When:** after the last test in the tier finishes and **before** Tier P teardown or Tier C shutdown and deletion. Tier P teardown and Tier C deletion each check for a verified export of this run first. If it isn't there, they **don't** start.
3. **Association with the run:** every exported file carries the run ID in its name and content, plus the database OID (Tier P) or the run directory's file ID (Tier C). An export from another run, or for another database, doesn't satisfy the check.
4. **Completeness and integrity:**
   - The export runs in **one read-only `REPEATABLE READ` transaction**, so row counts and rows come from the same snapshot.
   - For each table, the exported row count equals `count(*)` in that snapshot.
   - A manifest lists every file with its SHA-256. After writing, the harness re-reads each file and recomputes the hash.
   - **Limit:** hashes stored beside the files show accidental change, not deliberate tampering by the same account. This matches §15 ("logs not tamper-evident"). Stronger integrity (signing, off-host copy) is OPEN.
5. **Where and how long (decided for development, D-090):** evidence is kept as in the trial: outside Git, read-only, with a SHA-256 list, until the final ADR decision. Retention for the pilot stays with `OI-011` (OPEN). **Output rules (F3, still applying):**
   - It must be **outside** every Tier P target (test databases), every Tier C target (the Tier C scratch root and every run directory under it), and any location that is cleaned automatically (temporary or scratch folders, build output that's rebuilt).
   - The harness checks this before the export, and refuses the export (item 7 applies) if the output path is inside, or resolves into, any of them.
   - **The harness never deletes or overwrites interim evidence.** Each run writes to a new run-ID-named location, and earlier runs' evidence is left untouched.
   - For development, interim evidence is kept under D-090 (above). What happens to it for the pilot stays OPEN with `OI-011`.
6. **Excluded or sanitised:** all data is synthetic, but the export still excludes:
   - every row of a table classed `identity_restricted` in §4.3, including `password_hash` and `token_hash`; those tables are exported as **row counts only**
   - any raw token, password or `K`
   - connection strings and role passwords
   - environment variables

   Server log excerpts are filtered with the same rules as T18 and are **rejected, not trimmed,** if a secret pattern is found.
7. **If the export or verification fails:**
   - Teardown (Tier P) and deletion (Tier C) **don't proceed.**
   - The database or run directory is kept and listed for the operator with the failure reason.
   - The run is marked failed.
   - Nothing is retried with a weaker check, and no partial export is treated as complete.

**Database-level settings after provisioning (review check, revision 8; nothing new adopted):**
- **What the ADR defines for `ppg`:** ownership and `GRANT`s (§3.2a). It defines **no `ALTER DATABASE … SET` settings** for `ppg`. The only per-database setting the ADR uses is Tier P's own `ppg.test_run` marker.
- **`ppg_app`'s settings** (§5.1, §10) are role settings (`ALTER ROLE ppg_app SET …`). Without `IN DATABASE` they apply "for all databases" (DOCUMENTED, `ALTER ROLE`), so they already apply in a provisioned test database, and Tier P needn't reapply them. **If** an implementation sets any of them with `ALTER ROLE … IN DATABASE ppg`, they would **not** apply in the test database. That would be a deviation from §10 for the drift check to catch, not something Tier P should copy.
- **So Tier P reapplies only the §3.2a `GRANT`s and `REVOKE`s, plus its marker.** T3a (Tier P part) also asserts:
  - the test database has no per-database settings other than the marker
  - no role-in-database settings (`pg_db_role_setting`) exist for it
  - it isn't marked as a template and allows connections (U: CREATE DATABASE's defaults for these when copying a template that disallows connections; §18 item 57).
- **Ownership:** set explicitly by `OWNER postgres` in the `CREATE DATABASE` statement; T3a checks it.

**Identity rule (new in revision 7):**
- **Tier L tests a role's privileges, not its identity.** Tier L connects as `ppg_app` (its own login) or as the superuser, which then uses `SET ROLE` to the role under test.
  - A superuser session can select any role (DOCUMENTED). Tier L can therefore show what each role's privileges and RLS allow.
  - It **can't** test the membership graph or the migrator's `SET` options, because the superuser bypasses them.
  - It can't test `session_user = ppg_migrator`, or anything needing `ppg_migrator` or `ppg_backup` to log in.
- **Why those logins can't happen on the development instance:** D9 keeps `ppg_migrator` `NOLOGIN` outside authorized windows, and Tier L may not change role attributes. `ppg_backup`'s `pg_hba` lines admit it only to `ppg` (§3.2c; T3b asserts that it's rejected from test databases).
- **So those tests run in Tier C**, against the disposable instance's own `ppg` database.

**Alternative for your choice: a single pre-created disposable database.** During the authorized installation, Tier P runs once to create one `ppg_test_<hex>`. Tier L never creates or drops a database; instead, before each run it resets the PPG schemas inside it (the superuser drops and re-runs the migrations: database-local only) and verifies the reset with T2 and T3a.
- **Gains:** no database lifecycle on routine runs.
- **Costs:** a reset is slower, and state left outside the PPG schemas (event triggers, statistics objects, database-level settings) can survive it unless the verification catches it.

**Cleanup under this alternative (clarified in revision 9): UNRESOLVED.** Revision 8 said F2's rows "are removed by the next schema reset". Checked against the rest of the ADR, a schema reset (dropping the PPG schemas and re-running the migrations) **doesn't** cover everything a run leaves behind, and the ADR defines no safe, verifiable reset procedure. **This alternative must not be treated as approved or usable** until one is defined and you approve it. Per-run Tier P is the adopted arrangement (D-091, 15 Dec 2026).

| What a run leaves | Where | Removed by a schema reset? | Gap |
|---|---|---|---|
| F2 synthetic organizations and units | `ppg` (owned by `ppg_owner`, created by migrations) | Yes, the schema is dropped | None, if the reset runs and is verified |
| Users, sessions, memberships created by tests | `ppg_identity` | Yes | Same |
| Audit records from F2 and other tests (`audit_events`, `denial_counters`) | `ppg_audit` | Yes, **destroyed with the schema** | Destroys the run's audit evidence without a record, unless it's captured first. No capture step is defined |
| **`ddl_log` rows** (F2's `SET STATISTICS`, every committed test DDL, **and the reset's own drops and re-creation**) | `ppg_privileged`, owned by `postgres` and created at superuser setup (§12 step 1), **not by migrations** | **No.** It survives and grows with every run, and each reset adds its own rows | Removing them is a superuser edit of the change log (§8.3b). The ADR has **no rule** allowing that, and this revision doesn't create one |
| Event triggers, `log_ddl`, `deny_truncate`, `ppg_ext`/`pgcrypto` | Superuser setup, outside migrations | No | Survive. A changed state can only be detected (T2, T25(7)), not reset by the migrations |
| `ppg_testctl` (should never exist after F1's rollback) | Test-only schema | Only if the reset drops schemas not in the PPG list | Not defined |
| Extended-statistics objects, statistics targets | With their tables | Yes, for objects inside dropped schemas | Fine for PPG schemas; others not defined |
| Database-level settings, role-in-database settings | Database | No | **Also an interlock conflict:** Tier L checks that `ppg.test_run` equals this run's ID, but under this alternative nothing may run `ALTER DATABASE` per run (Tier L forbids it, and Tier P runs only once). So the run-ID marker check can't be met as written |

**What a safe reset would have to define before this alternative could be considered (requirements, not adopted):**
1. **Interlocks** at least as strict as Tier P's, plus a solution to the run-marker conflict above.
2. **Evidence capture before anything is removed.** The superuser exports the run's `ddl_log` rows, audit rows and denial counters to the run report, with row counts and a hash. **If the export fails, the reset refuses.**
3. **An explicit, approved rule** for whether test-database `ddl_log` rows may ever be removed, and by whom. Without one, `ddl_log` is never cleared and simply grows, and every later run's assertions must allow for rows from earlier runs.
4. **A complete inventory of what the reset drops**, by name. Never "every schema except …".
5. **Verification after reset**, and refusal to start Tier L unless it all passes:
   - T2, T3a, T4 and T25(7)
   - zero rows in every tenant, identity and audit table
   - no `ppg_testctl`
   - statistics targets per the manifest
   - no extended statistics on tenant tables
   - exactly the two event triggers
   - database and role-in-database settings as expected
   - `ddl_log` matching the rule in 3
6. **The interaction with the event triggers:** the reset's own drops are logged, and the order of capture, reset and logging is defined.

None of these is defined. **The alternative is not adopted (D-091 selects per-run Tier P) and is unusable as written.**

**The same evidence question applied to per-run Tier P teardown**, which drops the whole test database, including its `ddl_log` and audit rows. Revision 10 answers it with "Run evidence preservation before teardown" (below). For development, location and retention are decided (D-090: kept as in the trial, outside Git, read-only, with a SHA-256 list, until the final ADR decision); retention for the pilot stays with `OI-011` (OPEN). The alternative above stays UNRESOLVED: that export procedure covers capture, not the `ddl_log` clearing rule, the reset inventory or the marker conflict.

**Adopted 15 Dec 2026 (D-091):** per-run Tier P, because each run starts from a known copy. The reused-database alternative above is not adopted.

Development data is synthetic, but the tiers apply regardless.

### 14.2 Tests
**Execution status (all tests T1–T28, including T19b):** none has been executed. Each is **READY FOR EXECUTION** once installation and the test harness are separately authorized (blockers 2 and 7a), except the parts marked as waiting on still-OPEN items, which also wait on those: the T14/T16 failure-record assertion (D3 mechanism), the T23(b) tests that depend on open details of D3 or D4, the T26 parts that need the D2 selection, and T19(iv) (D18). **Updated 6 Dec 2026:** D3 option (b) and the D4 principle are PO AGREED, so the tests that depended only on those choices are no longer `PENDING`. Their expectations are updated to the agreed behaviour, but **none has been executed or passed.** Wherever this document says a test "passes", "is expected" or "succeeds", that is an **acceptance criterion or expected result**, not an observed outcome. **Revision 11:** parts of T19 and T25 ran once in the local trial of 15 Dec 2026, on a reduced copy of the design (§18 note). That does not count as executing them here. T29–T36 (§4.6) are new and have not run.

- **Who each test connects as (rewritten in revision 7; see the identity rule in §14.1):**
  - **`ppg_app` login (Tier L):** T6–T12, T14–T16, T19 (leakage and `EXPLAIN` parts), T19b, T20, and the database side of T26(a)–(c) (redesigned 6 Dec 2026; most of T26 is now application-level)
  - **Superuser login with `SET ROLE` to the role under test (Tier L; privileges only, never identity):** T13, T17 (grant part), T19 (view matrix), T21(a)–(e) without the statement-log part, T21(i)–(l) (revision 8), T25(1)–(4), (6a), (6b) database-local probes
  - **`ppg_migrator` login (Tier C only):** T3b, T17 (login part), T18, T21(e) statement-log part and (h), T25(5), T25(8), T28
  - **`ppg_backup` login (Tier C only, to that instance's own `ppg` database):** T3b, T21(f), T27
  - **Superuser:** Tier P, setup, fault injection, assertion reads, the `pg_hba` checks and the Tier C mutations
  - (Revision 6 listed `ppg_backup` twice and placed migrator and backup logins in Tier L, which §3.2c and D9 don't allow; see §21.)
- All permission errors are `42501`; tests also match the message class (English server messages, to be confirmed).

| # | Tier | Test |
|---|---|---|
| T1 | R | Roles and membership graph exactly as in §3.1 and §3.3, including the migrator's login state or `VALID UNTIL` per D9; bypass only for `postgres` and `ppg_backup`; under design L, `ppg_ddl_logger` is `NOLOGIN`, has no attributes, no members and no memberships |
| T2 | L | Inventory, classification and protection manifest (§4.3), including truncate guards and the extended-statistics rule; each failure type injected to prove the gate catches it<br>**Revision 13 (§4.6.9):** also fails if `units` has a column other than `id`, `organization_id`, `name`, `code`, `created_at` and `created_by` (D-094 (4)), or if `unit_memberships` lacks one of its three `CHECK` constraints or the `freeze_unit_approval` trigger.<br>**Revision 14 (§12a; PROPOSED):** also fails if `organizations` lacks its name-key rule, the approved-country rule or the `organizations_fixed` trigger; if `units` lacks its case-insensitive uniqueness on the code (across PPG) or on the name (within the Organization); or if any role other than the table owner can update an `organizations` column other than `country` and `fcp_code_format`, or delete from `organizations`.<br>**Revision 14 (D7, option T):** also fails if the `on_unit_insert` trigger is missing, disabled, not `AFTER INSERT … FOR EACH ROW` on `ppg.units`, or its function isn't owned by `ppg_audit_writer` with a pinned `search_path`. |
| T3a | R, plus P and C | Database owner `postgres`; `CONNECT` true for `ppg_app`, `ppg_migrator`, `ppg_backup` and false for `PUBLIC`; database `CREATE`/`TEMPORARY` false for PPG roles; schema, table, column and `EXECUTE` permissions (§3.2b–§3.5); no `TRUNCATE` grants; `ppg_ext` and `ppg_privileged` owned by `postgres`; `log_ddl` and `deny_truncate` properties; **`pg_hba_file_rules` (superuser) shows exactly the §3.2c rules, in order, with no parse errors**. **Added in revision 7 (Tier P):** after provisioning, the same database-level checks on the test database, because a template copy doesn't carry database-level permissions or settings (§14.1); Tier L refuses to start if they fail. **Added in revision 8:** the same checks run on both databases the Tier C path creates, before the Tier C tests; and on every provisioned database T3a also asserts no per-database settings except the `ppg.test_run` marker (Tier P only), no role-in-database settings, owner `postgres`, not a template, connections allowed (§14.1, "Database-level settings after provisioning") |
| T3b | C | **Effective `pg_hba` behaviour through real connection attempts:** `ppg_app` and `ppg_migrator` to `ppg` and `ppg_test_<hex>` succeed (correct password); `ppg_backup` to `ppg` succeeds and to `ppg_test_<hex>` is rejected; each PPG role to `postgres`, `template1` and another database fails with "pg_hba.conf rejects connection"; replication connections rejected; an unknown role rejected; a non-loopback address rejected (simulated by binding a second address in the disposable instance, if possible); **inserting a broad `host all all … scram-sha-256` line *after* section 3 doesn't let a PPG role into `postgres`**, while inserting it *before* section 2 does, which demonstrates first-match order. A freshly created role has no `CONNECT` |
| T4 | R | Policy manifest; no cycles; every function in a policy executable by the policy's target role |
| T5 | L | Database crypto on the build (§6.1): the token hash, `gen_random_uuid()`, and `pgcrypto` functions only if still in the design after the login redesign. **Revised 6 Dec 2026 (D2):** the P1 test without the OpenSSL legacy provider and the P2 SHA-crypt test on 18 or later are **withdrawn**, because password hashing is no longer in the database. The application hashing library is checked in T26 |
| T6 | L | No context: zero rows; inserts raise an RLS violation |
| T7 | L | Valid context: Org A's rows only, with no `WHERE` clause |
| T8 | L | Organization impersonation: Alice's token with Org B gets zero rows; inserts rejected |
| T9 | L | Raw setting and injection: no token or an invalid token gives zero rows for any organization setting; Alice's token with B gives zero rows |
| T10 | L | Bearer semantics: invalid tokens give nothing; Alice's token gives only Alice's rights; **Bob's valid token authenticates as Bob, with only Bob's rights** |
| T11 | L | **Revocation and expiry.**<br>**What T11 establishes (revision 10; see §5.1 "What revocation means"):**<br>• **Positive assertions:** **(R1)**, every new statement after the commit, in a `READ COMMITTED` transaction, sees the revocation. Also **(R3)**, the isolation check (adopted, D-086).<br>• **Recorded only:** **(R2)**, statements, cursors and transactions already running, which aren't ended. They're recorded as residual risk, not as passes.<br>• **Not claimed:** instantaneous revocation, or termination of running work.<br>• **Connections:** (a) and (i) use a real `ppg_app` login, because role-specific settings take effect only at login and `SET ROLE` doesn't apply them (DOCUMENTED, `ALTER ROLE`).<br>(a) The effective isolation level is `READ COMMITTED` (`current_setting('transaction_isolation')`), and `ppg_app`'s default isolation is set.<br>(b) **Across statements in one transaction:** connection 1 starts a transaction with Alice's token and reads Org A's rows; connection 2 commits Alice's logout; connection 1's *next* statement in the *same* transaction gets a null profile, zero rows, and an insert rejected by RLS.<br>(c) The same for a membership removal: zero rows for that organization.<br>(d) **Across pooled connections:** after logout, a reused pooled connection with the same token gets nothing.<br>(e) **Expiry inside a transaction:** a session with `expires_at` a few seconds ahead; statement 1 sees rows; after expiry, statement 2 in the same transaction sees none. Shows that `statement_timestamp()` is used, not `now()`.<br>(f) **A statement already running** when the logout commits finishes with its snapshot (demonstrated with a deliberately long statement).<br>(g) **Compromised-runtime case, `REPEATABLE READ`:** as `ppg_app`, `BEGIN ISOLATION LEVEL REPEATABLE READ` with Alice's valid token. **Without the isolation check** (a test-only build of the context functions in the throwaway database): reads Org A's rows, then after connection 2 commits Alice's logout, the same transaction **still** reads rows and **can still insert** a unit. This records the exposure. **With the isolation check:** the first statement already gets a null profile, zero rows, and an insert rejected by RLS. Repeat for `SERIALIZABLE`.<br>(h) Logout of an expired session gives `unauthenticated`.<br>(i) **Settings aren't limits:** as `ppg_app`, `SET statement_timeout = 0`, `SET idle_in_transaction_session_timeout = 0`, `SET default_transaction_isolation = 'repeatable read'` (and `SET transaction_timeout = 0` on 17 or later) each **succeed**. Recorded as the documented residual risk in §5.1, not as a failure.<br>(j) **Open cursor:** under `READ COMMITTED`, a cursor opened on Org A's units before Alice's logout keeps returning rows from its original snapshot after the logout commits; a new statement in the same transaction returns none. Recorded as residual risk.<br>(k) Inside a definer context function, `current_setting('transaction_isolation')` reports the caller's level (supports (g)) |
| T12 | L | Permission boundaries as `ppg_app`: (a) schema access refused for `ppg_identity`, `ppg_audit`, `ppg_admin`, `ppg_ext`; (b) table and column permission refused in accessible schemas; (c) `EXECUTE` refused for `is_platform_admin_session()`; (d) **`session_user_id()` succeeds** and returns only the caller's own ID; (e) `SET ROLE` refused, "must be owner" on `ALTER`, **`SET row_security = off` succeeds and the next `SELECT` raises "query would be affected by row-level security policy"**, `CREATE` refused, `TEMPORARY` refused. (`TEMPORARY` refused depends on Tier P having applied §3.2a to the test database; T3a checks that first) |
| T13 | L | Provisioning under RLS (as in revision 4). Role privileges exercised through superuser `SET ROLE` (§14.1); any assertion that depends on logging in as `ppg_migrator` moves to Tier C<br>**Revision 14 (§12a, C1): `set_organization_country_and_format`.**<br>(a) In a platform-administrator session it fills an empty country and format once. It writes one `organization.country_and_format_set` event, whose count of FCP codes outside the format is right for Organizations with zero, some and all codes outside it. The event holds no FCP code, name or ID.<br>(b) A second call, a value already set, or a format without a country is refused, and nothing changes.<br>(c) An Organization session, even of an `org_admin`, can't call it successfully. A direct `UPDATE` of `organizations` as `ppg_app` is refused.<br>(d) **Access boundary:** in a platform-administrator session, `create_organization` and `list_organizations_for_admin` return no FCP row, code or name. This function returns only the Organization's own values and the count. `ppg_app` itself still reads no `units` row, because its `tenant_guard` needs `current_org()`. `SET ROLE ppg_provisioner` fails for `ppg_app`.<br>(e) In an Organization session, `units_prov_admin_count` adds nothing: `ppg_provisioner`'s functions still see only `current_org()`'s FCPs (T29 and T33 unchanged) |
| T14 | L | Logout atomicity and concurrency (as in revision 4), with expiry checked against `statement_timestamp()`. **Revision 10:** the parts independent of D3 (concurrent logouts, exactly one audit row on success, expiry clock) are baseline. **Updated 6 Dec 2026 (D3 option (b), PO AGREED):** when the normal audit write fails, the expected outcome is:<br>• the session is revoked (the token no longer authenticates);<br>• no normal `auth.logout` row is reported as written;<br>• the response tells the user the session ended but the normal audit record couldn't be saved (exact status and body to be defined, §7.5);<br>• a separate attempt is made to record the failure.<br>This case is no longer `PENDING-D3` for its expected behaviour. **The assertion on the separate failure record waits for the failure-logging mechanism to be defined (D3 remaining part, OPEN)** and doesn't count toward §16 until then. Not executed |
| T15 | L | Denial integrity: every cell of §8.1. **Updated 6 Dec 2026:** the D4 principle is PO AGREED. Every recorded denial carries the actor, action, resource reference, timestamp and standardized reason where available, and **no raw caller text, password, token or secret** (asserted for every cell). The cell-level design remains PROPOSED and is tested as its specification. Where a cell depends on details still OPEN (retention, monitoring, flood caps D5), the T23 parity tests concerned stay pending (T23(b)). Passing T15 doesn't decide those details |
| T16 | L | Audit integrity and rollback on audit failure. **Updated 6 Dec 2026:** the logout case follows D3 option (b) as in T14: the session is revoked, there's no false success, and the failure-record assertion waits for the mechanism. In every other case, a failed audit write still rolls back the action (unchanged baseline)<br>**Revision 14 (D7, option T; `on_unit_insert`):**<br>(a) Each FCP that `ppg_app` adds gives exactly one `unit.created` event in the same transaction, including one per row of a multi-row insert. The event's actor is the session's user, its Organization is the FCP's, and its details are the name and code.<br>(b) If the event can't be written, the new FCP is undone too, and no event is left behind if the insert is rolled back.<br>(c) **(C5)** An insert with no logged-in user, as a privileged role, is refused with a generic error that contains no input: no FCP and no event remain, and no actor is invented.<br>(d) **Firing permission (VALIDATION REQUIRED):** record whether firing needs `ppg_app` to hold `EXECUTE` on the trigger function. If it does, record the narrowest grant and add it to §3.5 with your approval |
| T17 | L and **C** | Login and user creation (as in revision 4). **L:** `create_user` executes under `SET ROLE ppg_migrator` and is refused under every other role. **C:** `create_user` called by a real `ppg_migrator` login. **Updated 6 Dec 2026:** login and user creation are re-specified after the login redesign (D2, §6.2), with the password checked in the application and never sent to the database. **D16 (PO AGREED):** a reseed of base/reference data leaves every existing user's stored password hash unchanged and deletes no user, and no bulk password-reset path exists |
| T18 | **C** | **Logs**, with production logging settings in the disposable instance: seed, logins, context flow, logout, errors, a uniqueness violation, migrator `TRUNCATE` and schema-change attempts. No passwords, raw tokens, hashes or `K` in the server log; the privileged statement log contains the migrator's statements |
| T19 | L | **Database leakage:** another tenant's and a nonexistent organization give the same SQLSTATE and message form; composite-key `23503` identical in both cases; a client-chosen `id` refused; uniqueness per organization.<br>**Statistics (§4.5); view matrix rewritten in revision 7; fixtures separated in revision 8.** T19 uses **two fixtures**, never mixed:<br>• **Fixture T19-F1, transactional (used only by (i)):** created, used and **rolled back** inside one transaction. Nothing from it is ever committed.<br>• **Fixture T19-F2, committed (used only by (ii)–(v)):** defined after (i) below, with its own setup, use and cleanup. (Revision 7 referred to "a committed setup" without defining it.)<br>**F1 setup**, in the provisioned test database, **in one transaction that is rolled back at the end of (i)**: Org B gets many units named `'Zq-B'`, Org A none; **one** extended-statistics object on `ppg.units`; and a **control table** `ppg_testctl.stat_control` in a test-only schema, **owned by `ppg_owner`, with RLS not enabled**, holding synthetic non-tenant values and one extended-statistics object of its own; `ANALYZE` both (`ANALYZE` and `CREATE STATISTICS` inside a transaction block: VALIDATION REQUIRED). Because everything is rolled back, the control table never exists outside the test, and T2 never sees it.<br>(i) **Views, asserted** (expectations from S3–S5 and S10–S11; DOCUMENTED and SOURCE-LEVEL, not verified). Each row by superuser `SET ROLE` except the last:<br>• `ppg_app`: `pg_stats` 0 rows for `ppg.units`; `pg_stats_ext`/`_exprs` 0 rows for `ppg.units` **and** for the control table (it isn't the owner; there's no RLS on the control table, so **only the ownership filter** is acting).<br>• `ppg_security`, `ppg_provisioner`, `ppg_audit_writer`: as `ppg_app`.<br>• **`ppg_owner`:** `pg_stats` 0 rows and `pg_stats_ext`/`_exprs` **0 rows for `ppg.units`** (owner, but FORCE makes RLS active); **rows present for the control table** (owner, no RLS). **This is the positive control for the ownership filter, and it doesn't contradict FORCE on any tenant table.**<br>• **`ppg_backup`:** `pg_stats` rows for `ppg.units` recorded (expected present); `pg_stats_ext`/`_exprs` **0 rows for `ppg.units`** (RLS isn't active for it, so **only the ownership filter** hides them on a real tenant table).<br>• **Superuser (no `SET ROLE`):** rows in all three views for both tables, which proves the statistics exist.<br>• `ppg_app` sees `pg_stats` rows for `ppg_meta.table_classification` (no RLS), which proves the column-privilege path can show rows.<br>• `row_security_active('ppg.units')`: true for `ppg_app` (also after `SET row_security = off`) and for `ppg_owner`; false for `ppg_backup` and the superuser.<br>• **FORCE demonstration** (still inside the rolled-back transaction): `ppg_owner` runs `ALTER TABLE ppg.units NO FORCE ROW LEVEL SECURITY`, after which it **does** see `pg_stats_ext` rows for `ppg.units`. This shows FORCE is what hid them. It's rolled back, so FORCE is never actually removed (its `ddl_log` row is rolled back with it).<br>**If `ppg_owner` sees extended rows for `ppg.units` while FORCE is set, or any role subject to RLS sees `pg_stats` rows, the test fails** and §4.5 is revisited (D18 option (b) reconsidered).<br>**F1 end:** `ROLLBACK`; then, outside the transaction, assert that `ppg_testctl` and the extended-statistics object don't exist and that no F1 unit is present (VALIDATION REQUIRED with §18 item 51).<br>**Fixture T19-F2 (committed; new definition in revision 8).** Needed because the `EXPLAIN` oracle depends on statistics that `ANALYZE` has stored and that a separate `ppg_app` session can use, which a rolled-back fixture can't provide reliably.<br>• **Where:** only in the database Tier P provisioned for this run, under Tier L's interlocks (`current_database()` pattern, not `ppg`, `ppg.test_run` marker equals the run ID). **Never in `ppg`, the template, or any other database.**<br>• **Order:** T19(ii)–(v) form **the last group of Tier L**, after every other Tier L test (including T2, T15, T16 and T23), so F2's committed rows, audit rows and `ddl_log` rows can't be seen by, or change the expectations of, any other test.<br>• **Setup (superuser, committed):** create a synthetic Org A and Org B; insert many Org B units named `'Zq-B'` and none in Org A; record every created ID and the run ID in the harness; `ANALYZE ppg.units` outside a transaction block. No extended-statistics object and no control table (those belong to F1 only). Assert the superuser sees a `pg_stats` row for `ppg.units.name`.<br>• **Use:** (ii)–(v) below. (iii) is the only step that changes a schema setting (`SET STATISTICS 0` on `units.name`).<br>• **Cleanup:** (1) restore the statistics target of `units.name` to the value recorded at F2 setup (`SET STATISTICS -1` if it was the default) and `ANALYZE ppg.units`, then assert `pg_attribute.attstattarget` equals the recorded value (cleanup always runs, including after a failed assertion); (2) F2's rows, audit rows and `ddl_log` rows are **not** deleted one by one (no PPG role holds `DELETE` on `audit_events` or `ddl_log`, §3.4, and deleting them as the superuser would mean a test path that edits audit data); they are removed **only** by Tier P's teardown dropping the whole provisioned database, **and only after the run evidence export (§14.1, revision 10) has captured and verified them.** (3) If the reset in (1) fails, the run fails and Tier P teardown still runs, but only after the run evidence export has completed and verified (§14.1); if the export or teardown fails, the database is listed for the operator (§14.1). **Cleanup issues no statement outside the provisioned database and no `DROP`, `TRUNCATE` or `DELETE` on shared or other databases.**<br>• **Under the single pre-created database alternative (§14.1): UNRESOLVED (corrected in revision 9).**<br>  – A schema reset would remove F2's rows in `ppg` and `ppg_identity`, but it would **destroy** F2's audit rows with `ppg_audit`, with no record.<br>  – It would **not** remove F2's `ddl_log` rows, because `ppg_privileged` is outside the migrations.<br>  – No ADR rule allows clearing `ddl_log`.<br>  – Until §14.1's reset requirements (evidence capture first, a `ddl_log` rule, a full inventory, verification) are defined and approved, **F2 can't be used with that alternative.**<br>(ii) **`EXPLAIN` oracle, recorded (fixture F2):** as `ppg_app` with Alice's Org A context, compare the row estimates of `EXPLAIN SELECT * FROM ppg.units WHERE name = 'Zq-B'` and `… WHERE name = '<absent value>'`. Record whether they differ, and record `pg_proc.proleakproof` for the operator functions used (`texteq`, `uuid_eq`, and those for any other compared types). Repeat with `organization_id = '<Org B id>'`.<br>(iii) **D18 evidence (fixture F2):** if (ii) shows a difference, repeat after `ALTER TABLE ppg.units ALTER COLUMN name SET STATISTICS 0`, a fresh `ANALYZE` **and `pg_clear_attribute_stats` for the column** (added in revision 11: on 18.7 the old statistics stayed after `ANALYZE`): the superuser sees no `pg_stats` row for `units.name`, and the two estimates are equal. Record a representative query plan before and after (planning cost).<br>(iv) **D18 acceptance (option (c), decided 15 Dec 2026):** (iii) passes for every named column of the feature under test, and the ID, size and counter exposure is recorded as accepted risk. Runs at step G, for each feature that adds named columns.<br>(v) Record `pg_class.reltuples`/`relpages` and `pg_stat_user_tables` counters as seen by `ppg_app` (remaining risk).<br>**Evidence status and D18 (revision 10):**<br>• Every expectation in (i)–(iii) is DOCUMENTED or SOURCE-LEVEL (§4.5 S1–S12, §18 items 1–5 and 47–51) and becomes **observed** only when T19 runs on an authorized installation.<br>• Neither the `EXPLAIN` oracle (ii) nor the `SET STATISTICS 0` remedy (iii) is treated as shown before then.<br>• **T19 evidence for D18 is complete** only when all of these are in the run evidence export (§14.1): the F1 view matrix and `row_security_active()` results, the F1 cleanup check, the F2 (ii) estimates and `proleakproof` values, (iii) if (ii) showed a difference, and (v).<br>• This test **selects no D18 option.** D18 was decided on 15 Dec 2026 on the trial's evidence (P-1, `DECISION_LOG.md` §2.18).<br>**Corrections from the trial (revision 11):** (1) Unit names are unique inside an Organization, so the F1 and F2 setups can't give Org B many units named `'Zq-B'`. Use many other Organizations with one such unit each, as the trial did. (2) The trial added a matched comparison (the same search before and after only hidden rows change, in one rolled-back transaction) and a control on Organization A's own searches. Keep both. (3) The clearing step in (iii). |
| T19b | L | **Application normalization (HTTP level):** (a) N1 and N2 give `404` with identical bodies. (b) **N3 end to end:** Alice (org admin of A) with a valid A context calls create-unit through the HTTP path, while a **test-only fault-injection seam** (available only when the test harness builds the server, never through configuration or environment) makes the data layer write `organization_id = B`. Expected: RLS rejects the write, the transaction rolls back, **the response is `404` with the standard body**, a security-anomaly entry is written to the application log, and no row appears in A or B. If N3 proves unreliable to identify (§4.4), the expected response is `500` and the test changes. (c) **Unrelated failures aren't disguised:** with schema access revoked, `EXECUTE` revoked on `current_org`, a "must be owner" failure, a missing setting, or `23503` on a non-tenant constraint, the response is **`500`, not `404`** |
| T20 | L | Pooling: settings empty after `COMMIT` or `ROLLBACK`; session `SET` cleared; isolation level reset to `READ COMMITTED` on reuse |
| T21 | L and **C** | **Privileged boundaries** (tiers corrected in revision 7).<br>**L (superuser `SET ROLE`):** (a) `ppg_owner` with no context: `SELECT`/`DELETE` affect zero rows (FORCE, no owner policy: S10, S12). (b) `TRUNCATE` refused by the guard, including `CASCADE`, audit and identity tables. (c) `ppg_owner` disables the guard (it appears in `ddl_log`), **then `TRUNCATE` succeeds while forced RLS is still on**, which shows the guard is deterrence only (D17, PO AGREED: deterrence and detection, not an absolute boundary). The drift check then fails. (d) `NO FORCE`, `CREATE POLICY` and `GRANT` appear in `ddl_log`. (e) **Migrator authority (§3.6), shown rather than denied:** as `ppg_security`, read password hashes and insert a session for another user, then show that the token authenticates as that user; as `ppg_audit_writer`, insert a fabricated audit row. (g) `ppg_app` `TRUNCATE` refused.<br>**Schema-owner boundary (added in revision 8; §8.5.5). Each probe under `SET ROLE ppg_owner`, in its own transaction that is rolled back, inside the provisioned test database only; results recorded, not used to choose a design:** (i) `DROP SCHEMA ppg_auth CASCADE` succeeds inside the transaction and its `sql_drop` rows appear in `ddl_log`; then `CREATE SCHEMA ppg_auth` is refused (no database `CREATE`). (j) **Same-named replacement in a surviving schema (rewritten in revision 9).**<br>**Target:** `ppg_api.current_user_profile`, which is owned by `ppg_security`, is a definer function, and has `EXECUTE` granted to `ppg_app` (§3.5).<br>**Why `ppg_api` survives:**<br>• (j) runs in **its own** transaction.<br>• (i)'s `DROP SCHEMA ppg_auth CASCADE` was in a different transaction and was rolled back before (j) starts.<br>• (j) drops no schema.<br>• `ppg_api` isn't `ppg_auth`, so it wouldn't be affected by (i) even within one transaction.<br>**Why this function:**<br>• No RLS policy refers to it; policies use the `ppg_auth` functions (§4), so dropping it without `CASCADE` shouldn't hit a dependency error.<br>• `ppg_app` calls it directly.<br>**Steps, all in one transaction that is rolled back:**<br>• **(j1)** As the superuser, record the function's catalog row: OID, owner, definer flag, `search_path` setting, body hash, permission list, **and (F7) its exact signature (argument types), return type, language and volatility**, which (j3) must match.<br>• **(j2)** Under `SET ROLE ppg_owner`, run `DROP FUNCTION ppg_api.current_user_profile(<its existing arguments>)` without `CASCADE`. Record the outcome: success, "must be owner" (`42501`), or a dependency error (`2BP01`). **Expected from the documentation (revision 10):** "must be owner", because `ppg_owner` owns the schema, not the function, and isn't a member of `ppg_security` (§18 item 56). Success would be an observed server behaviour the documentation doesn't state; it's recorded, not assumed.<br>• **(j2′) Control (separate transaction, rolled back; F6):** run **only if (j2) was refused**, after (j2)'s transaction has been rolled back. It's a refused statement that leaves that transaction aborted. In a **new** transaction, under `SET ROLE ppg_security` (the function's owner), the same `DROP` is expected to succeed. Then roll back. This shows the refusal in (j2) is about ownership. If (j2) succeeds, (j2′) isn't run.<br>• **(j3)** Run in (j2)'s transaction if (j2) succeeded, **or** in the migrator-path variant below if (j2) was refused (F8). In both cases as `ppg_owner`: `CREATE FUNCTION ppg_api.current_user_profile(<same arguments>)` with a test-only body, then `GRANT EXECUTE … TO ppg_app`.<br>  – **Security properties of the replacement (added in revision 10).** To test a real takeover, not a harmless stub, the replacement **must** match the §7.1 rules that the original follows, so that the drift check can't rely on them to spot it:<br>    · same signature and return type<br>    · `SECURITY DEFINER`<br>    · `SET search_path = pg_catalog, pg_temp`, the §7.1 value<br>    · every name written in full<br>    · same language and volatility as recorded in (j1)<br>  – **What the replacement body records:** `current_user` (expected `ppg_owner`, the new owner, not `ppg_security`), `session_user`, and the result of `SELECT count(*) FROM ppg_identity.users`. Expected 0 under FORCE with no owner policy (S10, S12), which shows the replacement alone doesn't yet reach identity data. It then returns a fixed marker value.<br>  – **Variant (j3b), same transaction:** add the T21(l) policy for `ppg_owner` on `ppg_identity.users` and call again. The count now returns all users, which shows the replacement **combined with** a policy change reaches identity data under the caller's request path.<br>  – **Variant (j3c), recorded:** the replacement without `SET search_path`, to confirm the drift check also flags a missing pin.<br>  – **A same name and signature doesn't make the replacement safe.** Its authority is its new owner's, and its body is whatever `ppg_owner` wrote.<br>  – `ppg_owner` has `CREATE` on `ppg_api` because it owns the schema: `CREATE` on schemas belongs to the schema owner (§3.2b).<br>  – It can grant on the new function because it owns that function.<br>  – **No grant is added to the design.** The grant is the action under test.<br>  – Record whether `PUBLIC` also has `EXECUTE` on the new function. §3.5's default-privilege revocation doesn't say whether it covers functions that `ppg_owner` creates.<br>• **(j4)** Under `SET ROLE ppg_app`, call `ppg_api.current_user_profile()`.<br>  – Access path: `USAGE` on `ppg_api` (§3.2b, already in the design) plus the new grant.<br>  – Expected: the call succeeds and returns the marker, which shows the call path has been taken over.<br>  – **Privilege checks (revision 10):** record `has_function_privilege('ppg_app', '<signature>', 'EXECUTE')` (expected true), the same for `PUBLIC` (recorded, §17), and `pg_proc.proowner` and `prosecdef` for the new OID. `ppg_app` still has no `USAGE` on `ppg_identity` (§3.2b); the replacement reads there only through its definer owner.<br>• **(j5)** **Detection.**<br>  – `ddl_log` has a `sql_drop` row for the drop and `ddl_command_end` rows for `CREATE FUNCTION` and `GRANT`, each with role `ppg_owner`.<br>  – The drift check's catalog queries run in the same transaction under `SET ROLE ppg_app`, because another session wouldn't see the uncommitted change. Expected: they flag at least the owner (`ppg_owner` instead of `ppg_security`), the body hash and the permission list. In the main variant the definer flag and `search_path` **match** the manifest by design, so detection must not depend on them. In variant (j3c) the missing `search_path` is also flagged.<br>  – Whether `ppg_app` can read these catalog columns is still the §8.4 limit "to be confirmed". If it can't, record that the drift check couldn't see the replacement; that is a finding, not a pass.<br>• **(j6)** `ROLLBACK`. The superuser confirms the catalog row matches (j1).<br>**If (j2) is refused:**<br>• (j3)–(j5) don't run as a `ppg_owner`-alone scenario.<br>• Record that, under the current design, `ppg_owner` **can't** put a function at the same schema-qualified name while the schema survives.<br>• The schema-level drop (i) removes the schema, which `ppg_owner` can't recreate. So `ppg_owner` alone can't produce a same-named replacement by either route; only destruction is.<br>• **Migrator-path variant (revision 10), so the replacement and its detection are still tested:** in a new transaction that is rolled back, drop the function under `SET ROLE ppg_security` (as the migrator can, §3.6), then run (j3)–(j5) under `SET ROLE ppg_owner`. This models a migrator-level takeover, not `ppg_owner` alone, and is reported as such.<br>**Not tested, and left OPEN:** after a schema-level drop, a function with the same name in a different surviving schema owned by `ppg_owner` (`ppg`, `ppg_meta`). It has a different qualified name. Whether the application or any function body would ever find it depends on name resolution the ADR doesn't define for application calls (bodies pin `search_path`, §8). This is recorded in §17, and the test doesn't treat it as a replacement. (k) `ALTER SCHEMA ppg_auth RENAME TO …` is refused. (l) `CREATE POLICY` on `ppg_identity.users` for `ppg_owner`, then `SELECT password_hash` returns rows and an `INSERT` into `ppg_identity.sessions` succeeds, each recorded in `ddl_log` (policy) and shown to work; documents that the schema credential alone reaches identity data.<br>**C:** (e′) the same as (e) through a real `ppg_migrator` login, and each statement appears in the privileged statement log. (f) A real `ppg_backup` login reads everything and can't write or truncate. (h) `ppg_owner` and the migrator can't create roles, `ALTER DATABASE`, `ALTER ROLE … SET` or change their own `log_statement`; attempted in the disposable instance in case any unexpectedly succeeds |
| T22 | **C** | **Drift check, fail-closed:** each mutation (role attribute, membership, database permissions and settings, `ALTER SYSTEM` plus reload, disabled event trigger, disabled or dropped truncate guard, **disabled or dropped `on_unit_insert` trigger (revision 14, D7)**, changed policy or function body, extension change, column or `TRUNCATE` grant, `ppg_app` isolation default, statistics targets per D18, an extended-statistics object on a tenant table, a third event trigger, `log_ddl`'s owner changed, `ppg_ddl_logger` given login or an extra grant) makes the check fail and the app refuse service. **D12 (PO AGREED, 6 Dec 2026):** the app also doesn't report itself healthy, and service stays refused until the approved resolution restores the manifest state; restarting the app alone doesn't resume it. A failure to reach the database is recorded separately and isn't treated as schema drift (§8.4) |
| T23 | L | **Parity, split by dependency on open decisions (corrected in revision 10, when D3 and D4 were OPEN; updated 6 Dec 2026 below):**<br>(a) **Baseline:** every one of the 108 Feature 01 tests whose expected outcome doesn't depend on D3 (logout when the audit write fails) or D4 (denial records) **must pass when executed**, with its current expectation unchanged.<br>(b) **Pending D3 / pending D4:** tests whose expected outcome depends on D3 or D4 are listed by name during the port and marked `PENDING-D3` or `PENDING-D4`. They keep their current expectations as the record of today's behaviour. They aren't changed to any assumed outcome, and they **don't count toward §16** until you decide the decision they depend on. Then their expectations are updated to match that decision, and they move to (a).<br>Which of the 108 tests fall into (b) isn't known yet; the port identifies them, and the list is reviewed.<br>**Updated 6 Dec 2026:** D3 option (b) and the D4 principle are now PO AGREED. Under the rule above:<br>• Tests whose expectation depends only on those agreed choices have their expectations updated to them and move to (a).<br>• Tests that depend on details still OPEN stay in (b) and don't count toward §16. Those details are D3's failure-logging mechanism, and D4's retention, monitoring and flood controls (D5).<br>Feature 01 already revokes the session before the logout audit write, so the D3 change is expected to affect only the response and the separate failure record. That expectation is to be confirmed by the port. **Nothing has been executed or passed** |
| T24 | Restore | Restore into an isolated instance; T1–T4 and T22 pass; no sessions remain; `log_ddl`'s owner, definer mode and grants, and both event triggers, are as before the dump<br>**Revision 14 (C5, D7-03):** the restore adds no `unit.created` event and refuses no FCP row: the restored copy has the same FCPs and the same `unit.created` events as the source, which shows the rows were loaded before `on_unit_insert` existed. The Feature 01 move needs the same check |
| T25 | L and **C** | **`log_ddl` execution, both event paths tested separately** (revision 6; tiers and identities corrected in revision 7). **L** runs as the superuser with `SET ROLE`, so `session_user` is the superuser there; the migrator-identity assertions are in (5) and (8), Tier C.<br>(1) **`ddl_command_end` path (L):** under `SET ROLE ppg_owner`, `ALTER TABLE … NO FORCE ROW LEVEL SECURITY` (then restored), `CREATE POLICY`, `ALTER TABLE … DISABLE TRIGGER`, `GRANT` and `ALTER DEFAULT PRIVILEGES` each produce `ddl_log` rows with `event = 'ddl_command_end'`, the recorded role = `ppg_owner`, and the correct command tag and object identity. The same for a `CREATE OR REPLACE FUNCTION` under each function-owner role. **No error mentioning `pg_event_trigger_dropped_objects` occurs.**<br>(2) **`sql_drop` path (L):** `DROP POLICY`, `DROP TRIGGER` (a truncate guard), `DROP FUNCTION` and `DROP TABLE` (a test table with an index and a policy) each produce rows with `event = 'sql_drop'`, one per dropped object, with `original`/`normal` flags and identities that match the catalog before the drop (dependent objects included). **No error mentioning `pg_event_trigger_ddl_commands` occurs.** Record whether the same `DROP` also yields a `ddl_command_end` row from the command set or only the marker row (§8.3b). **OBSERVED (18.7): only the marker row** (revision 11). **(Revision 10)** That `ddl_command_end` fires after `sql_drop` for these commands is DOCUMENTED. **Ordering oracle (F10):** for one `DROP`, select that transaction's `ddl_log` rows (same transaction ID) and order them by `ddl_log.id`. Assert that every `sql_drop` row has a lower `id` than every `ddl_command_end` row (the marker row included).<br>• `id` comes from the table's identity sequence. Within one session, successive `nextval` calls return increasing values. Gaps are possible, but not reordering (VALIDATION REQUIRED as part of T25(2)). This oracle also depends on `ddl_log` having an identity `id` column. §3.4 implies one ("not `id` … if those have defaults"; identity-sequence `USAGE`), but the ADR doesn't define the table's columns. VALIDATION REQUIRED: confirm the column exists when T25(2) runs. If it doesn't, this oracle must be revised before T25(2) can be used (closure pass).<br>• `logged_at` (`clock_timestamp()`) is recorded but **not** used, because values written close together can be equal.<br>• **What this proves:** the `sql_drop` rows were inserted before the `ddl_command_end` rows within that transaction. That is consistent with the documented firing order. It proves nothing about other sessions or about the content of either result. The returned contents are recorded, not asserted (§18 item 16).<br>(3) **Branch safety (L):** (a) the function's source contains each event function exactly once, inside its own branch (static check of the migration file); (b) **negative control:** a test-only function that calls `pg_event_trigger_dropped_objects()` unconditionally, attached to `ddl_command_end`, makes `CREATE TABLE` fail with `39P03` (observed on 18.7). A function that calls `pg_event_trigger_ddl_commands()` attached to `sql_drop` is **RECORDED, not asserted**: on 18.7 `DROP TABLE` succeeded with no error (corrected in revision 11). Part (a) is the real protection; (c) **unknown event:** attaching `log_ddl` to `ddl_command_start` makes `CREATE TABLE` fail with the fixed `RAISE EXCEPTION` message, and the table isn't created; (d) a command that reports no objects still produces the marker row.<br>(4) **Fails closed, per event (L).** **Setup corrected in revision 7:** creating the fault-injection trigger is itself a schema change that `log_ddl` would record, and once the trigger exists the recording insert fails, so the setup would block itself. So the superuser first runs `ALTER EVENT TRIGGER ppg_ddl_end DISABLE` and `… ppg_ddl_drop DISABLE`, which aren't event-trigger commands. It then creates a test-only trigger that makes every `ddl_log` insert fail, and re-enables both event triggers (VALIDATION REQUIRED, §18 item 53). Then (a) `ddl_command_end`: `ALTER TABLE … NO FORCE ROW LEVEL SECURITY` under `SET ROLE ppg_owner` **raises an error, and the catalog still shows `FORCE` set**; `CREATE POLICY` raises an error and the policy doesn't exist; (b) `sql_drop`: `DROP POLICY` and `DROP TRIGGER` on a truncate guard **raise an error, and the policy and the guard still exist**. Each case in a fresh transaction. Teardown repeats the disable, drop, re-enable sequence.<br>(5) **No ordinary role can change logging (moved to C in revision 7; heading corrected in revision 8, because superusers can):** with a real `ppg_migrator` login (not a superuser), as itself and through each `SET ROLE`: `CREATE OR REPLACE FUNCTION ppg_privileged.log_ddl` raises "permission denied for schema"; `ALTER FUNCTION`/`DROP FUNCTION` raise "must be owner"; `INSERT`/`UPDATE`/`DELETE`/`TRUNCATE` on `ddl_log` raise "permission denied for table"; `ALTER`/`DROP EVENT TRIGGER` raise "must be owner"; **`SET ROLE ppg_ddl_logger` is refused**; calling `log_ddl()` directly fails. (In Tier L, a superuser session *could* select `ppg_ddl_logger`, so this assertion would be meaningless there.)<br>(6) **Ownership design (§8.3b):** (a) **design L (L):** with `log_ddl` owned by `ppg_ddl_logger` holding exactly the §3.4 grants, (1)–(4) pass. Then remove each grant in turn (schema `USAGE`, each column `INSERT`, sequence `USAGE` if granted) and show the covered command fails closed; this proves each grant is necessary. Prove items 1–8 of §8.3b, including whether `ppg_ddl_logger` needed `SELECT` or sequence `USAGE` and whether the firing role needs `EXECUTE`. (b) **Blast-radius check:** a test-only body change, made by the superuser, has the function attempt `SELECT` on `ppg_identity.users` and `INSERT` into another table (**L**, database-local probes), and `CREATE ROLE` (**C only**, because under design S it would actually create a role in the cluster). Under design L each fails with a permission error (and so blocks the command); under design S the same attempts are recorded as succeeding, which documents the difference. (c) **C:** creating `ppg_ddl_logger` from scratch with exactly its attributes and grants.<br>(7) **Catalog (L):** `log_ddl` is a definer function owned by the chosen role, with a pinned `search_path` and no `PUBLIC` `EXECUTE`; both event triggers are owned by `postgres`, enabled, and point at `log_ddl`.<br>(8) **Identity (C, new in revision 7):** a real `ppg_migrator` login runs (1) under `SET ROLE ppg_owner`: the rows record `session_user = ppg_migrator` and role = `ppg_owner`. This also tests the migrator's `SET` option under `INHERIT FALSE` (§3.3) |
| T26 | Application level, plus L and **C** | **Password hashing and verification in the application layer (§6.2–§6.3; redesigned 6 Dec 2026 under D2, PO AGREED).** It tests the candidate the review is evaluating (Argon2id is a candidate, not selected) and selects nothing. **The parts that need the review's settings wait for the D2 selection.** The revision 6–10 database-side parts are withdrawn: the bcrypt 72-byte truncation demonstration through `crypt`, `crypt`/SHA-crypt default checks, and database CPU benchmarking of `login`.<br>(a) **Input policy:** the application rejects any password above the length policy the review sets, measured in UTF-8 bytes, **before** hashing (a multibyte-script password is included). No input is silently truncated. If the selected algorithm has an input limit, an input that would exceed it is rejected or handled as the review specifies.<br>(b) **No password reaches the database:** with production logging settings (Tier C, alongside T18), a full login, logout, user creation and reseed leave no raw password in the server log or in any statement parameter. The database stores only the hash produced by the application. Also checked: the stored hash carries its algorithm and parameters.<br>(c) **Work factor explicit:** stored hashes carry the configured parameters, never a library default. Changing the configured parameters takes effect for new hashes, and existing hashes follow the upgrade strategy the review sets (OPEN).<br>(d) **Benchmark and exhaustion (development only, §13):** record time and memory for one hash, and for N concurrent logins through the HTTP path, at the candidate settings on this machine. Then run M parallel logins with unknown emails and record CPU, memory and latency of the application process. Results go to the review. Rate limiting (`OI-021`) is tested once it's designed.<br>(d′) **`CONNECTION LIMIT` (Tier C; NOT APPLICABLE in development, because it isn't used there, D-088; kept in case it is chosen for a pilot host; it bounds database connections, not hashing, under D2; test oracle corrected in revision 10; enforcement is "only … approximate", DOCUMENTED):**<br>  – **(d1) Sequential:** with exactly `n` `ppg_app` connections established and idle, one further `ppg_app` connection attempt is **expected** to be refused with the connection-limit error. A different result is recorded as a finding for the review; it's not taken as proof either way.<br>  – **(d2) Concurrent burst:** M simultaneous attempts. Record how many are accepted and refused, any refusals while slots were free (the documented approximation), and the peak number of concurrent `ppg_app` backends. **No exact cap is asserted.**<br>  – **(d3) Not a rate limit:** a single accepted connection calling the login path in a loop is **not** limited by `CONNECTION LIMIT`. Recorded, to show the residual §6.3 item 4 risk.<br>  – **(d4)** A superuser connection isn't counted or refused (DOCUMENTED: "never enforced for superusers").<br>(e) **Logs and transport:** neither the application log nor the server log contains a password or a token. Development database connections are loopback only. TLS is tested in the pilot design, not here.<br>The labels (d1)–(d4) are kept from revision 10 (§18 item 55 refers to (d1)) |
| T27 | **C**, plus Restore | **Backup role and sessions (§9.1), per the D10 option chosen** (moved to Tier C in revision 7: `ppg_backup` may only log in to a database named `ppg`, and option (c) changes its memberships). Run against the disposable instance's own `ppg` database:<br>(a) As `ppg_backup`: under option (c), chosen (D-083), `SELECT` on `ppg_identity.sessions` **fails** with "permission denied for table". (Under the rejected options (a) and (b) it would succeed.)<br>(b) Run the exact `pg_dump` command line from the backup procedure; the dump contains no `sessions` rows (and, if the whole table is excluded, no `sessions` table).<br>(c) Under option (c), record whether `pg_dump` needs `SELECT` on `sessions` to lock it, with data-only and whole-table exclusion.<br>(d) Adding a new table without a grant (option (c)) makes the dump fail or the drift check fail; it isn't silently skipped.<br>(e) Restore (T24): users can't use any pre-backup token |
| T28 | **C** | **Login restriction and privilege reduction for `ppg_migrator` (§8.5; new in revision 7). Validates M2, selected for the migrator (D-082); records the behaviour of the other options for the record:**<br>(a) `NOLOGIN`: a new `ppg_migrator` connection is refused. **A migrator session opened before the change is recorded as continuing or not** (the docs don't say; §8.5.2).<br>(b) Expired `VALID UNTIL`: a SCRAM login is refused; record whether an existing session continues.<br>(c) While `NOLOGIN`, a superuser can still `SET ROLE ppg_migrator` and then use its authority, which shows login restriction doesn't reduce privileges.<br>(d) **Window close procedure:** after `NOLOGIN`, the superuser ends remaining migrator backends and a catalog query shows none left.<br>(e) **Under M2 only:** after the window's memberships are revoked, a migrator login (re-enabled for the test) can't `SET ROLE` to `ppg_owner` or the function owners and can't execute `create_user`; the drift check passes in the between-windows state and fails (refuses service) while memberships are granted.<br>(f) **Under M3 only:** each split credential can `SET ROLE` only to its own roles; record what each can still reach (§8.5.3), including whether the schema-side credential alone can read `ppg_identity` rows after changing RLS.<br>(g) Each role and membership change in (a)–(f) appears in the privileged statement log and **not** in `ddl_log` (shared-object commands aren't event-trigger commands) |
| T29 | L | **FCP boundary (§4.6; new in revision 11; not run):** a user of FCP A can't read, add, change or delete FCP B's rows in the same Organization, even when the query has no filter<br>**Revision 13 (authorized access too):** the same user can read and write FCP A's rows through the test table's permissive policies, and `my_units()` lists FCP A only. |
| T30 | L | **Administrator block (§4.6):** an Organization administrator with no assignment sees zero rows of an `fcp` table and can't write<br>**Revision 13 (R13-04):** each blocked attempt through an FCP route records one `not_unit_member` denial, with `unit_id` and no caller text. |
| T31 | L | **No valid FCP (§4.6):** with no FCP, a malformed FCP ID or another Organization's FCP ID, nothing is returned or written<br>**Revision 13 (bypass attempts):** the user sets `ppg.unit_id` directly to an FCP of the same Organization they are not assigned to, as a compromised application could: nothing is returned or written. The setting does not carry into the next transaction on the same connection.<br>**Revision 13 (R13-05):** the same connection is reused after a commit, after a rollback and after an error in the middle of a request: no Organization or FCP setting survives into the next transaction. Forged `ppg.org_id` and `ppg.unit_id` values (another Organization, another FCP, a malformed value, a session that ended) give no rows and no writes. |
| T32 | L | **Cross-FCP links (§4.6):** a child record can't point to a parent in another FCP. The error is the same as for a parent that doesn't exist |
| T33 | L | **Uniqueness per FCP (§4.6):** the same unique value can exist in two FCPs<br>**Revision 13 (R13-08, C13-01; D-065, D-066):** an FCP code is unique across PPG: another Organization can't use it, and the answer doesn't say which Organization holds it. Changing an FCP's code, Organization, ID or creation columns is refused, also directly as `ppg_provisioner`; deleting an FCP is refused for every role except the table owner and superusers, the two privileged exceptions of §3.6. A direct `UPDATE` of `ppg.units.name` as `ppg_app` is refused (R13-17). For `ppg_app`, a name correction works only through `correct_unit_name` (`SET ROLE ppg_provisioner` fails; R13-13), needs a reason, writes one `unit.name_corrected` event, and is refused for a member who isn't `org_admin`. Under your W6-3 answer (option (b)): `ppg_app` can read only `id`, `organization_id`, `name` and `code` of `units`; a `SELECT` of `created_at` or `created_by` as `ppg_app` is refused. |
| T34 | L | **Assignment approval (§4.6.2):** an unapproved assignment gives no access. Nobody can approve their own request or an assignment for themselves. `ppg_app` can't write assignments directly.<br>**Revision 12 (D-094, Compassion/FCP profile):** the Organization administrator can never approve an assignment, even when the PF is absent. Deputy-PF cases, written now because D-094 decides the route: (i) a deputy PF named in advance approves while the PF is absent, within the time limit, and the approval gives access and writes an audit record naming the deputy; (ii) a person not named in advance as deputy is refused; (iii) an approval after the time limit is refused; (iv) the deputy can't approve their own request or an assignment for themselves. The test sets the time limit to a test value, because the real value and who names the deputy are OPEN; those parts of the test are fixed once they are decided<br>**Revision 13 (§4.6.9):** (v) an Organization administrator can be neither requested nor approved as FCP staff (D-094 (2)); (vi) a member who is not `org_admin` cannot request; (vii) `may_approve_unit` as shipped returns `false`, so nothing can be approved until W6-1 (the deputy cases (i) to (iv) use the test-only version); (viii) each step writes one audit event with `unit_id`, and when the audit write is made to fail, a request or approval leaves nothing changed; (ix) once set, the approval columns cannot be changed, even by `ppg_provisioner`: a second update of `approved_at` or `approved_by` is refused, tested on its own (R13-07); and a direct update, as `ppg_provisioner`, of `user_id`, `organization_id`, `unit_id`, `role`, `requested_at` or `requested_by` is refused, each column tested separately (R13-07).<br>**Revision 13 (corrections after Codex's review, R13-02, R13-03, R13-06, R13-07, R13-09):** (x) self-request and self-approval are refused through every function and by direct `INSERT` or `UPDATE` as `ppg_provisioner` (test-only `SET ROLE`); (xi) approving or removing another Organization's assignment is refused, with the same answer as for one that doesn't exist; (xii) in two concurrent sessions, a request for a member and that member's promotion to administrator (a test-only promotion function that takes the same lock) can't both succeed, and the same for an approval; (xiii) a PF approver (test-only `may_approve_unit`) can't approve an assignment for an administrator, although the PF has no Organization context; (xiv) a `NULL` requester is rejected; each refusal writes one `assignment_not_allowed` denial; (xv) every check in §4.6.9 "Who checks what" is tested both through the function and by direct writes as `ppg_provisioner`, including an `UPDATE` with and without matching `SELECT` visibility; (xvi) `ppg_app` can't reach `ppg_provisioner`'s rights except through the functions: it is not a member of that role, and `SET ROLE ppg_provisioner` fails (R13-13). |
| T35 | L | **Removal (§4.6.4):** after an assignment is removed, the next statement returns nothing<br>**Revision 13:** removal by the Organization administrator (W6-4) ends access from the next statement; so do logout, session expiry and removal from the Organization.<br>**Revision 13 (R13-01):** with W6-5 approved and the D-078 mechanism designed: when the audit write is made to fail, the removal still commits, the function reports the failed audit write, the application writes the failure record, and only the audit sub-step is undone. Any other error aborts the removal. |
| T36 | L | **Each guard alone (§4.6.5):** each guard still works when the other is removed in a test copy, so each is proven separately. **Also (R11-01):** a test-only role that holds `SELECT` and `INSERT` on an `fcp` table but has no policy on it sees zero rows and can't insert (default deny under FORCE) |

## 15. Risks (register)
| Threat | Mitigation | Remaining |
|---|---|---|
| (a) Accidental mistakes | RLS with the verified context; column permissions; composite foreign keys; registry; normalization; N3 backstop; `READ COMMITTED` in the transaction helpers | Low **if** the tests pass; misclassification by review only; approximate table sizes |
| (b) Compromised app or injection | Bind parameters; verified context; no identity access; database-side session issue and verification (password checking moved to the application under D2; login redesign OPEN, §6.2); verified denials; statistics views filtered by RLS and ownership (§4.5, expected); context functions refuse non-`READ COMMITTED` transactions (PROPOSED) | **Bearer-token risk.** **`EXPLAIN` estimates can act as a frequency oracle for guessed values across tenants; table sizes and activity counters are visible** (§4.5; D18). **Revocation isn't guaranteed against it:** statements and cursors already running at the revocation finish on their old snapshot, for as long as it chooses, because it controls its own timeouts; a `REPEATABLE READ` transaction would keep a revoked session's access, including writes, without the isolation check; the check is adopted (D-086) and T11(g)–(i) validates it (§5.1). **Application CPU and memory exhaustion through login floods** (§6.3; under D2 hashing runs in the application). **Under D2, a compromised application handles every password presented to it, and may reach stored hashes through the login redesign's path** (§6.2, for the review). Denials can be left out |
| (c) `ppg_owner` and `ppg_migrator` | D9 controls (custody, time-limited login, review); `ddl_log` (fails closed on both event paths); statement logs; drift check; backups | **Full effective authority over PPG data, identities, sessions, audit and security code (§3.6).** It can defeat RLS, impersonate users, fabricate audit rows, remove the isolation check from the context functions, and truncate after removing the guard (deterrence only). **Detection and recovery, not prevention** |
| (c) Superuser, OS administrator, host | Break-glass; encryption; custody | Not preventable; logs not tamper-evident. **They can see tokens in transit inside the database server** (§6.3 item 5). Under D2, passwords no longer reach the database server; whoever controls the application host can see them. Under design S, a flaw in `log_ddl` runs as superuser; under design L it's limited to inserting into `ddl_log` (§8.3b) |
| (c) Backup role | D9 custody; D10 | A stolen `ppg_backup` credential reads all tenant data and password hashes, but not session hashes under D10 option (c), chosen (D-083; T27 validates it). Under the rejected options (a) and (b) it could, and excluding sessions from the dump wouldn't have changed that (§9.1) |
| Network path (pilot) | Loopback only in development; TLS with certificate verification for the pilot (PROPOSED) | Tokens (and any hashes the login redesign sends) in clear text on any non-TLS database path; passwords on any unprotected client-to-application path (§6.3) |
| Trusted-function bugs | Allow-list; three owner roles (four under design L); policy backstops; review | Medium until reviewed and tested |
| Statistics inference after a compromise (D18, revision 11) | Option (c): statistics off and cleared for named free-text columns; money in `numeric` (§4.5) | Organization and FCP ID estimates, table sizes and activity counters stay visible to `ppg_app`. **Accepted** (D18) |
| Test harness touching real instances | Tiers with interlocks (§14.1); database creation and removal confined to Tier P (development instance; never forces a drop; removes only databases it created in the same run) and the Tier C provisioning path (disposable instance only; mutually exclusive markers; removes nothing individually, deletes only the data directory it created; **automatic deletion disabled until §18 item 63 is shown**); **teardown and deletion only after a verified evidence export** (revision 10) | Interlock bugs; a leftover test database or scratch directory after a failure (listed for the operator, never removed automatically); **a bug in the shared lifecycle library would affect both paths** (§14.1; the shared library is decided, D-092, with tests for both paths); **the Windows time-of-check to time-of-use gap in Tier C deletion is reduced, not eliminated**; for development, evidence location and retention are decided (D-090); pilot retention (`OI-011`) and stronger tamper-evidence stay OPEN; mitigated by the multi-condition checks and code review |

## 16. Acceptance and closure
> **Sequence note (12 Dec 2026).** "Ready to implement" below comes **after** the local trial, because the trial produces evidence that D8 and D18 need. Review has two stages (Product Owner, 12 Dec 2026): Codex reviews the design for development, and an outside specialist reviews before the pilot. Separation between FCPs inside one Organization was decided in principle on 12 Dec 2026: each FCP is a protected boundary, enforced in the database (D-062, `DECISION_LOG.md` §2.11). **Revision 11 adds it as §4.6 (PROPOSED), with tests T29–T36.** §5 and §7 list the FCP context functions (revision 11). Their grants, the `fcp` registry class and the assignment functions are still to be designed (§7.4), before formal approval. *(Superseded by revision 13: they are designed in §4.6.9. What remains open is W6-1 to W6-6, P-C1 and the D-078 failure-record mechanism. You answered W6-1 to W6-6 and P-C1 on 16 Dec 2026; still open: `OI-029` and `OI-103`, which W6-1 and W6-2 wait for, and the D-078 mechanism.)*

- **Ready to implement when:** the ADR is formally approved (PO AGREED decisions don't count as ADR approval), and the parts of D1–D18 still OPEN are decided (§19), except the values that D-079 and D-087 say are measured during implementation. *(Up to revision 12 this line also required the independent review of §6–§8, including the D2 selection and the login redesign, before implementation. Under option (b) that review comes after; see the next point.)*
  - **Revision 13: review timing decided 15 Dec 2026, option (b)** (`DECISION_LOG.md` §2.20, D-097). The outside specialist reviews once, **after** implementation, so the independent review of §6–§8 in the line above is no longer a condition for starting. Implementation uses the provisional application-layer scrypt scheme (§6.2). The final password method (algorithm, work factor, settings, input policy and rehash rule) is implemented only after the specialist's review selects it, and its tests are then rerun. Codex reviews the design before implementation, as the 12 Dec 2026 note above says. You confirmed on 16 Dec 2026 that "the password parts" means the final password method only (§2.20).
  - **Revision 14:** "ready to implement" also needs your approval of the connector version (A-4, **PENDING**: `pg` 8.23.1 recommended, not approved; `DECISION_LOG.md` §2.23), the installation and the D-076 branch (A-7), and the implementation itself (A-8). The outside specialist (A-5) isn't a condition for starting under option (b), but must be engaged before the review it does.
  - **FCP design conditions (revision 13):** your answers to W6-1 to W6-6 and P-C1 are recorded (16 Dec 2026, `DECISION_LOG.md` §2.21). The parts that depend on open work aren't built until it is settled: approvals need the PF recognition W6-1 waits for (`OI-029`), role values need `OI-103` (W6-2), and removal after a failed audit write (W6-5) needs the D-078 mechanism.
- **Feature 01 database-level isolation is met when:**
  - T1–T22, T23(a) and T25–T28 pass in their tiers (including Tier P provisioning, evidence export and teardown, §14.1)
  - **revision 14:** T29–T36 pass as well. The FCP boundary exists before the merge (W6-6, D-098), and your closure rule of 15 Dec 2026 makes T29–T36 part of `OI-017` (master plan, workstream 4)
  - T23(b) is empty and the failure-record parts of T14 and T16 are resolved. **Updated 6 Dec 2026:** D3 option (b) and the D4 principle are PO AGREED, so the tests that depended only on those choices are updated and leave (b). **This criterion is still not met** while D3's failure-logging mechanism or D4's open details (retention, monitoring, flood controls under D5) remain OPEN, and none of the updated tests has been executed
  - `check` and `check:cluster` both pass
  - a Codex review finds no open Critical or High issue
  - the T18 log inspection, the T26 benchmark and the memory measurements are recorded
  - the README states §15
  - you accept it

  The merge remains **a separate decision**.
- **`OI-017` stays OPEN.** You decided on 15 Dec 2026 to split it (D13 in part): the hosting, storage and authentication providers move to `OI-124` (D-074). `OI-017` may close once this ADR is approved and Feature 01 database-level isolation (above) is met and accepted, with a Decision Log entry. The merge remains a separate decision.
  - **Revision 14 (C2, after Codex finding R14-02): your stricter closure rule of 15 Dec 2026 applies** (`06_EXECUTION_READINESS/OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md`, start of the file). `OI-017` isn't marked GREEN or CLOSED until all of these hold:
    - all seven workstreams are complete and VERIFIED;
    - every Critical and High finding is resolved;
    - every required test has passed;
    - the independent security review is complete;
    - this ADR is approved;
    - all closure evidence is recorded;
    - you have reviewed that evidence and approved the closure explicitly (A-9).

    That rule is stricter than D-074. *(Recorded in the Decision Log on 16 Dec 2026 as D-101, §2.26.)*
- **Pilot deployment** additionally requires:
  - a host supporting the §3, §8 and §11 controls (enforced RLS, non-bypass roles, `pgcrypto` only if still needed after the login redesign, logging settings, event triggers or an equivalent, database ownership by a non-application role, `pg_hba` or equivalent controls, **TLS with certificate verification**)
  - the password work factor re-benchmarked on the pilot host (§6.3)
  - `OI-021`, `OI-022` and `OI-034`
  - an independent security review
  - `OI-004` and D-050
  - T24 and T27
  - a **separate pilot authorization**
- **Production** is a further separate authorization.

## 17. Remaining blockers, risks and open technical questions
> **Revision 12 (after the Codex review R12-11): §19 is the complete register of the parts of D1–D18 still open.** The lists below cover blockers, risks and technical questions, not every open detail. Open details recorded in §19 include: D2 (the final algorithm and settings, after the outside review); D3 (the failure record's mechanism); D4 and D5 (the limits and thresholds, after measurement); D6 (the allow-list entries); D7 (the trigger-or-function comparison); D9 (the controls of `ppg_backup` and `postgres`); D10 (backup tooling and key custody); D11 (the driver version assessment and the pilot host); D13 (the ADR's identifier and location); D15 (the `audit_events` role matrix); D16 (the accounts and roles feature design); D18 (the named free-text columns per feature). Outside §19: whether the FCP boundary must exist before the Feature 01 merge (§4.6.7; **decided 16 Dec 2026: yes**, W6-6), and the deputy-PF details of D-094 (§4.6.2). **Revision 13:** the FCP design's questions W6-1 to W6-6 and P-C1 (§4.6.9), answered by you on 16 Dec 2026, and the D-078 failure-record mechanism that W6-5 needs (still open). **Revision 14:** D13's identifier and location are decided (D-099); D11's driver version is recommended (`pg` 8.23.1) but **not approved (A-4 PENDING)**; for D14 a brief is written and nobody is engaged (A-5 PENDING).

**Blockers:**
1. ADR approval; the independent review (the D2 selection and the login redesign, §6.2; D14; **revision 13: after implementation, option (b), §16**); the still-OPEN parts of D1–D18 decided (§19). *(Revision 12: the parts for your decision are decided, D-075 to D-096, except the ADR's identifier and location. The kind of reviewer is decided, D-095; nobody is engaged.)* *(Revision 14: the identifier and location are decided, D-099; the connector version waits for A-4; the specialist waits for A-5.)*
2. The claims in §18 need a running PostgreSQL, **which needs your separate installation approval.** The local trial of 15 Dec 2026 observed some of them (§18 note).
3. ~~The minimum version depends on D2.~~ **Resolved by D2 (6 Dec 2026):** password hashing is no longer in the database, so the version no longer depends on D2. The version is now 18 or later (D11 part 1, 15 Dec 2026).
4. N3's reliability (§4.4).
5. Whether firing `log_ddl` or trigger functions needs `EXECUTE` could force a grant change.
6. **Resolved 15 Dec 2026:** T19 ran in the local trial; you accepted its evidence and chose option (c) (§4.5, D18). T19(iv) still runs at step G.
7. **Resolved 15 Dec 2026:** T25(6) passed in the local trial, and you chose design L (§8.3b, D8).
7a. **The test arrangement in §14.1 (Tier P, the identity rule, the larger Tier C, and from revision 8 the separate Tier C provisioning path and its interlock profile; from revision 10 the run evidence export, its storage location and retention, and any later enabling of Tier C automatic deletion) was approved on 15 Dec 2026 (D-089, D-090)**, with Tier C automatic deletion kept off until item 63 is demonstrated. Building the harness still waits for the ADR's approval and gate G.
7b. **Resolved for the migrator (D-082): option M2** (§8.5.3). The controls of `ppg_backup` and `postgres` stay OPEN. The migration procedure and the drift check's between-windows manifest depend on it.
8. The Feature 01 merge stays blocked by the Codex High finding until §16 is met; pilot deployment stays blocked by §16.

**Open technical questions (not decisions):**
- **(Revision 11)** Whether a restore or a major-version upgrade brings back statistics for a column named under D18 (§4.5).
- **(Revision 11)** Whether the FCP boundary (§4.6) must exist before the Feature 01 merge. **Your decision: yes, before the merge** (W6-6, 16 Dec 2026; §4.6.7).
- **(6 Dec 2026, from D2)** The login redesign under application-layer verification (§6.2): how the application obtains the stored hash, how a session is issued only after a successful check, what a compromised application gains, and how `create_user` and the reseed store application-computed hashes. For the independent review.
- **(6 Dec 2026, from D3)** The secure mechanism for recording a logout audit-write failure: its reliability, access controls, integrity, retention and monitoring (§7.5).
- Whether N3 should also create an audit event.
- The test-only fault-injection seam needs a mechanism provably unreachable in production builds (reviewed during implementation).
- Whether `login`/`logout` need the isolation check (§5.1). The check itself is adopted for the context functions (D-086).
- Whether `ppg_app` gets a `CONNECTION LIMIT` (§6.3). *(Revision 12: not in development, D-088.)*
- The superuser-side check for long-running `ppg_app` transactions (§5.1): who runs it, the threshold, and whether it only alerts or also cancels or terminates (no approved design; revision 10). *(Revision 12: D-087.)*
- **(Revision 10; no longer open)** The acceptable revocation guarantee was decided on 15 Dec 2026: R1 plus R3 plus the monitoring bound (D-086, D-087; §5.1).
- Memory headroom and run time for the larger Tier C on 8 GB.
- Whether existing sessions survive `NOLOGIN` or an expired `VALID UNTIL` (T28); the window-close procedure assumes they may.
- Whether migration windows are also application downtime: under M2 the drift check refuses service while memberships are granted (§8.5.3). *(Revision 12: yes, accepted under D-082.)*
- **(No longer open)** Tier P versus a single pre-created test database (§14.1): **per-run Tier P was chosen on 15 Dec 2026 (D-091).** The single-database alternative had no safe reset procedure (§14.1, "Cleanup under this alternative").
- **(Revision 9; procedure added in revision 10)** Capturing run evidence before teardown is a precondition of Tier P teardown and Tier C deletion, approved with the test arrangement (D-089; §14.1, "Run evidence preservation"). For development, the storage location and retention are decided (D-090: as in the trial). **Still OPEN:**
  - retention for the pilot (`OI-011`)
  - whether stronger integrity than local hashes is needed (signing, off-host copy)
- **(Revision 9)** Whether a function at the same name in a different surviving schema could ever be reached by name resolution in application calls or function bodies (T21(j), "not tested"); the ADR doesn't define application-side resolution.
- **(Revision 9)** Whether `PUBLIC` gets `EXECUTE` on functions `ppg_owner` creates (default-privilege scope in §3.5; recorded by T21(j3)).
- **(Revision 8; no longer open)** Tier P and the Tier C provisioning path share one lifecycle library, with tests for both paths (D-092; §14.1).
- **(Revision 8)** Whether the schema-owner reach in §8.5.5 (destroying the security-function schemas; reaching identity data through its own policies) is accepted as detection-only, or whether a different ownership layout (for example a separate owner for `ppg_identity` or the function schemas) should be studied under D8/D9. **Not proposed or adopted here.** *(Revision 12: accepted for development as detection only, D-093.)*

## 18. Claims needing validation on a live PostgreSQL installation
> **Observed in the local trial (revision 11; 15 Dec 2026, PostgreSQL 18.7, reduced copy of the design; OBSERVED, not a pass of the full tests):**
> - **As expected:** items 1, 2, 3, 4, 6, 14, 15, 17, 18, 22, 47, 48, 49 and 51; item 19 for the `SET ROLE` role (`session_user` under a real migrator login is still a Tier C test).
> - **Different from this ADR:** item 5 (old statistics stay until cleared), item 13 (no error for `pg_event_trigger_ddl_commands()` during `sql_drop`) and item 16 (no command rows for `DROP` at `ddl_command_end`).
> - **Leakproof marks (item 4):** `texteq`, `text_ge`, `text_lt` and `uuid_eq` true; `numeric_eq` and `numeric_gt` false.
Grouped. **D** = DOCUMENTED (live test still confirms it), **S** = SOURCE-LEVEL, **U** = unverified (neither docs nor source checked for this revision).

**Statistics (§4.5; T19)**
1. (D, S) `pg_stats` shows no rows to `ppg_app` (or the function owners) for RLS-enabled-and-forced tables, via the `row_security_active()` filter, even though they hold column `SELECT`.
2. (D, S) `pg_stats_ext` and `pg_stats_ext_exprs` show no rows to roles that don't own the table, and none under active RLS.
3. (S) `row_security_active()` stays true for `ppg_app` after `SET row_security = off`.
4. (S) `EXPLAIN` estimates for `ppg_app` under RLS still use all-tenant statistics for leakproof operators; which operators in PPG queries are leakproof.
5. (S) `SET STATISTICS 0` stops `ANALYZE` collecting the column, and the planner then uses default estimates (no value-dependent difference). Its planning cost. **OBSERVED (18.7), revision 11:** collection stops, but the statistics already collected stay, and estimates keep differing until `pg_clear_attribute_stats` clears them; after that, no difference. Planning cost: one plan recorded on 10,000 synthetic rows only.
6. (U) Cumulative statistics views (`pg_stat_user_tables` and similar) are readable by `ppg_app` for all tables.

**Revocation (§5.1; T11)**
7. (D) `READ COMMITTED` takes a new snapshot per statement; `REPEATABLE READ` keeps one per transaction.
8. (U) `STABLE` functions see the calling statement's snapshot; `statement_timestamp()` advances per statement inside a transaction.
9. (U) `ppg_app` can override `statement_timeout`, `idle_in_transaction_session_timeout`, `transaction_timeout` (17 or later) and `default_transaction_isolation` in its own session.
10. (U) `current_setting('transaction_isolation')` inside a definer function reports the calling transaction's level.
11. (U) A cursor keeps its original snapshot after a revocation commits.
12. (U) `CONNECTION LIMIT` on `ppg_app` can't be changed by `ppg_app`.

**Event triggers and `log_ddl` (§8.3b; T25)**
13. (D, partly contradicted on 18.7) The manual says each function raises an error outside its own event. **OBSERVED on PostgreSQL 18.7** (trial run `20261215T094621Z-22e858df`): `pg_event_trigger_dropped_objects()` at `ddl_command_end` raises `39P03`, as documented; `pg_event_trigger_ddl_commands()` during `sql_drop` raises **no** error. The design relies on neither error: `log_ddl` branches on `TG_EVENT`, and T25(3)(a) checks the branches.
14. (U) An error in a `ddl_command_end` or `sql_drop` function aborts the command and its transaction (tested per event).
15. (U) `TG_EVENT` and `TG_TAG` hold the expected values in each path.
16. **(Split in revision 10 into documented firing and unverified output.)**
    - (D) **Firing order:** "The `sql_drop` event occurs just before the `ddl_command_end` event trigger for any operation that drops database objects" (`Event Trigger Behavior`).
    - (D) **Which commands fire:** the event-trigger firing matrix marks `DROP FUNCTION`, `DROP POLICY`, `DROP TABLE`, `DROP TRIGGER` and `DROP SCHEMA` as firing both `ddl_command_end` and `sql_drop` (version 16).
    - (D) **Timing:** `sql_drop` runs "after the objects have been deleted from the system catalogs, so it's not possible to look them up anymore".
    - (D) **The two functions:** `pg_event_trigger_dropped_objects()` "returns a list of all objects dropped by the command"; `original` is "True if this was one of the root object(s) of the deletion"; `normal` is "True if there was a normal dependency relationship in the dependency graph leading to this object". `pg_event_trigger_ddl_commands()` "returns one row for each base command executed".
    - (U) **Not documented:** whether `pg_event_trigger_ddl_commands()` returns any row for a `DROP` command at `ddl_command_end`, and if so with which columns and values. Also the exact rows, and `original`/`normal` flags, that `pg_event_trigger_dropped_objects()` reports for each PPG `DROP` (dependent indexes, policies, triggers, sequences). T25(2) records both; the `log_ddl` marker row covers an empty result.
    - **OBSERVED (18.7), revision 11:** for `DROP POLICY`, `DROP TRIGGER`, `DROP FUNCTION` and `DROP TABLE` it returned **no rows** at `ddl_command_end`, and `log_ddl` wrote its marker row each time. `pg_event_trigger_dropped_objects()` reported each dropped object, with `original` true for the dropped object and false for the dependent index and policy. The `sql_drop` rows came before the `ddl_command_end` rows.
17. (U) Definer mode is allowed for event-trigger functions; an event trigger can call a function owned by a non-superuser; the firing role doesn't need `EXECUTE`.
18. (U) `ppg_ddl_logger`'s minimum privileges are exactly those in §3.4 (no `SELECT`, sequence `USAGE` only if needed); it can call the event-trigger functions through `PUBLIC`'s default `EXECUTE`.
19. (U) `session_user` and `current_setting('role')` inside a definer function give the login role and the `SET ROLE` role.
20. (U) `event_trigger` functions can't be called directly.
21. (U) Event-trigger coverage as listed in §8.3.
22. (U) `pg_dump`/restore preserves `log_ddl`'s owner, definer mode, grants and the event triggers.

**Passwords (§6.3; T5, T26)** (revised 6 Dec 2026 under D2; numbering kept)
23. (D) bcrypt maximum input 72 bytes; SHA-crypt "unlimited"; default bcrypt cost 6; SHA-crypt default 5,000 rounds (pgcrypto, version 18 docs). **No longer checked on the database build** (D2). Kept as background, relevant only if the review selects one of those algorithms for the application, whose library's own limits and defaults are then checked.
24. (U) Hash time, memory and concurrent CPU load at the candidate settings **in the application process** on this machine (and later on the pilot host) (T26(d)).
25. (U) Database crypto availability and OpenSSL, **only for `pgcrypto` functions still in the design** after the login redesign. The legacy-provider, built-in-crypto and SHA-crypt checks are withdrawn (D2).

**Backup (§9.1; T27)**
26. (D) `ACCESS SHARE` locks need `SELECT` (or ownership or superuser).
27. (U) Whether `pg_dump` locks a table whose data is excluded; the behaviour of `--exclude-table-data` and `--exclude-table` with `pg_read_all_data` and with explicit grants.

**Carried over from revision 5 (unchanged)**
28. RLS `WITH CHECK` runs before unique and foreign-key checks.
29. Integrity checks bypass RLS, and composite foreign keys give identical `23503` errors.
30. `CONNECT` is checked only for the login role.
31. `SET ROLE` works under `INHERIT FALSE, SET TRUE` (16 or later).
32. `pg_hba` database regular expressions (16 or later); first-match behaviour as specified; `local` lines on Windows.
33. Whether trigger functions need `EXECUTE` when they fire.
34. Identity-column inserts and sequence `USAGE`.
35. `DELETE … RETURNING` under RLS needs no `UPDATE`.
36. Concurrent `DELETE` behaviour.
37. Truncate guards fire for cascaded truncation.
38. `session_replication_role` is superuser-only.
39. `VALID UNTIL` and `NOLOGIN` toggling work as described for SCRAM logins.
40. Per-role `log_statement` can't be overridden by non-superusers.
41. Parameter and `DETAIL` suppression in logs.
42. The order and messages of permission errors.
43. `RESET ALL` with the driver, and the isolation level resetting on pooled connections.
44. The catalogs the drift check needs are readable by `ppg_app`.
45. The cost of per-statement session verification.
46. Memory for one and two instances on 8 GB.

**Added in revision 7**
47. (D, S) Under FORCE, the owner is subject to RLS, so `row_security_active()` is true for `ppg_owner` on tenant tables and all three statistics views hide them from it (S10, S11).
48. (D, S) `ppg_backup` gets no `pg_stats_ext`/`_exprs` rows (not the owner) even though RLS is never active for it.
49. (U) `has_column_privilege()` counts `pg_read_all_data`, so `ppg_backup` sees `pg_stats` rows.
50. (D) A superuser session can `SET ROLE` to any role ("If the session user is a superuser, any role can be selected"); (U) this includes `NOLOGIN` roles, and after `SET ROLE` the bypass attribute and ownership checks follow the role selected, not the superuser.
51. (U) `ANALYZE` and `CREATE STATISTICS` run inside a transaction block, and rolling back removes the statistics object and the control table.
52. (D) A template copy doesn't carry database-level permissions or `ALTER DATABASE` settings; `CREATE DATABASE` fails if another session is connected to the template; `DROP DATABASE` without `FORCE` fails if anyone is connected.
53. (D, partly) Event triggers don't fire for commands on databases, roles or event triggers (stated for `ddl_command_start`; the `ddl_command_end` text refers to "this same set of commands"); (U) `ALTER EVENT TRIGGER … DISABLE` stops `log_ddl` firing in that database until re-enabled.
54. (U) Existing sessions continue after `NOLOGIN` or after `VALID UNTIL` passes (the docs don't say either way).
55. (D) `VALID UNTIL` is "an expiration time for a password only, not for the role per se" and "not enforced when logging in using a non-password-based authentication method"; (D) `CONNECTION LIMIT` "is never enforced for superusers". (D, added in revision 10) It "is only enforced approximately" and counts only "normal connections"; (U) the sequential refusal in T26(d1).
56. **(Corrected in revision 10.)** Schema ownership and function ownership are separate:
    - (D) Owning a schema doesn't make a role the owner of the functions in it; each function has its own owner (§3.5).
    - (D) To drop a single function, "the user must be the owner of the function" (`DROP FUNCTION`).
    - (D) The schema owner **can** drop the whole schema, "and thereby all contained objects … even if they do not own some of the objects" (`DROP SCHEMA`). That is schema-level authority, not function ownership.
    - (D) After `SET ROLE`, "permissions checking for SQL commands is carried out as though the named role were the one that had logged in originally" (`SET ROLE`). So a role that can `SET ROLE` to the owner acts as the owner. (U) Whether a member that **inherits** the owner's privileges, without `SET ROLE`, can also drop the owner's objects is not re-checked in this revision (F11).
    - (PPG design, §3.3) `ppg_owner` is **not** a member of `ppg_security`, `ppg_provisioner` or `ppg_audit_writer`, so it can't act as their owner through membership. `ppg_migrator` can `SET ROLE` to each of them (no inheritance) and then acts as owner (§3.6).
    - (U) **Not claimed:** that schema ownership alone lets `ppg_owner` drop an individual function owned by another role. The documentation doesn't say so.
    - (U, source-level indication, **unverified**; F4) There is a recollection, not re-checked against the source for this revision, that PostgreSQL's drop path also accepts the owner of the containing schema. **It isn't relied on either way.**
    - **For risk purposes (F4):** until T21(j2) produces execution evidence, treat a same-named replacement by `ppg_owner` alone as **possible**. The documentation-based expectation of refusal is kept as the test's expectation, not as a proven control.

**Added in revision 8**
57. (U) A database created from a template that disallows connections is itself created with connections allowed and not marked as a template (T3a checks it).
58. (D) "To rename a schema you must also have the `CREATE` privilege for the database"; `CREATE SCHEMA` needs `CREATE` on the database. So `ppg_owner` can neither rename nor recreate its schemas (T21(i), (k)).
59. (U) If the server allows the single drop in T21(j2), which the documentation doesn't establish (item 56), or in the migrator-path variant, `ppg_owner` can create a function at the same qualified name in the surviving schema `ppg_api` and grant `EXECUTE` on it to `ppg_app`, and the drift check flags the owner, body and permission change (T21(j); corrected in revision 9: revision 8 tied this to the schema-level drop, after which the schema doesn't survive).
60. (D) Role settings set without `IN DATABASE` apply "for all databases", so `ppg_app`'s settings (§10) apply in a provisioned test database without being reapplied.
61. (D) "When a superuser chooses to `SET ROLE` to a non-superuser role, they lose their superuser privileges"; (U) `RESET ROLE` restores them in the same session.
62. (U) The Tier C profile's checks (`data_directory`, `pg_postmaster_start_time()`, the two markers) are readable by the harness's superuser connection as described in §14.1.

**Added in revision 9**
63. (U) The harness runtime on Windows can resolve a directory's final path from an open handle, read its volume serial, file ID and owner SID, detect every reparse-point type (symbolic links, junctions, mount points, cloud placeholders) without following it, and delete a tree without following links, by or relative to a held handle (Tier C deletion safeguards, §14.1). **Until this is demonstrated, automatic deletion stays disabled** (revision 10). Even then, the time-of-check to time-of-use risk is reduced, not eliminated.
64. (U) PostgreSQL on Windows leaves no `postmaster.pid` after a clean stop, and creates junctions only under `pg_tblspc` (none expected in Tier C).

## 19. Decisions (updated 16 Dec 2026, revision 14: D-097 to D-099 and A-2 recorded; A-4 and A-5 PENDING; named details OPEN)
**Status values:**
- **PO AGREED:** the whole decision is agreed.
- **PO AGREED (principle); … OPEN:** a principle is agreed and named parts are still OPEN.
- **OPEN:** nothing is agreed.
- **PO DECIDED** (revision 11): decided by you on 15 Dec 2026 (`DECISION_LOG.md` §2.18; D-071 to D-074).
- **PO DECIDED** (revision 12): the answers of 15 Dec 2026, later (`DECISION_LOG.md` §2.19; D-075 to D-096).

None of these means the ADR is approved or anything is implemented or tested (§2a). Revision 10's earlier wording, "status unchanged: all OPEN", was accurate until 6 Dec 2026.

| # | Decision | Status |
|---|---|---|
| D1 | Organization-name uniqueness. **Agreed:** display names globally unique across PPG, case-insensitive, after trimming leading and trailing spaces and collapsing repeated internal spaces; the immutable `organization_id` UUID is the identity **Decided 15 Dec 2026 (D-077):** a disabled or deleted Organization's name is not reused by another Organization. | **PO DECIDED (D-052, D-077)** |
| D2 | Password hashing and verification. **Agreed:** in the application layer, not inside PostgreSQL; database-side `pgcrypto`/`crypt`, bcrypt or SHA-crypt verification is not the architecture (P1–P4 withdrawn, §6.2). **Not selected:** Argon2id is a candidate only. The algorithm, work factor, configuration, password-length/input policy, upgrade strategy and related operational controls need the independent security review (D14). The login redesign follows from it (§6.2). The §6.3 constraints are revised for the application layer **Decided 15 Dec 2026 (D-096):** Argon2id is the candidate for the outside reviewer (D14) to assess, with explicit settings, a byte limit and no silent truncation, an upgrade rule, and measurements on this PC and on the pilot host. | **PO AGREED (principle); candidate PO DECIDED (D-096); final selection and settings after the outside review** |
| D3 | Logout when the normal audit write fails. **Agreed: option (b)** (§7.5): revoke the session anyway; separately try to record the logging failure through a secure mechanism; monitor and investigate; tell the user the session ended but the normal audit record couldn't be saved; never report that it was written. Option (a) (strict atomicity) isn't adopted **Decided 15 Dec 2026 (D-078):** option (b) is kept; the failure record's database version is designed during the move to PostgreSQL and checked by the outside reviewer. | **PO DECIDED (D-054, D-078); who investigates, who reads, retention, deletion and alerting OPEN** |
| D4 | Denial records. **Agreed principle:** record relevant authorization denials with actor, action, resource reference, timestamp and a standardized reason where available; never raw caller text, passwords, tokens, secrets or unnecessary sensitive data; protect the records by access control. §8.1's cell-level design stays PROPOSED **Decided 15 Dec 2026 (D-079):** no flood-limit numbers yet; real traffic is measured first, then engineering proposes limits and alert thresholds for your approval; retention follows `OI-011`. | **PO DECIDED (approach, D-079); the limits, monitoring and retention values OPEN** |
| D5 | Denial flood-cap values. **Decided 15 Dec 2026 (D-079):** no numbers yet; measured first, then proposed for your approval. | **PO DECIDED (approach, D-079); the values OPEN** |
| D6 | The allow-list, including revoking other users' sessions. **Decided 15 Dec 2026 (D-080):** a strict allow-list; revoking other users' sessions only with a documented business and security need; each entry names who may do it, to what, with which checks and which audit record. | **PO DECIDED (D-080); the entries OPEN** |
| D7 | `unit.created` written by a trigger. **Decided 15 Dec 2026 (D-081):** no trigger for now; a trigger is first compared with writing the record inside the function. **Decided 16 Dec 2026, after the comparison (`../PPG_OI-017_D7_UNIT_CREATED_AUDIT_OPTIONS_2026-12-16.md`): option T, the trigger `on_unit_insert`** (`DECISION_LOG.md` §2.25). | **PO DECIDED (D-081; option T, D-100); the trigger's design PROPOSED, VALIDATION REQUIRED** |
| D8 | Function-owner roles. **Decided 15 Dec 2026:** design L, `log_ddl` owned by `ppg_ddl_logger` (§8.3b); the three function-owner roles `ppg_security`, `ppg_provisioner` and `ppg_audit_writer` kept | **PO DECIDED (D-071)** |
| D9 | **Privileged control-plane identities** (§8.5): custody and separation; no runtime access; time-limited, authorized use; independent logging and review; break-glass and revocation. **Revision 7 sets out four options for `ppg_migrator` (§8.5.3): M1 retain, login restricted between windows; M2 retain, memberships also removed between windows; M3 split into narrower credentials; M4 no migrator (superuser with `SET ROLE`).** None is selected. Each needs you to accept a stated remaining authority **Decided 15 Dec 2026 (D-082):** option M2 for the migrator, subject to testing and the outside review; each change window is planned downtime. | **PO DECIDED (the migrator, D-082); `ppg_backup` and `postgres` OPEN** |
| D10 | Backup tooling, key custody, **and how session data is handled: (a) role reads sessions, dump excludes their rows; (b) role reads sessions, dump excludes the table; (c) narrower grants so the role can't read sessions** (§9.1) **Decided 15 Dec 2026 (D-083):** option (c); every new table needs its own backup grant. | **PO DECIDED (sessions, D-083); tooling and key custody OPEN** |
| D11 | Driver; installation method; PostgreSQL version; service or manual start; branch strategy. **Decided 15 Dec 2026:** PostgreSQL 18 or later, as the minimum and the development target; EDB's Windows zip binaries checked by size and SHA-256; manual start for development **Decided later on 15 Dec 2026:** the driver is node-postgres (`pg`), pinned with its checksum and assessed before use (D-075); one new branch for the move, created only at gate G (D-076). **Revision 14:** the assessment is written (`../PPG_OI-017_POSTGRESQL_DRIVER_ASSESSMENT_2026-12-16.md`) and recommends `pg` 8.23.1 with all 14 packages pinned by checksum. **Not approved: A-4 is PENDING** (`DECISION_LOG.md` §2.23). | **PO DECIDED (D-073, D-075, D-076); the `pg` version OPEN (recommended, A-4 PENDING); the pilot host OPEN** |
| D12 | Drift check behaviour on mismatch. **Agreed: fail closed.** Stop affected operations; don't report healthy; resume only through the approved resolution process. A network outage isn't automatically drift; offline operation and synchronization are separate requirements (§8.4) | **PO AGREED** (the check's design stays PROPOSED) |
| D13 | ADR identifier and location; whether to split `OI-017`. **Decided 15 Dec 2026:** split. The hosting, storage and authentication providers move to `OI-124` (D-074) **Decided 16 Dec 2026 (D-099):** the ADR stays in this repository; the document register names its current version and status. **Proposed in revision 14, for your decision with A-6:** the approved ADR becomes a new file, `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md`, in a new folder for approved architecture decisions; the drafts and their reviews stay in `04_RESEARCH_AND_AUDITS/` as evidence. The other choices are a file at the root, beside `SYSTEM_ARCHITECTURE.md`, or keeping the approved revision in the drafts folder with its status in the register. | **PO DECIDED (split, D-074; repository and register, D-099); the final folder and identifier proposed, for A-6** |
| D14 | Who performs the independent security review. **Decided 15 Dec 2026 (D-095):** an independent PostgreSQL and application-security specialist who did not design the controls. Engaging one is a paid service and needs your separate approval. **Revision 14:** the brief is written (`../../06_EXECUTION_READINESS/OI-017_OUTSIDE_SPECIALIST_BRIEF_2026-12-16.md`; PROPOSED); nobody is contacted; A-5 PENDING. Under option (b) the review comes after implementation (D-097). | **PO DECIDED (D-095); who it is OPEN (A-5 PENDING)** |
| D15 | Who may read `audit_events`. **Agreed principle:** only authorized roles with legitimate responsibilities; no automatic broad access for ordinary PFs, suppliers, accountants or other users; reading is itself auditable; least privilege and role-based authorization (§8.2). `BR-ROLE-05` stays PROPOSED **Decided 15 Dec 2026 (D-084):** the role-to-permission matrix is approved before any read path is built. | **PO AGREED (principle); PO DECIDED (D-084); the matrix OPEN** |
| D16 | Password reset and reseed. **Agreed:** remove the broad `--reset-passwords` command; a controlled reseed for base/reference data; a reseed never resets or deletes existing users' passwords; individual password resets use a separate controlled and auditable process (§12 step 7, T17) **Decided 15 Dec 2026 (D-085):** both are designed as controlled, audited processes in the accounts and roles feature. | **PO AGREED (principle); PO DECIDED (D-085); their design OPEN** |
| D17 | Truncate guards. **Agreed:** adopted as deterrence and detection, not an absolute security boundary; privileged owners or migrators can remove them; permissions, logging, backups, monitoring and drift detection are maintained; no claim that they prevent all privileged truncation (§8.3, T21(b)–(c)) | **PO AGREED** |
| D18 | Statistics exposure (§4.5). **Decided 15 Dec 2026: option (c)** on a named list of free-text columns, with `SET STATISTICS 0` and `pg_clear_attribute_stats`; money in `numeric`; Organization and FCP IDs, table sizes and counters accepted as remaining risk; the slowdown measured for each feature (T19(iv), T26). (b) and (d) stay withdrawn, because T19(i) passed | **PO DECIDED (D-072); column list for each feature OPEN** |

**Revision 12:** the isolation check is adopted (D-086); the long-transaction check is operator monitoring, alert only (D-087); no `CONNECTION LIMIT` in development (D-088). No new decision IDs or issue IDs are created by this revision. The design proposals added in revision 6 (the isolation check, design L, `CONNECTION LIMIT`, the long-transaction check) sit inside existing decisions or approved directions. They were PROPOSED when written; all four are now decided: design L (D8, revision 11), the isolation check (adopted, D-086), the long-transaction check (operator monitoring, alert only, D-087) and `CONNECTION LIMIT` (not used in development, D-088).

**Revision 14 (16 Dec 2026): decisions and approvals after revision 12.**

| Item | State | Record |
|---|---|---|
| Review timing: one outside review after implementation; the final password method waits for it | **PO DECIDED (D-097)** | `DECISION_LOG.md` §2.20; §16 |
| W6-1 to W6-6 and P-C1 (the FCP questions, §4.6.9) | **PO DECIDED (D-098)** | §2.21 |
| The FCP separation design (§4.6.1 to §4.6.9, with its rows elsewhere and the extended tests; not §4.7) | **APPROVED (A-2)**, VALIDATION REQUIRED | §2.21 |
| The ADR's identifier and location (the rest of D13) | **PO DECIDED (D-099)**; the final folder and identifier proposed above, for A-6 | §2.22 |
| The connector version (D11): `pg` 8.23.1 | **PENDING (A-4). Not approved** | §2.23 |
| Engaging the outside specialist (D14) | **PENDING (A-5)** | The brief |
| Feature 01 schema alignment (§12a) | **PROPOSED**, for your approval with A-6 | §12a |
| The narrow `ppg_provisioner` read of FCP codes in platform-administrator sessions, which adds to the A-2 `units` rows (§12a item 3) | **Approved 16 Dec 2026** (C1, "Apply C1 to C4") as a correction to this draft; the ADR as a whole stays NOT APPROVED | `DECISION_LOG.md` §2.24 |
| How `unit.created` is written (§12a, audit table) | **PO DECIDED 16 Dec 2026: D7, option T, the trigger** (D-100). The trigger's design PROPOSED, VALIDATION REQUIRED | §2.25 |
| The ADR as a whole | **NOT APPROVED (A-6)** | — |

No new Decision ID or Open Issue ID is created by revision 14. With your approval of 16 Dec 2026 the Decision Log assigned D-100 (D7, §2.25) and D-101 (the closure rule, M-4, §2.26). The next unused Decision ID is D-102.

## 20. Official sources cited
Version 16 unless stated. Source-code references are to `REL_16_STABLE` and are **not** documentation.

| Topic | Source |
|---|---|
| `pg_stats` | https://www.postgresql.org/docs/16/view-pg-stats.html |
| `pg_stats_ext` | https://www.postgresql.org/docs/16/view-pg-stats-ext.html |
| `pg_stats_ext_exprs` | https://www.postgresql.org/docs/16/view-pg-stats-ext-exprs.html |
| Statistics used by the planner (§14.2) | https://www.postgresql.org/docs/16/planner-stats.html |
| `row_security_active()` | https://www.postgresql.org/docs/16/functions-info.html |
| `pg_class` | https://www.postgresql.org/docs/16/catalog-pg-class.html |
| `ALTER TABLE … SET STATISTICS` | https://www.postgresql.org/docs/16/sql-altertable.html |
| CVE-2017-7484 (statistics and leaky operators) | https://www.postgresql.org/docs/release/9.6.3/ |
| View definitions (source) | `src/backend/catalog/system_views.sql` |
| Planner statistics security check (source) | `src/backend/utils/adt/selfuncs.c` (`all_rows_selectable`, `statistic_proc_security_check`) |
| `ANALYZE` skipping target-0 columns (source) | `src/backend/commands/analyze.c` (`examine_attribute`) |
| Event-trigger functions | https://www.postgresql.org/docs/16/functions-event-triggers.html |
| `CREATE EVENT TRIGGER` | https://www.postgresql.org/docs/16/sql-createeventtrigger.html |
| PL/pgSQL event-trigger variables (`TG_EVENT`, `TG_TAG`) | https://www.postgresql.org/docs/16/plpgsql-trigger.html |
| `SECURITY DEFINER` guidance | https://www.postgresql.org/docs/16/sql-createfunction.html |
| `pgcrypto` (length limits, iteration counts, security limitations; SHA-crypt) | https://www.postgresql.org/docs/18/pgcrypto.html |
| Transaction isolation | https://www.postgresql.org/docs/16/transaction-iso.html |
| `transaction_timeout` (17 or later) | https://www.postgresql.org/docs/17/runtime-config-client.html |
| `LOCK` privileges | https://www.postgresql.org/docs/16/sql-lock.html |
| `pg_dump` options | https://www.postgresql.org/docs/16/app-pgdump.html |
| Predefined roles (`pg_read_all_data`) | https://www.postgresql.org/docs/16/predefined-roles.html |
| SSL/TLS client verification | https://www.postgresql.org/docs/16/libpq-ssl.html |
| Row security, FORCE, bypass, default deny | https://www.postgresql.org/docs/16/ddl-rowsecurity.html |
| `check_enable_rls()` (source) | `src/backend/utils/misc/rls.c` |
| `SET ROLE` | https://www.postgresql.org/docs/16/sql-set-role.html |
| Template databases | https://www.postgresql.org/docs/16/manage-ag-templatedbs.html |
| `CREATE DATABASE`, `DROP DATABASE` | https://www.postgresql.org/docs/16/sql-createdatabase.html, https://www.postgresql.org/docs/16/sql-dropdatabase.html |
| `LOGIN`, `VALID UNTIL`, `CONNECTION LIMIT`; role settings for all databases or `IN DATABASE` | https://www.postgresql.org/docs/16/sql-createrole.html, https://www.postgresql.org/docs/16/sql-alterrole.html |
| `DROP SCHEMA`, `CREATE SCHEMA`, `ALTER SCHEMA` (revision 8) | https://www.postgresql.org/docs/16/sql-dropschema.html, https://www.postgresql.org/docs/16/sql-createschema.html, https://www.postgresql.org/docs/16/sql-alterschema.html |
| `DROP FUNCTION`, `CREATE POLICY` (revision 8) | https://www.postgresql.org/docs/16/sql-dropfunction.html, https://www.postgresql.org/docs/16/sql-createpolicy.html |
| Event-trigger scope | https://www.postgresql.org/docs/16/event-trigger-definition.html, https://www.postgresql.org/docs/16/event-trigger-matrix.html |

## 21. Consistency review (new in revision 7; desk check only, nothing executed)
I compared role privileges (§3), RLS policies (§4), catalog visibility (§4.5), the tier rules (§14.1) and every test assertion (§14.2) against each other. **These are findings from reading the ADR against the documentation and source. None is a test result, and no PostgreSQL behaviour has been verified live.**

**Contradictions found and corrected:**

| # | Where | Contradiction | Correction |
|---|---|---|---|
| C1 | §4.5, T19 | Said `ppg_owner` sees extended statistics for tenant tables, but every tenant table has FORCE, which makes the owner subject to RLS, and the views' RLS filter then hides the rows (S10, S11). T19's positive control expected the opposite | §4.5 owner row corrected; T19 control replaced by a non-RLS control table owned by `ppg_owner`, plus a `ppg_backup` row that isolates the ownership filter on a real tenant table, plus a rolled-back `NO FORCE` demonstration |
| C2 | §4.5 | The "no extended statistics on tenant tables" rule was justified by what owners could see | Rationale changed to the planner-estimate channel |
| C3 | §4.5 | "Roles not subject to RLS: rows visible" treated `pg_stats` and the extended views alike; `ppg_backup` passes the RLS filter but fails the ownership filter | Split into `ppg_backup` and superuser rows |
| C4 | §14.1 | Tier L created and dropped databases (cluster changes) | New Tier P; Tier L confined to an already-provisioned database |
| C5 | §14.1, T3a, T12(e) | A template copy has default database permissions, so in revision 6's test database `PUBLIC` could connect and `TEMPORARY` would be allowed, and T12(e) would have failed for a reason unrelated to the design | Tier P re-applies §3.2a; T3a checks it before Tier L starts |
| C6 | §14.2, T13, T17, T21, T25 | Tests connected as `ppg_migrator` in Tier L, but D9 keeps it `NOLOGIN` outside windows and Tier L may not change role attributes | Identity rule: Tier L uses superuser `SET ROLE` for privileges; migrator logins only in Tier C |
| C7 | T21(f), T27 | `ppg_backup` logged in to the test database, which §3.2c rejects (and T3b asserts the rejection) | Moved to Tier C, against that instance's own `ppg` database |
| C8 | T25(5) | "`SET ROLE ppg_ddl_logger` is refused" would **succeed** in a superuser session | Moved to Tier C with a real migrator login |
| C9 | T25(1) | Asserted `session_user = ppg_migrator`, which Tier L can't produce | Split: role assertion in L; identity in new T25(8), Tier C |
| C10 | T25(4) | Creating the fault-injection trigger is itself captured by `log_ddl`, and would fail or block once the trigger exists | Event triggers disabled around the setup and teardown |
| C11 | T25(6b) | The `CREATE ROLE` probe under design S would create a role in the development cluster from Tier L | That probe moved to Tier C |
| C12 | T26(d) | `CONNECTION LIMIT` is a role change, listed under Tier L | Moved to Tier C |
| C13 | T27 | D10 option (c) changes `ppg_backup`'s memberships, listed under Tier L | Moved to Tier C |
| C14 | §14.2 | `ppg_backup` listed twice in the connection list | List rewritten |
| C15 | §8.4, §8.5 | Under the new D9 option M2, the drift check would see window memberships and refuse service | Stated in §8.5.3 as a cost (windows become downtime) |
| C16 (rev 8) | §14.1, §12 step 9 | Tier C's test database was "created the Tier P way", but Tier P refuses any instance without the development marker and port, which the disposable instance lacks | Separate Tier C provisioning path with its own, mutually exclusive interlock profile; Tier P unchanged |
| C17 (rev 8) | §3.1, §8.3b, T25(5) heading, §21 | "Nobody can `SET ROLE` to `ppg_ddl_logger`" is false for superusers | Reworded: no ordinary role can; a superuser can, and while acting as it has only its privileges until `RESET ROLE` |
| C18 (rev 8) | §12 step 6 | Migration plan said T1–T27 though revision 7 added T28 | T1–T28 |
| C19 (rev 8) | T19 | (ii) relied on "a committed setup" that was never defined, alongside a rolled-back fixture | Fixtures F1 (rolled back, (i) only) and F2 (committed, (ii)–(v); setup, order, cleanup and scope defined) |
| C20 (rev 9) | §14.1 Tier C | Deletion relied on "the directory this run passed to `initdb`", with no path, reparse-point or identity checks | Tier C data-directory deletion safeguards: canonical paths, strict containment, no reparse points, file-ID and token identity, refuse on any doubt |
| C21 (rev 9) | T21(j), §8.5.5, §18 item 59 | A same-named replacement "after the schema-level drop", in a schema that doesn't survive that drop and can't be recreated | Target fixed to `ppg_api.current_user_profile` in surviving `ppg_api`, through the single-function drop only; result depends on item 56 |
| C22 (rev 9) | §14.1 alternative, T19 F2 | Claimed a schema reset removes F2's traces; `ddl_log` survives it, audit rows are destroyed unrecorded, and the run-marker interlock can't be met | Alternative marked UNRESOLVED and unusable as written; reset requirements listed |
| C23 (rev 10) | T23 vs §19 | T23 referred to "approved D3 and D4" while both are OPEN | T23 split into baseline (a) and `PENDING-D3`/`PENDING-D4` (b); T14–T16, §12 step 5, §16, §19 aligned |
| C24 (rev 10) | §18 item 56, §8.5.5, T21(j) | Implied schema ownership might grant individual function drop | Function and schema ownership separated; documentation expects refusal; server behaviour recorded, not assumed; owner control (j2′) and migrator-path variant added |
| C25 (rev 10) | T26(d), §6.3, §10 | Treated `CONNECTION LIMIT` as a hard cap | Documented "only enforced approximately"; oracle split into sequential expectation, burst record, not-a-rate-limit, superuser |
| C26 (rev 10) | T19 F2, Tier P teardown, §17 | Committed evidence destroyed by teardown with capture undefined | Run evidence export required before teardown and Tier C deletion; location and retention OPEN |
| C27 (rev 10) | T21(j3) | Replacement's security properties unspecified | Must match §7.1 (definer, pinned `search_path`); body records `current_user` and identity reach; (j3b), (j3c) variants; privilege checks |
| C28 (rev 10) | §18 item 16, §8.3b, T25(2) | Firing order presented as unverified; helper output not separated | Firing order and matrix DOCUMENTED; helper output for `DROP` VALIDATION REQUIRED |
| C29 (rev 10) | §5.1, T11 | Revocation's scope spread across cases | R1/R2/R3 defined; only R1 is a guarantee; monitoring and acceptable guarantee OPEN |
| C30 (rev 10) | §14.1 Tier C, §18 item 63, §15 | Automatic deletion possible once checks pass, race wording soft | Disabled by default until handle-based no-follow deletion shown; time-of-check to time-of-use risk retained explicitly |
| C31 (rev 10) | T19, §4.5, §17, §19 D18 | T19 (iv) read as if D18 were decided | (iv) only after D18 decided; evidence-completeness list; no option selected |

**Checked and found consistent (on paper):**
- T21(a): `ppg_owner` sees and deletes zero rows, matching FORCE plus no owner policy (S10, S12; per-role default deny is VALIDATION REQUIRED).
- T12(e): `SET row_security = off` followed by an RLS error, matching `check_enable_rls()` raising when `noError` is false (S11).
- `row_security_active()` staying true after `SET row_security = off` (T19), matching its `noError = true` call.
- §3.6's "can't touch `log_ddl`", which holds under design L too for the migrator and every other ordinary role (`ppg_ddl_logger` has no members). It doesn't hold for superusers, which can select `ppg_ddl_logger` (corrected wording in revision 8, §22).
- T3b against §3.2c.
- The §4.2 statement that `ppg_owner` sees no rows through queries.

**Left open (not contradictions, but unverified):**
- §18 items 47–64 (items 57–64 were added in revisions 8 and 9).
- Whether RLS default deny applies per role exactly as per table.
- Whether superuser `SET ROLE` reproduces the bypass attribute and ownership checks of the selected role.
- Whether existing sessions survive `NOLOGIN`.

## 22. Revision 8 change log (new; desk work only, nothing executed)
| # | Section(s) | Change | Why |
|---|---|---|---|
| 1 | §14.1 (Tier P row, Tier C row, new "Provisioning paths" table), §12 step 9, §15 harness row, T3a, §17 7a and open questions | Separate Tier C provisioning path with its own interlock profile; profiles fixed per entry command, mutually exclusive markers; Tier P interlocks unchanged; sharing a library left OPEN | C16: Tier C couldn't be provisioned "the Tier P way" without weakening Tier P |
| 2 | §3.1 `ppg_ddl_logger` row, §8.3b (comparison row, new "Who can become `ppg_ddl_logger`", Limits), T25(5) heading, §21 | Ordinary roles can't select it; superusers can, and lose superuser privileges while acting as it (DOCUMENTED) | C17 |
| 3 | §12 step 6 | T1–T27 → T1–T28 | C18 |
| 4 | T19 | F1 (transactional, rolled back, (i) only) and F2 (committed; setup, last-in-Tier-L ordering, cleanup confined to the provisioned database, removal by Tier P teardown) | C19 |
| 5 | §14.1 "Database-level settings after provisioning", T3a, §18 items 57 and 60 | Review check: the ADR defines no `ALTER DATABASE` settings for `ppg`; `ppg_app`'s role settings apply in all databases; Tier P reapplies only §3.2a grants plus its marker; T3a asserts the rest | Requested check |
| 6 | New §8.5.5, T21(i)–(l), §17, §18 items 56, 58, 59, 61, 62, §20 | Review check: schema-owner capabilities (drop schemas and contents, can't recreate or rename schemas, replace dropped functions, change RLS, reach identity data through policies), with tests. No role design chosen | Requested check |

**Unchanged:** every decision (D1–D18) and its status, `OI-017`, all approval boundaries, every other test, and every other section. No new decision or issue IDs; C16–C19 are consistency-finding labels, and T21(i)–(l) and T19-F1/F2 are test sub-items.

## 23. Revision 9 change log (new; desk work only, nothing executed)
| # | Section(s) | Change | Why |
|---|---|---|---|
| 1 | §14.1 (Tier C profile table: "Databases it may drop" and "Leftovers" rows; new "Tier C data-directory deletion safeguards"), §18 items 63–64 | Deletion only after canonical-path containment, a reparse-point-free path and tree, file-ID, owner and run-token identity, and a stopped server; refuse on any failure or doubt; no retry with weaker checks; no automatic deletion if the runtime can't perform the checks | C20 |
| 2 | T21(j) (rewritten), §8.5.5 (replacement row and "Destruction differs" bullet), §18 item 59, §17 | Target `ppg_api.current_user_profile` in surviving `ppg_api`; existing `CREATE` (schema owner) and `USAGE` (`ppg_app`) paths; no design grant added; result depends on item 56; drift and `ddl_log` detection specified; different-schema case left OPEN | C21 |
| 3 | §14.1 (alternative: new cleanup table and requirements), T19 F2 bullet, §17 | Single pre-created database alternative marked UNRESOLVED and unusable as written; `ddl_log`, audit and marker gaps listed; requirements for any future reset; Tier P teardown evidence question recorded as OPEN | C22 |
| 4 | Header, §21 (C20–C22), §23, status | Revision bookkeeping | — |

**Unchanged:** the architecture and role model, every decision (D1–D18) and its status, `OI-017`, all approval boundaries, and every section not listed. Revision 8 is kept unchanged as the baseline. No new decision or issue IDs; C20–C22 are consistency-finding labels.

## 24. Revision 10 change log (new; desk work only, nothing executed)
The full log, with reasons, is in the companion file `REV9_TO_REV10_CHANGELOG.md`.

| Correction | Sections and tests changed |
|---|---|
| C1 (D3/D4) | T23, T14, T15, T16, §12 step 5, §16, §19 D3 and D4 |
| C2 (ownership) | §18 items 56 and 59, §8.5.5 (single-drop row), T21(j2), (j2′) and the refusal branch |
| C3 (`CONNECTION LIMIT`) | §6.3 item 4, §10, T26(d), §18 item 55 |
| C4 (evidence) | §14.1 (Tier P row, Tier C row, new "Run evidence preservation before teardown", alternative note), T19 F2 cleanup, §15, §17 (blocker 7a and open questions) |
| C5 (T21(j) replacement) | T21(j3), (j3b), (j3c), (j4), (j5) |
| C6 (event triggers) | §18 item 16, §8.3b ("One `DROP` fires both events"), T25(2) |
| C7 (revocation) | §5.1 (new "What revocation means"), T11 preamble, §17 |
| C8 (Tier C deletion) | §14.1 deletion "Validation and limits", Tier C table, §18 item 63, §15 |
| C9 (T19/D18) | T19 (iv) and evidence status, §4.5, §17 blocker 6, §19 D18 |
| Bookkeeping | Header, §21 C23–C31, §24, status |
| Wording (after acceptance for review) | §14.2 execution-status note (all tests READY FOR EXECUTION, none executed); T23(a) "must pass when executed" |
| Review findings F1–F12 (after the revision 10 review) | §5.1 (F1 migrator can't change role defaults; F12 typo); §13 and §14.1 Tier C row (F2); §14.1 evidence item 5 (F3); §8.5.5 and §18 item 56 (F4, F11); T21(j1), (j2′), (j3) (F6–F8); §12 step 9 (F9); T25(2) ordering oracle (F10); companion files (F5) |
| Closure pass (final consolidated review) | T19 F2 cleanup (3): teardown runs only after a verified evidence export, matching §14.1; §21 "Left open" now lists §18 items 47–64; T25(2) states its dependency on an identity `ddl_log.id` column; §17 blocker 6 and §19 D18 name the T19 parts that produce D18 evidence ((i)–(iii), (v)) and state that (iv) follows the decision |
| Product Owner decision alignment (6 Dec 2026; in place, no new revision) | Header; labels; §2 (direction 4 replaced; rationale); new §2a; §3.2b, §3.4, §3.5, §3.6 D2 notes; §6.1–§6.3; §7.2 (`login`, `create_user`, transaction semantics); §7.5; §8.1; §8.2; §8.3; §8.4; §11; §12 steps 0, 1, 3, 5, 7; §13; §14.2 execution note, identity list, T5, T14, T15, T16, T17, T21(c), T22, T23, T26; §15; §16; §17 blockers 1 and 3 and two open questions; §18 items 23–25; §19 (D1, D2, D3, D4, D11, D12, D15, D16, D17 and the heading); status statement. Records PO AGREED positions on D1, D2, D3, D4, D12, D15, D16 and D17; their remaining parts and D5–D11, D13, D14 and D18 stay OPEN |
| Project-change statement (after the copy into the project) | Status statement: "No project file was changed" replaced by an accurate list of the documentation files added, Revision 9 preserved, and what was not modified or performed; header "Not saved to the project" corrected to match |

**Unchanged by the revision 10 corrections C1–C9, F1–F12 and the closure pass:** the architecture and role model; D1–D18 (all OPEN at that time); `OI-017` (OPEN); every approval and authorization boundary; Revision 9 (kept as the source version). No new decision or issue IDs; C23–C31 are consistency-finding labels, and R1–R3, (j2′), (j3b), (j3c) and (d1)–(d4) are labels inside existing sections and tests.

**Changed by the Product Owner decision alignment (6 Dec 2026):**
- Approved direction 4 is replaced by D2 (application-layer password hashing and verification). The `pgcrypto` password functions and the database-side `login` and `create_user` designs are marked superseded pending the login redesign. No new roles or grants are introduced.
- D1, D2, D3, D4, D12, D15, D16 and D17 now carry PO AGREED positions, with their remaining parts OPEN.
- `OI-017` stays OPEN; the ADR stays NOT APPROVED. No new decision or issue IDs; (d′) in T26 is a label inside an existing test.

## 25. Revision 11 change log (15 Dec 2026; documentation only, nothing executed)
Written by Claude under your approval P-6 (`DECISION_LOG.md` §2.18). Sources:
- the local trial (`04_RESEARCH_AND_AUDITS/OI-017_TRIAL_RESULTS_2026-12-15.md`; evidence in `C:\Users\HP\PPG_Trial_Evidence\oi017\20261215T094621Z-22e858df\`);
- the resolution plan (`06_EXECUTION_READINESS/OI-017_RESOLUTION_AND_CLOSURE_PLAN_2026-12-15.md` §4);
- the FCP separation draft (`PPG_OI-017_FCP_SEPARATION_rev11_INPUT_DRAFT.md`).

| Change | Sections and tests |
|---|---|
| Your decisions of 15 Dec 2026: D8 design L; D18 option (c); D11 part 1; the split of `OI-017` (D13 in part) | Header, labels, §2a, §3.1, §4.5, §6.1, §8.3b, §12 step 1, §13, §16, §17 blockers 6 and 7, §19, status statement |
| Trial evidence accepted for D8 and D18 (P-1) | §4.5, T19, §17 |
| Corrections from the trial | §4.5 (S8 and the D18 rule); T19 (iii), (iv) and the fixture note; T25(2); T25(3)(b); §8.3b (the manual quote and the branch reasoning); §18 items 5, 13 and 16, and the observed-items note |
| FCP separation | New §4.6; T29–T36 in §14.2; §16 sequence note |
| Access not yet covered | New §4.7 |
| Alignment with FCP separation (second pass, 15 Dec 2026, at your request) | §3.4 and §4.3 notes; §5 (per-request steps, context reading, function table); §5.1 (revocation includes FCP-assignment removal; isolation check covers the FCP functions; behaviour table); §7.1; §7.2 (new rows; `record_denial`; the assignment functions marked "not designed"); §7.4 (design L, statistics, FCP row); §16 sequence note |
| §4.7 rewritten (second pass) | Each kind of access now shows the rules on record with their status, the related open issues and when it is needed. Two rows were corrected: suppliers now quote `BR-ORG-07` as written, and the public-visitor row separates the CONFIRMED rules from the PROPOSED read-only source |
| R11-01 fix (after the Codex review, 15 Dec 2026) | §4.6.5 (the guards bind `ppg_app` only; the rule for every other role and for definer functions; T2 extended), §7.1, T36 (default deny for a role with no policy), header and §25 review status. Codex's check of the fix (15 Dec 2026): RESOLVED, no new findings |
| Remaining risk of D18 | §15, new row |
| New open questions | §17: statistics after a restore or upgrade; the FCP boundary and the Feature 01 merge |

**Not changed:** every other section; D1–D7, D9, D10, D12 and D14–D17 and their status; every approval boundary. Where the text still says "design L or S", design L applies. No Decision or issue ID is created here. With your approval of 15 Dec 2026, the Decision Log assigned D-071 to D-074, and `OPEN_ISSUES.md` assigned `OI-124`.

**Review:** Codex reviewed revision 11 on 15 Dec 2026 (`../CODEX_REVIEW_OI-017_ADR_rev11_2026-12-15.md`): READY WITH CONDITIONS, with one Medium finding, R11-01 (which roles the FCP row policies cover). With your approval of the same day, it is fixed in §4.6.5, §7.1 and T36. Codex checked the fix the same day: R11-01 RESOLVED, no new findings, verdict READY WITH CONDITIONS (the new test conditions have not been run).

---

## 26. Revision 12 change log (15 Dec 2026; documentation only, nothing executed)
Written by Claude after the Product Owner approved the answer sheet in `06_EXECUTION_READINESS/OI-017_RESOLUTION_AND_CLOSURE_PLAN_2026-12-15.md` §8 ("Yes, approve all"; `DECISION_LOG.md` §2.19). Revision 11 is unchanged.

| Change | Where |
|---|---|
| Revision 12 note; status and date; a row for the answers; a scope row | Header |
| The answers recorded, D-075 to D-096 | §2a; §19 (status values, rows D1–D7, D9–D11, D14–D16, the note below the table); status statement |
| The FCP questions answered (D-094) | §4.6.8 |
| The revocation guarantee and long-transaction monitoring (D-086, D-087) | §5.1 |
| No `CONNECTION LIMIT` in development (D-088) | §6.3 |
| D9: M2 for the migrator (D-082); the schema-owner reach accepted for development (D-093) | §8.5, §8.5.3, §8.5.5 |
| D10: option (c) (D-083) | §9 |
| D1 and D16 (D-077, D-085) | §12 |
| The driver and the branch (D-075, D-076) | §13 |
| The test arrangement, run evidence, Tier P, the shared library, automatic deletion (D-089 to D-092) | §14.1 |
| Blockers and open questions marked where they are decided | §17 |

**Not changed:** the design itself. No test, function, policy or grant was added or changed; decisions were only recorded where the text described them as open. Where a passage not listed above still calls a decided item open, the header rule applies: §19 wins. **Still OPEN:** the ADR's identifier and location (the rest of D13); whether the FCP boundary must exist before the Feature 01 merge (§4.6.7; **decided 16 Dec 2026: yes**, W6-6); the open technical questions in §17; the values and details named in §19.

**Review:** Codex reviewed revision 12 on 15 Dec 2026 (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev12_2026-12-15.md`). Verdict **NOT READY**: no Critical; four High (R12-01 to R12-04), eight Medium (R12-05 to R12-12), one Low (R12-13). All came from older text that still described decided items as open. They were corrected in place the same day, without a new revision:

| Finding | Corrected in |
|---|---|
| R12-01 (High) R3 adopted | §4.6.4 definer-function rule; §5.1 (R3 row, monitoring, guarantee, further control); T11; §15 (b); §17 two questions; §19 note |
| R12-02 (High) M2 selected | §8.5 introduction; §8.5.3 table heading; T28; §17 blocker 7b |
| R12-03 (High) D10 option (c) | §3.1 `ppg_backup` row; §9.1 options heading and procedure; T27 (a) and (b); §15 backup row |
| R12-04 (High) no `unit.created` trigger for now | §3.4 function list; §7.2 consistency trace; §8.1 audit sources |
| R12-05 (Medium) deputy PF | §4.6.2 step 2; §4.6.6; §4.6.8 question 1; T34 |
| R12-06 (Medium) no `CONNECTION LIMIT` in development | §6.3 options; §8.4 drift-check roles; §10; §12 step 1; T26(d′) not applicable in development |
| R12-07 (Medium) test arrangement approved | §14.1 provisioning paths, shared library, deletion safeguards, evidence, item 5; §17 blocker 7a |
| R12-08 (Medium) schema-owner reach accepted for development | §8.5.5 |
| R12-09 (Medium) D1 and D16 | §12 steps 3, 5 and 7 |
| R12-10 (Medium) D-079 process | §8.1 |
| R12-11 (Medium) open lists incomplete | §17: a note makes §19 the complete register and lists the open details |
| R12-12 (Medium) review sequencing (handling confirmed by the follow-up check) | §16: recorded as an open question for your decision (M-1); **not resolved**, because only you can decide it |
| R12-13 (Low) stale project statement | Status statement |

**Follow-up check (Codex, 15 Dec 2026): RESOLVED**, no open Critical or High. It found R12-02, R12-05, R12-07 and R12-08 partly resolved and raised four new Medium findings. All eight were corrected the same day:

| Finding | Corrected in |
|---|---|
| R12-02 (rest) and R12-15 (Medium) "whichever of M1–M4 you choose" | §8.5.4 item 6 |
| R12-05 (rest) deputy-PF test cases | T34 (written now, with a test value for the time limit) |
| R12-07 (rest) and R12-16 (Medium) Tier P and evidence status | §14.1 (cleanup alternative, evidence question, Tier P); §17 blocker 7a and three questions |
| R12-08 (rest) and R12-14 (Medium) "decides nothing" | §8.5.5 heading |
| R12-17 (Medium) "D14, OPEN" | §6.2 (D-095: the kind of reviewer is decided; who, and engaging them, need your approval) |

**Second follow-up check (Codex, 15 Dec 2026): NOT RESOLVED**, one Medium finding (R12-18): two more places still said evidence location and retention were open, in spite of D-090. Corrected the same day in §14.1 ("Run evidence preservation" and its interim-output rule) and in the §15 test-harness risk row (which also still called the shared library open, D-092). **Third follow-up check (Codex, 15 Dec 2026): RESOLVED, no open finding.** Every finding R12-01 to R12-18 is resolved; R12-12's handling is confirmed, and the sequencing question itself waits for your decision (M-1).


## 27. Revision 13 change log (15 Dec 2026; documentation only, nothing executed)

| Area | Change |
|---|---|
| Header | Title, revision 13 note, status, date, scope row |
| §4.6 | Heading; review note; §4.6.2 approval check fails closed until W6-1; §4.6.6 gap 2 decided (D-094 (2)); §4.6.7 merge question linked to your closure rule (W6-6) |
| **§4.6.9 (new)** | The FCP design: data ownership; the assignment table's constraints, trigger and foreign-key rule; five functions; grants and policies; session context; audit events and denial reasons; failure handling; how D-094 is enforced; how later kinds of access fit; decisions W6-1 to W6-6 |
| §3.4, §3.5, §4.2, §4.3 | New rows for `unit_memberships`, `fcp` tables, the new functions and the `fcp` class; `ppg_provisioner` gets `current_org()` and `current_org_role()`; `audit_events.unit_id`; the T2 check on `units` |
| §7.2, §7.4 | "Not yet" rows replaced by the design; the FCP row of the consistency audit; "refuse other levels" marked adopted (D-086, a leftover from revision 12) |
| §12, §16, §17 | Review timing, option (b) (`DECISION_LOG.md` §2.20): the outside review after implementation; the provisional scrypt scheme until it selects the password method; measured values (D-079, D-087) excepted from "decided before implementation" |
| T2, T29, T31, T34, T35 | Extended: the `units` column check and the assignment constraints; authorized access; bypass by setting `ppg.unit_id` directly, and the setting not carrying over; D-094 (2), the fail-closed approval, audit and its failure, frozen approvals; removal paths |

**Not changed:** every other section; every decision and its status; revision 12 (kept unchanged). No Decision, issue or Business Rule ID is created by this revision.

**Corrections after Codex's review (15 Dec 2026; approved by you: "Yes, apply all 12"; applied in place, no new revision).** Codex found revision 13 NOT READY (`../CODEX_REVIEW_OI-017_ADR_rev13_2026-12-15.md`): 6 High, 6 Medium, plus C13-01 found by Claude.

| # | Finding | Corrected in |
|---|---|---|
| 1 | R13-01 (High) removal when its audit write fails | §4.6.9 item 7: the savepoint mechanism; still an approval condition until the D-078 mechanism exists; T35 |
| 2 | R13-02, R13-06 (High) function and policy checks | §4.6.9 item 3: new "Who checks what" table and row visibility; `is_org_admin()` in the `INSERT` and `UPDATE` policies (§4.2); `ppg_provisioner` needs no access to `memberships` (§3.4). **Found while applying it:** a PF approver has no Organization context, so a membership check through `ppg_provisioner`'s Organization-limited policy would see nothing and pass; `is_org_admin()` reads as its owner instead |
| 3 | R13-03 (High) changes at the same moment | §4.6.9 item 3a: `lock_member()` advisory lock; §3.5; T34 (xii) |
| 4 | R13-04 (High) audit coverage and audience | §4.6.9 item 6: recorded denials listed; no read path for any audit row with a `unit_id` until the D-084 matrix; T30, T34 (xiv) |
| 5 | R13-05 (High) session lifecycle | §4.6.9 item 5: the §5/§10 transaction wrapper; forged settings; T31 |
| 6 | R13-07 (Medium) `NULL` requester | §4.6.9 item 2: required columns; T34 (xiv) |
| 7 | R13-08 (Medium) Feature 01's FCP rules | §4.6.9 item 1a; `correct_unit_name` and `units_fixed` (§3.4, §3.5, §4.2, §7.2); §4.1 note; T33 |
| 8 | R13-09 (Medium) missing tests | T30, T31, T33, T34 (x) to (xv), T35 |
| 9 | R13-10 (Medium) later kinds of access | §4.6.9 item 9: possibilities only, not approved |
| 10 | R13-11 (Medium) `units` grant and W6-3 | §3.4 `units` row; §4.6.9 item 4; T33 |
| 11 | R13-12 (Medium) §16 and §17 wording | §16: superseded bullet removed (revision 12 keeps it), FCP conditions added; §17 note; "complete" wording in the header, §4.6, §4.6.9 and §7.4 |
| 12 | C13-01 (Medium, Claude) FCP codes unique across PPG | §4.4 uniqueness row; §12 step 3; §4.6.9 item 1a and P-C1 |

**Follow-up check (Codex, 15 Dec 2026):** every High finding resolved; R13-07, R13-08 and R13-12 partly resolved; three new findings, R13-13 (Medium), R13-14 (Low) and R13-15 (Medium). **Round 2, approved by you ("Yes, apply all 4") and applied in place the same day:**

| # | Finding | Corrected in |
|---|---|---|
| 13 | R13-07 (rest) | T34 (ix): each assignment column tested separately |
| 14 | R13-08 (rest), R13-13 (Medium), Option A | §4.6.9: new paragraph "The boundary these functions give"; item 1a wording; T33; T34 (xvi) |
| 15 | R13-14 (Low) | §4.6.9 item 4: no `SELECT` on `memberships`; the `INSERT` for creating Organizations stays |
| 16 | R13-12 (rest), R13-15 (Medium) | §16 sequence note: the "still to be designed" sentence marked superseded |

**Last check (Codex, 15 Dec 2026):** no Critical or High; R13-07, R13-08 and R13-13 partly resolved; new R13-16 (Medium) and R13-17 (Low). **Round 3, approved by you ("Yes, apply all 4") and applied in place the same day:**

| # | Finding | Corrected in |
|---|---|---|
| 17 | R13-07 (rest) | T34 (ix): a second update of the approval columns, tested on its own |
| 18 | R13-16 (Medium), R13-08 and R13-13 (rest) | §4.6.9 "The boundary these functions give": `ppg_owner` and the migrator's path named, D-081 scoped to `unit.created`; item 1a: no role is granted `DELETE`; T33: the owner's ability is the privileged exception |
| 19 | R13-17 (Low) | T33: a direct `UPDATE` of the name as `ppg_app` is refused |
| 20 | §7.4 wording | FCP row: "for the application's paths" |

**Check of round 3 (Codex, 15 Dec 2026):** everything it targeted resolved; one new Medium wording finding, R13-18. **Round 4, approved by you ("Yes, apply 21") and applied in place the same day:** correction 21 (R13-18): §4.1 note, §4.6.9 item 1a and T33 now say no ordinary role can delete an FCP, with the table owner and superusers as the privileged exceptions of §3.6.

**Check of round 4 (Codex, 15 Dec 2026): RESOLVED, no open finding of any severity.** (Your answers of 16 Dec 2026 are recorded below.) All findings R13-01 to R13-18 and C13-01 are resolved. The design still waits for your decisions W6-1 to W6-6 and P-C1, and for the D-078 failure-record mechanism (§4.6.9). Codex's review doesn't approve it.

**Your answers (16 Dec 2026, "Accept all proposals"; `DECISION_LOG.md` §2.21, D-098; D-097 assigned to option (b), §2.20).** Recorded in place, no new revision: W6-1 to W6-6 and P-C1 accepted as proposed. Changed: header note; Revision 13 scope row; §3.4 `units` row (`ppg_app` reads `id`, `organization_id`, `name`, `code`); §4.4 uniqueness row (P-C1); §4.6.7 (W6-6); §4.6.9 heading and items 2 (role values), 3 (`remove_unit_assignment`), 4 (`units`), 7 (W6-5), 8 (D-094 (4)) and 10; the "Still OPEN" lists that named the Feature 01 merge question; §16 FCP conditions; two §17 notes; T33; the status statement. Not changed: the design itself, every other decision, revision 12. **Codex's check (16 Dec 2026):** every answer recorded as you accepted it; three stale passages found (R13-19 to R13-21: the §4.6.9 introduction, the §16 sequence and review-timing notes, and "not yet reviewed by Codex" in the header). Corrected the same day as part of recording your answers; wording only, no design change. **Codex's recheck (16 Dec 2026): RESOLVED, no finding of any severity.**

**Your approval (16 Dec 2026, "Approve with D-098"; `DECISION_LOG.md` §2.21).** D-098 assigned to your answers. **The FCP separation design (§4.6.1 to §4.6.9, with the rows it adds to §3.4, §3.5, §4.2, §4.3, §7.2 and §7.4 and the tests it extends) is approved (A-2)**, VALIDATION REQUIRED. Revision 13 at approval: SHA-256 `f63cc40c372e1a34616927939a9e342a84055f19a2e915515bace2d8cc35c8c1`. Changed afterwards, status lines only: header note, Status row, §4.6 heading and notes, §4.6.9 heading and introduction, "D-098" in place of "ID pending", and the two status statements. Not approved: the ADR as a whole (A-6), §4.7, and anything left OPEN.

## 28. Revision 14 change log (16 Dec 2026; documentation only, nothing executed)
Created as a copy of revision 13 (SHA-256 `12a9b997…fadf00`, in full in the header note). Revisions 12 and 13 are unchanged.

| # | Where | Change | Why |
|---|---|---|---|
| 1 | Title, header note, Status, Date, two new rows (decisions of 16 Dec 2026; revision 14 scope) | Revision 14 described | — |
| 2 | Identifier and location row; §19 D13 | D-099 recorded; the final folder and identifier proposed | D-099 left the folder to workstream 2 |
| 3 | §2a | Paragraph "Decided on 16 Dec 2026 (revision 14)" | D-097, D-098, A-2, D-099; A-4 and A-5 not decided |
| 4 | §3.4 `organizations` row | `name_key`, `country`, `fcp_code_format`; `ppg_app` reads country and format; `ppg_provisioner` inserts them and may update `country` and `fcp_code_format` through the new function only | Feature 01 schema (§12a items 1 to 3) |
| 5 | §3.5, §7.2 | `set_organization_country_and_format` and the `organizations_fixed` trigger (PROPOSED) | §12a items 2 and 3 |
| 6 | §12 step 6 | T29–T36 added; the test count corrected (about 215, counted, not run) | W6-6 (D-098); "108" was out of date |
| 7 | New §12a | Feature 01 schema alignment, four items | Feature 01 has rules this ADR didn't have |
| 8 | §14.2 T2 | Extended for §12a | — |
| 9 | §16 | "Ready to implement" names A-4 (PENDING), A-7 and A-8; the isolation criterion adds T29–T36 | §16 didn't include T29–T36 although the boundary comes before the merge |
| 10 | §17 introduction, blocker 1 | D-099; A-4 and A-5 pending | — |
| 11 | §19 heading, D11, D13, D14; new revision 14 table | Recorded as in rows 2 and 3 | — |
| 12 | Status statement | Revision 14 | — |

**Not changed:** the approved FCP design (§4.6.1 to §4.6.9 and its rows in §3.4, §3.5, §4.2, §4.3, §7.2 and §7.4), except the addition you approved in C1 (below); every decision's wording; every other section.

**Codex's review (16 Dec 2026): NOT READY**, 1 High, 2 Medium, 1 Low (`../CODEX_REVIEW_OI-017_ADR_rev14_2026-12-16.md`). **Corrections approved by you ("Apply C1 to C4") and applied in place the same day:**

| # | Finding | Corrected in |
|---|---|---|
| C1 | R14-01 (High): the new function couldn't count FCP codes, because the A-2 policy shows `ppg_provisioner` only `current_org()`'s FCPs | Option (a), as proposed: §3.4 `units` row (`code` added for `ppg_provisioner`); §4.2 two new policies, `units_prov_admin_count` and `org_prov_set_country`; §7.2 row; §12a item 3; T13 extended; §19 revision 14 table; `DECISION_LOG.md` §2.24 |
| C2 | R14-02 (Medium): §16's closure rule was weaker than your rule of 15 Dec 2026 | §16: the full rule added; M-4 still needs a Decision ID *(recorded later the same day as D-101)* |
| C3 | R14-03 (Medium): the register named revision 13 as current | The register (done while Codex ran); nothing in this file |
| C4 | R14-04 (Low): Feature 01's audit actions weren't mapped | §12a: a table of the ten actions. **It shows one gap: no path writes `unit.created` (D7, D-081, OPEN)**; added to the §19 revision 14 table. *(The gap was closed later the same day by the D7 decision below)* |

**D7 decided (16 Dec 2026, after the corrections):** comparison `../PPG_OI-017_D7_UNIT_CREATED_AUDIT_OPTIONS_2026-12-16.md`; your answer "Option T, trigger" (`DECISION_LOG.md` §2.25, D-100). Recorded in:

| Where | Change |
|---|---|
| Header note, §2a, status statement | D7 decided |
| §3.5, §7.2 | `on_unit_insert` selected; the firing permission VALIDATION REQUIRED (T16(d)) |
| §8.2 | The trigger is a source of audit rows |
| §12a audit table | `unit.created` written by the trigger, with the comparison's conditions |
| §14.2 | T2 (the trigger exists, is enabled, has the right owner), T16 (a) to (d), T22 (a disabled or dropped trigger) |
| §19 | D7 row; the revision 14 table; the note below it |

**Not changed by the D7 decision:** the approved FCP design, including `ppg_app`'s direct insert on `units` and §4.6.9's note on D-081, which stays as approved. D7 covers `unit.created` only: whether triggers should audit direct privileged writes to assignments or FCP names is still not decided.

**Correction C5 (16 Dec 2026), after Codex's check of the D7 recording** (D7-01, Medium: how an FCP added with no logged-in user is recorded wasn't defined; `../CODEX_REVIEW_OI-017_ADR_rev14_2026-12-16.md` §5). Approved by you ("you have my all approval"; `DECISION_LOG.md` §2.25):

| Where | Change |
|---|---|
| §12a audit table, `unit.created` row | With no logged-in user the trigger refuses the insert; a one-time data load is expected to happen before the trigger is created (**not yet verified**; T24 and the move plan must confirm it, D7-03) |
| §14.2 T16(c) | The refused insert: no FCP, no event, no invented actor |
| §14.2 T24 | Added after Codex's recheck (D7-03): the restore adds no `unit.created` event and refuses no FCP row |
| §16 C2 note, §19 note, this table's C2 row | D-100 (D7) and D-101 (the closure rule, M-4) assigned the same day; the next unused Decision ID is D-102 |

**A-4 note:** an approval of `pg` 8.23.1 was recorded on 16 Dec 2026 from a reply received as "Approve pg 8.23.1". You corrected it the same day: A-4 was not approved. It is PENDING (`DECISION_LOG.md` §2.23; `../PPG_SECURITY_EVENT_2026-12-16_GIT_BASH_KASPERSKY.md`).

## Status statement
**Revision 14 is a DRAFT, the candidate final ADR, and NOT APPROVED as a whole (A-6).** Its FCP separation design (§4.6) was approved by you on 16 Dec 2026 (A-2; VALIDATION REQUIRED); revision 14 changes it only by the addition you approved in C1. The connector version (A-4) and the outside specialist (A-5) are PENDING. §12a is PROPOSED. How `unit.created` is written was decided on 16 Dec 2026 (D7, option T, the trigger; D-100; condition 2 corrected by C5); the trigger's design is PROPOSED, VALIDATION REQUIRED. Codex's review: NOT READY; corrections C1 to C4 applied with your approval (§28).

**Revision 13 is a DRAFT and NOT APPROVED as a whole (A-6).** Its FCP separation design (§4.6) was approved by you on 16 Dec 2026 (A-2; VALIDATION REQUIRED). It is not implemented. Parts were tested once in the local trial of 15 Dec 2026, on a reduced copy of the design (§18 note); the full test list has not run. **`OI-017` remains OPEN.**

**Decisions (updated 15 Dec 2026, revision 12):**
- **PO AGREED:** D12 and D17.
- **PO AGREED in principle (6 Dec 2026):** D1, D2, D3 (option (b)), D4, D15 and D16. Their remaining parts were decided on 15 Dec 2026 (below), except the named details in §19.
- **PO DECIDED (15 Dec 2026, revision 11):** D8, D18, D11 part 1, and D13 in part (the split).
- **PO DECIDED (15 Dec 2026, revision 12):** D1, D2 (the candidate), D3, D4, D5 (the approach), D6, D7, D9 (the migrator), D10 (sessions), D11 part 2, D14 (the kind of reviewer), D15 and D16, with the values and details named in §19 still OPEN.
- **OPEN:** the ADR's identifier and location (the rest of D13). **Revision 14: decided 16 Dec 2026 (D-099); the final folder and identifier proposed in §19.**
- **Revision 14:** A-4 (the connector version) and A-5 (the outside specialist) PENDING; §12a PROPOSED. **D7 decided 16 Dec 2026:** option T, the trigger (`DECISION_LOG.md` §2.25, D-100).
- **Recorded in revision 13:** the review timing, option (b) (`DECISION_LOG.md` §2.20, D-097). The FCP design (§4.6, with §4.6.9) was **approved by you on 16 Dec 2026 (A-2; VALIDATION REQUIRED)**; your answers to W6-1 to W6-6 and P-C1 are recorded (`DECISION_LOG.md` §2.21, D-098). The ADR as a whole stays NOT APPROVED (A-6).

PO AGREED doesn't mean ADR APPROVED or IMPLEMENTED / TESTED. No installation, coding, migration, test run, commit, merge, push, pilot deployment or production use is authorized.

**Project changes made by this work (documentation only):**
- **Revision 14 (16 Dec 2026):** this file was created as a copy of revision 13, with the changes listed in §28. Revisions 12 and 13 are unchanged. Nothing was installed, downloaded, run or committed for revision 14.
- **Revision 13 (15 Dec 2026):** revision 13 was created as a copy of revision 12 (as corrected after its Codex review), with the changes listed in §27. Revision 12 is unchanged. Nothing was installed, run or committed for revision 13.
- **Revision 12 (15 Dec 2026):** revision 12 was created as a copy of revision 11, with the changes listed in §26. Revision 11 is unchanged. Nothing was installed, run or committed for revision 12.
- **Revision 11 (15 Dec 2026):** revision 11 was created as a copy of revision 10, with the changes listed in §25. Revision 10 is unchanged. Nothing was installed, run or committed for revision 11.
- **Added to the project (revision 10, 28 Nov to 6 Dec 2026):** a new folder, `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/`, containing revision 10, `REV9_TO_REV10_CHANGELOG.md`, `REV10_CONSISTENCY_REPORT.md`, `REV10_OPEN_ITEMS.md`, and a copy of the Revision 9 source. That folder is now committed and listed in the document register. Revision 12 itself is not yet committed.
- **Revision 9 preserved (fingerprint note corrected 12 Dec 2026):** `PPG_OI-017_ADR_rev9_DRAFT.md` was copied unchanged; its SHA-256 then matched the original. `DC7B0DE6938328F12CE95573DF771E5E2B081354423B94A13BEBDF4B7CAD27FE` is the revision 9 fingerprint before the 10 Dec 2026 status note was added. `6C6FD6EE21B01306395AB953565252C36EA0453DF63EAA5120A6C541846248F9` is the current fingerprint, with that status note as corrected on 12 Dec 2026.
- **Not modified:** application code, tests, database schema or data, configuration, implementation files, and every other project document.
- **Not performed:** no tests, SQL, PostgreSQL installation, migration, commit, merge, push or deployment.
