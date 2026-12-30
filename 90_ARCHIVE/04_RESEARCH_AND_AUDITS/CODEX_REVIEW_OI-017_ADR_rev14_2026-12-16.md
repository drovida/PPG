# Codex review of `OI-017` ADR revision 14 (16 December 2026)

| | |
|---|---|
| Reviewed | `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev14_DRAFT.md`, SHA-256 `C4AA52EC326FE7574F2EE3E510B527E51EAAF192B12FFEA1DDE7A71739E158D9` (the whole document) |
| Reviewer | Codex CLI 0.173.0, model gpt-6-luna, reasoning effort high; session `01a27db8-a125-75a3-a3d1-40e6e76b48eb` |
| Mode | Read-only sandbox, approvals off, web search off. Isolated copy `C:\Users\HP\Projects\ppg-review-copy`, deleted after the review |
| Package | Revisions 14 and 13, the diff between them, the revision 13 review record, `DECISION_LOG.md`, `PROJECT_CONSTITUTION.md`, `SECURITY_GOVERNANCE.md`, `BUSINESS_RULES.md`, `OPEN_ISSUES.md`, `SYSTEM_ARCHITECTURE.md`, the document register, the master plan, the gates, the connector assessment, the specialist brief, `app/src` and `app/package.json`. **Not included:** any database, `.env` or login file, and the security event record |
| Git Bash | Codex was started from PowerShell through `cmd.exe`, not from Git Bash, and told not to start `bash.exe`, `sh.exe`, `git` or anything under `C:\Program Files\Git`. **Its log shows 19 commands, all run with Windows PowerShell; none used bash, sh or Git.** Codex confirms it changed no file |
| Status | Evidence record; not a decision. Codex's review approves nothing. **Update, 16 Dec 2026:** corrections C1 to C4 approved by you ("Apply C1 to C4", `DECISION_LOG.md` §2.24) and applied; Codex's follow-up check: R14-01 to R14-04 RESOLVED, one new Low finding about these records (R14-05), fixed by this update (§4) **D7 recording check (§5): NOT READY, one Medium finding (D7-01); correction C5 approved by you and applied. Codex's recheck (§6): D7-01 RESOLVED; three new findings (D7-02 to D7-04) fixed, not rechecked.** |

## 1. Result

**NOT READY: one High, two Medium, one Low.** No Critical finding.

**Codex confirmed:**
- every change from revision 13 is listed in §28;
- the approved FCP design is unchanged;
- D-097, D-098, D-099 and A-2 are recorded as the Decision Log has them;
- A-4 and A-5 are shown as PENDING everywhere it looked;
- the final location is only a proposal;
- no ID is invented.

## 2. Claude's check of each finding, and the proposed corrections (NOT applied)

The Product Owner's rule: "If findings are identified, present the proposed corrections and wait for my approval before applying them." **Revision 14 is unchanged since the review.** *(True when written. The corrections were then approved and applied: §4.)*

