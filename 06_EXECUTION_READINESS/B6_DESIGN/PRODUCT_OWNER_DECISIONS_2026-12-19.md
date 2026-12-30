# Product Owner decisions of 19 December 2026, in the Product Owner's words

| | |
|---|---|
| **What this is** | The twenty decisions given on 19 Dec 2026 about sign-in, logout, the drift stop and the tests (PO-R4-… and PO-R5-…) |
| **Status** | **Given by the Product Owner, not yet recorded in `DECISION_LOG.md`.** On 24 Dec 2026 the Product Owner said: "Do not update DECISION_LOG.md or other authoritative records yet." That hold is still in force |
| **How to use it** | Follow these words when working on B6 and B7. They change no status: B6 stays BLOCKED, D-056 and `OI-017` stay OPEN. None of them authorizes a migration, real users or a pilot |
| **Source** | Copied by a program on 30 Dec 2026 from Annex A of `PPG_OI-017_B6_BLOCKERS_ENGINEERING_REPORT_2026-12-25.md`, lines 572 to 725. The complete messages are outside this repository, in `C:\PPG_D056_REVIEW\PRODUCT_OWNER_WORDS.md` |
| **Numbers** | D-105 to D-124 are **proposed** Decision IDs. They aren't assigned. The next unused ID is still D-105 |
| **Not answered** | PO-R4-13, PO-R4-16 and PO-R4-20 to PO-R4-26 |

"SD…" and "EV…" are parts of the sign-in design in this folder. "Request …" is in section 11 of the engineering report.

---
**Proposed D-105 (PO-R4-01)**, 19 December 2026. Bears on: D-054.

> **PO-R4-01.** To the question "do you choose A, B or C?" you answered: "Development only". That is option B of the pack, whose text is: "For development, D-054 is met by a real separate attempt and a truthful message, also if the attempt fails. Before any pilot, a record outside PPG's computer is required." I repeated it that way, and you confirmed the seven decisions as stated.

Limit or link: Development only. An outside record is needed before any pilot.

**Proposed D-106 (PO-R4-02)**, 19 December 2026. Bears on: D-054.

> A — Not covered; it gets its own rule.
>
> D-054 does not require PPG to end a session when the database has not responded and the session cannot be identified. PPG must truthfully report that logout was not confirmed and make a separate unidentified failure-recording attempt.

Limit or link: Covers this case only.

**Proposed D-107 (PO-R4-03)**, 19 December 2026. Bears on: D-054, D-055.

> A — Count them.
>
> Failures without a known person may be counted rather than written individually. PPG must write the first failure immediately, then write a summary containing the number of subsequent failures after 10 minutes and at orderly shutdown.
>
> Counting subsequent failures in this way satisfies the separate unidentified failure-recording attempt required by PO-R4-02.
>
> I accept that the exact time of each subsequent failure is not retained and that an unrecorded count may be lost if PPG crashes before writing the summary.

Limit or link: You accepted two named losses: the exact time of later failures, and an unwritten count after a crash.

**Proposed D-108 (PO-R4-04)**, 19 December 2026. Bears on: D-054, D-056, D-080.

> A, with all sessions ended after every D-056 drift stop.
>
> While the drift check has stopped PPG, D-056 takes precedence over D-054. No logout operation may run against the database during the stop. PPG must truthfully tell the user that logout was not performed and count the attempt as decided in PO-R4-03.
>
> After a D-056 stop has been investigated, recovery has been approved, and PPG is authorized to resume service, all sessions that existed before that stop must be invalidated. Users must sign in again.

Limit or link: The end of sessions was widened to every recovery by PO-R5-01 and limited to types A to E by PO-R5-03.

**Proposed D-109 (PO-R4-05)**, 19 December 2026. Bears on: D-053, finding F-02.

> A — Accept F-02 for development only, with limits.
>
> I accept F-02 for synthetic local development only, with the scope, forbidden uses, five safeguards, end date and invalidating conditions defined in SD2.8 of Revision 4.
>
> This acceptance ends when B9 is finished or on 31 March 2027, whichever comes first. If any required safeguard is absent, fails, or is bypassed, this acceptance is invalid.
>
> No real personal data or real users may be used under this acceptance. OI-021 and every gate for real users remain OPEN.

Later the same day you added: "The acceptance has no effect until the safeguards are implemented and tested."

Limit or link: No effect yet: the five safeguards don't exist. End date made exact on 19 Dec 2026: 31 March 2027, 00:00 UTC. Whether D-104 makes it invalid is open (Request 6c).

**Proposed D-110 (PO-R4-06)**, 19 December 2026. Bears on: D-098 (5).

> A — The removal isn't saved.
>
> If neither the audit event nor the separate failure record can be saved, the FCP assignment removal must not take effect.
>
> PPG must truthfully tell the administrator that the removal failed, that the person still has access, and that the administrator may safely try again.
>
> D-098(5) remains unchanged for the separate case where the audit event fails but the failure record is successfully saved.

Limit or link: D-098 (5) itself is unchanged.

**Proposed D-111 (PO-R4-07)**, 19 December 2026. Bears on: ADR-001 §8.5.4.

> A. Migration `0006` stays as one migration and includes the FCP assignment removal behavior decided in PO-R4-06.
>
> The migration must preserve the agreed atomicity and audit requirements. Its complete SQL, rollback behavior, privileges, and tests require a separate review. I must approve its exact SHA-256 before it is applied.

Limit or link: `0006` doesn't exist. Its SHA-256 needs your separate approval.

**Proposed D-112 (PO-R4-08)**, 19 December 2026. Bears on: D-053, ADR-001 §3.1.

