# BUSINESS_RULES.md
# Partnership Procurement Governance (PPG) — Business Rules Baseline

Version: 0.3  
Date: 28 November 2026  
Supersedes: 0.2 (15 November 2026, titled "FCP Procurement Governance — Business Rules Baseline"), and the root file labelled 0.1 that carried the 27 November addendum (§14–§17).  
Status: Mixed. Confirmed product-owner rules, initial-profile settings, proposals and open items. Labels are defined in `PROJECT_CONSTITUTION.md` §11.  
**Consolidated working copy** — prepared in `PPG_Working` under approvals A-01 to A-26. Not yet signed off (independent review A-19 and Product Owner sign-off pending).

**Built from (A-02 clause 5):**
- Business Rules v0.2, 15 Nov 2026 (`03_ORIGINAL_SOURCE_MATERIAL/BUSINESS_RULES_standalone_Library_copy.txt`). SHA-256 `6df8f9f566233f5b18fb292b36245767a206a488d02a09c3fba3166de19559a4`. Base text; rule wording is copied unchanged.
- Root `BUSINESS_RULES.md`, 27 Nov 2026, §14–§17 (28 addendum lines). SHA-256 `5ea64c5ae58d75c88cedbccbc1ae66ddeddea88642df2c30076af00d7f1f5c2a`. Copied unchanged into the rules or the map in Appendix A.
- Evidence only: Business Rules Audit copy A; Final Project Document; Tender.docx; Kinyarwanda procedures text (translation not verified, A-20).

---

## 1. How to read this file

- Every rule has an ID such as `BR-FEE-07`. Tests, issues and decisions refer to rules by ID. IDs are never reused.
- Each rule has one label: **CONFIRMED**, **INITIAL PROFILE**, **PROPOSED**, **OPEN**, **VALIDATION REQUIRED**.
- Rules marked INITIAL PROFILE are settings of the first tenant (Compassion/FCP). They are configuration, not core rules.
- OPEN rules must stay configurable or blocked. Never hard-code them.
- This file is the one home of procurement rules. Other documents point here by ID.
- The 27 Nov addendum uses two more labels, kept as recorded (A-09): **CONFIRMED PRODUCT REQUIREMENT** (a requirement the Product Owner set for the product) and **SECURITY REQUIREMENT** (a required security control). Compound labels stay as recorded; their meaning is an open point (Audit AUD-006).
- **Effective status: OPEN** under a rule means a recorded conflict (§18) makes that part unusable until it is resolved. The recorded label is kept (A-11).
- **Pending Product Owner confirmation (A-08)** marks 14 rules that v0.2 recorded as CONFIRMED without a CONFIRMED v0.1 source (found by comparing the v0.1 and v0.2 wording on 28 Nov 2026). Treat them as not yet confirmed. The "suggested scope" shown is a suggestion only.
- Rules that set FCP authority or Compassion process steps belong to the **Compassion/FCP profile**. They are never universal defaults for other tenants (A-08, A-13). Which rules these are is confirmed rule by rule. Authority order: `PROJECT_CONSTITUTION.md` §1.
- An addendum line that repeats an existing rule is not copied as a second rule. Its extra words are recorded under the existing rule ("Addendum note"), and the full line is in Appendix A (A-10).

## 2. Organization and policy configuration (ORG)

- `BR-ORG-01` **CONFIRMED.** The platform supports many organizations (tenants). Each has isolated users, records, policy settings and financial data.
- `BR-ORG-02` **CONFIRMED.** These must be configurable: procurement methods, thresholds, fees, eligibility documents, minimum-bid rules, approval chains, cancellation rules, disclosure, retention and reporting.
- `BR-ORG-03` **CONFIRMED.** Policy profiles are versioned. Each procurement keeps the policy version it started under.
- `BR-ORG-04` **CONFIRMED.** A later policy update never silently changes an active or completed procurement.
- `BR-ORG-05` **PROPOSED.** Each FCP is its own tenant (own bank account, PD, Accountant, budget). A tenant may have organizational units. Confirm in `OI-030`.
  - **First sentence replaced by D-049 (CONFIRMED, 2 Dec 2026); noted 12 Dec 2026.** The Organization is the tenant, and several FCPs may belong to one Organization. Do not use "each FCP is its own tenant". The recorded wording and label are kept as history.
  - **Decided 12 Dec 2026 (principle):** each FCP is a protected boundary inside its Organization, enforced in the database (D-062). Organization administrators are blocked from FCP procurement data by default (D-063).
  - **Still OPEN:** which other roles may see several FCPs, and the other details in §2.11 (`OI-030`; candidate 18 in `OPEN_ISSUES.md` §5.1). Where other rules say "FCP tenant" (for example `BR-ROLE-04`), read "FCP".
- `BR-ORG-06` **PROPOSED.** A PF belongs to an oversight organization, not to the FCP. A PF can act on an FCP's procurement only through a recorded **Oversight Agreement** that lists the PF users, the FCPs and the exact permissions. Every use is audited. Agreement form: `OI-029`.
  - **Note (13 Dec 2026):** the first sentence conflicts with D-069 (CONFIRMED): Compassion Rwanda is one Organization, and its PFs (Partner Facilitators, who are people) are directly under it. Under `PROJECT_CONSTITUTION.md` §1 the confirmed decision ranks above this proposed rule. The rule is to be resolved in the PF feature. Its wording and label are kept.
- `BR-ORG-07` **PROPOSED.** A supplier has one platform-level account. The supplier's documents, fees, bids and status are scoped to each tenant. One tenant cannot see a supplier's activity with another tenant.
- `BR-ORG-08` **PROPOSED.** A policy profile cannot be activated unless its method bands are complete: no gaps, no overlaps, and every boundary stated as inclusive or exclusive. The system shows the exact error.
- `BR-ORG-09` **PROPOSED.** The profile can also hold: bid validity period, bid security, performance guarantee (all optional), tie-break rule, time zone, languages, notification channels, conflict-of-interest rules, split-purchase settings. Details are OPEN (`OI-036`, `OI-038`).

## 3. Roles and separation of duties (ROLE)