| Finding | Claude's check | Proposed correction |
|---|---|---|
| **R14-01 (High).** The proposed `set_organization_country_and_format` can't count the Organization's FCP codes | **Valid.** The `units` read policy approved under A-2 (§4.2, `units_prov_read`) shows `ppg_provisioner` only the rows where `organization_id = current_org()`, and `current_org()` is `NULL` in a platform-administrator session (§5; §4.6.4). So the function would always count zero, silently. The §7.2 row also marks the access as granted, although §12a says it needs approval | **C1.** Choose one. **(a) Recommended:** keep the count, which Feature 01 records today. Add one narrow `units` policy for `ppg_provisioner`: SELECT only in a platform-administrator session (`is_platform_admin_session() IS TRUE`). Add a column grant on `units(organization_id, code)`. The function returns only the number. This adds to the §4.2 and §3.4 `units` rows approved under A-2, so it needs your approval. In §7.2, mark it "proposed, not granted". Extend T2 and add a test: the function returns only a count; a platform-administrator session can read no FCP row or code by any other path; an Organization session isn't affected. **(b)** Drop the count from the PostgreSQL version. Simpler, no A-2 change, but the audit event loses a fact Feature 01 records today |
| **R14-02 (Medium).** §16's closure rule is weaker than the master plan's | **Valid.** §16 says `OI-017` "may close once this ADR is approved" and isolation is met and accepted. The master plan's rule of 15 Dec 2026 needs every workstream VERIFIED and your explicit closure approval (A-9). That rule isn't yet in the Decision Log (M-4, needs a Decision ID) | **C2.** In §16, add that under your rule of 15 Dec 2026 `OI-017` closes only when workstreams 1 to 7 are all VERIFIED and you approve closure (A-9). Recording the rule itself is M-4: it would take D-100, if you approve |
| **R14-03 (Medium).** The register still named revision 13 as the current draft | **Already done in the repository.** Claude updated the register while Codex was running; the package held the earlier copy. `DOCUMENT_REGISTER.csv` now has rows for revision 14 ("The current draft") and for the security event, and revision 13's row says "Superseded as the current draft by revision 14". `DOCUMENT_REGISTER.md` names revision 14 too | **C3.** None beyond recording this review's result in the register (done with this record) |
| **R14-04 (Low).** §12a doesn't map Feature 01's audit actions to the ADR | **Valid.** Feature 01 writes these actions: `auth.login.succeeded`, `auth.login.failed`, `auth.logout`, `access.denied`, `permission.denied`, `organization.created`, `organization.country_and_format_set`, `membership.granted`, `unit.created` and `unit.name_corrected` (`app/src/app.ts`, `app/src/store.ts`). §12a names only the country-and-format event | **C4.** Add a short table to §12a: each Feature 01 action, the ADR function that writes it, and the test that checks it. For example: `login`/`logout` (§7.5); `record_denial` (§8.1); `create_organization`; `unit.created` inside the function (D-081); `correct_unit_name`; the new function. Any action left out is named as out of scope |

**Applying C1 to C4** would create revision 14 corrections in place, list them in §28 and update the status lines. Codex would then check the corrections, read-only.

## 3. Codex's report (verbatim)

#### 1. VERDICT

**NOT READY** — the proposed country-and-format function conflicts with the ADR's own row-level security rules, and the closure criterion does not match the master plan.

#### 2. FINDINGS

| ID | Severity | Where (file, section, line) | Finding | Evidence | Proposed correction |
|---|---|---|---|---|---|
| R14-01 | High | `adr/rev14.md`, §4.2 line 336, §5.1 line 783, §7.2 line 976, §12a line 1376 | The proposed function cannot count the Organization's FCP codes under the stated policies. | §12a says the function counts codes during a platform administrator session. But §5.1 says `current_org()` is null for platform administrators, while §4.2 limits `ppg_provisioner`'s `units` reads to `organization_id = current_org()`. That policy therefore hides the rows from the proposed function. §7.2 also marks the needed grants as granted even though the `units` row does not include them and §12a says they need approval. | Before A-6, specify a narrowly scoped way for the function to count codes without exposing FCP records, or remove the count. Align §3.4, §4.2 and §7.2, and add a test for the function's result and access boundary. |
| R14-02 | Medium | `adr/rev14.md`, §16 lines 1642–1653; `plan/OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md`, lines 11–14, 68 | The ADR's closure rule is weaker than the master plan's rule. | §16 says `OI-017` may close once the ADR is approved and database isolation is met and accepted, with a Decision Log entry. The master plan requires every workstream row to be verified and the Product Owner to explicitly approve closure (A-9). M-4 in the plan says this stricter rule still needs to be recorded in the Decision Log. T29–T36 are included in §16, but that does not resolve the mismatch. | Align §16 with the master plan's full closure rule, including all verified workstreams and explicit closure approval, and resolve M-4 through the authorized decision process. |
| R14-03 | Medium | `governance/DOCUMENT_REGISTER.csv`, line 69; `adr/rev14.md`, §41 line 41 | The register still identifies revision 13 as the current draft, although D-099 says the register names the current version and status. | The register entry calls revision 13 "The current draft"; it has no revision 14 entry. Revision 14's §41 records D-099's register requirement. | Update the register to identify revision 14 and its draft, unapproved status before presenting it as the current ADR. |
| R14-04 | Low | `adr/rev14.md`, §12a lines 1368–1381 and §8.1 lines 1032–1052; `app/src/store.ts`, lines 177, 248, 349; `app/src/app.ts`, lines 158, 173 | The schema comparison does not map Feature 01's existing audit actions to the proposed ADR functions and tests. | Feature 01 records actions including `organization.created`, `membership.granted`, `unit.created`, `auth.login.failed` and `auth.login.succeeded`. The ADR discusses some related behavior, but §12a's audit comparison only describes the new country-and-format event, and the cited audit design does not provide a complete action mapping. | Add a concise mapping from existing Feature 01 audit actions to their PostgreSQL functions and tests, or state which actions are intentionally outside this ADR's scope. |

