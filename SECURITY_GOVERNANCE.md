# SECURITY_GOVERNANCE.md
# Partnership Procurement Governance (PPG) — Security and Governance Baseline

**Version:** 0.3 | **Date:** 28 November 2026 | **Status:** Baseline requirements; detailed threat model and policy validation pending.

**Consolidated working copy** — prepared in `PPG_Working` under approvals A-01 to A-26. Not yet signed off (independent review A-19 and Product Owner sign-off pending).  
**Built from (A-02 clause 5):** root `SECURITY_GOVERNANCE.md` labelled version 0.2, 27 Nov 2026, SHA-256 `c4f9f057e5777f0cca454208ec3c70727b41e1b03ff47c087e706f3085ebdb51`. The original text is kept unchanged; v0.3 adds dated notes and references only.

Procurement rules live in `BUSINESS_RULES.md` (v0.3). Where this file and the Business Rules differ, follow `PROJECT_CONSTITUTION.md` §1 (authority order) and report the difference; do not choose one silently.

## 1. Security objectives

Protect:
- supplier bid confidentiality and integrity;
- organization and tenant data separation;
- internal procurement plans and cost estimates;
- supplier personal, identity and banking information;
- fee and DAO verification evidence;
- approvals, complaints, delivery and audit records;
- credentials, API keys and production infrastructure.

## 2. Role separation

| Role | Permitted responsibilities | Key restrictions |
|---|---|---|
| Platform Administrator | Platform operations, tenant provisioning, technical support | No routine access to sealed bids or tenant business data; exceptional access must be approved, time-limited and audited |
| Organization Administrator | Organization users, roles, settings and approved policy profile | Cannot override procurement decisions or edit frozen bids |
| PD | Plan and prepare procurement; control publication; authorize DAO access after Accountant verification; participate in opening; final delivery acceptance | Cannot access or alter sealed bids before opening, change bids after freeze, or bypass PF award approval |
| Accountant / Finance Officer | FCP financial records; confirm FCP publication-fee payment; verify supplier DAO payment reached FCP bank; quality verification with PD | Cannot grant DAO access, alter bids/evaluation, approve award or make final delivery acceptance |
| PF | Oversight and assigned reviews; continuation/cancellation decisions where policy assigns; mandatory award approval | Cannot alter frozen prices, bids, opening records or delete reports; exceptional decisions require written reason and audit record |
| Opening Committee / FCP staff | Attend opening, review required documents, read out required information, record objections and prepare opening report | Cannot modify supplier submissions after freeze; all opening actions logged |
| Evaluator | Assess technical/commercial submissions against pre-published criteria and record findings | Cannot change criteria after opening; access limited to assigned procurements |
| Supplier | View public tender information, pay applicable fee, submit own bid/proforma, track status and access permitted disclosures | Cannot view competitor bids or identities during bidding; cannot alter submission after freeze |

> **v0.3 note (28 Nov 2026):** This table is the role list of the **Compassion/FCP profile** (PD, Accountant, PF), not a universal role model (A-08, A-13). Points to read with it:
> - Accountant "quality verification with PD": the meaning of "with PD" is not settled. `BR-DEL-06` is PROPOSED / VALIDATION REQUIRED (joint inspection, but each records its own decision); see `OI-039`. The Accountant's record never replaces the PD's Final Acceptance (`BR-DEL-03` to `BR-DEL-05`).
> - PF "mandatory award approval": `BR-PF-02` is pending Product Owner confirmation, with suggested scope "Compassion/FCP profile" (A-08). The PF's title and limits of authority are OPEN (`BR-PF-07`, `OI-027`).
> - Opening Committee composition, chair and quorum are OPEN (`BR-OPN-08`, `OI-013`). Conflict-of-interest declarations: `BR-ROLE-07` (PROPOSED), `OI-038`.
> - Read-only Auditor role: `BR-ROLE-05` (PROPOSED). One person holding two roles in a small FCP: `BR-ROLE-03` (PROPOSED).

## 3. Separation of duties

The system must enforce separate records and permissions for:
- Accountant DAO payment verification and PD DAO access authorization.
- PF award approval and other procurement preparation/evaluation tasks.

> **v0.3 note (28 Nov 2026):** This line conflicts with Product Owner statements that the PF may also evaluate. Recorded as conflict **K5** in `BUSINESS_RULES.md` §18; no winner chosen (A-11). See `BR-EVAL-06`, `OI-027`, `OI-038`. The other separate-control pairs are listed in `BR-ROLE-03` (PROPOSED).

