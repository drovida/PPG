\# PPG — OI-017 Product Owner Decision Package

> **Status note (10 Dec 2026, Product Owner instruction).** This is an unapproved draft document. Apart from the eight agreed principles noted below, nothing in it is an approved decision.
>
> - The "APPROVED DIRECTION" list (§2 of the draft ADR) was approved by the Product Owner on 2 Dec 2026 as a direction for further documentation and review only, not for installation or implementation (corrected 12 Dec 2026: this note wrongly said that no traceable approval existed). Item 4 was later replaced by D-053. Since 12 Dec 2026, PostgreSQL with one shared schema, and row-level security enabled and forced on every tenant-owned table, is the preferred design basis for continued technical design (D-060, `DECISION_LOG.md` §2.9). This is not final architecture adoption. It does not approve the draft ADR, installation, a version or driver, implementation, code changes, merge or deployment.
> - The eight items labelled "PO AGREED" (D1, D2, D3, D4, D12, D15, D16, D17): only the principle the Product Owner agreed on 6 Dec 2026 is CONFIRMED (`DECISION_LOG.md` §2.6). Their unresolved implementation and technical details stay OPEN. None of them is final approval of a complete design, and none approves PostgreSQL or this draft. Since 11 Dec 2026 they are recorded as D-052 to D-059.
> - Where this package says a "PO AGREED" decision "remains agreed as recorded" (§1) or marks items "Agreed" or "Agreed principle" (§30), only the principle recorded in `DECISION_LOG.md` §2.6 is confirmed; the remaining parts stay OPEN.
> - §30 labels D1 and D2 "Pending" but D3, D4, D15 and D16 "Agreed principle". All six have the same status: the principle is CONFIRMED and named details stay OPEN.
> - `OI-017` stays OPEN. The text below is unchanged.
> - **Order of work (added 12 Dec 2026):** the sequence in §24 is replaced by `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md` §4. §24 puts ADR approval (its Gate 4) before installation and tests (its Gate 5), but D8 and D18 need test results first. The Product Owner approved a small local trial in principle on 12 Dec 2026 (`DECISION_LOG.md` §2.9). §24's gate numbers are not the Blueprint's gate numbers.
> - **Review (added 12 Dec 2026):** §24 Gate 3 says a Codex review is no substitute for independent review. The Product Owner has since set two stages: Codex for the development design, and an outside specialist before the pilot.
> - **§25 (added 12 Dec 2026):** the two Desktop folders it lists were archived and removed on 10 Dec 2026 with Product Owner approval.

\*\*Document ID:\*\* PPG-OI-017-PO-DECISIONS  

\*\*Version:\*\* 1.0 — Draft for Product Owner Review  

\*\*Date:\*\* 6 December 2026  

\*\*Related document:\*\* `PPG\_OI-017\_ADR\_rev10\_DRAFT.md`  

\*\*Status:\*\* AWAITING PRODUCT OWNER DECISIONS  

\*\*Authority:\*\* Product Owner decision-support document. It does not approve the ADR or authorize implementation.



\---



\## 1. Purpose



This document consolidates all Product Owner decisions D1–D18 associated with OI-017 into one review and decision record.



Its purpose is to:



1\. Avoid making the same decisions repeatedly across multiple documents.

2\. Separate decisions already agreed from decisions still open.

3\. Present clear recommendations and their reasons.

4\. Identify technical questions that must be answered through engineering or independent security review, not guessed by the Product Owner.

5\. Establish the conditions for formal ADR approval and subsequent execution.

6\. Identify obsolete PPG project materials that may be archived or removed after a controlled repository audit.



\### Authority and limitations



This document is not:



\- Formal approval of OI-017 or Rev10.

\- Authorization to install PostgreSQL.

\- Authorization to run migrations or database tests.

\- Authorization to change the database architecture.

\- Authorization to merge Feature 01.

\- Authorization to deploy the pilot or production system.



A decision marked \*\*PO AGREED\*\* in Rev10 remains agreed as recorded. This document must not silently replace, reverse, or expand it.



Recommendations below are proposals for the Product Owner. They become decisions only after explicit approval.



\---



\## 2. Decision status definitions



| Status | Meaning |

|---|---|

| PO AGREED | The Product Owner has already agreed to the recorded decision or principle. |

| RECOMMENDED | The proposed direction is recommended but not approved. |

