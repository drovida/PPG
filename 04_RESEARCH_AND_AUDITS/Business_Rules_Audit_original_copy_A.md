## Findings

### AUD-001 — Method-selection rules are mutually blocking

- **Severity:** Critical
- **Exact rule/section:** `BR-METH-01`, `BR-METH-02`, `BR-ORG-02`
- **Problem identified:** `BR-METH-01` is an INITIAL PROFILE with operative bands (below RWF 1,000,000 = Proforma; RWF 1,000,000 or more = Tender). `BR-METH-02` is OPEN — CRITICAL and says “Do not implement method selection until `OI-001` is closed.” `BR-ORG-02` is CONFIRMED and requires procurement methods and thresholds to be configurable. The document therefore simultaneously requires configurability, supplies an initial band set, and forbids implementation of method selection.
- **Why it matters:** Developers cannot determine whether to build method selection, whether `BR-METH-01` is usable, or whether any threshold may be enforced. This blocks a core procurement workflow and creates a direct route to hard-coding or inventing a method rule.
- **Recommended correction:** Clarify the precedence between `BR-ORG-02`, `BR-METH-01` and `BR-METH-02`. State whether `BR-METH-01` is a dormant initial-profile placeholder until `OI-001` closes, or whether two-method selection may be implemented while the third method remains blocked. Do not resolve the direct-purchase band without `OI-001`.
- **Correction type:** Requires human/policy decision; implementation clarification is technical.
- **Confidence:** High

---

### AUD-002 — PF award authority is CONFIRMED while the PF’s legal basis and limits are PROPOSED/OPEN

- **Severity:** Critical
- **Exact rule/section:** `BR-PF-01`, `BR-PF-02`, `BR-PF-07`, `BR-ORG-06`, `BR-ROLE-04`
- **Problem identified:** `BR-PF-02` is CONFIRMED: “Every award needs PF approval. No FCP-only approval path exists.” `BR-PF-07` is OPEN on the PF’s official title and exact limits of authority. `BR-ORG-06` is only PROPOSED that a PF acts on an FCP’s procurement “only through a recorded Oversight Agreement” listing users, FCPs and exact permissions. `BR-ROLE-04` is also only PROPOSED that a PF cannot also be an FCP user.
- **Why it matters:** A confirmed, mandatory approval gate depends on an actor whose authority basis, scope and conflict restriction are not confirmed. If `BR-ORG-06` is not implemented, the PF may have undefined or overbroad access. If it is implemented as proposed, a confirmed award approval rule may be blocked where no Oversight Agreement exists.
- **Recommended correction:** Identify the authoritative source for PF authority and state whether `BR-PF-02` is operationally dependent on `BR-ORG-06`. Keep `OI-027` and `OI-029` open. Do not convert the Oversight Agreement into a confirmed rule without policy evidence.
- **Correction type:** Requires human/policy decision; technical enforcement depends on it.
- **Confidence:** High

---

### AUD-003 — Post-freeze bid immutability is not absolute

- **Severity:** Critical
- **Exact rule/section:** `BR-BID-03`, `BR-BID-12`
- **Problem identified:** `BR-BID-03` is CONFIRMED: “At the deadline the bid is frozen. After that, no ordinary user can change, add or remove anything. The only exception is a formally authorized extension…” The qualifier “no ordinary user” leaves privileged, administrative, database or support access undefined. `BR-BID-12` addresses emergency access to sealed bids before opening, not post-freeze bid alteration.
- **Why it matters:** The integrity of sealed bids is the central control in Tender. An undefined privileged path permits post-deadline alteration without an extension, destroying auditability and supplier trust.
- **Recommended correction:** Add an explicit prohibition or tightly bounded exception covering all roles, including administrators, support staff and database operators. State who may authorize any exception, the evidence required, and the audit event. Do not create an exception without a policy decision.
- **Correction type:** Requires human/policy decision for any exception; technical for enforcement.
- **Confidence:** High

---

### AUD-004 — Opening record may disclose DAO-payer information to attending suppliers

- **Severity:** Critical
- **Exact rule/section:** `BR-OPN-01`, `BR-OPN-03`, `BR-OPN-04`, `BR-ROLE-06`, `BR-OPN-09`
- **Problem identified:** `BR-OPN-04` is CONFIRMED that the opening record holds “bank-verification status (never bank details).” `BR-OPN-01` is CONFIRMED that participating suppliers attend the opening, and `BR-OPN-03` requires required bid information to be read out and recorded. `BR-ROLE-06` is PROPOSED that, inside the FCP, only the Accountant and PD may see which suppliers bought or were authorized for the DAO. `BR-OPN-09` is OPEN on which opening records suppliers see immediately.
- **Why it matters:** “Bank-verification status” can reveal whether a supplier paid the DAO fee. If read out or shown at opening, it contradicts the confidentiality intent of `BR-ROLE-06` and may disclose supplier financial/eligibility status to competitors.
- **Recommended correction:** Define exactly what “bank-verification status” means in the opening record, who may see it, and whether it is read aloud. Reconcile with `BR-ROLE-06` and `BR-OPN-09`. If supplier visibility is intended, that requires an explicit policy decision.
- **Correction type:** Requires human/policy decision; technical redaction/enforcement.
- **Confidence:** High

---

### AUD-005 — Audit tamper-evidence is CONFIRMED in principle but only PROPOSED in implementation

- **Severity:** Critical
- **Exact rule/section:** `BR-AUD-03`, `BR-AUD-04`, `BR-AUD-01`
- **Problem identified:** `BR-AUD-03` is CONFIRMED that ordinary application roles cannot rewrite or delete audit history. `BR-AUD-04` is only PROPOSED that the application database account has no update/delete right on audit rows and that a hash chain plus scheduled verification exists. Without `BR-AUD-04`, a privileged database account or application defect could bypass the confirmed rule.
- **Why it matters:** A confirmed audit-integrity rule is not implementable or testable without the proposed technical control. Audit trails are a governance prerequisite for PF approvals, DAO verification, opening and award.
- **Recommended correction:** Either confirm the technical control in `BR-AUD-04` or state the minimum enforceable control that satisfies `BR-AUD-03`. Define which audit events are “sensitive” under `BR-AUD-01`.
- **Correction type:** Technical; confirmation of the control requires human/policy decision.
- **Confidence:** High

