# Codex review: `OI-017` ADR revision 13 (the FCP separation design)

**Status:** Evidence record, not a decision. Codex CLI 0.173.0, model `gpt-6-luna`, reasoning effort `high`, read-only, no network, 15 December 2026, approved by the Product Owner the same day ("Yes, I approve the independent Codex review of ADR revision 13"). Codex ran nothing. Claude wrote revision 13, so this is the independent review of it.

**Result: NOT READY.** No Critical. **Six High** (R13-01 to R13-06), six Medium (R13-07 to R13-12). Claude's check of the findings adds one Medium finding of its own (C13-01, D-065). **Nothing has been corrected yet:** the Product Owner asked to see the proposed corrections and approve them first. Revision 12 and revision 13 are unchanged.

**What was reviewed:** revision 13, SHA-256 `d03d33acc325c0f3e4851310444be052153e1aca328c0d636fc442c2c309dc18`. The review copy, `C:\Users\HP\Projects\ppg-review-copy`, held only: revisions 12 and 13 and their difference; `DECISION_LOG.md`, `OPEN_ISSUES.md`, `BUSINESS_RULES.md`, `SECURITY_GOVERNANCE.md`; the master execution plan; the proposed PF slice 1 scope; the revision 12 review record; and Feature 01's source code (`app/src/*.ts`). No database, no records, no test files and no configuration. The copy was deleted after the review.

**The ten questions asked:** whether the FCP data ownership and isolation design is complete and enforceable; whether the Organization and FCP boundaries are enforced at database and application level; whether assignment requests, approvals and removals prevent self-approval, unauthorized changes and privilege escalation; audit logging and failure handling; roles, functions, RLS policies and session context; whether T29–T36 test it adequately, including negative and bypass attempts; conflicts with D-051, D-065, D-066, D-068, D-070, D-074 and D-075 to D-096; unapproved PF, supplier, job or offline permissions; consistency with Feature 01's actual code and data model; anything missing, ambiguous, unsafe or impossible to verify.

## 1. Codex's review (verbatim)



**Verdict: NOT READY** for Product Owner approval. The FCP design has several High findings: removal can’t yet meet its stated audit failure behavior, assignment checks and concurrency rules are underspecified, and the tests don’t cover important database bypass paths. Revision 13 itself marks W6-1 to W6-5 as decisions still needed. This verdict addresses readiness for **Product Owner approval of the design**, not implementation readiness.

### Findings

- **R13-01 — High — §4.6.9, “Failure handling”; T35; D3/D-078.** Removal is supposed to commit even if its audit write fails, with the failure recorded separately. PostgreSQL marks a transaction aborted after a failed statement; the design doesn’t specify how removal can commit or how a separate failure record is written. This also leaves D3’s requirements for telling the user and operating the failure logger unresolved. **Correction:** specify a transaction-safe mechanism, such as isolating the audit attempt behind a savepoint and recording the failure through a separately defined, protected channel; define the response and failure behavior. Make T35 exercise the real mechanism. **Product Owner decision:** W6-5; the separate failure-record mechanism and its reliability, access control, integrity, retention and monitoring also need resolution.

- **R13-02 — High — §4.6.9, functions and policies; T34.** The assignment functions are described in prose, but key enforcement details aren’t specified enough to verify. In particular, the request and approval paths need to validate the target’s current membership and role, the FCP’s organization, the actor’s authority, and the row’s pending state under the definer owner’s actual RLS policies. A foreign-key check does not replace those authorization checks: FK checks on referenced tables are not a reliable RLS authorization boundary. **Correction:** define the function’s checks and the owner-role privileges and policies explicitly, then test each check through the definer function and by attempting direct DML as each relevant role.

- **R13-03 — High — §4.6.9, assignment request, approval and role changes; T34.** The design forbids assigning an Organization administrator as FCP staff and says an administrator role change must be refused while the person has an FCP assignment. It does not define how those checks stay true under concurrent requests, approvals and role changes. Two transactions could each pass a check against the prior state. **Correction:** define the locking or serialization rule covering both assignment changes and Organization role changes, and test concurrent operations. This is needed to enforce D-094(2), not just to check it at one instant.

- **R13-04 — High — §4.6.9, audit events; T29–T35; D-054, D-055, D-057 and D-084.** The design names assignment events and denial reasons, but does not specify which FCP access denials must produce D-055 records or test that behavior. Nor does it define whether a `unit_id` may appear in a denial or audit event visible to an Organization administrator; it says FCP audit reading has no path until the D-084 matrix is approved. **Correction:** specify the event coverage, fields and audience rules, including the administrator’s visibility of FCP identifiers and content. Add tests for denial recording, redaction, access control and audit-read auditing. **Product Owner decision:** settle the D-084 role matrix before any audit read path is designed.

- **R13-05 — High — §4.6.9, session context; T31.** T31 tests a setting that does not carry to the next transaction, but the design does not fully define the pooling lifecycle: when both settings are cleared or set, what happens on rollback or an abandoned transaction, and whether every request path runs inside the transaction that owns `set_config(..., true)`. A direct custom setting is caller-controlled; security therefore depends entirely on the verified context functions and complete transaction scoping. **Correction:** define the transaction wrapper and context setup/reset behavior for every request path, and test reuse after commit, rollback, exceptions and pooled connection return. Test that a forged organization and unit setting never authorizes access.

- **R13-06 — High — §4.6.9, grants and policies; §4.2; T34.** The write policies are presented as repeating the function checks, but they are not a complete authorization specification. For example, the INSERT policy checks `requested_by` and organization-admin status, but does not itself require a non-admin target or validate the target’s membership; the design relies on the function to do that. UPDATE operations also need row visibility under applicable SELECT policies, and the proposed SELECT policy exposes assignment rows across the current organization to `ppg_provisioner`. **Correction:** document the SELECT visibility required for each `UPDATE` and the intended assignment-row visibility, and enumerate every check enforced by the function versus RLS. Test updates with and without matching SELECT visibility, including attempted changes to non-approved columns.

- **R13-07 — Medium — §4.6.9, assignment constraints; T34.** The stated `CHECK` `requested_by <> user_id` does not reject a `NULL` requester: SQL CHECK constraints accept an unknown result. The prose does not explicitly require `requested_by NOT NULL`. Also, tests say approval columns cannot be changed even by `ppg_provisioner`, but the trigger described only refuses updates to rows whose approval is already set; it does not by itself prove other column updates are blocked. **Correction:** declare requester and required identity columns `NOT NULL`; test NULL and each unauthorized column update directly under the provisioner role. Clarify whether any direct provisioner DML is intended to be allowed at all.