| PO DECISION REQUIRED | The Product Owner must explicitly choose or approve. |

| TECHNICAL VALIDATION REQUIRED | Engineering must produce evidence before a decision can be finalized. |

| INDEPENDENT REVIEW REQUIRED | An independent security reviewer must assess the design. |

| OPEN | No final decision has been made. |



\*\*Important:\*\* Approval of an individual decision does not automatically approve the entire ADR.



\---



\# PART A — PRODUCT OWNER DECISIONS D1–D18



\## 3. D1 — Organization-name uniqueness



\*\*Current Rev10 status:\*\* PO AGREED (principle); name reuse after disabling or soft deletion remains OPEN.



\*\*Previously agreed:\*\*

\- Organization display names are globally unique across PPG.

\- Comparison is case-insensitive.

\- Leading and trailing spaces are trimmed.

\- Repeated internal spaces are collapsed.

\- Immutable `organization\_id` UUID is the actual identity.



\*\*Recommendation:\*\* Do not allow a disabled or soft-deleted organization's name to be reused by another organization.



\*\*Reason:\*\*

\- Prevents confusion in audit history.

\- Avoids ambiguity in historical procurement records.

\- Prevents a new organization from appearing to be the former organization.

\- Keeps historical references understandable.



\*\*PO decision required:\*\* Approve permanent reservation of organization names after disablement or soft deletion, subject to a separately controlled correction process for genuine administrative mistakes.



\*\*Proposed decision:\*\* \[AWAITING PO APPROVAL]



\---



\## 4. D2 — Password hashing and verification



\*\*Current Rev10 status:\*\* PO AGREED (principle); algorithm and settings OPEN.



\*\*Previously agreed:\*\*

\- Password hashing and verification take place in the application layer.

\- PostgreSQL must not verify passwords using `crypt`, bcrypt or SHA-crypt.

\- Argon2id is a candidate, not an approved selection.

\- Password configuration and operational controls require independent security review.



\*\*Recommendation:\*\*

\- Retain application-layer hashing.

\- Ask the independent security reviewer to assess Argon2id as the preferred candidate.

\- Require explicit configuration of algorithm parameters; never silently rely on library defaults.

\- Define maximum password length in UTF-8 bytes.

\- Reject over-limit input before hashing; never silently truncate.

\- Define rehashing and parameter-upgrade behavior.

\- Benchmark memory, CPU and concurrency on the development machine and again on the intended pilot host.



\*\*Reason:\*\*

Password security depends not only on the algorithm but also on its parameters, implementation, operational environment and resistance to login flooding.



\*\*PO decision required:\*\* Approve Argon2id as the preferred candidate for independent review, not as the final algorithm selection.



\*\*Independent review required:\*\* Final algorithm, parameters, input policy, rehash strategy and login redesign.



\*\*Proposed decision:\*\* \[AWAITING PO APPROVAL]



\---



\## 5. D3 — Logout when normal audit writing fails



\*\*Current Rev10 status:\*\* PO AGREED (option b); failure-logging mechanism OPEN.



\*\*Previously agreed option (b):\*\*

\- Revoke the session even if the normal audit write fails.

\- Separately attempt to record the audit failure.

\- Monitor and investigate the failure.

\- Tell the user the session ended but the normal audit record could not be saved.

\- Never claim that the normal audit record was written when it was not.



\*\*Recommendation:\*\* Retain option (b).



The separate failure-recording mechanism must have:

\- Defined access controls.

\- Reliable recording behavior.

\- Integrity protections.

\- Retention rules.

\- Monitoring and investigation procedures.

\- A clear response when the separate failure record also cannot be saved.



\*\*PO decision required:\*\* No new decision on option (b) is required. The remaining mechanism must be technically designed and independently reviewed where appropriate.



\*\*Technical closure required:\*\* Complete the failure-logging mechanism before the dependent acceptance tests can pass.



\*\*Status:\*\* PRINCIPLE AGREED; IMPLEMENTATION DESIGN OPEN.



\---



\## 6. D4 — Authorization-denial records



\*\*Current Rev10 status:\*\* PO AGREED (principle); retention, monitoring and flood controls OPEN.



\*\*Previously agreed principle:\*\*

Record relevant authorization denials with:

\- Actor.

\- Action.

\- Resource reference.

\- Timestamp.