- `BR-ROLE-01` **CONFIRMED.** Permissions are enforced in the application, API, database and file storage. Interface hiding is not security.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Universal.
- `BR-ROLE-02` **CONFIRMED.** Each role keeps the restrictions in `SECURITY_GOVERNANCE.md` §2.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Universal principle; the role list in `SECURITY_GOVERNANCE.md` §2 is the FCP profile.
- `BR-ROLE-03` **PROPOSED.** One user may hold more than one role in a small organization. Even so, the same user cannot do both steps of any separate-control pair on the same procurement: (a) Accountant DAO verification and PD DAO access authorization; (b) Quality Verification and Final Acceptance; (c) preparing a tender and being its only approver. The system blocks the second step and tells the user another person must do it.
- `BR-ROLE-04` **PROPOSED.** A PF cannot also be a user of the FCP tenant they oversee.
- `BR-ROLE-05` **PROPOSED.** A read-only **Auditor / Compliance Reviewer** role exists. Its scope and time limit come from a recorded agreement. It cannot see sealed bids before opening. All its access is audited.
- `BR-ROLE-06` **PROPOSED.** Inside the FCP, only the Accountant and the PD can see which suppliers bought or were authorized for the DAO. Their views are fully logged. Evaluators and other staff use supplier reference numbers until the opening makes identities known.
  - **Effective status: OPEN** for how DAO-payer confidentiality applies at the opening — conflict **K6** (§18). Recorded label kept (A-11).
- `BR-ROLE-07` **PROPOSED.** Before opening or evaluation, each Opening Committee member, evaluator, PF reviewer, PD and Accountant on a procurement records a conflict-of-interest declaration. A declared conflict means recusal: access is removed and a replacement is recorded. No declaration, no action. Policy detail: `OI-038`.

## 4. Planning and publication of the plan (PLAN)

- `BR-PLAN-01` **CONFIRMED.** The PD may create or update the procurement plan.
- `BR-PLAN-02` **CONFIRMED.** The plan stays private until the PD publishes it on purpose.
- `BR-PLAN-03` **CONFIRMED.** Suppliers cannot see an unpublished plan.
- `BR-PLAN-04` **CONFIRMED.** Internal plan prices are never exposed to suppliers by default, in screens, documents, notifications, exports or APIs.
  - Addendum note (§17.7, 27 Nov 2026, label SECURITY REQUIREMENT): Adds: suppliers do not see other suppliers' confidential prices, unless an approved post-award disclosure rule allows a specific disclosure (`BR-CMP-06`).
- `BR-PLAN-05` **CONFIRMED.** After opening, authorized internal users may compare supplier prices with internal plan prices.
  - Addendum note (§17.2, 27 Nov 2026, label CONFIRMED): Adds: for sealed tenders the comparison is available only after the authorized opening or release stage.
- `BR-PLAN-06` **CONFIRMED.** Access to internal plan prices and sensitive procurement information is logged.
- `BR-PLAN-07` **OPEN.** Does publishing show the whole plan or selected public fields only? (`OI-014`)
- `BR-PLAN-08` **OPEN.** Who may approve, amend or publish long-term plans, and what approval evidence is needed? (`OI-014`)
- `BR-PLAN-09` **CONFIRMED.** FCP staff may know budgeted item prices as part of normal planning. The system therefore protects bids from early disclosure and makes access to estimates accountable. It does not assume staff are unaware of budgets.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Compassion/FCP profile.

## 5. Method and threshold (METH)

- `BR-METH-01` **INITIAL PROFILE.** Value below RWF 1,000,000 uses Proforma. Value of RWF 1,000,000 or more uses Tender.
  - **Effective status: OPEN** for the whole rule (it conflicts with `BR-METH-02`) — conflict **K1** (§18). Recorded label kept (A-11).
- `BR-METH-02` **OPEN — CRITICAL.** Earlier notes gave: direct purchase RWF 1–100,000; Proforma RWF 101,000–1,000,000; Tender at or above RWF 1,000,000. This conflicts with `BR-METH-01`. It also has two defects: (1) a **gap**: values from RWF 100,001 to RWF 100,999 belong to no method; (2) an **overlap** at exactly RWF 1,000,000 (Proforma up to 1,000,000 and Tender from 1,000,000). The system must support a third method (direct purchase) only if the policy owner confirms it. Do not implement method selection until `OI-001` is closed.
- `BR-METH-03` **CONFIRMED.** Tender and Proforma are different workflows. Never push Proforma through Tender-only steps.
- `BR-METH-04` **INITIAL PROFILE.** Proforma has no DAO, no sealed Tender opening and no three-bid rule.
- `BR-METH-05` **PROPOSED / VALIDATION REQUIRED.** The method is chosen from the total estimated value of the procurement: the sum of the internal plan prices of all its items, in the tenant currency. Confirm in `OI-032`.
- `BR-METH-06` **PROPOSED.** If the value changes before publication and crosses a band boundary, the procurement is re-routed and the change is audited. After publication the method never changes. The procurement is cancelled and restarted.
- `BR-METH-07` **PROPOSED.** The system flags (does not block) cases where several procurements for the same or similar items in a set period together pass a threshold. The flag goes to the PF and to oversight reports. Period: `OI-032`.

## 6. Fees, DAO and subscription (FEE)

- `BR-FEE-01` **INITIAL PROFILE.** The FCP pays the Tender publication fee to the platform. The Accountant confirms payment before publication.
- `BR-FEE-02` **INITIAL PROFILE.** The supplier pays the Proforma submission fee to the platform. The platform confirms payment before accepting the proforma.
- `BR-FEE-03` **CONFIRMED.** The supplier pays the Tender DAO fee directly to the FCP bank account, not to the platform.
  - Addendum note (§14.2, 27 Nov 2026, label CONFIRMED): Adds: the payment uses the FCP-approved payment channel. Channels stay OPEN (`BR-FEE-10`).
- `BR-FEE-04` **CONFIRMED.** The platform never collects, holds, escrows or processes DAO funds.
  - **Scope decided by D-048 (CONFIRMED, 30 Nov 2026): every tenant.** Conflict **K8** is closed (§18). Payments go directly to the relevant FCP or through an organization-approved payment channel. *(Until 12 Dec 2026 this line read "Effective status: OPEN" for scope.)*
- `BR-FEE-05` **CONFIRMED.** The Accountant verifies whether the DAO payment reached the FCP bank account. A slip or screenshot alone is not proof of receipt.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Compassion/FCP profile.
  - Addendum note (§14.4, 27 Nov 2026, label CONFIRMED): Adds: a self-declared payment is not proof either.
- `BR-FEE-06` **CONFIRMED.** The PD separately grants DAO access after the Accountant's verification.
- `BR-FEE-07` **CONFIRMED.** DAO verification and DAO access authorization are separate records and separate actions.
  - Addendum note (§14.5, 27 Nov 2026, label CONFIRMED): Same rule. Adds no new content.