- Accountant delivery quality verification and PD final acceptance.
- Supplier bid submission and internal evaluation.
- Organization administration and procurement decision authority.

Do not rely only on UI visibility. Enforce authorization in server-side application logic, database policies and storage policies.

## 4. Sealed bid protection

- Store sealed bid documents in private, access-controlled storage.
- No public object URLs.
- Authorize every read and write server-side.
- Prevent pre-opening access through API, database and storage controls.
- Freeze bids at the deadline and preserve versions and integrity evidence.
- Log access attempts, privileged operations, exports and downloads.
- Do not allow administrators to casually inspect sealed bid contents.
- Keep supplier identities and bid contents hidden from competing suppliers during bidding.
- Any exceptional access must be approved, time-limited, justified and audited.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-BID-03` to `BR-BID-06`, `BR-BID-11`, `BR-NR-05`. No emergency access to sealed bids exists by default (`BR-BID-12`, PROPOSED). The threat model, encryption and exceptional-access design are `OI-018`, which is **P0 for the sealed-bid module** (A-12, A-22). Do not build that module before `OI-018` is closed.

## 5. Tenant isolation and identity

- Every organization-owned record must be tenant-scoped.
- Enforce isolation in the database and application, not only in the UI.
- Use individual user accounts; shared credentials are prohibited.
- Apply least privilege and organization-scoped membership.
- Support MFA according to risk and approved policy.
- Log role changes, permission changes, exports, downloads, approvals and exceptional support access.
- Test for cross-tenant access at API, database and storage layers.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-ORG-01`, `BR-ORG-07` (supplier account scoped per tenant, PROPOSED), `BR-ROLE-01`. Tenant structure is OPEN (`BR-ORG-05`, `OI-030`). Supplier identity and verification: `OI-023`. Privileged accounts: `OI-021`.
>
> **Note (12 Dec 2026):**
> - "Tenant structure is OPEN" is out of date. The Organization is the tenant, and several FCPs may belong to one Organization (D-049).
> - **FCP separation, decided 12 Dec 2026 (principle):** each FCP is a protected boundary inside its Organization, enforced in the database (D-062). Organization-level isolation alone would not stop a user of one FCP from reading another FCP's data. Organization administrators are blocked from FCP procurement data by default (D-063); this adds to the limits in the §2 table. A draft design exists (`PPG_OI-017_FCP_SEPARATION_rev11_INPUT_DRAFT.md`). **Not reviewed, approved or built.** Exceptions and other roles are open.
> - **FCP staff access, decided 12 Dec 2026 (Compassion/FCP profile):** the PF approves every FCP staff assignment before it takes effect (D-064).
> - **Current status:** isolation is enforced in application code only. The database-level requirement above is **not met**. This blocks merge of Feature 01 (Product Owner, 10 Dec 2026, `DECISION_LOG.md` §2.7) and pilot deployment (D-051).
> - Approved principles with open details: password hashing in the application layer (D-053), logout when the audit write fails (D-054), access-denial records (D-055), fail-closed schema drift (D-056), password reset and reseed (D-058).
>
> **Note (30 Dec 2026), current status of the two points above:**
> - **FCP separation:** the design is approved as part of ADR-001 (A-2 and A-6, 16 Dec 2026). It is built in PostgreSQL and tested there. **PPG doesn't use it yet.**
> - **Isolation:** PPG itself still enforces it in application code only, on SQLite. The database-level requirement stays **not met** until build step B6 is built, tested and accepted. The merge block and the pilot block stay in force.
> - **D-056:** the rule is CONFIRMED. The stop, its watcher and the recovery exist only as proposals and in tests on throwaway installations. PPG has none of them. Nobody has accepted the known limits R1 to R4 (`06_EXECUTION_READINESS/B6_DESIGN/README.md`).

## 6. Internal plan prices and confidential data

