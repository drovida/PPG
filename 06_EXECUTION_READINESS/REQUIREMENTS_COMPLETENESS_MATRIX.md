# Requirements Completeness Matrix — Partnership Procurement Governance (PPG)

**Date:** 12 December 2026 (D-065 to D-069 added 13 December 2026, D-070 added 14 December 2026; database, testing and hosting rows brought up to date 30 December 2026) | **Status:** Working draft for Product Owner review. It creates no rule and approves nothing.

- **Part A** covers the 27 product domains and their traceability.
- **Part B** covers security and architecture completeness.
- **Part C** lists acceptance criteria drawn from confirmed requirements.
- Rules stay in `BUSINESS_RULES.md`. Gates stay in `EXECUTION_READINESS_GATES.md`. This file only connects them.

## How to read this file

**Specification level**

| Level | Meaning |
|---|---|
| **Good** | Main rules are confirmed. Only details are open |
| **Partial** | Some rules are confirmed, but important parts are open or in conflict |
| **Weak** | Only a general statement or a list exists |
| **Missing** | No usable requirement exists |

**Evidence level:** "Tested" means executed tests exist. "None" means nothing has been built or tested. A written rule is not evidence that the product does it.

**Stage** is the proposed release stage from `IMPLEMENTATION_ROADMAP.md`. It is not approved.

**Important:** the full chain from product need to evidence exists for **Feature 01 only**, and even there PPG itself has no database-level control yet: it is built and tested in PostgreSQL, but PPG isn't connected to it (B6 is BLOCKED).

---

## Part A — The 27 domains