- `BR-FEE-08` **PROPOSED.** A fee record has status, amount, currency, evidence reference, confirming user and time. A confirmed record is never edited. A correction is a new reversing entry with a reason. DAO verification records hold no bank login details or balances.
- `BR-FEE-09` **CONFIRMED DIRECTION; details OPEN.** Open tenders can be viewed publicly. Access to activated tenders needs registration and a monthly subscription (D-011). The meaning of "activated", price, duration, exemptions, refunds and legal terms are open (`OI-015`, `OI-031`). Equal treatment of suppliers must hold, and the public notice stays visible to everyone.
- `BR-FEE-10` **OPEN.** Amounts, payment channels, evidence types, reconciliation, failed payments, refunds (including after a cancellation), receipts and settlement. (`OI-005`, `OI-006`)
- `BR-FEE-11` **CONFIRMED.** A supplier must submit payment evidence or a payment reference through the platform. The evidence must be associated with the correct tender and supplier account.
  - Source: root Business Rules addendum §14.3 (27 Nov 2026). Related: `BR-FEE-08`.
- `BR-FEE-12` **CONFIRMED PRODUCT REQUIREMENT.** Once the required verification and authorization states are complete, the supplier should be able to download the DAO immediately without waiting for a further manual step.
  - Source: root Business Rules addendum §14.6 (27 Nov 2026). Related: `OI-101`.
- `BR-FEE-13` **SECURITY REQUIREMENT.** DAO download must use authenticated, tender-scoped authorization and a short-lived download link or equivalent protected delivery. Do not expose a permanent public file URL. Log supplier, tender, DAO version, authorizing actors, verification reference, download time and outcome.
  - Source: root Business Rules addendum §14.7 (27 Nov 2026). Related: `SECURITY_GOVERNANCE.md` §11, `OI-101`.
- `BR-FEE-14` **OPEN.** Whether a future payment-provider integration can automatically verify direct-to-FCP payments is not approved. Until such integration is separately assessed and authorized, the baseline is Accountant verification followed by PD authorization. Never mark a payment as verified solely because a file was uploaded.
  - Source: root Business Rules addendum §14.8 (27 Nov 2026). Related: `BR-FEE-05`, `OI-101`.

## 7. Tender publication and equal information (PUB)

- `BR-PUB-01` **CONFIRMED.** All suppliers get the same requirements, conditions, delivery terms, clarifications, amendments and deadlines.
  - **Effective status: OPEN** for who counts as "all suppliers" for clarifications and amendments — conflict **K7** (§18). Recorded label kept (A-11).
- `BR-PUB-02` **CONFIRMED.** If the FCP provides or pays transport, suppliers do not add transport cost to their price.
- `BR-PUB-03` **CONFIRMED.** Transport arrangement and who pays are stated clearly in the tender conditions and apply equally. If the supplier carries transport, the tender says how to include it.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Universal.
- `BR-PUB-04` **VALIDATION REQUIRED.** Earlier notes say a tender is announced on radio at least twice and the opening is after two weeks. Counting method, start date, minimum days, proof of broadcast and effect of amendments must be confirmed (`OI-003`).
  - **Conflicting source (noted 12 Dec 2026):** the Kinyarwanda procedures text, §4.6, says at least **three** radio announcements on different days, not two, and at least 14 days. Translation not verified (A-20). Not resolved here.
- `BR-PUB-05` **PROPOSED.** The policy profile holds: publication channels, minimum number of announcements, minimum days from publication to the bid deadline and to the opening, and the required publication evidence (for radio: station, date, time and proof). The system records the evidence and blocks publication if the configured minimums are not met. No values are enforced until `OI-003` is closed.
- `BR-PUB-06` **CONFIRMED.** A tender states at least: items, quantities, specifications and quality standards; required supplier documents and eligibility; delivery place and date; transport arrangement; bid deadline; opening date; DAO fee and payment instructions; evaluation criteria.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Universal, except the DAO item (FCP profile).
- `BR-PUB-07` **PROPOSED.** Two content levels exist: a **public notice** and the **DAO** (full dossier, available only after PD authorization). The notice has at least what a supplier needs to decide to buy the DAO. The split of other items is a setting (`OI-031`).
- `BR-PUB-08` **PROPOSED.** Suppliers send questions through the platform before a cut-off date. Answers and amendments go to all DAO-authorized suppliers without naming who asked. The system records who opened each amendment.
  - **Effective status: OPEN** for who counts as "all suppliers" for clarifications and amendments — conflict **K7** (§18). Recorded label kept (A-11).
- `BR-PUB-09` **OPEN.** Who may approve amendments, extend deadlines (including after an outage) or change requirements, and the notice period and equal-notice evidence. (`OI-008`)
- `BR-PUB-10` **CONFIRMED PRODUCT REQUIREMENT.** The FCP may publish the DAO as a protected online document attached to the relevant tender. The public tender page may show that a DAO is available and explain its fee and access procedure, without exposing the protected file itself.
  - Source: root Business Rules addendum §14.1 (27 Nov 2026). Related: `BR-PUB-07`, `OI-102`.
- `BR-PUB-11` **CONFIRMED.** If a DAO is revised after publication, preserve prior versions, record the change and apply an approved addendum/deadline-extension process equally to all suppliers. Define whether prior downloaders must acknowledge the new version.
  - Source: root Business Rules addendum §14.9 (27 Nov 2026). Related: `BR-PUB-09`, `OI-008`, `OI-102`. The acknowledgement question stays open.

## 8. Supplier submissions and sealed bids (BID)

- `BR-BID-01` **CONFIRMED.** Only a supplier with verified DAO payment and PD authorization may submit a Tender bid.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Compassion/FCP profile.
- `BR-BID-02` **CONFIRMED.** The supplier may submit and update its own bid before the deadline.
- `BR-BID-03` **CONFIRMED.** At the deadline the bid is frozen. After that, no ordinary user can change, add or remove anything. The only exception is a formally authorized extension that applies equally to all suppliers and is audited.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Universal.
- `BR-BID-04` **CONFIRMED.** No unauthorized role can read sealed bid content before the authorized opening.
- `BR-BID-05` **CONFIRMED.** The system keeps bid versions and integrity evidence (for example a cryptographic hash).
- `BR-BID-06` **CONFIRMED.** Suppliers cannot see competitors' bids or identities during the bidding period.
- `BR-BID-07` **PROPOSED.** The server clock decides. Times are stored in UTC and shown in the tenant time zone (default Africa/Kigali, UTC+2, no daylight saving). A bid is on time only if the server fully received and confirmed it before the deadline. An upload still running at the deadline is not counted. The deadline and time zone appear on every deadline message. The freeze is a scheduled job that retries until done and is audited.
- `BR-BID-08` **PROPOSED.** Each saved bid version gives the supplier a receipt with version number, server time and hash. The final receipt is issued at freeze.
- `BR-BID-09` **PROPOSED.** A supplier may withdraw before the deadline if policy allows. A withdrawn bid is not an on-time bid. After freeze, withdrawal is not possible in the system. Consequences of a late withdrawal: `OI-036`.
- `BR-BID-10` **OPEN.** Late-submission handling, outage procedure, file-size limits and the large-file exception. (`OI-019`, `OI-020`)
- `BR-BID-11` **PROPOSED.** Bid content is released only when an authorized opening session is started after the deadline by a user with the opening role. Who started it and when is recorded. Technical design: `SECURITY_GOVERNANCE.md` §4.
- `BR-BID-12` **PROPOSED.** No emergency access to sealed bids exists by default. If an organization wants one, it must be set explicitly with at least a written reason, two approvers, a short time limit, full audit and notice to the PF (`OI-018`).