- Suppliers must not receive internal plan prices by default.
- Check every supplier-facing API, screen, export, notification and document for accidental leakage.
- Log access to sensitive internal estimates.
- Supplier-facing outputs must not expose bank details, identity documents, private contact details or confidential business information.
- Redact disclosures according to approved policy.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-PLAN-04` to `BR-PLAN-06`, `BR-PLAN-09` (pending A-08), `BR-CMP-04`, `BR-CMP-06`. Who inside the FCP sees DAO payers is `BR-ROLE-06` (PROPOSED); whether bank-verification status is shown at the opening is conflict **K6** (`BUSINESS_RULES.md` §18).

## 7. Audit trail

Audit records should be append-only for ordinary roles and include:
- actor and role;
- organization/tenant;
- action and affected record;
- timestamp and relevant time-zone context;
- reason and approval reference;
- previous/new state where applicable;
- request/session metadata where appropriate.

Corrections must create a new event. Ordinary users must not silently rewrite or delete history.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-AUD-01` to `BR-AUD-03` (CONFIRMED); hash chain and database rights `BR-AUD-04` (PROPOSED); retention `BR-AUD-05`, `OI-011`. Tamper evidence including administrator paths is candidate issue 10 in `OPEN_ISSUES.md` §5 (no ID yet, A-12).
>
> **Note (12 Dec 2026):** Only authorized roles may read audit events, and reading them is itself audited (D-057; role matrix OPEN). Truncate guards deter and detect; they are not an absolute boundary (D-059).

## 8. Files and storage

- Store file metadata and relationships in the database; store large file content in private object storage.
- Validate file type and size.
- Scan uploads for malware.
- Use short-lived signed links.
- Support configurable limits by organization and role.
- Define a fair, approved large-file exception process before deadlines.
- Apply retention and archival policies after organizational/legal validation.

> **v0.3 note (28 Nov 2026):** Late submission, outage procedure, file-size limits and the large-file exception are OPEN (`BR-BID-10`, `OI-019`, `OI-020`).

## 9. Development and AI security

- Never commit `.env` files, credentials, tokens, private keys, production dumps or supplier personal data.
- Use environment variables and a secrets manager appropriate to the environment.
- Use synthetic data for development and tests.
- Keep development, staging and production credentials separate.
- Do not paste confidential supplier documents or personal data into AI prompts unless explicitly authorized and covered by approved data handling.
- Local Graphify code parsing can remain on-device; review Graphify mode and any model-assisted extraction of documentation/images before use.
- Review third-party packages and integrations before adoption.
- AI agents must not deploy, migrate production data, publish tenders, issue supplier communications or perform irreversible actions without explicit human approval.

> **v0.3 note (28 Nov 2026):** Development now uses **one PC** (D-040; supersedes the two-PC plan). Graphify is optional local derived context (D-042). The `PPG_AI_TECHNICAL_VALIDATION_REPORT.md` is evidence only: it does not approve tools or settings and cannot supersede the D-012 research gate (A-16). AI handling of sealed bids: `BR-NR-05`. Data protection: `OI-034`.
>
> **Note (12 Dec 2026):** D-050 replaced D-012 on 2 Dec 2026, so the research gate named above no longer applies. The Technical Validation Report is still evidence only (A-16).

## 10. Operational readiness

Before pilot, define:
- incident response and escalation;
- backup frequency and restore testing;
- access review and account deactivation;
- vulnerability and dependency management;
- monitoring and alerting;
- retention and legal hold;
- disaster recovery and service continuity;
- security testing and independent review.

> **Note (12 Dec 2026):**
> - **None of these items is defined yet for a pilot.** A backup procedure exists for the development repository only (`BACKUP_PROCEDURE.md`). Status, owners and evidence: `06_EXECUTION_READINESS/REQUIREMENTS_COMPLETENESS_MATRIX.md` Part B.
> - **Independent review has two stages** (Product Owner, 12 Dec 2026, `DECISION_LOG.md` §2.9): Codex reviews the design for development, and an outside specialist reviews before the pilot. No reviewer is engaged.
> - **Security of offline work also needs a design before any offline feature:** data stored on devices, session lifetime without a connection, lost devices, replay and tampering, and a new authorization check at synchronization. Which confidential records may be stored on a device is **not decided** (candidate 19 in `OPEN_ISSUES.md` §5.1).

## 11. DAO payment evidence and secure download