---

### AUD-006 — Label scheme is internally violated

- **Severity:** High
- **Exact rule/section:** §1; `BR-METH-02`, `BR-METH-05`, `BR-FEE-09`, `BR-MIN-06`, `BR-DEL-06`, `BR-NR-01`–`BR-NR-05`
- **Problem identified:** §1 states each rule has one label from a defined set. Several rules use compound or undefined labels: `BR-METH-02` “OPEN — CRITICAL”; `BR-METH-05` and `BR-DEL-06` “PROPOSED / VALIDATION REQUIRED”; `BR-FEE-09` “CONFIRMED DIRECTION; details OPEN”; `BR-MIN-06` “OPEN, with a PROPOSED safe default.” The `BR-NR-01`–`BR-NR-05` non-rules carry no label at all.
- **Why it matters:** Status drives whether a rule is testable, configurable, blocked or enforceable. Compound labels make automated status checks and governance reporting unreliable and allow a proposal to be mistaken for a confirmed rule.
- **Recommended correction:** Assign exactly one primary label per rule, or define compound-label semantics in §1. Label the `BR-NR` items explicitly as non-rules or confirmed prohibitions.
- **Correction type:** Editorial; label semantics may require governance decision.
- **Confidence:** High

---

### AUD-007 — DAO fund prohibition is absolute in one rule and conditional in another

- **Severity:** High
- **Exact rule/section:** `BR-FEE-04`, `BR-NR-02`
- **Problem identified:** `BR-FEE-04` is CONFIRMED: “The platform never collects, holds, escrows or processes DAO funds.” `BR-NR-02` says the platform must not process DAO funds “under the current FCP profile,” implying a future profile could permit it.
- **Why it matters:** The two statements have different scope. A developer could implement a configurable DAO-processing capability based on `BR-NR-02`, contradicting `BR-FEE-04`.
- **Recommended correction:** State whether `BR-FEE-04` is absolute for all tenants or only for the current FCP profile. If absolute, align `BR-NR-02`. If profile-specific, identify the authority and safeguards.
- **Correction type:** Requires human/policy decision.
- **Confidence:** High

---

### AUD-008 — Tender must state DAO fee while DAO fee amounts and channels are OPEN

- **Severity:** High
- **Exact rule/section:** `BR-PUB-06`, `BR-FEE-10`
- **Problem identified:** `BR-PUB-06` is CONFIRMED that a tender states “DAO fee and payment instructions.” `BR-FEE-10` is OPEN on amounts, payment channels, evidence types, reconciliation and receipts.
- **Why it matters:** A tender cannot be published compliantly if the DAO fee and payment instructions are not yet policy-defined. Implementers may invent placeholder amounts or channels, violating `BR-NR-03`.
- **Recommended correction:** State that `BR-PUB-06` is blocked for the DAO-fee field until `BR-FEE-10` is resolved, or define a non-numeric placeholder/publication gate. Do not invent amounts.
- **Correction type:** Requires human/policy decision; technical publication gate.
- **Confidence:** High

---

### AUD-009 — PD publication authority is CONFIRMED while “who may publish/approve” is OPEN

- **Severity:** High
- **Exact rule/section:** `BR-PLAN-01`, `BR-PLAN-02`, `BR-PLAN-08`
- **Problem identified:** `BR-PLAN-01` and `BR-PLAN-02` are CONFIRMED that the PD may create/update the plan and that the plan stays private until the PD publishes it. `BR-PLAN-08` is OPEN on who may approve, amend or publish long-term plans and what approval evidence is needed.
- **Why it matters:** If “long-term plans” are a subset of plans, the confirmed PD publication rule and the open approval rule may conflict. “Long-term plans” is undefined.
- **Recommended correction:** Define “long-term plan” and state whether `BR-PLAN-08` overrides, supplements or is separate from `BR-PLAN-01`/`BR-PLAN-02`.
- **Correction type:** Requires human/policy decision; editorial definition.
- **Confidence:** High

---

### AUD-010 — Proforma approval path is described as configured while the approval rule is OPEN

- **Severity:** High
- **Exact rule/section:** `BR-PRO-02`, `BR-PRO-05`
- **Problem identified:** `BR-PRO-02` is INITIAL PROFILE that, within plan price, the “configured approval path” applies. `BR-PRO-05` is OPEN on approvals when within plan price.
- **Why it matters:** The initial profile presumes an approval path that is not defined. Implementers cannot build or test the Proforma workflow without inventing approvers or defaulting to no approval.
- **Recommended correction:** Keep `BR-PRO-05` open and state that `BR-PRO-02` cannot be operationally enforced until the approval path is configured/decided. Do not treat “configured approval path” as an existing rule.
- **Correction type:** Requires human/policy decision.
- **Confidence:** High

---

### AUD-011 — Equal-information rule says “all suppliers,” clarification rule says only DAO-authorized suppliers

- **Severity:** High
- **Exact rule/section:** `BR-PUB-01`, `BR-PUB-08`, `BR-FEE-09`
- **Problem identified:** `BR-PUB-01` is CONFIRMED that all suppliers get the same requirements, clarifications, amendments and deadlines. `BR-PUB-08` is PROPOSED that answers and amendments go to all DAO-authorized suppliers. `BR-FEE-09` says open tenders can be viewed publicly and the public notice stays visible to everyone.
- **Why it matters:** A supplier who has not purchased DAO access may be a “supplier” for `BR-PUB-01` but not receive clarifications under `BR-PUB-08`. This creates unequal information and a potential complaint ground.
- **Recommended correction:** Define the population entitled to clarifications and state how public-notice-only suppliers receive equal information. Reconcile `BR-PUB-01`, `BR-PUB-08` and `BR-FEE-09`.
- **Correction type:** Requires human/policy decision.
- **Confidence:** High