## 9. Minimum submissions and eligibility (MIN) — Tender only

- `BR-MIN-01` **INITIAL PROFILE.** The system counts bids submitted on time. An on-time bid is a completed bid from an authorized supplier, frozen at the deadline and not withdrawn. The count does not use DAO buyers or eligibility results.
- `BR-MIN-02` **INITIAL PROFILE.** Fewer than three on-time bids sends the case to Cancellation Review. The system never turns that into a final cancellation without the policy-defined decision.
- `BR-MIN-03` **CONFIRMED.** If three or more bids are on time but only one or two pass document eligibility at opening, the PF decides whether the tender continues or goes to Cancellation Review.
- `BR-MIN-04` **CONFIRMED.** No automatic continue or cancel outcome is hard-coded for that case.
- `BR-MIN-05` **OPEN.** Zero bids pass eligibility; a bid is withdrawn; a submission is late; eligibility findings are disputed. (`OI-002`)
- `BR-MIN-06` **OPEN, with a PROPOSED safe default.** The count is known at freeze, before any bid is read. Whether the opening still happens when fewer than three on-time bids exist is not decided. Until it is, bids stay sealed and the procurement waits in Cancellation Review. (`OI-002`)
- `BR-MIN-07` **CONFIRMED.** This section does not apply to Proforma.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Compassion/FCP profile.

## 10. Tender opening (OPN)

- `BR-OPN-01` **CONFIRMED.** FCP staff and participating suppliers attend the opening.
- `BR-OPN-02` **CONFIRMED.** The PF is not in the room.
  - Addendum note (§15.1, 27 Nov 2026, label CONFIRMED): Adds: the PF's absence from the room does not remove the PF's oversight role.
- `BR-OPN-03` **CONFIRMED.** Required documents and required bid information are read out and recorded.
- `BR-OPN-04` **CONFIRMED.** The record holds attendance, required-document findings, prices, bank-verification status (never bank details) and supplier objections.
  - **Effective status: OPEN** for whether "bank-verification status" may be shown or read out at the opening — conflict **K6** (§18). Recorded label kept (A-11).
- `BR-OPN-05` **CONFIRMED.** Supplier objections raised at the opening are captured in the record.
  - Addendum note (§16.6, 27 Nov 2026, label CONFIRMED): Adds: attendance and objections about the document comparison (`BR-OPN-12`) go in the opening record.
- `BR-OPN-06` **CONFIRMED.** The PD takes part in the opening and sends the report to the PF. The PF receives the report after the meeting.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Compassion/FCP profile.
- `BR-OPN-07` **PROPOSED.** The Opening Committee records attendance, findings, objections and minutes. The PD reviews, finalizes and submits the report. The record stays visible in the audit trail.
- `BR-OPN-08` **OPEN.** Committee members, chair, quorum, read-out checklist, signatures, and a supplier who does not attend. (`OI-013`)
- `BR-OPN-09` **OPEN.** Which opening records suppliers see at once and which only after evaluation or award. (`OI-010`)
- `BR-OPN-10` **OPEN.** In-person only, hybrid or remote attendance. (`OI-033`)
- `BR-OPN-11` **CONFIRMED PRODUCT REQUIREMENT.** On the scheduled opening day, each supplier attending the FCP opening presents the required original/hard-copy documents to the FCP opening team, in accordance with the tender instructions.
  - Source: root Business Rules addendum §16.1 (27 Nov 2026). Related: `BR-OPN-10`, `OI-033` (attendance mode).
- `BR-OPN-12` **CONFIRMED.** The FCP opening team checks whether the presented documents correspond to the documents submitted online by that supplier before the deadline.
  - Source: root Business Rules addendum §16.2 (27 Nov 2026). Related: `OI-104`.
- `BR-OPN-13` **CONFIRMED.** The check must record document type, online file/version reference, physical-original inspection result, discrepancy (if any), reviewer and timestamp.
  - Source: root Business Rules addendum §16.3 (27 Nov 2026). Related: `OI-104`.
- `BR-OPN-14` **CONFIRMED.** The system must not silently replace or overwrite the online submission with a physical document. If a discrepancy is found, preserve the online submission and record the discrepancy and the policy-authorized finding/action.
  - Source: root Business Rules addendum §16.4 (27 Nov 2026). Related: `BR-BID-03`, `OI-104`.
- `BR-OPN-15` **OPEN.** The governing procurement policy must specify which documents require physical originals, whether certified copies are accepted, how missing/damaged originals are treated, and whether a discrepancy affects eligibility or requires escalation. The platform must not invent an automatic disqualification rule.
  - Source: root Business Rules addendum §16.5 (27 Nov 2026). Open: `OI-104`.

## 11. Evaluation (EVAL)

- `BR-EVAL-01` **CONFIRMED.** Evaluation criteria are set before opening and not changed after it.
  - **Effective status: OPEN** for when the criteria must be fixed (before opening or before publication) — conflict **K3** (§18). Recorded label kept (A-11).
- `BR-EVAL-02` **CONFIRMED.** Evaluators assess technical and commercial submissions against the pre-published criteria and record findings and evidence.
- `BR-EVAL-03` **CONFIRMED.** The lowest price does not win automatically. Eligibility and specification compliance come first. Price ranking is among bids that qualify.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Universal.
- `BR-EVAL-04` **CONFIRMED.** After opening, authorized users see per bid: difference from plan price, percentage above or below, lowest qualifying bid, bids above plan, and item-level and total comparisons. The comparison supports human decisions and does not replace them.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Universal.
  - Addendum note (§17.1, 27 Nov 2026, label CONFIRMED PRODUCT REQUIREMENT): Same rule, recorded as a product requirement for authorized FCP decision-makers.