\- Standardized reason where available.



Never record:

\- Raw caller text.

\- Passwords.

\- Tokens.

\- Secrets.

\- Unnecessary sensitive data.



Protect denial records through access control.



\*\*Recommendation:\*\* Retain the agreed principle.



The exact cell-level database design in §8.1 remains a proposal until validated.



\*\*PO decision required:\*\* No new decision on the principle. Detailed retention, monitoring and flood controls remain to be resolved through D5 and technical design.



\*\*Status:\*\* PRINCIPLE AGREED; IMPLEMENTATION DETAILS OPEN.



\---



\## 7. D5 — Denial-flood limits



\*\*Current Rev10 status:\*\* OPEN.



\*\*Recommendation:\*\*

Do not choose arbitrary numerical limits before observing expected system traffic and testing the denial-handling mechanism.



Engineering should propose:

\- Per-user limits.

\- Per-session limits where appropriate.

\- Per-IP or network-level controls where appropriate.

\- Aggregation and alert thresholds.

\- Behavior during unusually high denial rates.

\- Protection against attackers deliberately generating denials to exhaust storage or CPU.



The design must avoid allowing denial logging itself to become an easy denial-of-service mechanism.



\*\*PO decision required:\*\* Approve the principle that numerical limits must be evidence-based and must protect both availability and audit integrity.



\*\*Technical validation required:\*\* Load tests and abuse-case tests.



\*\*Proposed decision:\*\* \[AWAITING PO APPROVAL]



\---



\## 8. D6 — Allow-list and session revocation



\*\*Current Rev10 status:\*\* OPEN.



\*\*Recommendation:\*\*

Adopt a strict allow-list for privileged operations. Session revocation should be included only where there is a documented business and security need.



For every allowed operation, define:

\- Who may perform it.

\- Which resource or user it may affect.

\- Required authorization checks.

\- Required audit record.

\- Whether the action can be reversed.

\- Whether additional approval is required.



Do not grant broad session-management authority to ordinary users or application roles merely for convenience.



\*\*PO decision required:\*\* Approve the least-privilege principle and require a complete operation-to-role matrix before implementation.



\*\*Technical validation required:\*\* Confirm that the database and application enforce the allow-list and that unauthorized calls fail.



\*\*Proposed decision:\*\* \[AWAITING PO APPROVAL]



\---



\## 9. D7 — `unit.created` trigger



\*\*Current Rev10 status:\*\* OPEN.



\*\*Recommendation:\*\* Do not adopt the trigger yet.



First determine:

\- Whether the event is reliably captured by the database.

\- Whether the trigger can produce duplicate events.

\- Whether transaction rollback also removes the event.

\- Whether the actor and tenant context are trustworthy.

\- Whether the event can be recorded without bypassing tenant protections.

\- Whether application-level recording is more appropriate.



A database trigger should not be adopted simply because it appears to be a convenient way to generate an audit event.



\*\*PO decision required:\*\* Defer adoption until engineering compares trigger-based and application-based approaches and presents a recommendation.



\*\*Proposed decision:\*\* \[AWAITING PO APPROVAL]



\---



\## 10. D8 — Function-owner roles



\*\*Current Rev10 status:\*\* OPEN.



The existing design has three function-owner roles. Design L proposes a fourth role, `ppg\_ddl\_logger`.



\*\*Recommendation:\*\*

Prefer design L if T25(6) demonstrates that:

\- It works correctly.

\- It needs only the minimum documented grants.

\- It cannot access unrelated tenant or identity data.

\- Its blast radius is materially smaller than design S.

\- All required event-trigger tests pass.



The fourth role should be accepted only if it creates a real security boundary, not merely additional complexity.



\*\*PO decision required:\*\* Approve design L as the preferred candidate for technical validation, without yet approving the final ownership design.



\*\*Technical validation required:\*\* T25(6), including grant-removal tests, blast-radius tests and real identity tests.



\*\*Proposed decision:\*\* \[AWAITING PO APPROVAL]



\---



\## 11. D9 — Privileged control-plane identities



\*\*Current Rev10 status:\*\* OPEN.



Options recorded in Rev10:



| Option | Description |

|---|---|

| M1 | Retain `ppg\_migrator`, restrict login between migration windows. |

| M2 | Retain `ppg\_migrator`, and remove its privileged memberships between migration windows. |

