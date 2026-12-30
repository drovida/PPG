# `OI-017` — FCP separation: design input for ADR revision 11 (DRAFT)

**Date:** 12 December 2026
> **15 Dec 2026: moved into ADR revision 11** (`PPG_OI-017_ADR_rev11_DRAFT.md` §4.6, §4.7 and tests T29–T36), with the Product Owner's approval P-6 (`DECISION_LOG.md` §2.18). This file is now history; read revision 11.

**Status: DRAFT. NOT APPROVED, not reviewed, not implemented, not tested.** `OI-017` stays OPEN. This file authorizes no installation, code change, merge or deployment.

It adds one missing part to `PPG_OI-017_ADR_rev10_DRAFT.md` and does not replace it. Section numbers marked "ADR" refer to that file. When revision 11 is written, this text moves into it and this file becomes history. All PostgreSQL behaviour below is expected, not observed (VALIDATION REQUIRED).

## 1. What is decided and what is proposed

**Decided by the Product Owner on 12 Dec 2026** (`DECISION_LOG.md` §2.11):
1. Each FCP is a protected boundary inside its Organization, and the database enforces it (D-062, principle only).
2. Organization administrators are blocked from FCP procurement data by default (D-063, principle only).
3. In the Compassion/FCP profile, the PF approves every FCP staff assignment before it takes effect (D-064).

**Everything else in this file is PROPOSED.** The Organization is still the tenant (D-049).

## 2. The idea in short

- Today the draft asks one question for each row: *does it belong to the user's Organization?*
- This design adds a second: *does it belong to the FCP the user is working in, and is the user assigned to that FCP?*
- The database checks both. A row that fails either one is invisible and cannot be written.
- Being an Organization administrator never counts as being assigned to an FCP.

## 3. Data model

### 3.1 Assignments to an FCP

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
- Class `identity_restricted` (ADR §4.3): RLS forced, and `ppg_app` has no direct access.

**How an assignment becomes active**
1. The Organization administrator requests it. Nothing is accessible yet.
2. The approver named by the tenant's policy profile approves it. In the Compassion/FCP profile, that is the PF responsible for the FCP.
3. Only then does the assignment count. A change of role or FCP is a new request.

The database enforces three rules for every tenant:
- The approver is not the person who asked.
- Neither the requester nor the approver is the person being assigned.
- The two approval columns are filled together, once, and cannot be edited afterwards.

Both steps are audited. No assignment is approved automatically, even after a delay. How the PF is recognized as responsible for an FCP depends on the Oversight Agreement (`BR-ORG-06`, `OI-029`, PROPOSED), so step 2 cannot be built until that is settled.

### 3.2 Tables owned by an FCP

The registry (ADR §4.3) gets a new class, **`fcp`**, for plans, prices, procurements, bids, openings, evaluations, deliveries and FCP bank details.

| Rule | Reason |
|---|---|
| `organization_id` and `unit_id` are both `NOT NULL` | No row without an owner |
| Foreign key `(organization_id, unit_id)` to `units(organization_id, id)` | The FCP and the Organization always match |
| Links between FCP tables use `(organization_id, unit_id, parent_id)` | A record of one FCP cannot point to a record of another |
| Unique rules include `organization_id` and `unit_id` | A "duplicate" error cannot reveal another FCP's data |
| `organization_id` and `unit_id` cannot be updated | A record cannot be moved to another FCP |
| Index starting with `(organization_id, unit_id)` | Speed |

### 3.3 The `units` table itself

`units` stays a `tenant` table, because it is the list of FCPs. **It may hold only the FCP's name, code and creation data.** Bank details, budgets and contacts go into `fcp` tables. Otherwise every member of the Organization could read them.

## 4. Who is working in which FCP

The request carries a second setting, `ppg.unit_id`, next to `ppg.org_id`. It is only a request: the database decides.

| New function (`ppg_auth`, owner `ppg_security`) | Returns | Rule |
|---|---|---|
| `current_unit()` | FCP ID or `NULL` | `current_org()` is not `NULL`, the requested ID is a valid UUID, and the user has an **approved** assignment to that FCP in that Organization |
| `current_unit_roles()` | The user's roles in that FCP, or `NULL` | Same conditions |
| `my_units()` | The user's FCPs in the current Organization | Same session and Organization checks |

- They follow every rule for definer functions in ADR §7.1, including the proposed `READ COMMITTED` check.
- **None of them reads the `org_admin` role.** An administrator with no assignment gets `NULL`, so sees nothing. That is the default block.
- A platform administrator gets `NULL` too, because `current_org()` is already `NULL` for them.
- One FCP is active per request. A user assigned to several FCPs switches between them.
- Removing an assignment takes effect from the next statement, as for Organization membership (ADR §5.1, R1).

## 5. Row policies

Illustrative only. **Not executed.** `ppg.fcp_record` stands for any `fcp` table.

```sql
ALTER TABLE ppg.fcp_record ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;

-- Boundary 1: the Organization (same as ADR §4.1)
CREATE POLICY tenant_guard ON ppg.fcp_record AS RESTRICTIVE FOR ALL TO ppg_app
  USING      (organization_id = (SELECT ppg_auth.current_org()))
  WITH CHECK (organization_id = (SELECT ppg_auth.current_org()));

-- Boundary 2: the FCP (new)
CREATE POLICY unit_guard ON ppg.fcp_record AS RESTRICTIVE FOR ALL TO ppg_app
  USING      (unit_id = (SELECT ppg_auth.current_unit()))
  WITH CHECK (unit_id = (SELECT ppg_auth.current_unit()));
```