---

### AUD-012 — “Open tenders viewed publicly” and “activated tenders” are undefined and conflict with public-notice/DAO split

- **Severity:** High
- **Exact rule/section:** `BR-FEE-09`, `BR-PUB-07`, `BR-NR-04`
- **Problem identified:** `BR-FEE-09` is CONFIRMED DIRECTION that “Open tenders can be viewed publicly” and that access to “activated tenders” needs registration and a monthly subscription. `BR-PUB-07` is PROPOSED that two content levels exist: a public notice and the DAO full dossier. `BR-NR-04` says a public tender page does not mean public access to sealed bids, supplier identities, internal budgets or confidential documents.
- **Why it matters:** “Open tender,” “activated tender” and “viewed publicly” are undefined. Developers may expose the full dossier publicly, or may restrict the public notice behind subscription, contrary to `BR-FEE-09`’s equal-treatment statement.
- **Recommended correction:** Define “open tender,” “activated tender,” and exactly what is publicly viewable. Reconcile with `BR-PUB-07` and `BR-NR-04`. Keep subscription price, duration, exemptions, refunds and legal terms open under `OI-015`/`OI-031`.
- **Correction type:** Requires human/policy decision; technical access control.
- **Confidence:** High

---

### AUD-013 — Method threshold currency and tenant currency are not reconciled

- **Severity:** High
- **Exact rule/section:** `BR-METH-01`, `BR-METH-05`, `BR-ORG-02`
- **Problem identified:** `BR-METH-01` states thresholds in RWF. `BR-METH-05` is PROPOSED/VALIDATION REQUIRED that the method is chosen from the total estimated value “in the tenant currency.” No conversion rate, rounding rule, effective date or treatment of non-RWF tenants is defined.
- **Why it matters:** A non-RWF tenant could route a procurement to the wrong method. Rounding at a boundary can create a gap or overlap similar to the defect identified in `BR-METH-02`.
- **Recommended correction:** Define the threshold currency, conversion source/date, rounding method and boundary inclusivity. Keep `OI-032` open.
- **Correction type:** Requires human/policy decision; technical implementation.
- **Confidence:** High

---

### AUD-014 — Freeze job failure has retry but no escalation or fallback state

- **Severity:** High
- **Exact rule/section:** `BR-BID-07`, `BR-BID-03`, `BR-BID-10`
- **Problem identified:** `BR-BID-07` is PROPOSED that the freeze is a scheduled job that retries until done and is audited. No rule states what happens if the job repeatedly fails, whether bids remain editable, who is alerted, or whether the deadline is extended. `BR-BID-10` is OPEN on outage procedure.
- **Why it matters:** A failed freeze can leave bids editable after the deadline, directly defeating `BR-BID-03`.
- **Recommended correction:** Define a fail-safe state: bids become non-editable on server deadline regardless of job status, or an explicit incident procedure with alerts and evidence. Do not decide outage policy without `OI-019`/`OI-020`.
- **Correction type:** Technical for fail-safe; policy for outage handling.
- **Confidence:** High

---

### AUD-015 — Core separation-of-duties controls are only PROPOSED

- **Severity:** High
- **Exact rule/section:** `BR-ROLE-03`, `BR-ROLE-04`, `BR-FEE-06`, `BR-FEE-07`, `BR-DEL-03`
- **Problem identified:** `BR-FEE-06`/`BR-FEE-07` and `BR-DEL-03` are CONFIRMED separate steps. But the enforcement rule that the same user cannot perform both steps of a separate-control pair is only PROPOSED in `BR-ROLE-03`. `BR-ROLE-04` (PF cannot also be FCP user) is also only PROPOSED.
- **Why it matters:** The confirmed steps exist, but the rule preventing one person from performing both is not confirmed. A single user could verify DAO payment and authorize DAO access, or perform Quality Verification and Final Acceptance, unless the proposal is implemented.
- **Recommended correction:** Clarify whether `BR-ROLE-03`/`BR-ROLE-04` are mandatory controls or optional tenant settings. If mandatory, confirm them; if optional, state the risk acceptance authority.
- **Correction type:** Requires human/policy decision.
- **Confidence:** High

---

### AUD-016 — No authentication, session, encryption or key-management rules

- **Severity:** High
- **Exact rule/section:** `BR-ROLE-01`, `BR-ROLE-02`, `BR-BID-05`, `BR-BID-11`
- **Problem identified:** `BR-ROLE-01` confirms authorization enforcement in application, API, database and file storage. `BR-ROLE-02` points to `SECURITY_GOVERNANCE.md` §2 for role restrictions. The document contains no rule on authentication strength, MFA, session expiry, credential storage, encryption at rest/in transit, key management for sealed bids, or supplier account takeover.
- **Why it matters:** Authorization without authentication and cryptographic key management is incomplete. Sealed-bid integrity depends on key management that is only referenced externally.
- **Recommended correction:** Add or explicitly cross-reference confirmed security rules for authentication, session management, encryption and bid-key custody. If `SECURITY_GOVERNANCE.md` is authoritative, pin its version and state precedence.
- **Correction type:** Technical; confirmation requires policy/security decision.
- **Confidence:** High

---

### AUD-017 — No supplier registration, identity or eligibility verification rule before bidding