#### 3. CHECKS PASSED

- The revision 13 to revision 14 diff's changes are represented in §28; I found no unlisted design change.
- The approved FCP design and its approved rows remain unchanged. The `units` grant change is presented as a proposal for the Product Owner, not applied.
- D-097, D-098, D-099 and A-2 are recorded consistently with the Decision Log. A-4 and A-5 are identified as pending in revision 14, the master plan, the register's assessment and brief entries, the assessment, and the brief.
- The proposed `03_ARCHITECTURE_DECISIONS/ADR-001...` location is presented as a proposal. No new Decision ID or Open Issue ID is claimed.
- T1–T36 are present, and §16 includes T29–T36 before the Feature 01 merge. The unresolved items named in the ADR include OI-029, OI-103, the D-078 mechanism, the D-084 matrix, A-4, A-5, A-6, A-7 and A-8.
- The document labels the FCP design as requiring validation and does not claim static reading proves runtime behavior. I did not run tests.

#### 4. FOR THE PRODUCT OWNER

The Product Owner still has to decide whether to approve A-6, including the §12a proposal and its effect on the A-2 `units` permissions; choose the proposed final ADR location and identifier as part of A-6; approve or reject A-4 for `pg` 8.23.1; and later decide A-5 for engaging the outside specialist and accepting the cost. The final closure approval A-9 remains separate.

#### 5. COMMANDS

I ran no `bash.exe`, `sh.exe`, `git`, or anything under `C:\Program Files\Git`. I changed no file.


## 4. Corrections applied, and Codex's follow-up check (16 December 2026)

**Your approval:** "Apply C1 to C4", in answer to "Shall I apply C1 (option a) and C2 to C4, then have Codex check them?" Recorded in `DECISION_LOG.md` §2.24 (no Decision ID).

**Applied to revision 14 the same day**, listed in its §28:
- **C1, option (a):**
  - §3.4 `units` row: `code` added for `ppg_provisioner`;
  - §4.2: the policies `units_prov_admin_count` and `org_prov_set_country`;
  - the §7.2 row; §12a item 3; T13 extended; the §19 revision 14 table.
- **C2:** §16, your full closure rule.
- **C3:** the register, done earlier.
- **C4:** §12a, the table of Feature 01's ten audit actions. It shows that no path writes `unit.created` (OPEN, D7 and D-081).

§4.6 is still identical to revision 13. Revisions 12 and 13 are unchanged. Revision 14 as checked: SHA-256 `5D9E4C562991113D4286C5A3058959FE9A0E21CA70F020CA3B15D44D8A77F749`. The version first reviewed (`C4AA52EC…`) wasn't kept as a separate copy, so the follow-up check used the diff from revision 13 and this record.

**Codex's follow-up check:** Codex CLI 0.173.0, gpt-6-luna, high effort, read-only, approvals off, web off; session `01a27dc7-82af-7962-b6b0-70e483a4b26e`. Started from PowerShell. **Its log shows 9 commands, all run with Windows PowerShell, none using bash, sh or Git.**
- **Result:** R14-01, R14-02, R14-03 and R14-04 RESOLVED.
- **New finding R14-05 (Low):** this record and the register still called C1 to C4 proposed and not applied.
- **Fixed** by this section, the update line in the header and the register rows. That fix touches records only, not the ADR, and Codex hasn't rechecked it.