| # | Domain | Level | Requirements today | Main gap or open question | Stage | Evidence |
|---|---|---|---|---|---|---|
| 1 | Vision, users, scope | Good | `PRODUCT_VISION.md`; D-002 to D-004, D-050 | First release scope not approved; success targets not set | All | — |
| 2 | Organization and FCP management | Partial | `BR-ORG-01`; D-049, D-051, D-052, D-062, D-065 to D-070 | FCP separation details (`DECISION_LOG.md` §2.11); editing beyond the FCP name, correcting a wrong FCP code, phasing out an FCP (§2.13); FCP code formats of Uganda and Kenya, correcting a wrong country or format, PF functionality (§2.15); code-by-code comparison of the country catalogue with ISO's own list (§2.16); Organization name reuse | MVP | **Tested** for create and view, country and code format, FCP codes and FCP name correction |
| 3 | Accounts, sign-in, sessions | Weak | `SECURITY_GOVERNANCE.md` §5; D-053, D-054, D-058, D-064 | MFA, lockout, password policy, recovery (`OI-021`); account lifecycle (candidate 20) | MVP | **Tested** for basic sign-in and sessions |
| 4 | Roles, permissions, delegation | Partial | `BR-ROLE-01`, `BR-ROLE-02`; `SECURITY_GOVERNANCE.md` §2 | Full role matrix (candidate 11, `OI-103`); deputies (candidate 21); K5 | MVP | **Tested** for two Organization roles only |
| 5 | Tenant isolation | Partial | `BR-ORG-01`, `BR-ROLE-01`; D-049, D-060, D-062, D-063 | Database level not met by PPG itself (`OI-017`): the approved design (ADR-001), FCP separation included, is built in PostgreSQL but not connected | MVP | **Tested** in application code, and separately in the PostgreSQL database (B1 to B5). **Not met** in PPG |
| 6 | Workflows and thresholds | Partial | `BR-METH-01` to `BR-METH-07` | `OI-001`, K1. Method selection is blocked | MVP | None |
| 7 | Direct purchase, Proforma, Tender | Partial | `BR-METH-03`; `BR-PRO-01` to `BR-PRO-05`; `BR-PUB-01` to `BR-PUB-11` | Whether direct purchase exists; K2, K4; `OI-003`, `OI-007` | Proforma: MVP. Tender: Pilot | None |
| 8 | Supplier registration | Weak | `BR-ORG-07` (PROPOSED); D-011 | `OI-023`; Audit AUD-017; candidate 13. No registration steps, status list or renewal | Pilot | None |
| 9 | Fees and DAO | Partial | `BR-FEE-01` to `BR-FEE-14`; D-006, D-043, D-048 | Amounts, refunds and channels (`OI-005`, `OI-006`); `OI-101`, `OI-102` | Pilot | None |
| 10 | Bid confidentiality, opening, evaluation | Partial | `BR-BID-03` to `BR-BID-06`; `BR-OPN-01` to `BR-OPN-15`; `BR-EVAL-01` to `BR-EVAL-10`; D-045, D-046 | `OI-018`, `OI-104`, `OI-105`; K3, K5, K6, K7 | Pilot | None |
| 11 | Audit trail | Partial | `BR-AUD-01` to `BR-AUD-03`; D-055, D-057, D-059 | Tamper evidence (candidate 10); list of "sensitive actions"; retention (`OI-011`) | MVP | **Tested** for eight event types |
| 12 | Notifications | Weak | `BR-PF-06` (PROPOSED); `SYSTEM_ARCHITECTURE.md` §8 | Events, channels, failed delivery (candidate 25) | Pilot | None |
| 13 | Reports and dashboards | Weak | Final Project Document §12 (archive) | No rule, role scope or acceptance criterion (candidate 25) | Pilot (basic) | None |
| 14 | Offline work and sync | Weak | `PRODUCT_VISION.md` §5.3; D-061 | Workflows, device data, evidence value (candidate 19) | Pilot | None |
| 15 | Data integrity and conflict handling | Partial | `BR-BID-05`; `SYSTEM_ARCHITECTURE.md` §2 and §9; D-056 | Two users editing one record; conflicts at sync | MVP, Pilot | None beyond database constraints |
| 16 | Security architecture, threat model | Weak | `SECURITY_GOVERNANCE.md`; draft ADR §1 | No approved threat model; `OI-018`. See Part B | MVP, Pilot | None |
| 17 | Privacy and data protection | Weak | `SECURITY_GOVERNANCE.md` §6; `BR-CMP-04` | `OI-034`; no data list, legal basis, user rights or breach process | Pilot | None |
| 18 | Database, migrations, backups | Partial | D-060; ADR-001; `BACKUP_PROCEDURE.md` | `OI-017`, `OI-022`; PPG still runs on SQLite; production backup not designed | MVP, Pilot | Migrations `0001` to `0005` tested; development backups restored in Nov and Dec 2026 |
| 19 | Performance and scale | Missing | General lines in `SYSTEM_ARCHITECTURE.md` §9 | No numbers (candidate 23). Context: 11, then 462 FCPs | Pilot, Later | None |
| 20 | Availability and recovery | Weak | `SYSTEM_ARCHITECTURE.md` §9 | RPO, RTO and recovery plan (`OI-022`); failed freeze job (Audit AUD-014) | Pilot | None |
| 21 | Accessibility and usability | Weak | `SYSTEM_ARCHITECTURE.md` §9 | No named standard or test (candidate 23) | MVP, Pilot | None |
| 22 | Languages | Weak | `BR-ORG-09` (PROPOSED) | Languages and official text not chosen (candidate 23) | Pilot | None |
| 23 | Testing and quality gates | Partial | Blueprint §12; `MERGE_CHECKLIST.md` | No type checking, lint, CI or scanning | MVP | Last recorded run of the local gate: 400 of 400 on 27 Dec 2026, with uncommitted files present |
| 24 | Errors, logging, monitoring | Weak | `SECURITY_GOVERNANCE.md` §10; D-054 | No log rules, alerts or owner (candidate 24) | MVP, Pilot | Error handling **tested** in Feature 01; no monitoring |
| 25 | Deployment and environments | Weak | `SYSTEM_ARCHITECTURE.md` §2; Roadmap Phase 7 | Hosting not chosen (`OI-124`); no release or rollback steps | Pilot | None |
| 26 | Maintenance and ownership | Missing | — | Operator, deputy, support hours, upgrades (candidate 24) | Pilot | None |
| 27 | Documentation and change control | Good | Constitution §7 and §9; D-047; registers | A-19 review and sign-off; D-047 ends 30 Dec 2026 | All | This consolidation |

**Count:** Good 2, Partial 11, Weak 12, Missing 2.

### Other lifecycle areas outside the 27

| Area | Level | Requirements today | Main gap |
|---|---|---|---|
| Procurement plan | Good | `BR-PLAN-01` to `BR-PLAN-09` | Public fields and approval of long-term plans (`OI-014`) |
| Minimum bids and cancellation | Partial | `BR-MIN-01` to `BR-MIN-07` | `OI-002` |
| PF oversight and award | Partial | `BR-PF-01` to `BR-PF-12`; D-009, D-010, D-044 | `OI-027`, `OI-029`, `OI-103`; K5 |
| Contract and delivery | Partial | `BR-DEL-01` to `BR-DEL-11`; D-007 | Failed inspection (`OI-012`); joint inspection (`OI-039`) |
| Complaints and disclosure | Partial | `BR-CMP-01` to `BR-CMP-07` | `OI-009`, `OI-010` |