- **Severity:** High
- **Exact rule/section:** `BR-BID-01`, `BR-ORG-02`, `BR-PUB-06`, `BR-MIN-01`
- **Problem identified:** `BR-BID-01` confirms only that a supplier with verified DAO payment and PD authorization may submit a Tender bid. `BR-ORG-02` says eligibility documents are configurable, and `BR-PUB-06` requires required supplier documents and eligibility to be stated. No rule states who verifies supplier registration, identity, eligibility documents, when verification occurs, what happens if verification fails, or how a supplier appeals.
- **Why it matters:** “Authorized supplier” in `BR-MIN-01` depends on an undefined verification process. Ineligible suppliers could submit, or eligible suppliers could be excluded without a recorded decision.
- **Recommended correction:** Add a supplier registration/eligibility verification rule or explicitly mark it OPEN. Do not invent document lists or verification authorities.
- **Correction type:** Requires human/policy decision.
- **Confidence:** High

---

### AUD-018 — “Never exposed … by default” is contradictory

- **Severity:** High
- **Exact rule/section:** `BR-PLAN-04`, `BR-PLAN-09`
- **Problem identified:** `BR-PLAN-04` is CONFIRMED that internal plan prices are “never exposed to suppliers by default, in screens, documents, notifications, exports or APIs.” The phrase “never … by default” is internally contradictory: either exposure is prohibited, or a default can be changed.
- **Why it matters:** A developer could implement a tenant setting that exposes plan prices, relying on “by default.” This would defeat the confidentiality control in `BR-PLAN-04` and `BR-PLAN-09`.
- **Recommended correction:** State whether supplier exposure of internal plan prices is absolutely prohibited or configurable. If configurable, state who may enable it and what warnings/audit apply.
- **Correction type:** Requires human/policy decision; editorial clarification.
- **Confidence:** High

---

### AUD-019 — Complaint standstill and effect on award are OPEN while award approval is CONFIRMED

- **Severity:** High
- **Exact rule/section:** `BR-CMP-01`, `BR-CMP-05`, `BR-PF-02`
- **Problem identified:** `BR-CMP-01` is CONFIRMED that suppliers can complain or appeal within a configured period. `BR-CMP-05` is OPEN on deadlines, reviewer, escalation, decision authority, standstill period and effect on award or contract. `BR-PF-02` is CONFIRMED that every award needs PF approval, but no rule states whether an award may be approved or notified while a complaint is open.
- **Why it matters:** The platform could award and notify before complaint resolution, making the appeal ineffective. This is a governance and legal-risk gap.
- **Recommended correction:** Add a rule that award notification is blocked or stayed while a complaint is within the configured period, unless policy explicitly permits otherwise. Keep `OI-009` open for the policy details.
- **Correction type:** Requires human/policy decision; technical enforcement.
- **Confidence:** High

---

### AUD-020 — `BR-DEL-06` reopens a CONFIRMED delivery decision and risks separation of duties

- **Severity:** High
- **Exact rule/section:** `BR-DEL-03`, `BR-DEL-04`, `BR-DEL-06`, `BR-ROLE-03`
- **Problem identified:** `BR-DEL-03` is CONFIRMED that Stage 1 Quality Verification is by the Accountant and Stage 2 Final Acceptance is by the PD. `BR-DEL-06` is PROPOSED / VALIDATION REQUIRED and interprets earlier wording (“Accountant verifies together with the PD”) to mean the two may inspect together but each records their own decision. This reopens a confirmed rule and may blur the separation-of-duties pair in `BR-ROLE-03(b)`.
- **Why it matters:** If the PD participates in the Accountant’s Quality Verification, the independence of the second decision is weakened. The document does not identify evidence that the confirmed rule is wrong.
- **Recommended correction:** Treat `BR-DEL-06` as a clarification of inspection logistics only, not as a change to `BR-DEL-03`. Explicitly state that joint inspection does not merge records or approvals. If a rule change is intended, identify the evidence and impact before changing `BR-DEL-03`.
- **Correction type:** Requires human/policy decision; editorial clarification.
- **Confidence:** High

---

### AUD-021 — `BR-ROLE-02` depends on an unpinned external document

- **Severity:** Medium
- **Exact rule/section:** `BR-ROLE-02`
- **Problem identified:** `BR-ROLE-02` is CONFIRMED that each role keeps the restrictions in `SECURITY_GOVERNANCE.md` §2. The referenced document and version are not supplied or pinned.
- **Why it matters:** The operative role restrictions can change outside this baseline without a rule ID, version record or audit trail. Testers cannot verify `BR-ROLE-02` from `BUSINESS_RULES.md` alone.
- **Recommended correction:** Pin the referenced version and state that changes to `SECURITY_GOVERNANCE.md` §2 require a corresponding change note here. Alternatively, import the role restriction matrix into this document by ID.
- **Correction type:** Editorial/governance; technical for version control.
- **Confidence:** High

---

### AUD-022 — Tie-break rule is PROPOSED with no blocked/default behavior

- **Severity:** Medium
- **Exact rule/section:** `BR-EVAL-05`, `BR-ORG-09`
- **Problem identified:** `BR-EVAL-05` is PROPOSED that tie-breaking follows the configured rule. `BR-ORG-09` is PROPOSED that the profile can hold a tie-break rule. No rule states what happens if no tie-break rule is configured, or whether evaluation is blocked.
- **Why it matters:** An unconfigured tie can lead to an ad hoc or invented decision, contrary to `BR-NR-03`.
- **Recommended correction:** State that evaluation/award is blocked until a tie-break rule is configured, or define a non-substantive escalation path. Do not invent a tie-break method.
- **Correction type:** Requires human/policy decision; technical blocking.
- **Confidence:** High

---

### AUD-023 — `BR-PUB-04` states specific numbers under VALIDATION REQUIRED