- **R13-08 — Medium — §4.6.9, failure handling; §4.6.3; D-065/D-066.** “`units` stays a tenant table” and “only name, code and creation data” don’t fully capture Feature 01’s immutability rules. Feature 01 keeps FCP identity, organization, code and creation data immutable, never deletes an FCP, and allows name correction only. The ADR’s listed `ppg_app` grant is still `SELECT (all columns)`, while W6-3 proposes a possible column-only read grant. **Correction:** carry the immutable/no-delete and name-only correction rules into the database design and tests; update the grants and API field contract if W6-3(b) is selected.

- **R13-09 — Medium — §14.2, T29–T36.** The extended tests omit important negative and bypass cases. In particular, they do not test self-assignment and self-approval through every exposed function path, attempts to approve or delete another organization’s assignment, direct provisioner DML outside the permitted columns, denied FCP access being audited, failure-record behavior for removal, concurrent promotion to administrator, or pool reuse after transaction errors. T29’s authorized access check and T31’s direct unit setting do not cover these cases. **Correction:** add those tests, including tests that prove the definer owner’s policies and function grants are the effective boundary.

- **R13-10 — Medium — §4.6.9, data ownership; §4.7; PF scope.** The “later kinds of access” text says the design “can take them without changing the guards” and lists PF, supplier, public visitor, scheduled-job and offline patterns. These are not approved permissions or workflows, but the phrasing risks presenting architectural compatibility as approval. The PF scope explicitly excludes procurement oversight and is still proposed; supplier handling belongs to OI-023. **Correction:** state plainly that these are unapproved possibilities requiring their own decisions and designs, and avoid implying that the proposed context or policy patterns are already validated for them.

- **R13-11 — Medium — §4.6.9, “How D-094 is enforced”; §3.4; W6-3.** The proposed T2 rule limits columns in `units`, but the current `ppg_app` grant remains `SELECT (all columns)`. W6-3(b) would narrow that grant, while option (a) preserves creation time. The design and manifest therefore do not yet describe one settled access boundary. **Correction:** after the Product Owner decides W6-3, make the registry check, table grants and Feature 01 response agree, and test the actual column permissions.

- **R13-12 — Medium — §16; §12; §17; D3/D-096.** Option (b) moves the independent specialist review to after implementation and permits implementation to start with provisional scrypt. That timing is recorded as the Product Owner’s choice, but the draft still says the decision ID is pending approval and contains stale sequencing text in §16 and blocker language in §17. It also does not reconcile the unresolved D3 failure-record mechanism with the claim that the FCP design is complete. **Correction:** make the timing decision’s status and the implementation conditions consistent throughout, remove or clearly mark superseded requirements, and keep unresolved security decisions visible as approval conditions. **Product Owner decision:** confirm the option (b) record and the exact boundary for what may be implemented before the outside review.

### Product Owner decisions before approval

- **W6-1:** How the responsible PF and deputy PF are recognized, who names the deputy, and the time limit. Until resolved, `may_approve_unit` returns `false`, so approvals cannot happen.
- **W6-2:** FCP role values and the role matrix.
- **W6-3:** Whether members may see FCP creation time, and therefore whether `ppg_app` may read that column.
- **W6-4:** Who may remove assignments. The proposal is that an Organization administrator may remove them without a second approval.
- **W6-5:** Whether removal takes effect when its audit write fails. The proposal follows D3 option (b); the failure-record mechanism still needs specification.
- **W6-6:** Whether the FCP boundary must exist before Feature 01 merges. The ADR argues this follows from the closure and D-051 merge conditions, but asks for confirmation.
- **D-084:** Approve the audit-event reader matrix before designing any FCP audit read path.
- **D3/D-078:** Resolve the separate failure-record channel and its operational controls before relying on audit-failure handling.
- **D-094 deputy details:** Resolve who names a deputy PF and the time limit; these are also part of W6-1.
- **D-096 / §16:** Confirm the decision record for review timing and exactly which implementation work may proceed before the specialist review.

### Checked and found sound

- The design keeps the Organization as the tenant and adds a separate FCP boundary, consistent with D-049 and the D-062 principle.
- Organization administrators do not gain FCP procurement access merely from their administrator role, consistent with D-063.
- Composite organization/FCP ownership and uniqueness rules are the right shape for preventing cross-FCP links and duplicate-value leakage.
- The proposed restrictive organization and FCP guards, together with FORCE RLS and default deny for other roles, are a sound direction, provided the grants, policies and definer-function checks are fully specified and validated.
- T29–T36 are assigned to the required database test tier, and the draft does not claim they have run.
- The data ownership list leaves supplier data undecided and points to OI-023; it does not authorize supplier access.
- Feature 01 source uses `units` with `id`, `organization_id`, `name`, `code`, `created_at`, and `created_by`; its organization and code immutability and name-correction behavior need to be reflected explicitly as noted above.

### Review scope and execution

I reviewed revision 13, the revision diff, revision 12 and its review, the cited decision and scope documents, relevant ADR sections and tests, and Feature 01’s schema and data-access source. This review was **read-only**. I ran **nothing**.
## 2. Claude's check of each finding

Each finding was checked against revision 13, the Decision Log and Feature 01's code. "Valid" means the problem is real and needs a correction.

| Finding | Codex severity | Claude's check |
|---|---|---|
| R13-01 removal when its audit write fails | High | **Valid.** In PostgreSQL a failed statement aborts the whole transaction unless it ran inside a savepoint, so §4.6.9 item 7 can't work as written. The same gap exists for logout (§7.5, D-078: the failure record is designed in the move) |
| R13-02 function checks underspecified | High | **Valid.** Foreign-key checks ignore row-level security, so they prove a row exists, not that the caller may use it. §4.6.9 lists the checks in prose, without saying what enforces each |
| R13-03 concurrent changes | High | **Valid.** Two transactions can both pass the "not an administrator" check before either commits |
| R13-04 audit coverage and audience | High | **Valid**, but Claude would rate it Medium: no audit read path exists until the D-084 matrix is approved, so nothing is exposed today. What is missing is the list of which denials are recorded, and the tests |
| R13-05 session context lifecycle | High | **Partly valid.** §5 (per-request steps 1–7) and §10 already define one transaction per request, transaction-local settings, `RESET ALL` on release and destroying connections in an error state. Missing: a statement that FCP queries never run outside that wrapper, and tests after rollback and errors. Claude would rate it Medium |
| R13-06 policies versus function checks | High | **Valid.** §4.6.9 says the policies "repeat the functions' checks", but the `INSERT` policy doesn't check that the person assigned is a member and not an administrator |
| R13-07 `NULL` requester; frozen columns | Medium | **Valid.** A `CHECK` with a `NULL` value passes; `requested_by` isn't declared `NOT NULL` |
| R13-08 Feature 01's FCP rules (D-065, D-066) | Medium | **Valid.** Feature 01 keeps the FCP's code, Organization and creation data fixed, never deletes an FCP, and allows name correction with a reason and an audit event (D-066). ADR §4.1 still says `units` has no `UPDATE` or `DELETE` at all |
| R13-09 missing tests | Medium | **Valid** |
| R13-10 "later kinds of access" wording | Medium | **Valid.** The wording could read as approval |
| R13-11 `units` grant versus W6-3 | Medium | **Valid.** Depends on your W6-3 answer |
| R13-12 §16 and §17 wording | Medium | **Valid.** The superseded §16 bullet is still there, and §4.6.9 calls the design "complete" while the D-078 mechanism and W6-1 to W6-6 are open |
| **C13-01 (Claude) FCP code uniqueness (D-065)** | **Medium (Claude)** | **New, found by Claude.** D-065 makes FCP codes unique across the whole of PPG, never reused. Feature 01 enforces this and answers "This FCP code is already assigned in PPG and can never be used again". ADR §12 step 3 still says "per-organization uniqueness", and §4.4/§4.6.3 say a duplicate error can't reveal data outside the caller's area. A global code rule necessarily reveals that a code exists somewhere in PPG, never which Organization holds it. The ADR must state this as a consequence of D-065, or you must decide otherwise |