### Traceability chain

| Step | Feature 01 | Every other feature |
|---|---|---|
| Product need | `PRODUCT_VISION.md` §5.1 item 1 | `PRODUCT_VISION.md` §5.1 |
| Business rule | `BR-ORG-01`, `BR-ROLE-01`, `BR-AUD-01` to `BR-AUD-03` | Part A |
| Functional requirement | D-051 scope (a) to (h); D-065 to D-068, D-070 | **Missing.** Written at each feature gate |
| Architecture | D-049; ADR-001 approved; `OI-017` open | Conceptual only |
| Security control | Application code. **Database control built, not connected to PPG** | Not designed |
| Task | D-051, D-065 to D-068, D-070 | Not authorized |
| Acceptance test | Part C | Part C, where a confirmed rule exists |
| Evidence | Test files in `app/test/`; Codex review of 2 Dec 2026 | **None** |

---

## Part B — Security and architecture completeness

| # | Control area | Requirement | Design | Built and tested | What is missing | Tracked in |
|---|---|---|---|---|---|---|
| 1 | Organization isolation, application | Yes | Yes | **Yes** (Feature 01) | Independent review of the last two commits | D-051 |
| 2 | Organization isolation, database | Yes | **Approved** (ADR-001) | In PostgreSQL only (B1 to B5). **Not in PPG** | Connect PPG (B6), run its tests there (B7), independent review | `OI-017`, D-060 |
| 3 | FCP isolation inside one Organization | **Yes**, principles (12 Dec 2026) | **Approved** (ADR-001 §4.6, D-098) | In PostgreSQL only (migrations `0003` to `0005`). **Not in PPG** | As row 2; screens and roles for FCP staff | D-062, D-063, candidate 18 |
| 4 | Isolation in file storage | Yes | No | No | Storage choice and design | `OI-124` |
| 5 | Sign-in and sessions | Partly | Draft | Basic only | MFA, attempt limits, recovery, login redesign | `OI-021`, D-053 |
| 6 | Roles and permissions | Partly | No | Two roles | Full matrix, separation pairs, conflict of interest | Candidate 11, `OI-038`, `OI-103` |
| 7 | Account lifecycle | Partly: PF approves FCP staff (D-064, Compassion/FCP profile) | Draft (FCP assignments only) | No | Absent PF, deactivation, access review | Candidates 20 and 21 |
| 8 | Sealed bids | Yes | No | No | Threat model, encryption, failed freeze, administrator access after freeze (Audit AUD-003) | `OI-018` |
| 9 | Audit trail | Yes | Draft | Basic, append-only | Tamper evidence, read access matrix, retention | Candidate 10, `OI-011`, D-057 |
| 10 | Encryption and keys | General line only | No | No | Key owner, storage, rotation and loss. **No issue covers keys outside sealed bids** | Recorded here; decide under RG-3 |
| 11 | Files and uploads | Yes | No | No | Malware scan, size limits, large files | `OI-019`, `OI-102` |
| 12 | Privacy | General line only | No | No | Data list, legal basis, hosting country, breach process | `OI-034` |
| 13 | Offline security | **New** | No | No | Device data, lost device, sync checks | Candidate 19 |
| 14 | Backup and recovery in production | General line only | Draft (database only) | No | RPO, RTO, restore owner | `OI-022`, ADR D10 |
| 15 | Monitoring and alerts | General line only | No | No | Events, thresholds, who responds | Candidate 24 |
| 16 | Incident response | Required before pilot | No | No | Plan, contacts, drill | `SECURITY_GOVERNANCE.md` §10 |
| 17 | Secrets | Yes | No | `.gitignore` and hook only | Secret scan, production store | RG-4 |
| 18 | Packages and vulnerabilities | Yes | No | One approved package, `pg` 8.23.1, exact version pinned (A-4) | Update rule and permanent check | RG-4, `OI-017` |
| 19 | Independent security review | Yes, two stages | — | Feature 01 up to `2b0cf23`, and the ADR revisions (Codex) | Review of all PostgreSQL work (B9); outside specialist (A-5) | D-095, D-097 |
| 20 | Access for PFs, suppliers, public visitors and scheduled jobs | Partly (`BR-PF-08`, `BR-ORG-06`, `BR-ORG-07`) | **No.** The draft ADR covers internal members only | No | Show that the database design supports each path | `OI-017`, `OI-029`, `OI-023` |