| M3 | Split migration authority across narrower credentials. |

| M4 | Use a superuser with `SET ROLE` instead of a migrator. |



\*\*Recommendation:\*\* M2 is the preferred initial candidate, subject to testing and security review.



Reasons:

\- It reduces the authority available to the migrator between approved migration windows.

\- It preserves a controlled migration identity.

\- It avoids making routine application operations dependent on a superuser credential.

\- It is less complex than immediately introducing several separate migration credentials.



However, M2 does not eliminate privileged risk. The migration process must include:

1\. Explicit authorization to open the migration window.

2\. Controlled membership changes.

3\. Independent logging.

4\. A defined migration procedure.

5\. A drift check that refuses service while the privileged memberships are present.

6\. Closure of the window.

7\. Revocation of memberships.

8\. Termination of remaining privileged sessions.

9\. Verification that the between-windows state has been restored.



\*\*PO decision required:\*\* Select M1, M2, M3 or M4 after reviewing the authority each option retains.



\*\*Independent review required:\*\* The selected option and its residual risks.



\*\*Proposed decision:\*\* M2 — \[AWAITING PO APPROVAL]



\---



\## 12. D10 — Backup tooling and session data



\*\*Current Rev10 status:\*\* OPEN.



Options:



| Option | Backup role access |

|---|---|

| (a) | Can read sessions; dump excludes session rows. |

| (b) | Can read sessions; dump excludes the sessions table. |

| (c) | Narrower grants prevent backup role from reading sessions. |



\*\*Recommendation:\*\* Option (c).



Reasons:

\- A stolen backup credential should have the least possible access.

\- Excluding session data from a dump does not prevent the backup credential from reading that data directly.

\- Restricting access at the privilege level is stronger than relying only on dump configuration.



\*\*Required validation:\*\*

\- Confirm the exact `pg\_dump` behavior.

\- Confirm whether excluded tables still require `SELECT` for locking.

\- Confirm that new tables without explicit grants cause the backup or drift check to fail rather than being silently omitted.

\- Confirm restore behavior and session invalidation.



\*\*PO decision required:\*\* Approve option (c) as the preferred design, conditional on successful backup and restore testing.



\*\*Proposed decision:\*\* Option (c) — \[AWAITING PO APPROVAL]



\---



\## 13. D11 — PostgreSQL version and installation approach



\*\*Current Rev10 status:\*\* OPEN.



The former dependency on database-side password hashing was removed by D2. The minimum version is therefore no longer determined by that decision.



\*\*Recommendation:\*\*

\- Use PostgreSQL 16 or later as the initial compatibility baseline, subject to verification.

\- Do not select a final major version until the driver, extensions, operating system, event-trigger behavior, security controls and deployment environment have been checked.

\- Prefer a supported, maintainable installation method.

\- Document whether PostgreSQL runs as a Windows service or through another controlled arrangement.

\- Define the development, test and pilot environments separately.

\- Establish a Git branch strategy that protects the canonical branch and preserves existing work.



\*\*PO decision required:\*\* Approve the compatibility-baseline approach, not an unverified installation or version.



\*\*Technical validation required:\*\* Version compatibility and installation procedure.



\*\*Separate authorization required:\*\* Actual PostgreSQL installation.



\*\*Proposed decision:\*\* \[AWAITING PO APPROVAL]



\---



\## 14. D12 — Drift-check behavior



\*\*Current Rev10 status:\*\* PO AGREED.



\*\*Previously agreed:\*\*

\- Fail closed on a genuine drift mismatch.

\- Stop affected operations.

\- Do not report the system as healthy.

\- Resume only through an approved resolution process.

\- A network outage is not automatically database drift.



\*\*Recommendation:\*\* Retain the agreed decision.



The implementation must distinguish:

\- Actual security/configuration drift.

\- Temporary network failure.

\- An unavailable dependency.

\- An incomplete or interrupted synchronization operation.



\*\*PO decision required:\*\* None on the principle.



\*\*Technical closure required:\*\* Implement and test the drift check, including false-positive and recovery behavior.



\*\*Status:\*\* AGREED; IMPLEMENTATION AND TESTING PENDING.



\---



\## 15. D13 — ADR identifier and location; splitting OI-017



\*\*Current Rev10 status:\*\* OPEN.



\*\*Recommendation:\*\*

