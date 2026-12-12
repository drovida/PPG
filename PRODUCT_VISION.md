# PRODUCT_VISION.md
# Partnership Procurement Governance (PPG) — Product Vision

**Version:** 0.1 | **Status:** Working baseline

## 1. Vision statement

Build a transparent, secure and intelligent online procurement governance platform that helps organizations plan, publish, compete, evaluate, award, deliver and audit procurement through configurable rules, controlled access and evidence-based decisions.

## 2. The problem

Procurement processes can be fragmented across paper files, spreadsheets, emails, messaging channels, manual approvals and public notices. This can make it difficult to:
- prove that all suppliers received equal information;
- protect bids before opening;
- enforce separation of duties;
- preserve evidence of opening, evaluation and approvals;
- track complaints and exceptions;
- connect planning, budget, procurement, contract, delivery and acceptance;
- produce a reliable audit trail across the complete procurement lifecycle.

The product must solve governance and traceability problems, not merely digitize tender advertisements.

## 3. Product proposition

Partnership Procurement Governance (PPG) will provide one controlled workflow and evidence record for procurement from planning to final delivery acceptance.

Its differentiation should come from:
- configurable organization-specific procurement policies;
- clear role separation and approval authority;
- sealed bid integrity and controlled opening;
- consistent communication of tender conditions and addenda;
- evidence-backed eligibility and evaluation;
- PF oversight and mandatory award approval under the initial FCP profile;
- two-stage delivery verification and acceptance;
- complaints, disclosure and audit records;
- tenant isolation and policy versioning.

## 4. Initial users and stakeholders

| User / stakeholder | Main need |
|---|---|
| Project Director (PD) | Plan and prepare procurement, control publication and DAO access authorization, participate in opening, and make final delivery acceptance |
| Partner Facilitator (PF) | Oversight, assigned reviews, continuation/cancellation decisions where policy assigns them, and mandatory award approval |
| Accountant / Finance Officer | Verify FCP payments and supplier DAO payment evidence, maintain financial records, and perform delivery quality verification |
| Opening Committee / FCP staff | Conduct and record the opening meeting, attendance, required-document read-out, prices and objections |
| Evaluator | Evaluate submissions using criteria fixed before opening and record evidence |
| Supplier | Find public tender information, register, pay applicable fees, submit its own bid/proforma, track status and access permitted disclosures |
| Organization Administrator | Manage organization users, roles and approved policy configuration without overriding procurement decisions |
| Platform Administrator | Maintain platform operations and tenant provisioning without routine access to confidential tenant procurement content |
| Organizational leadership / auditors | Review accountability, evidence, compliance and performance |

## 5. Product scope

### 5.1 Intended lifecycle coverage
1. Organization and policy setup.
2. Procurement planning and internal estimates.
3. Procurement method selection using an approved, versioned policy profile.
4. Tender or Proforma preparation and publication/issue.
5. Supplier registration and participation.
6. Fee and DAO evidence workflows as applicable.
7. Bid/proforma submission and deadline controls.
8. Tender opening, attendance, read-out and objections.
9. Eligibility review and evaluation.
10. PF oversight, continuation/cancellation review and award approval.
11. Contract/order records.
12. Delivery, quality verification and final acceptance.
13. Complaints/appeals and permitted disclosure.
14. Financial records, reporting and append-only audit history.

### 5.2 Initial exclusions
- Platform collection or custody of DAO funds paid directly to an FCP.
- Automatic AI selection of the winning supplier.
- Unapproved bank, tax, donor or government integrations.
- Blockchain as a default requirement.
- Automatic disclosure of every competitor document after tender close.
- Treating Compassion-specific settings as universal procurement law.

### 5.3 Work during network outages

*Added 12 Dec 2026. The Product Owner set this requirement on 30 Nov 2026, but no core document recorded it (now D-061, `DECISION_LOG.md` §2.10).*

PPG must support appropriate work during intermittent network outages, with safe synchronization when the connection returns. This is an established product requirement, not an optional feature.

- Not every workflow has to work offline.
- **Still OPEN:** which workflows work offline, data integrity, conflict resolution, device security and the synchronization boundaries (candidate 19 in `OPEN_ISSUES.md` §5.1).
- No offline capability exists in the current code.

## 6. Initial market and deployment context

- Initial design benchmark: Compassion International Rwanda FCP procurement practices.
- Proposed pilot: 11 Rwanda FCPs, subject to formal approval and operational readiness.
- Longer-term product direction: support other NGOs, churches, development organizations and institutions through configurable tenant policy profiles.
- Rwanda government requirements and relevant local obligations must be considered for the first context; international NGO standards and additional jurisdictions may be added after validation.

> **Note (12 Dec 2026):** PPG is developed and validated first through the Compassion Rwanda FCP pilot. It expands to other organizations only after that pilot succeeds (D-050).
>
> Scale context given by the Product Owner on 12 Dec 2026, for design and planning only:
>
> | Stage | Context |
> |---|---|
> | Pilot | 11 FCPs in Rwanda |
> | Possible expansion | 462 Compassion Rwanda FCPs |
> | Possible later | Uganda, Kenya and other contexts |
>
> None of these stages is authorized. The pilot needs written organizational authorization (`OI-004`).

## 7. Product success measures

Potential pilot metrics:
- procurement cycle time;
- number of bids and supplier participation rate;
- percentage of submissions complete at opening;
- percentage of decisions supported by recorded evaluation evidence;
- complaints, objections and compliance exceptions;
- supplier experience and ease of participation;
- publication and service cost per procurement;
- delivery verification and acceptance completion;
- unauthorized access attempts and security incidents;
- completeness of the audit trail.

Targets and baselines are OPEN and must be defined before the pilot.

> **Note (12 Dec 2026):** Performance, availability, accessibility and language targets are also undefined. See candidate 23 in `OPEN_ISSUES.md` §5.1.

## 8. Product principles

- Fairness, transparency and confidentiality must coexist.
- The same published conditions and amendments apply equally to participating suppliers.
- Internal budget estimates and sealed bid content are protected according to role and stage.
- The platform records decisions; authorized humans remain accountable for decisions.
- Each organization’s policy is configurable and versioned.
- A procurement record retains the policy version that governed it.
- A later policy update must not silently rewrite active or completed procurement records.

## 9. Product status

This vision is a working product direction. It is not a legal opinion, a confirmed organizational procurement policy, a commercial pricing approval or authorization to pilot.