**Threats ADR-001 considers:** mistakes in application code, a compromised application, and privileged database access. **Threats with no analysis yet:** collusion or leaks by authorized staff, supplier account takeover, lost devices, denial of service at a bid deadline, and a single person holding all keys.

**Starting list for the threat model.** The archived AI Development System Blueprint V1.0 (§8.3) names seven scenarios. Each needs a design and a test, and none has either for a built feature:
1. A supplier tries to identify competing bidders.
2. A staff member opens a sealed bid early.
3. A PF reaches a cluster outside their assignment.
4. An Accountant or PD exceeds their authority.
5. Payment evidence (file name, metadata, reference) reveals a bidder's identity.
6. An insider changes tender or evaluation evidence.
7. Instructions hidden in uploaded documents influence an AI tool.

---

## Part C — Acceptance criteria

Each line restates a confirmed requirement as a check. It adds no policy. Rules that are OPEN, PROPOSED, in conflict or pending confirmation (A-08) have no criterion here. The Final Project Document §21 has an older list; where it differs, the rules named here govern.

### C.1 Feature 01 (D-051, D-065 to D-068, D-070): tests exist

| Check | Source | Test file in `app/test/` |
|---|---|---|
| A user sees only their own Organizations | `BR-ORG-01`, D-049 | `tenant-isolation.test.ts` |
| A name correction with the rights of one Organization never changes or records a correction of another Organization's FCP, also below the web layer | `BR-ORG-01`, D-066 | `tenant-isolation.test.ts` |
| A non-member gets the same answer for a real and an unknown Organization | `SECURITY_GOVERNANCE.md` §5 | `tenant-isolation.test.ts` |
| A platform administrator gets no Organization role or records | `SECURITY_GOVERNANCE.md` §2 | `admin-email-rules.test.ts`, `tenant-isolation.test.ts` |
| Only an Organization administrator adds an FCP | D-051 (b) | `organizations.test.ts` |
| Every FCP has a code, and PPG never invents one | D-065 | `fcp-code.test.ts` |
| An FCP code is unique across all Organizations, and a refusal never says whose it is | D-065 | `fcp-code.test.ts` |
| An FCP code is never free again: the database refuses to delete an FCP or change its code | D-065 | `fcp-code.test.ts`. Phasing out an FCP is not built, so it has no test |
| In an Organization with the Compassion Rwanda format, an FCP code is exactly `RW` plus four digits; a child code is refused and not saved | D-067, D-068 | `fcp-code.test.ts` |
| An FCP code keeps its zeros, and existing codes are never rewritten. A code with anything before or after it is refused, never trimmed | D-067 | `fcp-code.test.ts` |
| Country and code format come only from the approved lists; without an approved format no FCP can be added | D-068 | `organization-country.test.ts` |
| Only a platform administrator sets a missing country and format, once, with a reason, a confirmation and an audit event | D-068, `BR-AUD-02` | `organization-country.test.ts` |
| A new Organization without a code format is created only when the administrator chooses that on purpose | D-068, D-070 (`DECISION_LOG.md` §2.15) | `organization-country.test.ts` |
| The database refuses to change or clear a country or format once set | D-068 | `organization-country.test.ts` |
| An Organization and an FCP are never replaced, not even by another program that writes to the database file; a refused attempt changes nothing | D-065, D-068 | `record-replacement.test.ts` |
| Upgrading an older database changes no FCP and guesses no country | D-068 | `organization-country.test.ts`, `record-replacement.test.ts` |
| Only Rwanda is approved: the server refuses every other country of the catalogue for a new Organization | D-070 | `country-approval.test.ts` |
| The database refuses any other country as well, for a new Organization and for a missing value, also from another program | D-070 | `country-approval.test.ts` |
| An Organization that an earlier build created in another country is not changed, checked again or removed | D-070 | `country-approval.test.ts` |
| Approving a country approves no FCP code format, and no format is selected automatically | D-070 | `country-approval.test.ts`, `organization-country.test.ts` |
| The catalogue holds every officially assigned ISO 3166-1 code and no other | D-070 | `country-approval.test.ts` (checks the count of 249 and a fixed fingerprint; it compares with no outside list). **Partially met:** the Product Owner confirmed the count of 249 on ISO's Online Browsing Platform on 14 Dec 2026, and the codes, copied from the IANA registry, were cross-checked with two independent lists: the EU list has all 249, and the UN list has 248, without `TW`. The code-by-code comparison with ISO's own list is still outstanding. This implies no known defect (`DECISION_LOG.md` §2.16; `OPEN_ISSUES.md` §5.1, candidate 27) |
| PPG does not start unless a database is named | Safety change of 13 Dec 2026 (`DECISION_LOG.md` §2.15) | `startup-safeguard.test.ts` |
| Only an Organization administrator corrects an FCP name, and nothing else about the FCP changes | D-066 | `fcp-name-correction.test.ts` |
| Each name correction leaves an audit event with user, time, old name, new name and reason | D-066, `BR-AUD-02` | `fcp-name-correction.test.ts` |
| A refused attempt to reach an FCP of another Organization through one's own leaves an audit event with IDs only | D-055; gap closed with Product Owner approval, 14 Dec 2026 | `audit-auth-events.test.ts` |
| Audit rows cannot be changed or deleted | `BR-AUD-03` | `validation-and-safety.test.ts`, `audit-auth-events.test.ts` |
| Passwords and session tokens are stored only as hashes | D-051 (e) | `validation-and-safety.test.ts` |
| The database itself refuses cross-Organization access | `SECURITY_GOVERNANCE.md` §5 (also `BR-ROLE-01`, pending A-08) | **Not met.** Tested in PostgreSQL by the scripts of B2 to B5, not through PPG |
| Organization names are unique after normalization, whatever the letter case | D-052 | `name-rules.test.ts`, `organization-name-upgrade.test.ts` |
| After a failed logout audit, the session has ended and the user is told that the record could not be saved | D-054 | `audit-auth-events.test.ts`, `browser-logout.test.ts` |
| A failed logout audit is recorded separately and securely, and is monitored | D-054 | **Partly met, synthetic data only.** Recording: `failure-record.test.ts`, `logout-failure-record.test.ts`, `startup-safeguard.test.ts`. Not met: monitoring, alerts, reading rights, retention and a copy on another computer. Their values are not decided |
| The strict type-check passes on the exact files to be committed | Stage A criterion 7 (`DECISION_LOG.md` §2.16) | **Met for commit `b6db5bd`** (39 files, 14 Dec 2026) and passed on the later D-054 code (42 files). It is a check by hand with a temporary compiler: `scripts/check.ts` checks syntax, module loading and tests, not types |
| A reseed never resets passwords | D-058 | `seed-dev.test.ts` |