- **Severity:** Medium
- **Exact rule/section:** `BR-PUB-04`, `BR-PUB-05`
- **Problem identified:** `BR-PUB-04` is VALIDATION REQUIRED but records “at least twice” and “opening is after two weeks.” `BR-PUB-05` says no values are enforced until `OI-003` is closed.
- **Why it matters:** Implementers may treat the numbers in `BR-PUB-04` as approved defaults. The status label says they are not.
- **Recommended correction:** Rephrase `BR-PUB-04` as an unvalidated earlier note, not an operative value, or add an explicit “not enforceable” marker to the numbers.
- **Correction type:** Editorial.
- **Confidence:** High

---

### AUD-024 — Complaint period is CONFIRMED as “configured” while the period is OPEN

- **Severity:** Medium
- **Exact rule/section:** `BR-CMP-01`, `BR-CMP-05`
- **Problem identified:** `BR-CMP-01` is CONFIRMED that suppliers can complain within a configured period. `BR-CMP-05` is OPEN on deadlines.
- **Why it matters:** If no period is configured, the confirmed right has no operative window. The system may accept complaints indefinitely or reject them by default.
- **Recommended correction:** State that the complaint function is blocked or uses an explicit policy-set period; do not default to a number. Keep `OI-009` open.
- **Correction type:** Requires human/policy decision.
- **Confidence:** High

---

### AUD-025 — Opening report ownership is ambiguous between confirmed and proposed rules

- **Severity:** Medium
- **Exact rule/section:** `BR-OPN-06`, `BR-OPN-07`, `BR-OPN-08`
- **Problem identified:** `BR-OPN-06` is CONFIRMED that the PD takes part in the opening and sends the report to the PF. `BR-OPN-07` is PROPOSED that the Opening Committee records attendance, findings, objections and minutes, and the PD reviews, finalizes and submits the report. `BR-OPN-08` is OPEN on committee members, chair, quorum and signatures.
- **Why it matters:** It is unclear who creates the record, who may edit it before finalization, and whether the PD can finalize without a quorum. This affects audit evidence for the opening.
- **Recommended correction:** Clarify whether the committee or the PD is the record owner, and what happens if the committee is incomplete. Keep `OI-013` open.
- **Correction type:** Requires human/policy decision; editorial.
- **Confidence:** High

---

### AUD-026 — “Sensitive actions” in the audit rule is undefined

- **Severity:** Medium
- **Exact rule/section:** `BR-AUD-01`, `BR-AUD-02`
- **Problem identified:** `BR-AUD-01` is CONFIRMED that “sensitive actions” create audit events. The term is not defined. `BR-AUD-02` defines event fields, not the event list.
- **Why it matters:** Developers may log too little or too much. Testers cannot verify completeness of the audit trail.
- **Recommended correction:** Add a minimum event catalogue or a cross-reference to a versioned audit-event list. Do not infer events from the narrative alone.
- **Correction type:** Technical/editorial; event selection may require governance decision.
- **Confidence:** High

---

### AUD-027 — “Same or similar items” in split-purchase flagging is undefined

- **Severity:** Medium
- **Exact rule/section:** `BR-METH-07`
- **Problem identified:** `BR-METH-07` is PROPOSED that the system flags several procurements for “the same or similar items” in a set period. “Same or similar” and the period (`OI-032`) are undefined.
- **Why it matters:** Flagging is not testable and may be inconsistent across tenants. Because it is a flag, not a block, inconsistent flagging weakens oversight reporting.
- **Recommended correction:** Define matching criteria (item code, category, description similarity, supplier) or mark the matching method OPEN. Do not set the period without `OI-032`.
- **Correction type:** Requires human/policy decision; technical matching.
- **Confidence:** High

---

### AUD-028 — Emergency sealed-bid access controls are underspecified

- **Severity:** Medium
- **Exact rule/section:** `BR-BID-12`, `BR-ROLE-05`
- **Problem identified:** `BR-BID-12` is PROPOSED that emergency access requires “at least a written reason, two approvers, a short time limit, full audit and notice to the PF.” It does not define who the two approvers must be, what “short” means, how notice is given, or whether the Auditor role may use emergency access.
- **Why it matters:** An emergency-access backdoor can become a routine bypass if the controls are not testable. `BR-ROLE-05` says the Auditor cannot see sealed bids before opening, which may conflict with an emergency-access grant.
- **Recommended correction:** Define approver roles, maximum duration, revocation, notice timing and interaction with `BR-ROLE-05`. Keep `OI-018` open.
- **Correction type:** Requires human/policy decision; technical enforcement.
- **Confidence:** High

---

### AUD-029 — “Optional” profile items are ambiguous

- **Severity:** Medium
- **Exact rule/section:** `BR-ORG-09`
- **Problem identified:** `BR-ORG-09` is PROPOSED that the profile can hold bid validity period, bid security, performance guarantee “(all optional),” tie-break rule, time zone, languages, notification channels, conflict-of-interest rules, split-purchase settings.
- **Why it matters:** “Optional” could mean optional to configure, optional to enforce, or optional for the supplier. These have different implementation and legal consequences.
- **Recommended correction:** State for each item whether it is optional to configure, whether absence blocks a workflow, and what the supplier-facing consequence is.
- **Correction type:** Editorial; policy for each item.
- **Confidence:** Medium

---

### AUD-030 — Duplicate award-approval rule creates maintenance risk

- **Severity:** Low
- **Exact rule/section:** `BR-PF-02`, `BR-DEL-01`
- **Problem identified:** `BR-DEL-01` repeats `BR-PF-02` verbatim in substance (“Every award needs PF approval”).
- **Why it matters:** If one is amended and the other is not, the baseline will contain contradictory award rules.
- **Recommended correction:** Replace `BR-DEL-01` with a cross-reference to `BR-PF-02`, or state that `BR-DEL-01` is a pointer only.
- **Correction type:** Editorial.
- **Confidence:** High

---

### AUD-031 — No delegation/backup rule when separation of duties blocks a small organization