> PO-R4-08: A. I approve the separate database account `ppg_login`, with exactly the rights defined in SD2.4.

Limit or link: Reading 4 (19 Dec 2026): it may connect to approved test databases, with no other right.

**Proposed D-113 (PO-R4-09)**, 19 December 2026. Bears on: D-103.

> PO-R4-09: A. The D-103 timeout values also apply to `ppg_login`.

Limit or link: Defaults for development, not limits.

**Proposed D-114 (PO-R4-10)**, 19 December 2026. Bears on: D-056.

> PO-R4-10: A, for synthetic local development only. PPG must stop on any new `ddl_log` number, including entries generated by PPG's own accounts. Ask me again before any pilot. The accepted denial-of-service risk must remain documented and tested.

Limit or link: Synthetic local development only. Asked again before a pilot.

**Proposed D-115 (PO-R4-11)**, 19 December 2026. Bears on: D-080.

> PO-R4-11: A, for Feature 01 development. I approve the SD6 allow-list under D-080. The session-ending operation must have correlated evidence in the PPG service record, recovery approval record and server log. The design must not claim that the database audit trail contains an event when it does not. The `sessions_exist` check must be included and tested.

Limit or link: Feature 01 development only. Widened to types B to E by PO-R5-03.

**Proposed D-116 (PO-R4-12)**, 19 December 2026. Bears on: D-091.

> PO-R4-12: B. Under D-091, each test file may count as a separate test run and must use its own fresh test database. Document the test-run definition and ensure the test runner enforces isolation. Do not weaken test assertions merely to make tests pass.

Limit or link: Its words "each test file may count as a separate test run" were replaced by PO-R5-02. The rest stands.

**Proposed D-117 (PO-R4-14)**, 19 December 2026. Bears on: Build plan B6, B7.

> PO-R4-14: A2. Keep the approved build order: existing tests move to PostgreSQL in B7. However, B6 cannot be accepted as complete until B7 has migrated and successfully run the required existing tests. No known test gap may be treated as an accepted pass.

Limit or link: Reading 3 (19 Dec 2026): all 377 cases that have a PostgreSQL equivalent; the four `seed-dev` cases are required. Reading 7: a known limit is never a PASS.

**Proposed D-118 (PO-R4-15)**, 19 December 2026. Bears on: D-056.

> PO-R4-15: A. During development, only I approve resuming PPG after a stop. The recovery process must retain evidence of that approval.

Limit or link: Development only.

**Proposed D-119 (PO-R4-17)**, 19 December 2026. Bears on: D-056.

> PO-R4-17: A. After every PPG end that was not orderly, PPG must wait for an explicit recovery approval before serving.

Limit or link: none.

**Proposed D-120 (PO-R4-18)**, 19 December 2026. Bears on: D-056.

> PO-R4-18: A. After every new Windows start that the selected mechanism reliably reports, PPG must wait for an explicit recovery approval before serving. The Windows-start detection mechanism must be tested. Do not claim reliable detection until that evidence exists.

Limit or link: Not yet met: no detection mechanism is chosen or tested (BL-20).

**Proposed D-121 (PO-R5-01)**, 19 December 2026. Bears on: D-056, D-080.

> PO-R5-01: A. All sessions must be invalidated after every recovery, including recovery following a crash, a reported Windows restart, or a missing or damaged service record. PPG must remain stopped if session invalidation cannot be confirmed.

Limit or link: Limited to types A to E by PO-R5-03.

**Proposed D-122 (PO-R4-19)**, 19 December 2026. Bears on: D-056.

> PO-R4-19: A, with a strict temporary development-only exception. I accept the limitations documented in SD7.5 for synthetic local development only, until B9 is finished or 31 March 2027, whichever comes first. This is an explicit temporary exception to the full D-056 protection for the single-PC development environment. It does not mean D-056 has been fully satisfied. It does not permit real personal data, real users, production use or a pilot. The exception must expire automatically at the stated deadline or when B9 is completed, whichever comes first. Ask me again before any extension or pilot.

Limit or link: Covers only the limits that SD7.5 names. The changed-and-put-back risk is not covered (your words of 19 Dec 2026). Ends 31 March 2027, 00:00 UTC, or with B9.

**Proposed D-123 (PO-R5-02)**, 19 December 2026. Bears on: D-091, replaces part of PO-R4-12.

> PO-R5-02: A. Confirmed.
> Under D-091, a test run is one isolated test group with its own fresh database, used once. A test file may contain multiple groups. Every place that currently receives a clean database must receive one on PostgreSQL.
> The runner must verify each group's declared starting state and prevent database reuse or unintended sharing. Do not weaken test expectations or change the tests merely to reduce the number of databases.
> The reported count of 109 databases must be supported by a complete, traceable mapping of all test files and groups. The runtime and resource cost remain unmeasured and must not be represented as established.

Limit or link: none.

**Proposed D-124 (PO-R5-03)**, 19 December 2026. Bears on: D-080, D-056.

> PO-R5-03: A. Confirmed, for Feature 01 development only.
> The SD6 operation that ends all sessions is also permitted for recovery types B, C, D and E, subject to the stated approval checks and three correlated evidence records.
> For recovery types without a recorded drift-stop event, the approval record must identify the actual recovery incident, its unique reference and the reason session invalidation is required. Do not invent or imply that a drift-stop record exists when it does not.
> The operation is permitted only for the defined recovery types A–E. It is not permitted for ordinary restarts, planned change windows, normal database outages or individual logout operations.
> If the recovery incident cannot be established, approval cannot be verified, or session invalidation cannot be confirmed, PPG must remain stopped.

Limit or link: Feature 01 development only.
