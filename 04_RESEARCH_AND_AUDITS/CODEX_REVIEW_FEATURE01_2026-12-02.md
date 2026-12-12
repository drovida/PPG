# Codex independent review — Feature 01 (verbatim record)

**Status:** Evidence record. The review text below is copied word for word from the Codex session record. It has not been edited, summarized or re-run. Nothing in this header changes its findings or conclusions.

| Item | Value |
|---|---|
| Reviewer | Codex CLI 0.173.0 (originator `codex-tui`), read-only sandbox |
| Session record | `rollout-2026-12-02T21-08-38-01a23828-a7e8-7c51-8a47-964921d63a4e.jsonl` (local Codex session record under `~/.codex/sessions/2026/12/02/`) |
| Session started (UTC) | 2026-12-02T19:08:38.888Z |
| Final report time (UTC) | 2026-12-02T19:15:40.257Z |
| Range reviewed | `main..feature/01-organization-fcp-management` with HEAD at `2b0cf23`; commits `7ffc8bb`, `ef6834b`, `13d9fc9`, `60e9123`, `bbb02dc`, `2b0cf23` |
| Not covered by this review | Later commits `c5472b2` (L2) and `64bb570` (L3), and any change after them |
| SHA-256 of the review text below (UTF-8) | `198a937679b34ecd88c9ae22ad91c535f9c44e52171ed50cf9c2f5985d18d2a5` |

Links in the review text are the reviewer's original local file links, kept unchanged.

---

## A. Critical and High findings

**High — Tenant and platform-admin isolation are not enforced at the database level.**  
[db.ts](/C:/Users/HP/Projects/partnership-procurement-governance/app/src/db.ts:23), [tenancy.ts](/C:/Users/HP/Projects/partnership-procurement-governance/app/src/tenancy.ts:18), [store.ts](/C:/Users/HP/Projects/partnership-procurement-governance/app/src/store.ts:223)

- **Evidence:** SQLite stores each unit’s `organization_id` and has foreign keys and uniqueness constraints, but it has no database access policy restricting reads or writes by organization. Tenant checks happen in application code: `resolveTenantContext` checks membership and `store.ts` adds organization filters. The schema also permits a platform-admin membership row.
- **Impact:** A code path with direct database access can bypass tenant and platform-admin restrictions. That falls short of Security Governance §5, which requires database and application enforcement and tests at both layers. This is a development-only SQLite build, but it does not meet the stated database-layer security objective.
- **Recommended correction:** Add database-enforced tenant access controls when the database architecture is selected, and test them independently of the application data-access layer. Until then, describe this as application-layer isolation only and treat database-level isolation as an unmet release criterion.

## B. Medium and Low findings

**Medium — The platform-admin organization-list API returns more than organization names.**  
[store.ts](/C:/Users/HP/Projects/partnership-procurement-governance/app/src/store.ts:200)

- **Evidence:** The platform-admin query returns `id`, `name`, and `created_at` (lines 205–206); those become `id`, `name`, `createdAt`, and `myRole` in the response (lines 215–216). The UI uses the name, but the API exposes the identifier and creation timestamp as well.
- **Impact:** The response exceeds the README’s “names only” description and grants platform administrators organization metadata beyond the stated name-list exception.
- **Recommended correction:** Return only the fields required by the approved provisioning flow, or clarify and approve the additional metadata access.

**Low findings:** None.

## C. Missing tests and acceptance criteria

- No test demonstrates **database-enforced** tenant isolation or database-enforced denial for a platform administrator with a membership row. Current isolation tests exercise HTTP and data-access checks.
- No acceptance criteria are recorded here for editing, deactivating, or deleting organizations/FCPs, or for member/role lifecycle management. The README says these are outside this slice; confirm that exclusion in the Feature 01 gate.
- The local quality-gate script explicitly does not type-check, lint, or perform dependency/security scanning. Those checks are absent from this local gate.
- The commits report a passing gate and 74 passing tests. I did not run the suite because this is a read-only review and the request prohibits file creation/deletion; that result is therefore commit-reported, not independently reproduced.

## D. Specific verdict on M1, L1 and L4

- **M1 — Satisfied in the reviewed code.** `actor_role` is computed in `recordAudit` by querying the user’s platform-admin flag and, where applicable, the membership role ([store.ts](/C:/Users/HP/Projects/partnership-procurement-governance/app/src/store.ts:94), lines 118–128). It is not accepted as request input. The migration adds the column while leaving historical events’ role as `NULL`; the migration test covers that behavior ([audit-schema-upgrade.test.ts](/C:/Users/HP/Projects/partnership-procurement-governance/app/test/audit-schema-upgrade.test.ts:17)). UPDATE and DELETE triggers protect audit rows through the application database. This does not provide tamper evidence against someone who can alter the SQLite database or its schema.
- **L1 — Satisfied at the HTTP and data-access layers.** Tenant context resolution excludes users whose database flag marks them as platform administrators, even when a membership row exists ([tenancy.ts](/C:/Users/HP/Projects/partnership-procurement-governance/app/src/tenancy.ts:23)). The regression test promotes a member with an existing membership to platform administrator and checks access is denied ([admin-email-rules.test.ts](/C:/Users/HP/Projects/partnership-procurement-governance/app/test/admin-email-rules.test.ts:151)). Database-level enforcement remains the High finding above.
- **L4 — Corrected and regression-tested.** Platform administrators receive `NULL` for `myRole` in the organization list ([store.ts](/C:/Users/HP/Projects/partnership-procurement-governance/app/src/store.ts:200)); the test verifies that a promoted platform administrator still sees the organization but sees no role ([admin-email-rules.test.ts](/C:/Users/HP/Projects/partnership-procurement-governance/app/test/admin-email-rules.test.ts:169)). The API still returns organization ID and creation time, as noted above.

## E. Does implementation match D-049?

**Yes, at the application and data-model level.** Organizations are the tenant boundary, and FCPs/branches are organization-owned units with an `organization_id`. Multiple units can be created within one organization. The feature does not add separation between FCPs in the same organization, which D-049 explicitly leaves undecided. Database-enforced isolation is not present.

## F. Is Feature 01 technically ready to merge?

**No.** The database-layer isolation gap is a High finding against the review objective and Security Governance §5. The remainder of the reviewed application and tests is generally consistent with the stated Feature 01 scope, but that does not close this gap.

## G. Procedural blockers

The roadmap says software implementation is not authorized by that document and is gated on approvals. D-049 confirms the tenant model; it does not itself approve the Feature 01 implementation gate. I found no Feature 01 gate approval in the reviewed six-commit range or the governance material inspected. **Product Owner approval of the feature gate remains a procedural blocker.**

The working tree already contains modified and untracked governance files. I left them untouched and did not change branches or repository state.