### Codex's follow-up report (verbatim)
1. `VERDICT:` NOT RESOLVED — the original findings are addressed, but the register still says the approved corrections have not been applied.

2. `FINDINGS CHECK:`

- **R14-01 — RESOLVED.** §3.4 grants `ppg_provisioner` access to `organization_id` and `code`; §4.2 adds a SELECT policy requiring a platform-administrator session and a country-update policy; §7.2 and §12a describe the function’s count-only result. T13 checks the count, the function’s outputs, and that Organization sessions do not gain this access. The policy is scoped to the provisioner role and platform-administrator session, not to a particular function, so any provisioner function in that session could read codes. §12a explicitly discloses that expanded trusted-function risk. §4.6, including the Organization and FCP boundary, is identical to revision 13.
- **R14-02 — RESOLVED.** §16 now lists the master plan’s closure conditions, including all seven workstreams verified and explicit Product Owner approval (A-9). It also identifies M-4 as still needing a Decision ID.
- **R14-03 — RESOLVED.** The register now has revision 14 as the current draft and says revision 13 is superseded.
- **R14-04 — RESOLVED.** §12a maps all ten Feature 01 audit action names to proposed ADR paths, tests, and status. It correctly leaves `unit.created` OPEN because D-081 leaves the trigger-versus-function comparison undecided.

3. `NEW FINDINGS:`

| ID (R14-05 onward) | Severity | Where | Finding | Evidence | Proposed correction |
|---|---|---|---|---|---|
| R14-05 | Low | `governance/DOCUMENT_REGISTER.md` §71; `governance/DOCUMENT_REGISTER.csv` rows for revision 14 and its review; `adr/CODEX_REVIEW_OI-017_ADR_rev14_2026-12-16.md` §2 | The package’s status records still say C1–C4 are proposed and unapplied, and the review record says revision 14 is unchanged since the review. Those statements no longer match the package. | `DECISION_LOG.md` §2.24 records “Apply C1 to C4”; `rev14.md` §28 records their application. | Add a dated status update preserving the original review record while stating that C1–C4 were approved and applied and that this follow-up check found the remaining register issue. Update the register rows to match. |

The supplied diff’s changes are accounted for in §28, including the C1–C4 corrections. The §4.6 comparison is identical; I found no other unlisted design change or invented decision. C1 preserves the Organization-session and FCP boundary in the design, and its remaining trusted-function exposure is disclosed. T13’s count and access checks are testable as written, though the test setup must exercise both platform-administrator and Organization sessions.

The `unit.created` gap is stated accurately: Feature 01 currently writes the event with its insert transaction (`app/src/store.ts`), while ADR §4.1 and §8.2 provide no selected PostgreSQL audit path; D-081 defers the trigger-versus-function comparison. §12a labels it OPEN and does not prescribe a design.

4. `FOR THE PRODUCT OWNER:`

- M-4 still needs a Decision ID to record the closure rule in the Decision Log.
- A-4 (connector version) and A-5 (engaging the outside specialist) remain pending.
- A-6, approval of the ADR as a whole, remains separate.
- D7’s `unit.created` audit-path comparison remains open and must be settled before the Feature 01 move.

5. `COMMANDS:` I ran no `bash.exe`, `sh.exe`, `git`, or anything under `C:\Program Files\Git`. I changed no file.

## 5. Codex's check of the D7 recording (16 December 2026)

After the Product Owner chose option T ("Option T, trigger", `DECISION_LOG.md` §2.25), Claude recorded it in revision 14 (SHA-256 `6130B0FBBB8A007D86D7CF7B618DB020D72F13267301BB4738769BEB8F8CD851`). Codex checked the comparison (`PPG_OI-017_D7_UNIT_CREATED_AUDIT_OPTIONS_2026-12-16.md`) and the recording, read-only.