- `BR-EVAL-05` **PROPOSED.** Tie-breaking follows the configured rule.
- `BR-EVAL-06` **OPEN.** Evaluator appointment, scoring method, clarification powers and approval delegation. (`OI-038`)
  - **Effective status: OPEN** for whether the PF may evaluate as well as approve — conflict **K5** (§18). Recorded label kept (A-11).
- `BR-EVAL-07` **CONFIRMED.** When a supplier price exceeds the approved budget, the platform flags the variance and displays the amount and percentage above budget to authorized users. Use precise decimal arithmetic and the procurement currency.
  - Source: root Business Rules addendum §17.3 (27 Nov 2026). Overlaps `BR-EVAL-04` (percentage above or below plan). New here: the variance flag and decimal arithmetic. "Procurement currency" here and "tenant currency" in `BR-METH-05` are not yet reconciled (Audit AUD-013, AUD-033).
- `BR-EVAL-08` **CONFIRMED.** PF provides advice and works with the FCP to reach a documented decision on an above-budget case, within the authority assigned by the applicable policy. The system records PF advice, FCP deliberation/decision, reasons, evidence, participants and timestamps separately.
  - Source: root Business Rules addendum §17.4 (27 Nov 2026). Conflict **K2** (§18). Open: `OI-105`, `OI-027`.
  - **Effective status: OPEN** for the whole rule — conflict **K2** (§18). Recorded label kept (A-11).
- `BR-EVAL-09` **CONFIRMED.** The platform must not automatically award, reject, negotiate, cancel or increase the budget solely because a price exceeds budget. It must present the comparison and route the case to the configured approval/decision workflow.
  - Source: root Business Rules addendum §17.5 (27 Nov 2026). Related: `BR-EVAL-04`, `BR-NR-01`.
- `BR-EVAL-10` **OPEN — P0/P1 POLICY.** Confirm who has final authority for each above-budget scenario, whether negotiation/re-tender/re-scope/budget revision/rejection are permitted, required donor or organizational approval, and whether the PF is an adviser, co-approver or delegated decision-maker for each procurement method.
  - Source: root Business Rules addendum §17.6 (27 Nov 2026). Open: `OI-105`, `OI-027`. Conflict **K2** (§18).

## 12. PF oversight and award (PF)

- `BR-PF-01` **CONFIRMED.** The PF does oversight and assigned reviews, including decisions the policy assigns.
- `BR-PF-02` **CONFIRMED.** Every award needs PF approval. No FCP-only approval path exists.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Compassion/FCP profile (v0.1 §12.1 said "under the initial FCP profile").
- `BR-PF-03` **CONFIRMED.** PF award approval records decision, reason and time.
- `BR-PF-04` **CONFIRMED.** The PF cannot change frozen prices, edit bids, change opening records or delete reports.
- `BR-PF-05` **CONFIRMED.** A PF continue or cancel decision has a written reason and a time stamp. The system keeps the full history.
  - **Pending Product Owner confirmation (A-08).** Recorded as CONFIRMED in v0.2; no CONFIRMED source in v0.1. Suggested scope (not approved): Compassion/FCP profile.
- `BR-PF-06` **PROPOSED.** After the award decision, all participating suppliers are notified as the disclosure policy allows.
- `BR-PF-07` **OPEN.** Official PF title and exact limits of authority. (`OI-027`)
  - **Note (13 Dec 2026):** PF means Partner Facilitator, a person (D-069). The exact limits of authority stay OPEN.
- `BR-PF-08` **CONFIRMED.** PF must have authenticated, role-scoped access to process information for procurements within the PF's assigned cluster, so the PF can monitor progress, deadlines, required actions, status, exceptions, complaints/objections and decision records as permitted by policy.
  - Source: root Business Rules addendum §15.2 (27 Nov 2026). Related: `BR-ORG-06` (Oversight Agreement, PROPOSED), `OI-103`.
- `BR-PF-09` **CONFIRMED.** Before the authorized opening, PF access must not expose sealed bid contents, supplier bid prices, confidential bid attachments, or sensitive supplier identity/banking information. Process oversight must not become a route around sealed-bid confidentiality.
  - Source: root Business Rules addendum §15.3 (27 Nov 2026). Related: `BR-BID-04`, `OI-103`.
- `BR-PF-10` **CONFIRMED.** After opening and the formal recording/release of opening information, PF may access the information needed for assigned oversight and decisions, subject to role permissions, confidentiality rules and audit logging.
  - Source: root Business Rules addendum §15.4 (27 Nov 2026). Related: `OI-103`, `OI-106`. "Opening released" is not yet defined (candidate issue 6 in `OPEN_ISSUES.md` §5).
- `BR-PF-11` **CONFIRMED.** PF access is limited to the PF's assigned cluster or an explicitly delegated coverage assignment. Cross-cluster access must be time-limited, justified, approved and logged.
  - Source: root Business Rules addendum §15.5 (27 Nov 2026). Related: `BR-ORG-06`, `OI-103`.
- `BR-PF-12` **CONFIRMED.** PF may view process information and provide advice, but may not edit supplier submissions, frozen prices, original opening records or audit history. PF recommendations and decisions must be separately recorded with author, time, reason and evidence.
  - Source: root Business Rules addendum §15.6 (27 Nov 2026). Overlaps `BR-PF-04` (no edits). New here: PF advice is a separate record. Related: `OI-103`.

## 13. Proforma (PRO) — initial profile

- `BR-PRO-01` **INITIAL PROFILE.** One proforma is enough for the request to be considered.
  - **Effective status: OPEN** for how many proformas are needed — conflict **K4** (§18). Recorded label kept (A-11).
- `BR-PRO-02` **INITIAL PROFILE.** The system compares the proforma price with the internal plan price. Within plan: the configured approval path. Above plan: the PF decides.
  - **Effective status: OPEN** for who decides when the price is above plan — conflict **K2** (§18). Recorded label kept (A-11).
- `BR-PRO-03` **INITIAL PROFILE.** Paying the submission fee is a service fee. It does not guarantee acceptance.
- `BR-PRO-04` **PROPOSED.** A proforma is visible only to the submitting supplier and authorized FCP and PF users. Suppliers never see each other's proformas.
- `BR-PRO-05` **OPEN.** Approvals when within plan price, and whether requests go to all registered suppliers or invited suppliers only. (`OI-007`)

## 14. Complaints, objections and disclosure (CMP)