- Both guards are **restrictive**: a row must pass both, and a later policy cannot widen them by mistake.
- The guards alone give no access. Each table also needs a permissive policy for each FCP role, written when its feature is designed.
- When there is no active FCP, `current_unit()` is `NULL`, the comparison is not true, and nothing is returned or written.
- **Gate test T2 (ADR §4.3)** also fails on an `fcp` table without `unit_guard`, without the composite keys, or with a unique rule that leaves out the FCP.

## 6. Gaps the database rule alone does not close

| # | Gap | Proposal |
|---|---|---|
| 1 | **An administrator who manages accounts could assign themselves to an FCP** and walk around the block | Closed by design: the PF approves each assignment before it takes effect (§3.1), and the database refuses self-assignment. **What remains:** the PF must check that the account belongs to a real staff member, because an administrator could request access for an account they control |
| 2 | One person could hold both the administrator role and an FCP role | `SECURITY_GOVERNANCE.md` §3 already asks for separate permissions for administration and procurement decisions. Proposed: refuse the combination by default |
| 3 | Audit records can contain FCP information | Audit events get an optional `unit_id`. An administrator reading the audit trail must not see procurement content (D-057; matrix OPEN) |
| 4 | Files, exports, reports, search, caches and offline copies | The same two checks apply to each. Not designed here |
| 5 | Migrator, backup and superuser identities can still read everything | Unchanged remaining risk (ADR §3.6, D9, D10) |
| 6 | A compromised application can use any session token it has captured | Unchanged remaining risk (ADR §5.2) |

**Four kinds of access do not fit this design and need their own.** ADR revision 10 covers only signed-in members of one Organization, so it does not cover these either. Revision 11 must show that the database design can support each one before final approval. The detailed design can wait for the feature that uses it.
- **PF:** belongs to an oversight organization, not to the FCP (`BR-ORG-06`, PROPOSED). PF access must come through a recorded agreement that names the FCPs, never through an Organization-wide role.
- **Suppliers:** are not members of the Organization (`BR-ORG-07`, PROPOSED). They must never be added to `unit_memberships`.
- **Public visitors:** read published plans and tender notices without signing in. The present policies return nothing without a session. Publication needs a separate, read-only source that holds only approved public fields (`BR-PLAN-02` to `BR-PLAN-04`).
- **Scheduled jobs:** bid freeze, reminders and reports run with no signed-in user, so the present policies return nothing to them. ADR §10 already forbids a job role that bypasses row-level security. Jobs need their own narrow identity.

A PF must see process information for the assigned cluster (`BR-PF-08`, CONFIRMED), so the PF path covers several FCPs. One active FCP per request is not enough for it.

**Offline work (D-061)** also affects two rules in ADR revision 10. PROPOSED:
- The database still chooses every record ID. A device sends its own request number as well, unique for that user and FCP, so a repeated upload creates one record only.
- The server time stays the official time. The time claimed by the device is stored separately and labelled as a claim.

## 7. Errors, denials and tests

**Errors.** "No such FCP", "FCP of another Organization" and "not assigned to this FCP" return the same `404 not_found` body. The list in ADR §4.4 extends to the new keys and to `unit_guard`.

**Denial records (D-055).** A new case, "member of the Organization, not assigned to the FCP", is recorded with the reason `not_unit_member`. A blocked administrator is recorded the same way. No caller text is stored.

**Tests to add.** None has been run. No FCP-owned table exists yet, so the tests use a synthetic one that exists only in the test database.

| Test | Must prove |
|---|---|
| T29 | A user of FCP A cannot read, add, change or delete FCP B's rows in the same Organization, even when the query has no filter |
| T30 | An Organization administrator with no assignment sees zero rows and cannot write |
| T31 | With no FCP, a malformed FCP ID or another Organization's FCP ID, nothing is returned or written |
| T32 | A child record cannot point to a parent in another FCP. The error is the same as for a parent that does not exist |
| T33 | The same unique value can exist in two FCPs |
| T34 | An unapproved assignment gives no access. Nobody can approve their own request or an assignment for themselves. `ppg_app` cannot write assignments directly |
| T35 | After an assignment is removed, the next statement returns nothing |
| T36 | Each guard still works when the other is removed in a test copy, so each is proven separately |

**Effect on the order of work** (`06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md` §4): the local trial needs only T19 and T25(6), so this design does not delay it. T29 to T36 belong to the full validation in step G.

**Effect on Feature 01:** it stores no FCP procurement data, so nothing is exposed today. Whether the FCP boundary must exist before the Feature 01 merge is not decided. Recommendation: build it before the first feature that stores FCP data, and keep the Organization boundary as the merge condition.

## 8. Questions for the Product Owner

| # | Question | Recommendation | Needed before |
|---|---|---|---|
| 1 | Who approves an FCP assignment? **Answered 12 Dec 2026: the PF, in the Compassion/FCP profile.** Still open: who approves when the PF is absent? | A deputy PF named in advance, with a time limit and an audit record. Never the administrator (candidate 21) | Accounts and roles feature |
| 2 | May one person be both Organization administrator and FCP staff? | No by default | Accounts and roles feature |
| 3 | May an exception to the administrator block ever be granted? | None in the first release. If added later: named person, written reason, time limit, approval by someone else, audit record | Pilot |
| 4 | May members see the names of other FCPs in their Organization? | Yes, names and codes only, as Feature 01 does today | Final ADR approval |
| 5 | Which data belongs to the Organization and which to one FCP? | Organization: policy profile, FCP list, user accounts. FCP: everything about plans, money, bids and deliveries. Suppliers: decide with `OI-023` | Final ADR approval |

## 9. Review

Codex must review this design with the rest of revision 11 (`DECISION_LOG.md` §2.9). Claude wrote it, so Claude's own check is not an independent review.