Keep OI-017 as the central issue for the current database architecture decision until the complete review establishes a genuine need to split it.



Do not create OI-107 or another new issue automatically.



Keep the authoritative ADR in the approved repository location and use the document register to identify its current version and status.



If a split is eventually necessary:

\- Explain why.

\- Define the exact scope of each issue.

\- Preserve cross-references.

\- Obtain PO approval before creating new issue IDs.



\*\*PO decision required:\*\* Approve retaining OI-017 as one issue for now and deferring any split.



\*\*Proposed decision:\*\* \[AWAITING PO APPROVAL]



\---



\## 16. D14 — Independent security reviewer



\*\*Current Rev10 status:\*\* OPEN.



\*\*Recommendation:\*\*

Use an independent PostgreSQL and application-security specialist who did not design or implement the reviewed controls.



The reviewer should have demonstrated experience in:

\- PostgreSQL roles, RLS and privilege boundaries.

\- PostgreSQL security-definer functions and event triggers.

\- Authentication and password storage.

\- Session lifecycle and revocation.

\- Audit integrity.

\- Backup and restore security.

\- Application/database trust boundaries.



The review must produce a written report with:

\- Scope and limitations.

\- Evidence inspected.

\- Findings ranked by severity.

\- Reproduction steps where possible.

\- Required remediation.

\- Residual risks.

\- Explicit statement of whether the reviewed design is acceptable for the intended stage.



Codex and Claude reviews are useful engineering checks, but do not replace this independent review.



\*\*PO decision required:\*\* Approve the independent-review requirement and identify/authorize the reviewer and review budget before engagement.



\*\*Proposed decision:\*\* \[AWAITING PO APPROVAL]



\---



\## 17. D15 — Who may read `audit\_events`



\*\*Current Rev10 status:\*\* PO AGREED (principle); role-to-permission matrix OPEN.



\*\*Previously agreed principle:\*\*

\- Only authorized roles with legitimate responsibilities may read audit events.

\- Ordinary PFs, suppliers, accountants and other users do not automatically receive broad audit access.

\- Reading audit records is itself auditable.

\- Apply least privilege and role-based authorization.



\*\*Recommendation:\*\* Retain the principle and require a role-to-permission matrix before implementation.



The matrix should specify:

\- Role.

\- Permitted event categories.

\- Scope of records visible.

\- Whether tenant boundaries apply.

\- Whether access is read-only.

\- Whether access itself generates an audit event.

\- Retention and export restrictions.



\*\*PO decision required:\*\* No new decision on the principle. Detailed permissions require a separate review and approval.



\*\*Status:\*\* PRINCIPLE AGREED; MATRIX OPEN.



\---



\## 18. D16 — Password reset and reseed



\*\*Current Rev10 status:\*\* PO AGREED (principle); individual reset process and provisioning details OPEN.



\*\*Previously agreed:\*\*

\- Remove the broad `--reset-passwords` command.

\- Use a controlled reseed for base/reference data.

\- Reseed must never reset or delete existing users' passwords.

\- Individual password resets use a separate controlled and auditable process.



\*\*Recommendation:\*\* Retain the agreed principle.



The separate reset process must define:

\- Who may initiate a reset.

\- How the user proves control of the account.

\- How reset tokens or equivalent mechanisms are protected.

\- Expiry and single-use behavior.

\- Audit events.

\- Session invalidation after reset.

\- Recovery when the normal reset mechanism fails.



\*\*PO decision required:\*\* No new decision on the agreed principle. Approve the detailed reset and provisioning design after review.



\*\*Status:\*\* PRINCIPLE AGREED; DESIGN OPEN.



\---



\## 19. D17 — Truncate guards



\*\*Current Rev10 status:\*\* PO AGREED.



\*\*Previously agreed:\*\*

\- Truncate guards are deterrence and detection controls.

\- They are not an absolute security boundary.

\- Privileged owners or migrators may be able to remove them.

\- Permissions, logging, backups, monitoring and drift detection must remain in place.

\- No claim should be made that guards prevent all privileged truncation.



\*\*Recommendation:\*\* Retain the agreed decision.



\*\*PO decision required:\*\* None on the principle.



\*\*Technical closure required:\*\* Tests must demonstrate the expected guard behavior and document the privileged bypass limitations.



\*\*Status:\*\* AGREED; IMPLEMENTATION AND TESTING PENDING.