- DAO documents must remain in private storage. Never place the file at a guessable or permanent public URL.
- Validate that payment evidence is attached to the authenticated supplier, correct tender and expected fee. Treat uploaded proof as unverified evidence until the Accountant confirms receipt.
- Keep Accountant payment verification separate from PD DAO access authorization. Enforce both checks server-side.
- Only after both required states are complete may the supplier receive a short-lived, scoped download authorization.
- Rate-limit and log repeated download attempts; prevent cross-supplier and cross-tender IDOR access; verify the requested DAO version is the one authorized for that supplier.
- Record the DAO version/hash, payment reference, verifier, authorizer, download actor, timestamp and outcome. Do not expose bank account details or other suppliers' payment evidence.
- Malware-scan uploaded payment evidence and DAO files; validate MIME/type and size; restrict executable content.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-FEE-03` to `BR-FEE-08`, `BR-FEE-11` to `BR-FEE-14`, `BR-PUB-10`, `BR-PUB-11`; decision D-043 (MECHANISM CONSTRAINED).
> - **OPEN:** this section assumes a DAO version is authorized **per supplier** ("the one authorized for that supplier"). No rule says whether access is per supplier or per tender, or what happens to earlier downloads when the DAO is revised. See `BR-PUB-11`, `OI-102`.
> - **OPEN:** how a direct-to-FCP payment is verified, and whether a provider integration may verify it, is not approved (`BR-FEE-14`, `OI-101`). Uploaded proof is never "verified" by itself.

## 12. PF least-privilege oversight

- PF permissions are cluster-scoped and deny-by-default. Temporary coverage requires explicit delegation with scope, start/end time, reason, approving authority and audit record.
- Before opening, PF may see permitted process metadata and progress information but must not access sealed bid contents, supplier prices or confidential supplier identity/banking data.
- After opening, PF receives only the records needed for assigned oversight and decision authority. Access to bid prices, evaluation data and sensitive documents is individually permissioned and logged.
- PF cannot alter submissions, frozen prices, original opening records or audit events. Recommendations/decisions are new records, not edits to source evidence.
- Test direct API, database and storage access; hiding a menu or screen is not an authorization control.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-PF-08` to `BR-PF-12`, `BR-PF-04`, `BR-ORG-06` (Oversight Agreement, PROPOSED); decision D-044. The full PF permission matrix is OPEN (`OI-103`). "Opening released" is not yet defined (candidate issue 6, `OPEN_ISSUES.md` §5).

## 13. Physical original versus online submission verification

- The online submitted file/version remains the immutable reference submission after deadline/freeze.
- Record the physical inspection as a separate evidence event linked to the original digital file/version.
- Do not replace the digital file with a scanned physical original or allow staff to silently edit the submitted document.
- Discrepancies must be recorded and routed to the policy-defined reviewer/decision-maker. No automatic disqualification unless explicitly authorized by the governing policy.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-OPN-11` to `BR-OPN-15`, `BR-OPN-05`; decision D-045 (POLICY DETAILS OPEN). The document checklist and mismatch consequences are `OI-104` (P0).

## 14. Budget confidentiality and above-budget review

- Internal budget amounts are confidential by default and must not leak through supplier pages, APIs, notifications, exports or downloadable reports.
- For sealed bids, budget-versus-price comparison must remain unavailable until the authorized opening/release stage.
- Only authorized FCP decision-makers and the assigned PF may access the comparison when required for the workflow.
- Log access to budget values, variance reports, PF advice and above-budget decisions. Apply redaction to supplier-facing disclosures.
- The system must not make an above-budget decision automatically; preserve human authority and record the decision basis.

> **v0.3 note (28 Nov 2026):** Rule references: `BR-EVAL-04`, `BR-EVAL-07` to `BR-EVAL-10`, `BR-PLAN-04`, `BR-PLAN-05`; decision D-046. Who decides an above-budget case is conflict **K2** (`BUSINESS_RULES.md` §18) and `OI-105` (P0). Visibility and timing: `OI-106`.

---

## Revision notes (root 0.2 of 27 Nov → 0.3, 28 Nov 2026)

- Added the working-copy header and source hash (A-02).
- Added dated notes linking each section to the v0.3 Business Rule IDs, decisions D-039 to D-046 and Open Issues (A-04, A-10).
- Recorded as OPEN: per-supplier DAO version authorization (`OI-102`); DAO payment verification mechanism (`OI-101`); the meaning of "quality verification with PD" (`OI-039`).
- Marked the role table as the Compassion/FCP profile (A-08, A-13) and linked the PF-evaluation conflict K5 (A-11).
- Recorded `OI-018` as P0 for the sealed-bid module (A-12, A-22).
- Recorded the single-PC decision D-040 and the evidence-only status of the Technical Validation Report (A-16).
- No original sentence was changed or removed.

## Notes added 12 December 2026

- Dated notes in §5 (D-049 and the unmet database-level requirement), §7 (D-057, D-059), §9 (D-050) and §10 (status, two-stage review, offline work). No requirement was changed, narrowed or removed.

## Notes added 30 December 2026

- Dated note in §5 (current status of FCP separation, isolation and D-056). No requirement was changed, narrowed or removed.