- `BR-CMP-01` **CONFIRMED.** Suppliers can object at the opening and complain or appeal within a configured period.
- `BR-CMP-02` **CONFIRMED.** A complaint record has time stamp, category, evidence, assigned reviewer, response, decision and closure.
- `BR-CMP-03` **CONFIRMED.** Only authorized parties can see a complaint.
- `BR-CMP-04` **CONFIRMED.** Post-tender disclosure follows organization policy and protects personal data, bank details, identity documents and confidential business information.
- `BR-CMP-05` **OPEN.** Deadlines, reviewer, escalation, decision authority, standstill period and effect on award or contract. (`OI-009`)
- `BR-CMP-06` **OPEN.** The disclosure package, permitted competitor price data, redaction rules and how long suppliers keep access. (`OI-010`)
- `BR-CMP-07` **PROPOSED.** Every disclosure is logged.

## 15. Award, contract and delivery (DEL)

- `BR-DEL-01` **CONFIRMED.** Every award needs PF approval (`BR-PF-02`).
- `BR-DEL-02` **CONFIRMED.** The system records the award justification and time.
- `BR-DEL-03` **CONFIRMED.** Delivery has two separate decisions. Stage 1, **Quality Verification** by the Accountant: quantities, quality, specification compliance, discrepancies and evidence. Stage 2, **Final Acceptance** by the PD, after reviewing the Accountant's verification.
- `BR-DEL-04` **CONFIRMED.** Delivery is not accepted until the PD records the final decision. The Accountant's verification alone never marks it accepted.
- `BR-DEL-05` **CONFIRMED.** Both decisions are kept as separate records.
- `BR-DEL-06` **PROPOSED / VALIDATION REQUIRED.** Earlier wording said the Accountant verifies "together with the PD". Reading: the two may inspect the goods together, but each records its own decision. The PD's presence never replaces the PD's own Final Acceptance record, and the Accountant's record is made by the Accountant. Confirm in `OI-039`.
- `BR-DEL-07` **OPEN.** Remedies for a failed inspection: replacement, correction, partial acceptance, rejection or other. Until set, the system records findings and the decision as text with a reason and applies no automatic penalty. (`OI-012`)
- `BR-DEL-08` **PROPOSED.** After award, a contract or order record links the award, supplier, items, price and delivery terms. A signed copy is uploaded as a document. A change is recorded as an amendment with a reason and the approval the policy requires.
- `BR-DEL-09` **PROPOSED.** Invoices are recorded for reference. The platform does not pay them.
- `BR-DEL-10` **PROPOSED.** After a cancellation, the original tender, submissions and reports stay preserved and read-only. A new tender can link to the old one and starts under the policy version then in force.
- `BR-DEL-11` **OPEN.** Treatment of publication and DAO fees after a cancellation. (`OI-005`)

## 16. Audit and records (AUD)

- `BR-AUD-01` **CONFIRMED.** Sensitive actions create audit events.
- `BR-AUD-02` **CONFIRMED.** An audit event has actor, organization, action, affected record, time, reason and relevant state or evidence.
- `BR-AUD-03` **CONFIRMED.** Ordinary application roles cannot rewrite or delete audit history. A correction is a new event.
- `BR-AUD-04` **PROPOSED.** The application database account has no right to update or delete audit rows. Each event stores a hash of the previous one. A scheduled check verifies the chain and raises an alert if it breaks.
- `BR-AUD-05` **OPEN.** Retention periods, archive, legal holds and disposal. (`OI-011`)

## 17. Explicit non-rules (NR)

- `BR-NR-01` AI must not select the winning supplier.
- `BR-NR-02` The platform must not process DAO funds under the current FCP profile.
  - **Scope widened by D-048 (CONFIRMED, 30 Nov 2026): every tenant, not only the current FCP profile.** Conflict **K8** is closed (§18). The recorded wording is kept as history. *(Until 12 Dec 2026 this line read "Effective status: OPEN" for scope.)*
- `BR-NR-03` A missing or unclear policy is not permission for a developer to invent a default.
- `BR-NR-04` A public tender page does not mean public access to sealed bids, supplier identities, internal budgets or confidential documents.
- `BR-NR-05` Sealed bid content is never sent to an external AI service before opening. After opening it needs the organization's written approval and a data-protection review. AI output is labelled and is never the only evidence for a decision.

---

---

## 18. Known conflicts (A-11)

Each conflict is shown side by side. **No winner is chosen.** The affected part stays OPEN until the Product Owner or the authorized policy owner decides, and a Decision Log entry records it. This list was rebuilt from the sources on 28 Nov 2026; check it during review (A-19).

| # | Subject | Side A | Side B | Affected rules |
|---|---|---|---|---|
| K1 | Method thresholds | `BR-METH-01` (INITIAL PROFILE): below RWF 1,000,000 Proforma; RWF 1,000,000 or more Tender. | `BR-METH-02` (OPEN — CRITICAL): earlier notes with direct purchase RWF 1–100,000 and Proforma RWF 101,000–1,000,000 (gap and overlap). Audit AUD-001. | `BR-METH-01`, `BR-METH-02`; `OI-001` |
| K2 | Who decides when the price is above plan or budget | `BR-PRO-02` (INITIAL PROFILE): "Above plan: the PF decides." Final Project Document §7.1: the decision "is referred to PF". | Addendum §17.4 (`BR-EVAL-08`, CONFIRMED): the PF gives advice and works with the FCP toward a documented decision, within the authority the policy assigns. Addendum §17.6 (`BR-EVAL-10`, OPEN): final authority not yet confirmed. | `BR-PRO-02`, `BR-EVAL-08`, `BR-EVAL-10`; `OI-105`, `OI-027` |
| K3 | When evaluation criteria are fixed | `BR-EVAL-01` (CONFIRMED): set before opening. | Final Project Document §6.8: defined before publication. Both say criteria are not changed after opening. | `BR-EVAL-01` (timing part only) |
| K4 | Number of proformas | `BR-PRO-01` (INITIAL PROFILE): one proforma is enough. Final Project Document §7.1 says the same. | Kinyarwanda procedures text, §4.6 (line 76): reads as "at least three proformas from different suppliers" ("byibuze factures proforma eshatu"). Translation not verified (A-20). | `BR-PRO-01` |
| K5 | PF evaluating and approving | `SECURITY_GOVERNANCE.md` §3: PF award approval is kept separate from "other procurement preparation/evaluation tasks". | Tender.docx (Product Owner discussion): the PF may do evaluation and may approve or stop the process; the role table lists "PF / Oversight, evaluation, approval cyangwa cancellation". | `BR-EVAL-06` (already OPEN), `SECURITY_GOVERNANCE.md` §3; `OI-027`, `OI-038` |
| K6 | DAO-payer information at the opening | `BR-OPN-04` (CONFIRMED): the opening record holds bank-verification status. `BR-OPN-01`: suppliers attend. | `BR-ROLE-06` (PROPOSED): inside the FCP only the Accountant and PD see which suppliers bought the DAO. Audit AUD-004. | `BR-OPN-04` (that part), `BR-ROLE-06`; `OI-010` |
| K7 | Who receives clarifications and amendments | `BR-PUB-01` (CONFIRMED): all suppliers get the same clarifications and amendments. | `BR-PUB-08` (PROPOSED): answers and amendments go to all DAO-authorized suppliers. Audit AUD-011. | `BR-PUB-01` (that part), `BR-PUB-08`; `OI-008`, `OI-031` |
| K8 | Scope of the DAO-funds ban | `BR-FEE-04` (CONFIRMED): the platform never processes DAO funds. | `BR-NR-02`: not "under the current FCP profile", which implies another profile could. Audit AUD-007. Neither statement allows DAO-fund processing for the current profile. | `BR-FEE-04` (scope only), `BR-NR-02`. **CLOSED by D-048 (30 Nov 2026):** the ban covers every tenant |