\---



\## 20. D18 — PostgreSQL statistics exposure



\*\*Current Rev10 status:\*\* OPEN; decision must wait for T19 evidence.



Options retained in Rev10:



\- (a) Accept and document the `EXPLAIN` oracle, table sizes and activity counters.

\- (c) Set statistics targets to zero on named tenant columns only if T19 proves the oracle exists.



Options (b) and (d) are withdrawn in Rev10 and must not be reintroduced without evidence.



\*\*Recommendation:\*\* Do not decide D18 now.



Run T19 with both required fixtures:

\- F1: transactional rollback fixture.

\- F2: committed fixture.



Capture the required evidence from T19(i), (ii) where a difference is observed, (iii) and (v). T19(iv) is the acceptance step after the decision, not part of the evidence package.



Then:

\- If the oracle is not demonstrated, document the tested result and consider option (a).

\- If the oracle is demonstrated, identify the exact affected columns and evaluate option (c).

\- Measure planning cost and verify that the proposed mitigation does not create unacceptable query-performance problems.



\*\*PO decision required:\*\* Defer the decision until complete T19 evidence is available.



\*\*Status:\*\* OPEN — EVIDENCE FIRST.



\---



\# PART B — DECISIONS THAT ARE ALREADY AGREED



\## 21. Do not reopen these principles without new evidence



The following positions have already been recorded as PO AGREED in Rev10:



| Decision | Agreed position |

|---|---|

| D2 | Password hashing and verification happen in the application, not PostgreSQL. |

| D3 | Logout revokes the session even if normal audit writing fails; separate failure recording is attempted. |

| D4 | Relevant authorization denials are recorded with minimized, protected information. |

| D12 | Genuine drift mismatch causes fail-closed behavior. |

| D15 | Audit-event access follows least privilege and legitimate responsibility. |

| D16 | Reseed never resets existing users' passwords; password reset is a separate controlled process. |

| D17 | Truncate guards are deterrence and detection, not an absolute security boundary. |



D1, D5, D6, D7, D8, D9, D10, D11, D13, D14 and D18 still require the actions described above.



\---



\# PART C — TECHNICAL AND SECURITY CLOSURE



\## 22. Technical questions that must not be decided by guessing



The following questions must be answered by engineering and/or independent review:



1\. How the application retrieves the stored password hash and verifies it without exposing unnecessary identity data.

2\. How a session is issued only after successful password verification.

3\. How the login redesign affects `create\_user`, reseed and password-reset flows.

4\. What a compromised application can access under the proposed login architecture.

5\. Whether the isolation check should be enforced in trusted context functions.

6\. What revocation guarantee is achievable for active statements and cursors.

7\. How long-running transactions are detected and what action is authorized.

8\. Whether `log\_ddl` requires `EXECUTE` or additional privileges.

9\. Whether design L can pass T25(6) with minimum grants.

10\. How logout audit-write failures are securely recorded.

11\. Whether N3 should generate an audit event.

12\. Whether the test-only fault-injection mechanism can be proven unreachable in production builds.

13\. Whether the lifecycle library should be shared between Tier P and Tier C.

14\. How the Windows Tier C deletion safeguards can be demonstrated.

15\. Where test evidence is stored, how long it is retained, and whether local hashes are sufficient.

16\. Whether the backup design can exclude session data without requiring unnecessary privileges.



Each answer must be recorded as a technical finding, with evidence and a reference to the relevant ADR section or test.



\## 23. Required test evidence



The ADR's T1–T28 catalogue must remain the test reference.



No test may be described as passed merely because:

\- Its SQL has been written.

\- Its test script exists.

\- Claude or Codex says it should pass.

\- A source-level inspection appears correct.



A test is passed only when it has been executed in the authorized environment, its expected and actual results are recorded, and the evidence is retained.



Particular attention is required for:

\- T19: statistics exposure and D18.

\- T21: privileged boundaries and ownership behavior.

\- T24: restore and session invalidation.

\- T25: event triggers, `log\_ddl` and ownership design.

\- T26: application password hashing and resource benchmarks.

\- T27: backup role and session data.

\- T28: migrator login restrictions and privilege reduction.



The test harness and evidence-preservation procedure must be approved before building or running the relevant harness.



\---



\# PART D — EXECUTION GATES



\## 24. Required sequence