| | |
|---|---|
| Reviewer | Codex CLI 0.173.0, model gpt-6-luna, reasoning effort high; session `01a27e0f-a57b-7d91-8ff3-dd5ee012fcfe` |
| Package | The comparison; revision 14 now and as checked before (SHA-256 `5D9E4C56…`), and the diff between them; this record; the decision package; `DECISION_LOG.md`; the governance documents and the register; the master plan and the gates; `app/src`. The security event record was left out on purpose. The copy was deleted afterwards |
| Git Bash | Started from PowerShell through `cmd.exe`. **Its log shows 5 commands, all run with Windows PowerShell; none used bash, sh or Git.** Codex confirms it changed no file |
| Result | **NOT READY: one Medium finding, D7-01.** The choice itself is recorded consistently: the Decision ID is shown as pending, the trigger's design as PROPOSED, VALIDATION REQUIRED; the approved FCP design and D-081's wording are unchanged |

**Claude's check of D7-01: confirmed.** Revision 14 names the audit table's columns (§12a) but not whether the actor may be empty. The "the event says so" condition has no defined field or value, so T16(c) has no complete expected result. Feature 01 already records an empty actor for a failed login (`app.ts`), but that doesn't settle the PostgreSQL table. No designed path adds an FCP without a logged-in user: `create_organization` adds none, and `correct_unit_name` only renames. The proposed correction (C5) is in Claude's report to the Product Owner. **Not applied; waiting for approval.** *(Approved and applied later the same day: §6.)*

### Codex's report (verbatim)

The link in the report points to the review copy, which has been deleted.

1. **VERDICT: NOT READY** — the trigger choice is recorded consistently, but the privileged-insert audit condition is not defined well enough to show that it can be written or tested safely.

2. **FINDINGS:**

| ID | Severity | Where | Finding | Evidence | Proposed correction |
|---|---|---|---|---|---|
| D7-01 | Medium | Comparison §4 condition 2; ADR §12a `unit.created` row and T16(c) | The design requires a privileged insert with no logged-in user to leave the actor empty and have the event “say so,” but it does not define how that is represented or establish that the audit schema and `write_event` rules permit it. Feature 01 has a nullable `actor_user_id`, but that does not establish the PostgreSQL audit column’s nullability. With event details specified as name and code, the “marked as such” requirement also has no defined field or value. As written, T16(c) has no complete expected result to test. | ADR §3.4 lists the audit table’s insert permissions but not its column nullability; §12a specifies the privileged-insert behavior; T16(c) repeats it. Feature 01’s `recordAudit` accepts a nullable actor in [store.ts](/C:/Users/HP/Projects/ppg-review-copy/app/src/store.ts:128). | Define the privileged-event representation and confirm it fits the eventual audit columns and `write_event` rules. Then make T16(c) assert that defined representation. Do not assume a PostgreSQL column is nullable. |

3. **FOR THE PRODUCT OWNER:**

The option comparison fairly answers the six decision questions overall. Option F would affect the tests that directly insert into `units`—T6, T8, and T11(g)—because those would need to exercise the new function or another suitable test path. The comparison correctly identifies the bypass risk from privileged roles that can disable the trigger or insert directly; ordinary `ppg_app` inserts remain subject to the tenant rules, and the trigger uses the inserted row’s Organization.

The trigger choice is recorded as **CONFIRMED**, while its design remains **PROPOSED, VALIDATION REQUIRED**. The Decision ID is still pending, proposed D-100. The approved FCP design, including `ppg_app`’s direct insert, and D-081’s wording remain unchanged. The separate question about auditing privileged writes to assignments or FCP names remains undecided. No other D7 recording issue was found.

The decision can remain recorded while the privileged-event detail is clarified. The firing-permission check is labelled **VALIDATION REQUIRED** and T16(d) is a testable check to determine whether the grant is needed. T2, T16, and T22 cover trigger presence and configuration, event behavior and rollback, and drift detection; T16(c) needs the D7-01 clarification before its expected result is complete.

4. **COMMANDS:** I ran no `bash.exe`, `sh.exe`, `git`, or anything under `C:\Program Files\Git`. I changed no file. I used read-only PowerShell reads and `rg` searches.

## 6. Correction C5, the new IDs, and Codex's recheck (16 December 2026)