**Status on 12 Dec 2026:** K1 to K7 are open. K8 is closed by D-048.

**More evidence for K1 (added 12 Dec 2026; no winner chosen).** The Kinyarwanda procedures text, §4.6, gives a third version of the thresholds. The translation is not verified (A-20).

| Value (RWF) | Method in that text | Minimums in that text |
|---|---|---|
| Not more than 100,000 (also written "< 100.000") | Direct purchase, no competition | — |
| 100,001 to 1,000,000 | Proforma | At least three proformas from different suppliers; at least 15 days |
| 1,000,001 and above | Tender | Radio announcement at least three times on different days; at least 14 days |

- This version has neither the gap nor the overlap described in `BR-METH-02`. One point is unclear: whether exactly 100,000 is included.
- It puts exactly RWF 1,000,000 under **Proforma**. `BR-METH-01` puts it under **Tender**.
- It also forbids splitting a purchase to avoid competition (related: `BR-METH-07`, PROPOSED).
- It cites a Ministerial Order of 19 Feb 2014. Whether that order still applies is not checked.

---

## 19. Rule count (verified 28 Nov 2026)

- In v0.2, **127 lines** start with a rule ID. One of them (`BR-METH-02`, line 197) is in the revision notes, not a rule. So v0.2 defines **126 distinct rules**: ORG 9, ROLE 7, PLAN 9, METH 7, FEE 10, PUB 9, BID 12, MIN 7, OPN 10, EVAL 6, PF 7, PRO 5, CMP 7, DEL 11, AUD 5, NR 5.
- v0.2 labels: CONFIRMED 59, PROPOSED 30, OPEN 17, INITIAL PROFILE 9, PROPOSED / VALIDATION REQUIRED 2, OPEN — CRITICAL 1, CONFIRMED DIRECTION; details OPEN 1, VALIDATION REQUIRED 1, OPEN with a PROPOSED safe default 1, no label 5 (`BR-NR-01` to `BR-NR-05`).
- No rule is missing. **No 127th rule was created.** The earlier figure of 127 is kept here for Product Owner review.
- v0.3 adds **20 rules** from the addendum, so v0.3 holds **146 distinct rules**.

---

## Appendix A — Addendum integration map (A-10)

All 28 lines of the 27 Nov addendum (root `BUSINESS_RULES.md` §14–§17), copied unchanged, with where each one now lives. The root file has two sections numbered 14; "§14" here means the second one, "Online DAO publication, payment verification and download".