The work must proceed in the following order.



\### Gate 1 — Product Owner decision closure

\- Review D1–D18 in this package.

\- Record explicit PO decisions.

\- Preserve previously agreed decisions.

\- Leave evidence-dependent decisions open.

\- Update the authoritative Decision Log only after approval.



\### Gate 2 — Technical design closure

\- Resolve the login redesign.

\- Complete the D3 failure-recording mechanism.

\- Complete the D9 privileged identity design.

\- Validate DDL logging and ownership.

\- Complete backup design.

\- Define test harness and evidence-preservation controls.

\- Update ADR and supporting documents consistently.



\### Gate 3 — Independent security review

\- Review the relevant architecture and implementation plan.

\- Record findings and required remediation.

\- Do not treat an internal Claude or Codex review as a substitute.



\### Gate 4 — Formal ADR approval

\- Resolve all approval blockers.

\- Confirm the ADR is internally consistent.

\- Obtain explicit PO approval.

\- Update OI-017 status only according to the approved governance process.



\### Gate 5 — Authorized implementation and testing

\- Obtain separate installation authorization.

\- Install only the approved software and version.

\- Build the approved test harness.

\- Run the authorized tests.

\- Preserve evidence.

\- Resolve all Critical and High findings.



\### Gate 6 — Feature 01 merge decision

\- Resolve the Codex High database-level tenant-isolation finding.

\- Meet the ADR acceptance criteria.

\- Complete the independent review requirements.

\- Obtain a separate merge decision.



\### Gate 7 — Pilot authorization

Pilot deployment requires a separate decision and all controls listed in Rev10 §16, including TLS with certificate verification, backup/restore testing, required open issues, host validation and independent security review.



\### Gate 8 — Production authorization

Production deployment and expansion beyond the pilot require a separate authorization.



\*\*No gate automatically authorizes the next gate.\*\*



\---



\# PART E — PPG REPOSITORY CLEANUP



\## 25. Objective



The PPG repository must contain one clear, authoritative source for each active project concern.



The objective is not to delete history. It is to remove duplication, obsolete working material and misleading artifacts while preserving decisions, auditability and recoverability.



\### Canonical active repository



`C:\\Users\\HP\\Projects\\partnership-procurement-governance`



The canonical repository remains the active source of truth.



The following historical folders must be preserved unless separately reviewed and explicitly authorized for archival or deletion:



\- `C:\\Users\\HP\\Desktop\\PPG`

\- `C:\\Users\\HP\\Desktop\\PPG\_Working`

\- `C:\\Users\\HP\\Projects\\ppg-backups`



Do not assume the backup archives are verified. Do not delete them as part of routine cleanup.



\## 26. Cleanup rules



\### Keep active

Keep the latest authoritative versions of:

\- Project Constitution.

\- Decision Log.

\- Business Rules.

\- Security Governance.

\- System Architecture.

\- Open Issues.

\- Implementation Roadmap.

\- Document Register.

\- Active ADRs and approved decisions.

\- Current engineering instructions and governance files.

\- Relevant implementation, tests and evidence.



\### Archive as superseded

Potentially archive:

\- Older ADR revisions, including Rev9, after confirming Rev10 and its history are preserved.

\- Superseded handoff documents.

\- Duplicate copies of approved documents.

\- Old implementation plans replaced by the current roadmap.

\- Temporary review inputs that have been incorporated into authoritative records.

\- Outdated research drafts that are no longer decision evidence.



Archiving must preserve original content and enough metadata to identify the document's status and replacement.



\### Candidate for removal after verification

Potentially remove:

\- Exact duplicate files.

\- Temporary extraction files that have no remaining use.

\- Disposable generated outputs that can be recreated.

\- Obsolete test artifacts that contain no unique evidence.

\- Empty folders with no governance or historical purpose.

\- Temporary logs that have been reviewed and whose required evidence has been preserved elsewhere.



\*\*Never remove an artifact merely because its filename contains `old`, `draft`, `temp`, `backup` or `superseded`.\*\*



\### Never delete without explicit approval

\- Project Constitution or its history.

\- Decision Log history.

\- Approved business or security rules.

\- Original source material.

\- Unique research evidence.

\- Security review findings.

\- Test evidence.

\- Incident or audit records.

\- Uncommitted code or document changes.

\- Backups whose integrity has not been verified.