**Approval.** The Product Owner answered: "I wish everything to be accomplished, finish everything and let move forward, you have my all approval". Applied:
- **C5**, option (a): the trigger refuses an FCP insert with no logged-in user (`DECISION_LOG.md` §2.25);
- **D-100** for D7 and **D-101** for the closure rule, M-4 (§2.25, §2.26);
- **`OI-125`** for the security event (`OPEN_ISSUES.md` §7).

| | |
|---|---|
| Checked | Revision 14 with C5 and the IDs, SHA-256 `968C236B70092DAF1DBE8416FF6589A90DAA40ED181919D101F385BC73A52B24` |
| Reviewer | Codex CLI 0.173.0, model gpt-6-luna, reasoning effort high; session `01a27e27-1e87-7772-ac56-cd57e8380bc5` |
| Package | As in §5, with `OPEN_ISSUES.md`. The security event record was left out on purpose. The copy was deleted afterwards |
| Git Bash | Started from PowerShell through `cmd.exe`. **Its log shows 14 commands, all run with Windows PowerShell; none used bash, sh or Git.** Codex confirms it changed no file |
| Result | **D7-01 RESOLVED.** Three new findings: D7-02 (Low), D7-03 (Medium), D7-04 (Low). No Critical or High |

**Fixes, made the same day under the same approval. Not rechecked by Codex:**

| Finding | Claude's check | Fixed in |
|---|---|---|
| D7-02 (Low): two status texts were out of date | Confirmed | Revision 14's status statement (D-100, C5); this record's status row, and the note in §5 |
| D7-03 (Medium): the ADR described the data-load order as confirmed | Confirmed: nothing has tested it | Revision 14 §12a and §28: "expected", **not yet verified**. T24 extended: a restore adds no `unit.created` event and refuses no FCP row. The same wording in the comparison §3 and `DECISION_LOG.md` §2.25 |
| D7-04 (Low): the register said the security event had no Issue ID | Confirmed | `DOCUMENT_REGISTER.csv`: `OI-125` |

### Codex's recheck report (verbatim)

1. **VERDICT:** NOT RESOLVED — C5 resolves D7-01, but stale status text and an unverified data-load claim remain.

2. **FINDINGS CHECK:** D7-01: **RESOLVED** — the comparison §3–4, ADR §12a and T16(c) now say the trigger refuses an insert without a logged-in user, with no FCP or event saved and no invented actor. T16(c) gives a complete expected result, including a generic error with no input. This fits §7.1’s rules: generic errors without inputs and no exception handler around audit writes.

3. **NEW FINDINGS:**

| ID | Severity | Where | Finding | Evidence | Proposed correction |
|---|---|---|---|---|---|
| D7-02 | Low | ADR §2206 status statement; review record §§1 and 5 | Current status text still says D7’s ID is “pending” and C5 is “proposed, not applied.” | ADR §19 assigns D-100; the Decision Log §2.25 records C5 as approved and applied. The review record has no later status update. | Update both current status statements to reflect D-100 and C5, while preserving the original review result as historical evidence. |
| D7-03 | Medium | ADR §12a `unit.created` row and C5 change-log entry | The one-time data-load order is described as confirmed, while the comparison §4 correctly labels it as still to be confirmed. | T24 tests restore behavior for the DDL logger and triggers; its stated checks do not verify that FCP rows load before `on_unit_insert` is created. The supplied master plan also does not state that sequence. | Label the load order as unverified in the ADR and C5 record. Add an explicit check to T24 and the move plan before claiming confirmation. |
| D7-04 | Low | `governance/DOCUMENT_REGISTER.csv`, security-event row | The register still says the security event has no Issue ID. | `OPEN_ISSUES.md` §7 assigns it OI-125 and §281 records OI-126 as the next unused ID. | Update the register entry to identify OI-125. |

4. **FOR THE PRODUCT OWNER:** No additional product decision is needed to resolve D7-01. OI-125’s priority remains unset for you to set, as its entry specifies. The one-time data-load sequence still needs documentary confirmation; the trigger design remains PROPOSED and VALIDATION REQUIRED.

5. **COMMANDS:** Confirmed: I ran no `bash.exe`, `sh.exe`, `git`, or anything under `C:\Program Files\Git`. I changed no file. I used only read-only PowerShell reads and `rg` searches.