## 3. Proposed corrections (NOT APPLIED; waiting for the Product Owner's approval)

Each would go into revision 13 in place (it has not been approved or committed), listed in §27, then checked again by Codex.

| # | Finding | Proposed correction |
|---|---|---|
| 1 | R13-01 | `remove_unit_assignment` deletes the row, then tries the audit write inside a protected sub-step (a PL/pgSQL `BEGIN … EXCEPTION` block, which PostgreSQL runs as a savepoint). If the audit write fails, the removal still commits and the function reports "audit failed"; the application then writes the failure record through the D-078 mechanism and the user sees success, as for logout under D3 option (b). **Until the D-078 mechanism is designed, this part is an approval condition, not complete.** T35 tests it with the audit insert made to fail |
| 2 | R13-02, R13-06 | Replace the prose with one table per function: each check; what enforces it (function, policy, constraint or foreign key); how the owner reads the data it needs. The `INSERT` and `UPDATE` policies also check that the person assigned is a member of the Organization and not its administrator. State that foreign keys only prove a row exists, and that the Organization link comes from the policy (`organization_id = current_org()`). State that assignment rows are visible only inside the three functions, which return a result, never rows |
| 3 | R13-03 | Every function that requests, approves or removes an FCP assignment, and any later function that changes someone's Organization role, first takes a transaction lock on that person in that Organization (`pg_advisory_xact_lock` on the pair), then re-reads their role. A lock on the `memberships` row would need a new `UPDATE` grant, so the advisory lock is proposed. Test with two concurrent sessions |
| 4 | R13-04 | List the recorded denials: `not_unit_member` whenever an FCP route answers `404` because the user isn't approved for a valid FCP ID (including a blocked administrator); `assignment_not_allowed` whenever an assignment function refuses. An empty result inside an allowed FCP is not a denial. Fields as §8.1 plus `unit_id`, no caller text. **No read path for any audit row with a `unit_id` until you approve the D-084 matrix**; the matrix then says who may see assignment events and FCP identifiers. Tests for each recorded denial |
| 5 | R13-05 | §4.6.9 item 5 points to §5 steps 1–7 and §10 and adds: no FCP query runs outside that per-request transaction. T31 adds reuse of the connection after commit, after rollback and after an error mid-request, and forged Organization and FCP settings |
| 6 | R13-07 | Declare `user_id`, `organization_id`, `unit_id`, `role`, `requested_at` and `requested_by` `NOT NULL`. T34 tests a `NULL` requester and an update of each other column as `ppg_provisioner` directly |
| 7 | R13-08 | Carry Feature 01's FCP rules into the database design: code mandatory and fixed (D-065); Organization, identity and creation columns fixed; no delete; the name corrected only through a definer function with a reason and an audit event (D-066). §4.1's "no `UPDATE`" sentence is corrected for `units`. New tests in T29's family for each rule |
| 8 | R13-09 | Add the missing tests: self-request and self-approval through every function; approving or removing another Organization's assignment; direct `ppg_provisioner` writes outside the allowed columns; recorded denials; removal when the audit write fails; concurrent promotion to administrator; connection reuse after errors |
| 9 | R13-10 | Reword §4.6.9 item 9: these are possibilities only, not approved permissions or workflows; each needs its own decision and design; none has been validated |
| 10 | R13-11 | Note now in §3.4 and §4.6.9 that the `units` grant depends on W6-3; after your answer, make the grant, the T2 check and the Feature 01 response agree |
| 11 | R13-12 | Delete the superseded §16 bullet (revision 12 keeps it). Replace "the complete design" with "the design, complete except W6-1 to W6-6 and the D-078 failure-record mechanism". Keep both visible as approval conditions in §16 and §17 |
| 12 | C13-01 | §12 step 3 and §4.4: FCP codes are unique across PPG (D-065); a duplicate code answer reveals only that the code is already used somewhere in PPG, never where. Uniqueness of every other value stays per Organization or per FCP. Ask you to confirm this disclosure (decision P-C1) |

## 4. Decisions the Product Owner must make before approving revision 13

| # | Decision | Claude's proposal |
|---|---|---|
| 1 | Approve applying corrections 1–12 above | — |
| 2 | W6-1: how the responsible PF and the deputy PF are recognized, who names the deputy, the time limit | Wait for `OI-029`; until then no approvals are possible |
| 3 | W6-2: the FCP role values | With the role matrix (`OI-103`) |
| 4 | W6-3: may members see other FCPs' creation time? | No (option (b)) |
| 5 | W6-4: who may remove an assignment | The Organization administrator |
| 6 | W6-5: removal stands when its audit write fails | Yes, as logout (D3 option (b)), with the D-078 failure record |
| 7 | W6-6: the FCP boundary exists before the Feature 01 merge | Yes (follows from your closure rule and D-051) |
| 8 | P-C1: a duplicate FCP code answer may reveal that the code is used somewhere in PPG (needed by D-065) | Accept; never reveal where |
| 9 | Option (b) record: approve Decision ID D-097, and confirm "the password parts" means the final password method only | — |
| 10 | Not needed to approve this design, but needed before the parts that depend on them are built: the D-084 audit-reader matrix; the D-078 failure-record mechanism | — |

## 5. What this review does and doesn't show