\- Any file whose purpose or uniqueness is uncertain.



\## 27. Required repository-cleanup audit



Before changing files, produce one inventory containing:



| Field | Required information |

|---|---|

| File path | Exact repository-relative path |

| Current role | What the file is used for |

| Authority | Authoritative, supporting, historical, draft or temporary |

| Duplicate status | Unique, exact duplicate or overlapping content |

| Current relevance | Active, superseded, obsolete or uncertain |

| Proposed action | Keep, consolidate, archive, remove or investigate |

| Reason | Why the action is appropriate |

| Dependency | References or other files that depend on it |

| Approval | Whether PO approval is required |



The audit must also identify:

\- Conflicting document versions.

\- References to obsolete file paths.

\- Duplicate decision records.

\- Stale instructions that could mislead Claude or Codex.

\- Temporary files that have already served their purpose.

\- Files that should be added to the Document Register.



Only after the inventory is reviewed may authorized cleanup begin.



Preserve all uncommitted changes. Do not use destructive Git commands, reset, clean, force checkout or delete untracked files without explicit approval.



\---



\# PART F — REQUIRED DOCUMENT CONTROL



\## 28. Where this package belongs



Save this document as:



`04\_RESEARCH\_AND\_AUDITS/OI-017\_ADR\_DRAFTS/PPG\_OI-017\_PO\_DECISION\_PACKAGE\_D1-D18\_v1.0.md`



It is a supporting decision document, not the authoritative ADR.



The authoritative status of each decision remains governed by:

\- `DECISION\_LOG.md`

\- `OPEN\_ISSUES.md`

\- The approved ADR, once formally approved

\- Other relevant authoritative governance documents



Do not create a new decision ID or issue ID merely to accommodate this package.



\## 29. Required updates after PO approval



After the Product Owner approves decisions:



1\. Record approved decisions in `DECISION\_LOG.md`.

2\. Update the ADR to reflect only approved decisions.

3\. Update `OPEN\_ISSUES.md` only where the issue status or content genuinely changes.

4\. Update the Document Register.

5\. Reconcile the Implementation Roadmap and other affected documents.

6\. Record unresolved technical questions separately.

7\. Keep a traceable record of what changed and why.

8\. Do not mark OI-017 resolved or approved until the formal closure conditions are met.



Do not update the authoritative records merely because this package has been created.



\---



\# PART G — FINAL PRODUCT OWNER RECORD



\## 30. Approval record



The Product Owner must explicitly approve or reject the proposed decisions. An unmarked recommendation remains unapproved.



| Decision | Current position | PO outcome |

|---|---|---|

| D1 | Do not reuse organization names after disablement/soft deletion | Pending |

| D2 | Argon2id preferred candidate for independent review | Pending |

| D3 | Option (b) already agreed; complete failure-recording mechanism | Agreed principle |

| D4 | Denial-recording principle already agreed | Agreed principle |

| D5 | Evidence-based denial-flood controls | Pending |

| D6 | Strict least-privilege allow-list | Pending |

| D7 | Defer trigger adoption pending technical comparison | Pending |

| D8 | Design L preferred candidate, subject to T25(6) | Pending |

| D9 | M2 preferred candidate | Pending |

| D10 | Option (c) preferred candidate | Pending |

| D11 | PostgreSQL 16+ compatibility baseline; final version after validation | Pending |

| D12 | Fail-closed drift behavior | Agreed |

| D13 | Retain OI-017 for now; do not split automatically | Pending |

| D14 | Independent PostgreSQL/application-security reviewer | Pending |

| D15 | Least-privilege audit access principle | Agreed principle |

| D16 | Controlled reseed and separate password-reset process | Agreed principle |

| D17 | Truncate guards are deterrence/detection only | Agreed |

| D18 | Wait for T19 evidence before deciding | Pending |



\## 31. Final authorization statement



The creation and review of this package does not authorize implementation.



The following remain separate approvals:

\- Formal OI-017 ADR approval.

\- PostgreSQL installation.

\- Test-harness construction and execution.

\- Database migrations.

\- Feature 01 merge.

\- Pilot deployment.

\- Production deployment.



\*\*The Product Owner retains final authority over product decisions, architecture approval, scope changes, merge approval and deployment authorization.\*\*



\---



\*\*End of document — PPG OI-017 PO Decision Package v1.0\*\*