- **Severity:** High
- **Exact rule/section:** `BR-ROLE-03`, `BR-FEE-06`, `BR-FEE-07`, `BR-DEL-03`
- **Problem identified:** `BR-ROLE-03` is PROPOSED that one user may hold multiple roles but cannot perform both steps of a separate-control pair. No rule provides for absence, leave, incapacity or a one-person FCP. The system blocks the second step and tells the user another person must do it.
- **Why it matters:** A small FCP may be unable to complete DAO authorization or delivery acceptance. Operational pressure may lead to shared accounts or informal overrides, defeating the control.
- **Recommended correction:** Add an explicit delegation/backup rule or mark it OPEN. Do not invent a delegation authority.
- **Correction type:** Requires human/policy decision.
- **Confidence:** High

---

### AUD-032 — “Authorized users” and comparison rounding are undefined

- **Severity:** Medium
- **Exact rule/section:** `BR-EVAL-04`, `BR-PLAN-05`, `BR-PLAN-06`
- **Problem identified:** `BR-EVAL-04` is CONFIRMED that “authorized users” see per-bid difference from plan price, percentage above/below, lowest qualifying bid, etc. “Authorized users” is not defined, and no rounding or currency rule is stated for percentages.
- **Why it matters:** The comparison view could expose plan prices to users who should not see them, or produce inconsistent percentage calculations.
- **Recommended correction:** Define the role/permission set for `BR-EVAL-04` and the rounding/currency method. Cross-reference `BR-PLAN-06` logging.
- **Correction type:** Technical/editorial; role definition may require policy.
- **Confidence:** High

---

### AUD-033 — Bid currency is not defined relative to plan currency

- **Severity:** High
- **Exact rule/section:** `BR-EVAL-04`, `BR-METH-05`, `BR-PUB-06`
- **Problem identified:** `BR-EVAL-04` compares bid price with plan price. `BR-METH-05` uses tenant currency for method value. No rule states the required bid currency, whether suppliers may bid in another currency, or how conversion/rounding is handled for comparison and award.
- **Why it matters:** A bid in a different currency cannot be reliably compared with the internal plan price or ranked against other bids.
- **Recommended correction:** Define bid currency and conversion rules, or mark the issue OPEN. Do not assume the tenant currency.
- **Correction type:** Requires human/policy decision; technical implementation.
- **Confidence:** High

---

### AUD-034 — Bid integrity evidence is expressed as an example, not a requirement

- **Severity:** Medium
- **Exact rule/section:** `BR-BID-05`, `BR-BID-08`
- **Problem identified:** `BR-BID-05` is CONFIRMED that the system keeps bid versions and integrity evidence “(for example a cryptographic hash).” `BR-BID-08` requires a receipt with version, server time and hash.
- **Why it matters:** “For example” weakens the requirement. A developer could implement a weaker integrity mechanism while claiming compliance.
- **Recommended correction:** State the minimum integrity mechanism or state that the mechanism is a security-design decision referenced in `SECURITY_GOVERNANCE.md`.
- **Correction type:** Technical/editorial.
- **Confidence:** High

---

### AUD-035 — “Fully logged” in DAO-payer visibility is undefined

- **Severity:** Medium
- **Exact rule/section:** `BR-ROLE-06`, `BR-PLAN-06`
- **Problem identified:** `BR-ROLE-06` is PROPOSED that the Accountant’s and PD’s views of DAO purchasers are “fully logged.” `BR-PLAN-06` is CONFIRMED that access to internal plan prices and “sensitive procurement information” is logged, but “sensitive procurement information” is undefined.
- **Why it matters:** Logging cannot be tested for completeness. A view may be logged without recording which records were viewed or why.
- **Recommended correction:** Define the log fields and the list of sensitive information categories. Cross-reference `BR-AUD-02`.
- **Correction type:** Technical/editorial.
- **Confidence:** Medium

---

### AUD-036 — Oversight Agreement has no revocation, expiry or review rule

- **Severity:** Medium
- **Exact rule/section:** `BR-ORG-06`
- **Problem identified:** `BR-ORG-06` is PROPOSED that a PF acts only through a recorded Oversight Agreement listing users, FCPs and exact permissions. No rule covers amendment, expiry, revocation, periodic review or effect on in-flight procurements.
- **Why it matters:** A stale agreement could leave a PF with access after the oversight relationship ends.
- **Recommended correction:** Add revocation/expiry/review requirements or mark them OPEN under `OI-029`.
- **Correction type:** Requires human/policy decision.
- **Confidence:** High

---

### AUD-037 — PF decision has no deadline or escalation

- **Severity:** Medium
- **Exact rule/section:** `BR-PF-03`, `BR-PF-05`, `BR-PF-07`
- **Problem identified:** `BR-PF-03` and `BR-PF-05` require the PF to record decision, reason and time, but no rule sets a decision deadline, reminder, escalation or consequence of PF inaction.
- **Why it matters:** Procurements can stall indefinitely at the PF gate, with no auditable escalation path.
- **Recommended correction:** Add an SLA/escalation rule or mark it OPEN. Do not invent a deadline.
- **Correction type:** Requires human/policy decision.
- **Confidence:** High

---

### AUD-038 — Disclosure is CONFIRMED but disclosure logging is only PROPOSED

- **Severity:** Medium
- **Exact rule/section:** `BR-CMP-04`, `BR-CMP-07`
- **Problem identified:** `BR-CMP-04` is CONFIRMED that post-tender disclosure follows organization policy and protects personal data, bank details, identity documents and confidential business information. `BR-CMP-07` is PROPOSED that every disclosure is logged.
- **Why it matters:** A confirmed disclosure control without confirmed logging cannot be audited or investigated.
- **Recommended correction:** Confirm the logging requirement or state the minimum audit event that satisfies `BR-AUD-01`.
- **Correction type:** Technical; confirmation may require policy.
- **Confidence:** High

---

### AUD-039 — Multi-tenant isolation is CONFIRMED but supplier/tenant scoping is only PROPOSED