### C.2 Later features: no code and no tests

| Check | Source |
|---|---|
| A supplier cannot see an unpublished plan or any internal plan price, on any screen, export, message or API | `BR-PLAN-02` to `BR-PLAN-04` |
| A started procurement keeps its policy version when the profile changes | `BR-ORG-03`, `BR-ORG-04` |
| Proforma never asks for Tender-only steps | `BR-METH-03` |
| No screen, record or API lets PPG receive DAO money, for any tenant | D-048, `BR-FEE-04` |
| DAO access needs two records: Accountant verification, then PD authorization | `BR-FEE-06`, `BR-FEE-07` |
| After both records exist, the authorized supplier can download the DAO at once, through a protected link | `BR-FEE-12`, `BR-FEE-13`, D-043 |
| No unauthorized role can read a sealed bid before opening | `BR-BID-04` |
| A supplier cannot see a competitor's bid or identity during bidding | `BR-BID-06` |
| If three or more bids are on time and one or two pass eligibility, the PF decides. The system never decides | `BR-MIN-03`, `BR-MIN-04`, D-009 |
| The PF cannot read sealed content, prices or supplier identity before opening | `BR-PF-09`, D-044 |
| A mismatch between paper and online documents never changes the online file | `BR-OPN-14`, D-045 |
| An above-budget price is shown with amount and percentage, and triggers no automatic outcome | `BR-EVAL-07`, `BR-EVAL-09`, D-046 |
| The PF cannot change a frozen price, bid or opening record | `BR-PF-04`, `BR-PF-12` |
| Every award in the Compassion/FCP profile has a PF approval with reason and time | D-010, `BR-PF-03` |
| Delivery stays "not accepted" until the PD records Final Acceptance, separately from the Accountant's verification | `BR-DEL-03` to `BR-DEL-05`, D-007 |
| AI never selects a winner | `BR-NR-01` |
| Changes made offline synchronize without silently overwriting another record | D-061. **Cannot be tested until the scope is decided** |