| Addendum line | Exact text | Now in |
|---|---|---|
| §14.1 | **CONFIRMED PRODUCT REQUIREMENT:** The FCP may publish the DAO as a protected online document attached to the relevant tender. The public tender page may show that a DAO is available and explain its fee and access procedure, without exposing the protected file itself. | New rule `BR-PUB-10` |
| §14.2 | **CONFIRMED:** The DAO fee is paid by the supplier directly to the FCP using the FCP-approved payment channel; it is not collected or held by PPG. | Note under `BR-FEE-03` |
| §14.3 | **CONFIRMED:** A supplier must submit payment evidence or a payment reference through the platform. The evidence must be associated with the correct tender and supplier account. | New rule `BR-FEE-11` |
| §14.4 | **CONFIRMED:** The Accountant verifies that the payment was actually received by the FCP. A submitted screenshot, slip or self-declared payment is not, by itself, proof that funds were received. | Note under `BR-FEE-05` |
| §14.5 | **CONFIRMED:** After successful verification, the PD performs the separate DAO access authorization, preserving separation of duties. | Note under `BR-FEE-07` |
| §14.6 | **CONFIRMED PRODUCT REQUIREMENT:** Once the required verification and authorization states are complete, the supplier should be able to download the DAO immediately without waiting for a further manual step. | New rule `BR-FEE-12` |
| §14.7 | **SECURITY REQUIREMENT:** DAO download must use authenticated, tender-scoped authorization and a short-lived download link or equivalent protected delivery. Do not expose a permanent public file URL. Log supplier, tender, DAO version, authorizing actors, verification reference, download time and outcome. | New rule `BR-FEE-13` |
| §14.8 | **OPEN:** Whether a future payment-provider integration can automatically verify direct-to-FCP payments is not approved. Until such integration is separately assessed and authorized, the baseline is Accountant verification followed by PD authorization. Never mark a payment as verified solely because a file was uploaded. | New rule `BR-FEE-14` |
| §14.9 | **CONFIRMED:** If a DAO is revised after publication, preserve prior versions, record the change and apply an approved addendum/deadline-extension process equally to all suppliers. Define whether prior downloaders must acknowledge the new version. | New rule `BR-PUB-11` |
| §15.1 | **CONFIRMED:** PF does not attend or participate physically in the FCP opening room under the current process profile. This does not remove PF's oversight role. | Note under `BR-OPN-02` |
| §15.2 | **CONFIRMED:** PF must have authenticated, role-scoped access to process information for procurements within the PF's assigned cluster, so the PF can monitor progress, deadlines, required actions, status, exceptions, complaints/objections and decision records as permitted by policy. | New rule `BR-PF-08` |
| §15.3 | **CONFIRMED:** Before the authorized opening, PF access must not expose sealed bid contents, supplier bid prices, confidential bid attachments, or sensitive supplier identity/banking information. Process oversight must not become a route around sealed-bid confidentiality. | New rule `BR-PF-09` |
| §15.4 | **CONFIRMED:** After opening and the formal recording/release of opening information, PF may access the information needed for assigned oversight and decisions, subject to role permissions, confidentiality rules and audit logging. | New rule `BR-PF-10` |
| §15.5 | **CONFIRMED:** PF access is limited to the PF's assigned cluster or an explicitly delegated coverage assignment. Cross-cluster access must be time-limited, justified, approved and logged. | New rule `BR-PF-11` |
| §15.6 | **CONFIRMED:** PF may view process information and provide advice, but may not edit supplier submissions, frozen prices, original opening records or audit history. PF recommendations and decisions must be separately recorded with author, time, reason and evidence. | New rule `BR-PF-12` |
| §16.1 | **CONFIRMED PRODUCT REQUIREMENT:** On the scheduled opening day, each supplier attending the FCP opening presents the required original/hard-copy documents to the FCP opening team, in accordance with the tender instructions. | New rule `BR-OPN-11` |
| §16.2 | **CONFIRMED:** The FCP opening team checks whether the presented documents correspond to the documents submitted online by that supplier before the deadline. | New rule `BR-OPN-12` |
| §16.3 | **CONFIRMED:** The check must record document type, online file/version reference, physical-original inspection result, discrepancy (if any), reviewer and timestamp. | New rule `BR-OPN-13` |
| §16.4 | **CONFIRMED:** The system must not silently replace or overwrite the online submission with a physical document. If a discrepancy is found, preserve the online submission and record the discrepancy and the policy-authorized finding/action. | New rule `BR-OPN-14` |
| §16.5 | **OPEN:** The governing procurement policy must specify which documents require physical originals, whether certified copies are accepted, how missing/damaged originals are treated, and whether a discrepancy affects eligibility or requires escalation. The platform must not invent an automatic disqualification rule. | New rule `BR-OPN-15` |
| §16.6 | **CONFIRMED:** Supplier attendance and any objection concerning the document comparison must be captured in the opening record. | Note under `BR-OPN-05` |
| §17.1 | **CONFIRMED PRODUCT REQUIREMENT:** The platform must calculate and display the supplier's submitted price against the relevant approved budget/plan amount for authorized FCP decision-makers. | Note under `BR-EVAL-04` |
| §17.2 | **CONFIRMED:** For sealed tenders, the comparison is available only after the authorized opening/release stage; it must not reveal sealed prices or internal budget data to suppliers or unauthorized users before opening. | Note under `BR-PLAN-05` |
| §17.3 | **CONFIRMED:** When a supplier price exceeds the approved budget, the platform flags the variance and displays the amount and percentage above budget to authorized users. Use precise decimal arithmetic and the procurement currency. | New rule `BR-EVAL-07` |
| §17.4 | **CONFIRMED:** PF provides advice and works with the FCP to reach a documented decision on an above-budget case, within the authority assigned by the applicable policy. The system records PF advice, FCP deliberation/decision, reasons, evidence, participants and timestamps separately. | New rule `BR-EVAL-08` |
| §17.5 | **CONFIRMED:** The platform must not automatically award, reject, negotiate, cancel or increase the budget solely because a price exceeds budget. It must present the comparison and route the case to the configured approval/decision workflow. | New rule `BR-EVAL-09` |
| §17.6 | **OPEN — P0/P1 POLICY:** Confirm who has final authority for each above-budget scenario, whether negotiation/re-tender/re-scope/budget revision/rejection are permitted, required donor or organizational approval, and whether the PF is an adviser, co-approver or delegated decision-maker for each procurement method. | New rule `BR-EVAL-10` |
| §17.7 | **SECURITY REQUIREMENT:** Suppliers must not see the internal budget figure or other suppliers' confidential prices unless an explicitly approved disclosure rule authorizes a specific post-award disclosure. | Note under `BR-PLAN-04` |

---

## Revision notes (0.2 → 0.3, 28 Nov 2026)

- Integrated the 28 addendum lines of 27 Nov 2026: 20 new rules with the next free IDs, 8 notes under existing rules, nothing copied twice (A-10). Addendum labels kept as recorded (A-09).
- Marked the 14 rules that v0.2 recorded as CONFIRMED without a CONFIRMED v0.1 source as pending Product Owner confirmation, with a suggested scope (A-08).
- Recorded 8 conflicts side by side in §18; the affected parts are marked OPEN (A-11).
- Marked FCP-specific rules as the Compassion/FCP profile, not universal defaults (A-13).
- Verified the rule count (§19). No rule was invented.
- Changed the label reference from `PROJECT_CONSTITUTION.md` §3 (which holds principles, not labels) to §11.
- Title now uses the PPG name; the v0.2 title is kept in the "Supersedes" line (A-05).
- No v0.2 rule wording was changed.

## Notes added 12 December 2026

Made under the Product Owner's documentation consolidation assignment of 12 Dec 2026. No rule wording, rule label or rule ID was changed, and no rule was added.

- D-048 applied to `BR-FEE-04`, `BR-NR-02` and conflict K8 (closed).
- D-049 applied to `BR-ORG-05`.
- Evidence from the Kinyarwanda procedures text added to K1 and `BR-PUB-04`. Nothing was decided from it.
- The Product Owner's offline-work requirement (30 Nov 2026) is recorded in `PRODUCT_VISION.md` §5.3. It has no rule ID here: which workflows it covers is OPEN.
- 13 Dec 2026: dated notes for D-069 under `BR-ORG-06` and `BR-PF-07`. No rule wording, label or ID was changed.

## Revision notes (0.1 → 0.2)

*Kept unchanged from v0.2.*

- Added a stable ID to every rule so tests and issues can point to it.
- `BR-METH-02`: found a second defect in the earlier threshold notes. Values RWF 100,001–100,999 fall in no band, besides the overlap at RWF 1,000,000.
- Merged in rules that existed only in the Master Document: separation-of-duties pairs, conflict of interest, time rules, receipts, withdrawal, key release, tamper-evident audit, tenant and oversight structure, public notice vs DAO, clarifications, proforma privacy, contract record, cancellation handling.
- Added publication channel and minimum-period rules (`BR-PUB-04`, `BR-PUB-05`) from the radio-announcement note. They are configurable and not enforced until validated.
- Added subscription direction (`BR-FEE-09`) from decision D-011.
- Fixed the "Accountant together with PD" wording (`BR-DEL-06`).
- Marked which rules came from the 05 November document only (for example `BR-FEE-05`) as CONFIRMED because the pack names that document as a key source.