- **Severity:** High
- **Exact rule/section:** `BR-ORG-01`, `BR-ORG-05`, `BR-ORG-07`
- **Problem identified:** `BR-ORG-01` is CONFIRMED that tenants have isolated users, records, policy settings and financial data. `BR-ORG-05` (each FCP is its own tenant) and `BR-ORG-07` (one supplier account scoped per tenant; one tenant cannot see a supplier’s activity with another tenant) are only PROPOSED.
- **Why it matters:** The confirmed isolation promise depends on an unconfirmed tenant model and supplier-scoping rule. If `BR-ORG-07` is not implemented, cross-tenant supplier data leakage is possible.
- **Recommended correction:** State whether `BR-ORG-01` is enforceable without `BR-ORG-05`/`BR-ORG-07`. Keep `OI-030` open.
- **Correction type:** Requires human/policy decision; technical enforcement.
- **Confidence:** High

---

### AUD-040 — Opening role is undefined

- **Severity:** Medium
- **Exact rule/section:** `BR-BID-11`, `BR-OPN-08`, `BR-ROLE-02`
- **Problem identified:** `BR-BID-11` is PROPOSED that bid content is released only when an authorized opening session is started by “a user with the opening role.” The opening role is not defined in this document, and `BR-OPN-08` is OPEN on committee members and chair.
- **Why it matters:** Without a defined role, the release control in `BR-BID-11` cannot be implemented or tested.
- **Recommended correction:** Define the opening role and appointment process, or cross-reference `SECURITY_GOVERNANCE.md` §2 with a pinned version. Keep `OI-013` open.
- **Correction type:** Requires human/policy decision; technical enforcement.
- **Confidence:** High

---

### AUD-041 — Public-notice sufficiency test is not measurable

- **Severity:** Medium
- **Exact rule/section:** `BR-PUB-07`
- **Problem identified:** `BR-PUB-07` is PROPOSED that the public notice has “at least what a supplier needs to decide to buy the DAO.” This is not a testable criterion.
- **Why it matters:** Different administrators will publish different content; suppliers may lack information to decide whether to pay for DAO access. This weakens equal treatment.
- **Recommended correction:** Define the minimum public-notice fields, or state that the field list is a policy setting under `OI-031`.
- **Correction type:** Requires human/policy decision; editorial.
- **Confidence:** High

---

### AUD-042 — Fee verification method is undefined

- **Severity:** High
- **Exact rule/section:** `BR-FEE-05`, `BR-FEE-08`
- **Problem identified:** `BR-FEE-05` is CONFIRMED that the Accountant verifies whether the DAO payment reached the FCP bank account, and that a slip or screenshot alone is not proof. `BR-FEE-08` is PROPOSED that verification records hold no bank login details or balances. No rule states how verification occurs: bank integration, read-only statement, manual confirmation by an authorized bank officer, or other.
- **Why it matters:** The confirmed control cannot be implemented or tested without a verification mechanism. Manual workarounds may accept slips, contradicting `BR-FEE-05`.
- **Recommended correction:** Define acceptable verification evidence and method, or mark the method OPEN. Do not assume bank API access.
- **Correction type:** Requires human/policy decision; technical integration.
- **Confidence:** High

---

### AUD-043 — `BR-MIN-06` uses an undefined compound status and has no exit condition

- **Severity:** Medium
- **Exact rule/section:** `BR-MIN-06`, `BR-MIN-02`
- **Problem identified:** `BR-MIN-06` is “OPEN, with a PROPOSED safe default.” It says bids stay sealed and the procurement waits in Cancellation Review until `OI-002` is decided. No rule defines who places it in Cancellation Review, what the supplier sees, whether the procurement can be cancelled, or whether the waiting state has a deadline.
- **Why it matters:** “Waits in Cancellation Review” is not a defined workflow state in the document, and the compound label is not part of the label scheme.
- **Recommended correction:** Define the waiting state, its visibility, its audit event and its exit paths, or mark those as OPEN. Do not decide the <3-bid opening question.
- **Correction type:** Requires human/policy decision; technical workflow.
- **Confidence:** High

---

### AUD-044 — `BR-ORG-08` activation gate may conflict with `BR-METH-01` initial profile

- **Severity:** Medium
- **Exact rule/section:** `BR-ORG-08`, `BR-METH-01`, `BR-METH-02`
- **Problem identified:** `BR-ORG-08` is PROPOSED that a policy profile cannot be activated unless its method bands are complete: no gaps, no overlaps, and every boundary stated as inclusive or exclusive. `BR-METH-01` states bands using “below” and “or more,” which are boundary-stated, but `BR-METH-02` records that earlier notes have a gap and overlap. It is not stated whether the initial profile is exempt or whether it must pass `BR-ORG-08`.
- **Why it matters:** The initial profile may fail the proposed activation gate, or the gate may be bypassed for the first tenant.
- **Recommended correction:** State whether `BR-ORG-08` applies to INITIAL PROFILE settings and what happens if the initial profile is invalid.
- **Correction type:** Requires human/policy decision; technical validation.
- **Confidence:** Medium

---

### AUD-045 — No rule on supplier notification content or timing after award

- **Severity:** Medium
- **Exact rule/section:** `BR-PF-06`, `BR-CMP-06`, `BR-PF-03`
- **Problem identified:** `BR-PF-06` is PROPOSED that after the award decision all participating suppliers are notified as disclosure policy allows. No rule defines what is notified, when, to whom, or whether unsuccessful suppliers receive reasons.
- **Why it matters:** Notification is a key transparency and complaint trigger. Without a rule, suppliers may receive inconsistent information.
- **Recommended correction:** Define the minimum notification content and timing, or mark it OPEN under `OI-010`. Do not invent a standstill period.
- **Correction type:** Requires human/policy decision.
- **Confidence:** High

---

## A. The five most important findings