It is a desk review of a design document. Nothing was run. It doesn't approve the design, which is the Product Owner's decision (A-2). Codex's "checked and found sound" list (above) covers the direction of the design, not its execution.

## 6. Corrections applied, and Codex's follow-up check (15 December 2026)

The Product Owner approved all 12 corrections ("Yes, apply all 12"). Claude applied them to revision 13 in place; they are listed in revision 13 §27. One addition was declared there: `is_org_admin()`, because a PF approver has no Organization context (found while applying correction 2). Revision 13 after the corrections: SHA-256 `d4e1f7f20b955a9528282be40e85831f35a70d4c027837202c552f5dd3f82290`. Codex then checked them, read-only, on a documents-only copy (the reviewed and corrected versions, their difference, this record, `DECISION_LOG.md` and Feature 01's source code), deleted afterwards.

**Result:** every High finding (R13-01 to R13-06) is RESOLVED, and so are R13-09, R13-10, R13-11 and C13-01. Partly resolved: R13-07, R13-08 and R13-12. Three new findings: R13-13 (Medium), R13-14 (Low) and R13-15 (Medium). Codex's verdict is **NOT RESOLVED** because of the open Medium findings. There is **no open Critical or High finding**. Codex judged `is_org_admin()` a sound addition, and found no Product Owner decision made and no unapproved PF, supplier, job or offline permission.

### Claude's check of the new findings

| Finding | Claude's check |
|---|---|
| R13-07 (rest) per-column direct-update test | **Valid.** T34 (ix) says "can't be changed" but doesn't list each column |
| R13-13 (Medium) direct writes by `ppg_provisioner` can skip the functions' audit | **Valid as wording; the exposure is already accepted.** `ppg_provisioner` has no login (§3.1). Only the migrator can switch into it (§3.3), and under D-082 (M2) only during a change window; superusers also can. §3.6 already records the migrator's full authority as remaining risk. So the application can't take this path, but the ADR's "only through `correct_unit_name`" claims more than the grants enforce |
| R13-14 (Low) "no access to `memberships`" | **Valid.** `ppg_provisioner` keeps `INSERT` on `memberships` for creating Organizations |
| R13-15 (Medium) §16 sequence note still says the FCP grants, class and functions "are still to be designed" | **Valid.** The note predates §4.6.9 |

### Proposed corrections, round 2 (NOT APPLIED; waiting for the Product Owner's approval)

| # | Finding | Proposed correction |
|---|---|---|
| 13 | R13-07 (rest) | T34 (ix): list each column: a direct update, as `ppg_provisioner`, of `user_id`, `organization_id`, `unit_id`, `role`, `requested_at` or `requested_by` is refused, and so is a second update of `approved_at` or `approved_by` |
| 14 | R13-08 (rest), R13-13 | **Option A (proposed):** state the boundary exactly: the functions are **the only paths open to the application**. `ppg_provisioner` has no login, so a direct write needs the migrator (only during a change window, D-082) or a superuser, whose authority is already the remaining risk of §3.6; such a write would skip the reason and the audit event, and would show only in the privileged statement log and the drift check. Add to T33 and T34: `ppg_app` can't reach `ppg_provisioner`'s rights by any route except the functions (no membership, no `SET ROLE`). **Option B (not proposed):** move the audit write into triggers so even a direct write is audited. That would put audit in triggers while D-081 keeps "no trigger for now, compare first", so it belongs to the D7 comparison, not here |
| 15 | R13-14 | §4.6.9 item 4: "no `SELECT` on `memberships` (it keeps the `INSERT` it has for creating Organizations); `is_org_admin()` gives the role and the foreign key proves membership" |
| 16 | R13-12 (rest), R13-15 | §16 sequence note: mark the sentence "Their grants, the `fcp` registry class and the assignment functions are still to be designed (§7.4), before formal approval" as superseded: designed in revision 13 §4.6.9; what remains open is W6-1 to W6-6, P-C1 and the D-078 mechanism |

### Codex's follow-up check (verbatim)

#### Finding status

| Finding | Status | Reason |
|---|---|---|
| R13-01 — Removal when audit write fails | **RESOLVED** | The PL/pgSQL exception block isolates the audit attempt in a subtransaction, so its failure can be caught while the earlier deletion remains commit-able. Keeping the D-078 failure-record mechanism as an explicit approval condition is appropriate. T35 covers the failure path once that mechanism is designed. |
| R13-02 — Function checks underspecified | **RESOLVED** | The “Who checks what” table separates function checks from policies, constraints and foreign keys; it correctly says foreign keys prove existence, not authorization. |
| R13-03 — Concurrent role and assignment changes | **RESOLVED** | The transaction advisory lock serializes assignment operations and later Organization-role changes, with the role re-read after locking. T34 (xii) covers concurrent operations. |
| R13-04 — Audit coverage and audience | **RESOLVED** | The denial cases and fields are specified, and the D-084 matrix is correctly left as a gate before any audit read path. T30 and T34 cover the named denial cases. |
| R13-05 — Session-context lifecycle | **RESOLVED** | The ADR requires every FCP request to use the per-request transaction, describes transaction-local settings and connection cleanup, and adds forged-setting and pool-reuse cases to T31. |
| R13-06 — Policies versus function checks | **RESOLVED** | The INSERT and UPDATE policies now reject an Organization administrator as the assignee, and row visibility for UPDATE/DELETE is addressed. PostgreSQL applies SELECT policy visibility to rows read by UPDATE and DELETE. |
| R13-07 — NULL requester and column protection | **PARTLY RESOLVED** | The required identity/request fields are `NOT NULL`, fixing the CHECK/NULL gap. T34 tests NULL requesters and broad direct-write cases, but does not explicitly enumerate direct updates of **each** non-approved column as proposed. |
| R13-08 — Feature 01 FCP immutability and correction rules | **PARTLY RESOLVED** | The immutability, no-delete and name-correction rules are now stated, with T33 coverage. However, the `ppg_provisioner` grant and policy permit direct `UPDATE(name)`, which can bypass `correct_unit_name` and its reason/audit event. See R13-13. |
| R13-09 — Missing negative and bypass tests | **RESOLVED** | T30, T31, T33, T34 (x)–(xv) and T35 now cover the listed denial, forgery, concurrency, direct-write and failure cases. T35’s audit-failure case is appropriately conditional on the D-078 mechanism being designed. |
| R13-10 — Future access wording | **RESOLVED** | The section says these are unapproved possibilities requiring separate decisions, design and review, and says they have not been validated. |
| R13-11 — `units` grant versus W6-3 | **RESOLVED** | The current grant is explicitly conditional on W6-3, with the grant, T2 and Feature 01 response to be aligned after the decision. Leaving W6-3 open is appropriate. |
| R13-12 — Review timing and stale wording | **PARTLY RESOLVED** | The conditions and option (b) status are updated, but §16 still says the FCP grants, registry class and assignment functions “are still to be designed … before formal approval,” contradicting the design now in §4.6.9 and the change log. |
| C13-01 — Global FCP-code uniqueness disclosure | **RESOLVED** | The ADR now says codes are unique across PPG and states that a duplicate response reveals use somewhere in PPG, never the Organization. P-C1 correctly leaves acceptance of that disclosure for the Product Owner. |

#### New findings

- **R13-13 — Medium — §§3.4, 4.2, 4.6.9 items 1a and 3–4; T33–T34.** The ADR says name correction happens *only* through `correct_unit_name`, and assignment changes use the named functions, which write audit events. But `ppg_provisioner` has direct `UPDATE(name)`, INSERT, UPDATE and DELETE grants with policies that can permit those writes. A direct write under that role can bypass the functions’ reason checks and audit events; `units_fixed` only blocks changes to columns other than `name`. `ppg_app` has no direct grants, and the function-owner roles have no login, which limits exposure, but the stated database guarantee is broader than the grants enforce. **Recommended correction:** either constrain the trusted-role boundary and describe these as the only application-accessible paths, or redesign enforcement so direct writes cannot bypass required checks and audit events. Add tests that demonstrate the intended boundary.

- **R13-14 — Low — §4.6.9 item 4, line 670.** It says `ppg_provisioner` has “no access to `memberships`,” while §3.4 grants that role INSERT on `memberships` for Organization creation. **Recommended correction:** say it has no **SELECT** access for these assignment checks; `is_org_admin()` provides the role lookup and the composite foreign key establishes membership existence.

- **R13-15 — Medium — §16, sequence note, line 1594.** The note says the FCP grants, registry class and assignment functions remain to be designed before formal approval. Revision 13 now specifies them. This is the stale wording underlying R13-12’s partial status. **Recommended correction:** remove or mark that sentence as superseded by revision 13’s §4.6.9 design.

The added `is_org_admin()` is a sound response to the PF approver having no Organization context: its definer owner can read memberships independently of the caller’s tenant policy. Its grant and policy use are declared. It does not itself resolve the separate direct-DML/audit issue in R13-13.

The PostgreSQL mechanisms are sound in principle: the exception block provides subtransaction behavior analogous to a savepoint; transaction advisory locks can serialize the paired operations; the SELECT-policy visibility statement is correct; and the `units` grants, name-only trigger and column checks describe a workable immutability design. The implementation details remain proposed and require the stated live validation.

The corrections generally match §3’s proposals, and the change log declares the extra `is_org_admin()` addition. The main coverage gap against the proposals is T34’s lack of an explicit per-column direct-update test for assignment rows. T30–T35 otherwise cover the requested negative and bypass cases, with D-078-dependent testing correctly deferred.

I found no indication that a Product Owner decision was made or that an approved decision’s meaning was changed. The global-code disclosure remains a decision request. No PF, supplier, job or offline permission is granted; those sections say separate decisions and designs are needed.

#### Verdict

**NOT RESOLVED.** The original High findings are resolved, but the new Medium R13-13 requires the ADR to reconcile the function-only guarantees with the direct privileges granted to `ppg_provisioner`. The stale §16 wording also remains. This does not meet the requested **RESOLVED** verdict while those findings remain open.

#### Product Owner decisions and conditions

Before approving revision 13, the ADR still presents these decisions for the Product Owner:

- **W6-1:** how the responsible PF and deputy PF are recognized, who names the deputy, and the time limit.
- **W6-2:** FCP role values.
- **W6-3:** whether other members may see FCP creation time.
- **W6-4:** who may remove assignments.
- **W6-5:** whether removal stands when its audit write fails.
- **W6-6:** whether the FCP boundary must exist before the Feature 01 merge.
- **P-C1:** accept that a duplicate FCP-code response reveals the code is used somewhere in PPG, without revealing where.

The D-078 failure-record mechanism remains an explicit approval condition for relying on removal-after-audit-failure. The D-084 audit-reader matrix is correctly deferred until before any audit-event read path is designed. Separately, the Decision Log still has option (b) under pending ID D-097 and asks the Product Owner to confirm what “the password parts” means; the correction approval alone does not settle those record details.

This was a read-only check. I made no changes and ran no tests, project code or SQL.
## 7. Round 2 applied, and Codex's last check (15 December 2026)

The Product Owner approved round-2 corrections 13 to 16, with Option A ("Yes, apply all 4"). Claude applied them in place (revision 13 §27). Revision 13 after round 2: SHA-256 `58e9e00b5d0d6738adb95cfa28b876b5ec5b5cd55e9d70b144badc8028a48172`. Codex checked them read-only on a documents-only copy, deleted afterwards.

**Result:** R13-12, R13-14 and R13-15 RESOLVED. R13-07, R13-08 and R13-13 PARTLY RESOLVED. New: R13-16 (Medium) and R13-17 (Low). Verdict **NOT RESOLVED**; **no Critical or High finding is open.** Codex found no Product Owner decision made and no decision's meaning changed, and judged Option A sound in its claim about the application's access.

### Claude's check

| Finding | Claude's check |
|---|---|
| R13-07 (rest) | **Valid, small.** T34 (ix) says the approval columns "cannot be changed" once set, but doesn't say that a second update is tested on its own |
| R13-16 (Medium) the owner's path; D-081's scope; T33's owner exception | **Valid.** `ppg_owner` owns the tables, and the migrator can switch into it (§3.3, §3.6); the new paragraph names only `ppg_provisioner` and superusers. D-081 decides only that `unit.created` isn't written by a trigger for now; it doesn't decide whether triggers should audit direct privileged writes. Item 1a says "no role has `DELETE`", while T33 says deletion is refused "for every role except the owner" |
| R13-17 (Low) T33 lacks a direct `UPDATE` of the name as `ppg_app` | **Valid** |
| §7.4 wording (in Codex's text, no ID) | **Valid.** "Each check is enforced in a function and in the database" needs the same "for the application's paths" limit |

### Proposed corrections, round 3 (NOT APPLIED; waiting for the Product Owner's approval)

| # | Finding | Proposed correction |
|---|---|---|
| 17 | R13-07 (rest) | T34 (ix): add "a second update of `approved_at` or `approved_by` is refused, tested on its own" |
| 18 | R13-16, R13-08 (rest) | §4.6.9 "The boundary these functions give": also name `ppg_owner`, which owns the tables and can change or delete any row or disable a trigger; the migrator can switch into it during a change window (§3.3, §3.6). Scope D-081 correctly: it decides only that `unit.created` isn't written by a trigger for now; whether triggers should audit direct privileged writes is a separate question, not decided here. Item 1a: "no role is **granted** `DELETE` on `units`; only its owner and superusers could delete an FCP, under the privileged authority of §3.6". T33: "deleting an FCP is refused for every role that doesn't own the table; the owner's ability is the privileged exception of §3.6" |
| 19 | R13-17 | T33: add "a direct `UPDATE` of `ppg.units.name` as `ppg_app` is refused" |
| 20 | §7.4 | FCP row: "each check is enforced in a function and in the database **for the application's paths**; privileged identities: §4.6.9, 'The boundary these functions give'" |

### Codex's last check (verbatim)



**Verdict: NOT RESOLVED.** R13-07 and R13-08 remain partly resolved, and the Option A wording leaves a new gap about privileged write paths. The tests are still specifications: T29–T36 have not run.

| Finding | Status | Reason |
|---|---|---|
| R13-07 | **PARTLY RESOLVED** | T34 now names each of the six non-approval columns and says each direct update is refused. It still does not explicitly say that a *second* update of `approved_at` and `approved_by` is tested separately, as proposed. |
| R13-08 | **PARTLY RESOLVED** | The design states the immutable FCP fields, no-delete rule and name-correction path. But T33 says deletion is refused “for every role except the owner,” which conflicts with “no role has `DELETE`” and “an FCP is never deleted.” See R13-16. |
| R13-12 | **RESOLVED** | §16 now marks the stale “still to be designed” sentence as superseded and identifies the remaining FCP conditions. |
| R13-13 | **PARTLY RESOLVED** | Option A correctly limits the functions-only claim to paths open to the application, and `ppg_app` has no direct `unit_memberships` grant or `units` update grant. But the paragraph does not account for `ppg_owner`/`ppg_migrator` direct authority, and its D-081 reference is broader than that decision’s scope. See R13-16. |
| R13-14 | **RESOLVED** | §4.6.9 item 4 now correctly says `ppg_provisioner` has no `SELECT` on `memberships` while retaining its `INSERT` for Organization creation. |
| R13-15 | **RESOLVED** | §16 explicitly marks the stale sentence superseded by the revision 13 design. |

#### New findings

- **R13-16 — Medium — §4.6.9, “The boundary these functions give”; §3.1, §3.3, §3.6; §7.4; T33.** Option A accurately says the functions are the only paths open to the application, but its account of other database identities is incomplete. `ppg_owner` owns the tables and can change tenant data; §3.3 lets `ppg_migrator` `SET ROLE ppg_owner`, and §3.6 describes that authority. The paragraph identifies direct `ppg_provisioner` writes and superusers, but not this owner/migrator path. Also, T33’s “except the owner” deletion exception conflicts with the stated no-delete rule. D-082’s M2 controls when the migrator has role memberships; it does not remove the owner’s underlying authority. D-081 concerns whether `unit.created` is written by a trigger or a function; it does not decide whether triggers should audit all direct assignment or name writes. **Recommended correction:** explicitly account for `ppg_owner` and the migrator’s `SET ROLE` authority in the boundary and risk wording; scope D-081 to `unit.created`; and align T33’s owner exception with the stated no-delete rule or explicitly document it as a privileged exception.

- **R13-17 — Low — T33 and §4.6.9, “The boundary these functions give.”** The text says T33 and T34 prove that `ppg_app` has no other route. T34 explicitly says direct assignment writes are blocked, and T34(xvi) checks role membership and `SET ROLE`; T33 checks `SET ROLE` for name correction but does not explicitly specify a direct `UPDATE units SET name` attempt as `ppg_app`. **Recommended correction:** add that negative direct-update case to T33, so the test directly checks the name-change boundary it claims to prove.

#### Round-2 corrections and consistency

Corrections 13–16 generally match the proposals, and I found no added Product Owner decision or changed decision meaning. Correction 13 enumerates the six non-approval fields but leaves the second-update test for approval fields implicit. Correction 14 applies Option A as proposed; the risk-description gap is above. Correction 15 accurately narrows the membership permission statement. Correction 16 marks the stale §16 sentence as superseded while retaining it for history.

The application boundary is **stated consistently** with the `ppg_app` grants in §3.4, the function grants in §3.5, the relevant policies in §4.2, and the applications’ limits in §3.1 and §3.3. Option A is therefore sound in its narrow claim about application access. Its account of *all* privileged paths is incomplete when compared with §3.6. The reference to D-081 should also be read narrowly: D-081 records “no `unit.created` trigger for now” and a comparison with writing that event inside the function; it does not settle trigger-based auditing of direct FCP writes.

The R13-14 correction is consistent across §3.4, §4.6.9 and §7.2. The superseded text in §16 is clearly marked, and its current FCP conditions agree with §4.6.9. However, §7.4’s broad statement that each check is enforced “in a function and in the database” needs the same application-boundary qualification: direct privileged writes can bypass function-level reason and audit checks. The FCP design remains explicitly proposed and unvalidated, so that wording should not imply those tests have passed.

#### Product Owner decisions and conditions still open

Before approving revision 13, the ADR still presents these FCP decisions:

- **W6-1:** how responsible and deputy PFs are recognized, who names the deputy, and the time limit.
- **W6-2:** FCP role values.
- **W6-3:** whether other members may see FCP creation time.
- **W6-4:** who may remove assignments.
- **W6-5:** whether removal proceeds when its audit write fails.
- **W6-6:** whether the FCP boundary must exist before the Feature 01 merge.
- **P-C1:** whether to accept that a duplicate FCP-code response reveals the code is used somewhere in PPG, without revealing where.

The D-078 failure-record mechanism remains a condition for the removal-on-audit-failure design. The Decision Log also leaves pending the assignment of D-097 to review-timing option (b), confirmation of what “the password parts” covers, and separate approval to engage and pay the independent specialist. The ADR’s identifier and location—the remaining part of D13—also remain open.

**Read-only check:** I made no changes and ran no project code, tests or SQL. I used read-only text searches and file reads.
## 8. Round 3 applied, and Codex's check (15 December 2026)

The Product Owner approved round-3 corrections 17 to 20 ("Yes, apply all 4"). Claude applied them in place (revision 13 §27), and also moved one sentence ("T33 and T34 (xvi) prove…") out of the D-081 bullet it had landed in. Revision 13 after round 3: SHA-256 `4cf734b7958505d520a09d61674a59b0458e6ca016512c450cdb5fe51c8f09bd`. Codex checked it read-only on a documents-only copy, deleted afterwards.

**Result:** R13-07, R13-08, R13-13, R13-16, R13-17 and the §7.4 wording are all RESOLVED. One new finding, R13-18 (Medium). Verdict **NOT RESOLVED** because of it. **No Critical or High finding is open.** No Product Owner decision was made and no decision's meaning changed; Codex confirmed that the D-081 and D-082 wording is accurate.

**Claude's check of R13-18: valid.** §4.6.9 item 1a now says the owner and superusers could delete an FCP, but item 1a still begins "An FCP is never deleted", §4.1's note says "no role may delete an FCP", and T33 refuses deletion "for every role that doesn't own the table", which leaves out superusers.

### Proposed correction, round 4 (NOT APPLIED; waiting for the Product Owner's approval)

| # | Finding | Proposed correction |
|---|---|---|
| 21 | R13-18 | §4.6.9 item 1a: "No ordinary role can delete an FCP: none is granted `DELETE` on `units`. Only the table's owner and superusers could, as the privileged exceptions of §3.6." §4.1 note: "no ordinary role may delete an FCP (the owner and superusers are the privileged exceptions of §3.6)". T33: "deleting an FCP is refused for every role except the table owner and superusers, the two privileged exceptions of §3.6" |

### Codex's check of round 3 (verbatim)

| Item | Status | Reason |
|---|---|---|
| R13-07 | **RESOLVED** | The required fields are `NOT NULL`. T34 (ix) now tests a second update of each approval column on its own, and each direct update of the six other named columns. |
| R13-08 | **RESOLVED** | The FCP immutability rules and name correction path are stated. The text now limits the function-only guarantee to application paths and documents the privileged identities that can bypass it. |
| R13-13 | **RESOLVED** | The boundary section names `ppg_provisioner`, `ppg_owner`, the migrator and superusers, and explains that privileged writes can skip function checks and audit events. T33–T34 specify the application-path checks. |
| R13-16 | **RESOLVED** | The owner and migrator paths are now described, D-081 is scoped to `unit.created`, and the deletion wording names the privileged exception. One inconsistency remains in the surrounding text; see R13-18. |
| R13-17 | **RESOLVED** | T33 explicitly requires a direct `UPDATE` of `ppg.units.name` as `ppg_app` to be refused. |
| §7.4 wording | **RESOLVED** | The FCP row limits its enforcement claim to “the application’s paths” and points readers to the privileged-path description. |

#### New finding

**R13-18 — Medium — §4.1, §4.6.9 item 1a, T33.** Round 3 documents that the table owner and superusers *could* delete an FCP, but the surrounding wording still says “An FCP is never deleted” (§4.6.9 item 1a) and “no role may delete an FCP” (§4.1). T33 also says deletion is refused for every role that does not own the table, although the new §4.6.9 wording says superusers can delete one.

**Recommended correction:** qualify the no-delete statements as applying to ordinary roles: say no ordinary role is granted `DELETE`, and that the owner and superusers are privileged exceptions. Update T33 to require refusal for non-owner, non-superuser roles and identify both privileged exceptions.

#### Round 3 and decision check

Corrections 17–20 match their proposals. The added detail that `ppg_owner` can disable a policy, and that schema changes appear in `ddl_log`, is consistent with the stated privileges and logging. I found no unapproved Product Owner decision or change to a decision’s meaning. The §4.6.9 wording accurately reflects D-081’s limited decision about the `unit.created` trigger and D-082’s M2 membership window.

**Verdict: NOT RESOLVED** — R13-18 remains open.

This check was read-only. I changed no files and ran no tests, project code, or SQL.
## 9. Round 4 applied, and Codex's check: RESOLVED (15 December 2026)

The Product Owner approved correction 21 ("Yes, apply 21"). Claude applied it in place (revision 13 §27). Revision 13 after round 4: SHA-256 `bf933bf3b61bb573c176bfee6f05ee4ab931477403876908e187f4c48f301bbc` (the version Codex checked). Codex checked it read-only on a documents-only copy, deleted afterwards.

**Result: R13-18 RESOLVED. No new finding. Verdict: RESOLVED, no open finding of any severity.** Correction 21 matched the proposal and made no Product Owner decision.

### Final status of every finding

| Finding | Severity | Final status |
|---|---|---|
| R13-01 removal when its audit write fails | High | RESOLVED (follow-up check); relies on the D-078 mechanism, an approval condition |
| R13-02 function checks | High | RESOLVED (follow-up check) |
| R13-03 changes at the same moment | High | RESOLVED (follow-up check) |
| R13-04 audit coverage and audience | High | RESOLVED (follow-up check); the D-084 matrix gates any read path |
| R13-05 session lifecycle | High | RESOLVED (follow-up check) |
| R13-06 policies versus functions | High | RESOLVED (follow-up check) |
| R13-07 `NULL` requester; frozen columns | Medium | RESOLVED (round-3 check) |
| R13-08 Feature 01's FCP rules | Medium | RESOLVED (round-3 check) |
| R13-09 missing tests | Medium | RESOLVED (follow-up check) |
| R13-10 later kinds of access | Medium | RESOLVED (follow-up check) |
| R13-11 `units` grant and W6-3 | Medium | RESOLVED (follow-up check); the grant follows your W6-3 answer |
| R13-12 §16 and §17 wording | Medium | RESOLVED (last check) |
| R13-13 direct writes by trusted roles | Medium | RESOLVED (round-3 check) |
| R13-14 "no access to `memberships`" | Low | RESOLVED (last check) |
| R13-15 §16 "still to be designed" | Medium | RESOLVED (last check) |
| R13-16 the owner's path; D-081's scope | Medium | RESOLVED (round-3 check) |
| R13-17 direct name update as `ppg_app` | Low | RESOLVED (round-3 check) |
| R13-18 no-delete wording | Medium | RESOLVED (round-4 check) |
| C13-01 FCP codes unique across PPG (Claude) | Medium | RESOLVED (follow-up check); the disclosure is your decision P-C1 |

After this check only status lines were added to revision 13 (the header note and the end of §27). With them, revision 13's SHA-256 is `11b7f75e93cb967e2a15379998bb0c77dfb709ce2f4a3dd6806f3c56f8fb0f3a`.

**What this does and doesn't show.** Revision 13's FCP design has no open review finding. It is still a design on paper: none of T29–T36 has run. It is not approved: approving it (A-2) is the Product Owner's decision, after W6-1 to W6-6 and P-C1.

### Codex's check of round 4 (verbatim)

**R13-18: RESOLVED.** Section 4.1, §4.6.9 item 1a, and T33 now consistently say ordinary roles cannot delete an FCP and identify the table owner and superusers as privileged exceptions.

Correction 21 matches the proposal. The diff also updates the change log to record the approved correction; it adds no other substantive change and makes no Product Owner architecture decision. “Yes, apply 21” authorizes the wording correction.

The other current passages about deleting FCPs (`units`) do not contradict the corrected wording. No new findings.

**Verdict: RESOLVED.**

Read-only check: no files were modified, and no project code, tests, or SQL were run. I used read-only file reads and searches.
## 10. Your answers recorded, and Codex's checks (16 December 2026)

You answered "Accept all proposals" to the decisions of §4 (rows 2 to 9). Claude recorded them:
- `DECISION_LOG.md` §2.20: **D-097** assigned to option (b); Claude's reading of "the password parts" (the final password method only) confirmed.
- `DECISION_LOG.md` §2.21: W6-1 to W6-6 and P-C1, CONFIRMED, as proposed. **Its Decision ID is pending** (proposed D-098), because no ID was proposed for it.
- Revision 13: the answers marked as decided where the text asked for them (§27 lists the places).

**Codex's first check:** every answer MATCHES what was proposed; the ID handling is consistent with the Decision Log's rules; nothing approves the design or the ADR, makes another decision, or adds a PF, supplier, job or offline permission. It found three stale passages, R13-19 (Medium), R13-20 (Medium) and R13-21 (Low). They still called the answers open, or said "not yet reviewed by Codex". Claude corrected them as part of recording your answers; wording only, no design change.

**Codex's recheck: RESOLVED, no finding of any severity.** Revision 13 as rechecked: SHA-256 `9c84ce8bbc4e45dd73276dc3b98b584e852a9b0f4b0ba450ac99256665735e1d`. After the §27 status line recording the recheck: `f63cc40c372e1a34616927939a9e342a84055f19a2e915515bace2d8cc35c8c1`.

Still open after these answers: `OI-029` and `OI-103` (W6-1 and W6-2 wait for them), the D-078 failure-record mechanism (W6-5), the D-084 audit-reader matrix, the ADR's identifier and location (M-3), and approving the FCP design (A-2). W6-3 means Feature 01 must stop showing other FCPs' creation time when it moves to PostgreSQL; no code is changed now.

### Codex's first check (verbatim)

#### Recorded answers

| Answer | Result | Check |
|---|---|---|
| W6-1 | **MATCHES** | Defers PF recognition, deputy naming and time limit to `OI-029` and the accounts and roles feature; no assignment can be approved meanwhile. |
| W6-2 | **MATCHES** | Defers role values to the role matrix in `OI-103`; those values remain open. |
| W6-3 | **MATCHES** | Selects option (b): `ppg_app` may read `id`, `organization_id`, `name` and `code`, but not creation time. |
| W6-4 | **MATCHES** | The Organization administrator may remove assignments without a second approval. “Pending or approved” clarifies the assignment states covered by the proposal. |
| W6-5 | **MATCHES** | Removal stands if its audit write fails, with the failure recorded through D-078. The mechanism remains a prerequisite before building this behavior. |
| W6-6 | **MATCHES** | Confirms the FCP boundary and T29–T36 passing are required before the Feature 01 merge. |
| P-C1 | **MATCHES** | Accepts that a duplicate-code response may reveal use somewhere in PPG, but not where. |
| D-097 and “the password parts” | **MATCHES** | Accepts assigning D-097 to option (b) and confirms that only the final password method waits for the specialist review. |

D-097’s assignment is consistent with the Decision Log’s ID rules: the proposal explicitly asked to assign it, and the answer accepted all proposals. Keeping the W6/P-C1 entry pending under proposed D-098 is also consistent: no ID assignment was proposed for that entry, and the log says assignment needs Product Owner approval. The Appendix A row for D-097 is present; no assigned D-098 row is expected yet.

#### Findings

| Finding | Severity | Location | Recommended correction |
|---|---|---|---|
| **R13-19** | Medium | ADR §4.6.9 introductory paragraph; §16 sequence note | These passages still say W6-1 to W6-6 and P-C1 are outstanding decisions or approval conditions, although the answers are recorded. State that the answers are recorded, W6-1 and W6-2 defer their underlying questions to `OI-029` and `OI-103`, and the D-078 mechanism remains open. |
| **R13-20** | Medium | ADR §16, review-timing paragraph | It still says D-097’s ID is pending Product Owner approval and Claude’s reading of “the password parts” awaits confirmation. Update it to show D-097 is assigned and that the confirmed reading is the final password method only. |
| **R13-21** | Low | ADR header, revision 13 note | It says the draft is “not yet reviewed by Codex,” then later in the same note says Codex reviewed it and found it NOT READY. Correct the stale review-status wording. |

No changed passage approves A-2 or the ADR, adds another decision, or grants PF, supplier, job or offline permission. The `units` grant, T2/T33, §4.6.7, §17’s merge-question list, and the status statement reflect the answers. The “Still OPEN” wording in the dated round-4 history in §27 is historical; the stale passages above are outside that exception. I found no broken tables or wrong cross-references introduced by these edits.

**Verdict: NOT RESOLVED.** Findings remain.

The check was read-only. I ran nothing: no project code or tests.
### Codex's recheck (verbatim)

| Finding | Status | Basis |
|---|---|---|
| R13-19 (Medium) | **RESOLVED** | §4.6.9 now says W6-1 to W6-6 and P-C1 were answered, and identifies the remaining open dependencies. |
| R13-20 (Medium) | **RESOLVED** | The dated §16 note retains the earlier “what remains open” wording, but now explicitly records the later answers and lists only the remaining dependencies. The review-timing text also records D-097 and confirms what “the password parts” means. |
| R13-21 (Low) | **RESOLVED** | The revision header no longer says the current ADR has not been reviewed by Codex. |

**Design and decision meaning:** The diff is limited to those corrections and the §27 note recording them. It does not change the design or a decision’s meaning, or add anything beyond that scope. The D-097 clarification matches the decision recorded in §2.20.

**Unanswered-language search:** Outside dated history and §27 entries, I found no passage that treats W6-1 to W6-6, P-C1, D-097, or “the password parts” as unanswered. The remaining open items named in the current text are OI-029, OI-103, and the D-078 mechanism.

**Verdict: RESOLVED** — no finding of any severity.

The check was read-only. No code, tests, or scripts were run; I used read-only file inspection and search commands.
## 11. Your approval (16 December 2026)

Asked: "Do you approve revision 13's FCP design (A-2), with D-098 as the Decision ID for your answers?" Answer: "Approve with D-098". Recorded in `DECISION_LOG.md` §2.21 (D-098 assigned; approval A-2, no Decision ID) and in revision 13 (status lines only; §27). This review record is evidence, not a decision. The design stays VALIDATION REQUIRED until T29–T36 pass.