1. **AUD-001 — Critical:** `BR-METH-01`, `BR-METH-02` and `BR-ORG-02` are mutually blocking on method selection and thresholds. Core workflow cannot be implemented safely.
2. **AUD-002 — Critical:** `BR-PF-02` confirms that every award needs PF approval, while the PF’s authority basis (`BR-ORG-06`), limits (`BR-PF-07`) and conflict restriction (`BR-ROLE-04`) are PROPOSED or OPEN.
3. **AUD-003 — Critical:** `BR-BID-03` freezes bids against “ordinary users” only; privileged/admin post-deadline alteration is not prohibited.
4. **AUD-004 — Critical:** `BR-OPN-04` opening records include “bank-verification status,” while suppliers attend the opening (`BR-OPN-01`) and `BR-ROLE-06` intends DAO-payer confidentiality.
5. **AUD-005 — Critical:** `BR-AUD-03` confirms tamper-resistant audit history, but the enforcing database/hash-chain control is only PROPOSED in `BR-AUD-04`.

---

## B. Issues that must remain OPEN

The following must remain OPEN or unenforced until a human/policy decision is recorded. They must not be converted into confirmed rules by this audit:

- `OI-001` — method/threshold conflict, direct purchase, gap/overlap.
- `OI-002` — fewer than three bids, zero eligibility, withdrawal, late submission, disputed eligibility.
- `OI-003` — radio announcements, counting method, minimum days, proof, amendment effect.
- `OI-005`, `OI-006` — fees, payment channels, reconciliation, refunds, receipts, cancellation fee treatment.
- `OI-007` — Proforma approvals within plan and invitation scope.
- `OI-008` — amendment approval, deadline extension, notice period, equal-notice evidence.
- `OI-009` — complaint deadlines, reviewer, escalation, standstill, effect on award/contract.
- `OI-010` — opening-record supplier visibility; disclosure package, competitor price data, redaction, access duration.
- `OI-011` — retention, archive, legal hold, disposal.
- `OI-012` — failed-inspection remedies.
- `OI-013` — opening committee membership, chair, quorum, checklist, signatures, non-attending supplier.
- `OI-014` — plan publication scope; long-term plan approval/amendment/publication.
- `OI-015`, `OI-031` — subscription meaning/price/duration/exemptions/refunds/legal terms; public-notice vs DAO split.
- `OI-018` — emergency sealed-bid access.
- `OI-019`, `OI-020` — late submission, outage procedure, file-size limits, large-file exception.
- `OI-027` — PF official title and exact authority limits.
- `OI-029`, `OI-030` — Oversight Agreement form; FCP tenant structure.
- `OI-032` — method value basis; split-purchase period.
- `OI-033` — opening attendance mode.
- `OI-036`, `OI-038` — withdrawal consequences; conflict-of-interest policy; evaluator appointment/scoring/clarification/delegation.
- `OI-039` — joint inspection vs separate delivery decisions.

Also remain OPEN because this audit identifies no policy evidence: post-freeze privileged-access exception, authentication/encryption standards, supplier eligibility verification, delegation/backup for small FCPs, bid currency conversion, and PF decision SLA.

---

## C. Rules that are already clear and should not be changed

Subject to the cross-document and dependency caveats above, the following are clear enough to retain without amendment:

- `BR-ORG-01` — multi-tenant isolation principle.
- `BR-ORG-03`, `BR-ORG-04` — policy versioning and no silent retroactive change.
- `BR-ROLE-01` — permissions enforced in application, API, database and file storage; interface hiding is not security.
- `BR-PLAN-03` — suppliers cannot see an unpublished plan.
- `BR-PUB-02`, `BR-PUB-03` — transport-cost and transport-arrangement equality rules.
- `BR-BID-02` — supplier may submit/update its own bid before deadline.
- `BR-BID-04` — no unauthorized role may read sealed bid content before authorized opening.
- `BR-BID-06` — suppliers cannot see competitors’ bids or identities during bidding.
- `BR-FEE-03` — supplier pays Tender DAO fee directly to the FCP bank account, not the platform.
- `BR-FEE-05` — a slip or screenshot alone is not proof of DAO receipt.
- `BR-FEE-06`, `BR-FEE-07` — PD separately grants DAO access; verification and authorization are separate records/actions.
- `BR-PF-04` — PF cannot change frozen prices, edit bids, change opening records or delete reports.
- `BR-DEL-03`, `BR-DEL-04`, `BR-DEL-05` — two separate delivery decisions; PD final acceptance required; separate records.
- `BR-AUD-02` — audit event fields are clear.
- `BR-NR-01` — AI must not select the winning supplier.
- `BR-NR-03` — missing/unclear policy is not permission to invent a default.
- `BR-NR-05` — sealed bid content is never sent to external AI before opening; post-opening requires written approval and data-protection review; AI output is labelled and never sole evidence.

---

## D. Overall assessment

**Not ready.**

The document has a strong rule-ID structure and several clear, well-stated controls. However, it is not implementation-ready or governance-ready because:

- core method selection is internally blocked (`AUD-001`);
- mandatory PF award approval rests on an unconfirmed PF authority model (`AUD-002`);
- sealed-bid immutability has an undefined privileged path (`AUD-003`);
- opening confidentiality and DAO-payer visibility conflict (`AUD-004`);
- audit tamper-evidence is confirmed in principle but proposed in implementation (`AUD-005`);
- several confirmed rules depend on OPEN policy values, especially DAO fees, complaint standstill, Proforma approvals and plan publication (`AUD-008`, `AUD-009`, `AUD-010`, `AUD-019`);
- essential security controls for authentication, encryption, supplier verification, bid currency and small-organization delegation are absent (`AUD-016`, `AUD-017`, `AUD-031`, `AUD-033`).

The document should return to the policy owner for resolution of the critical contradictions and confirmation of the proposed control rules before development proceeds beyond non-operative scaffolding.