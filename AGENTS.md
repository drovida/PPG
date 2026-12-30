# AGENTS.md — Shared PPG Agent Rules

1. Product identity is Partnership Procurement Governance (PPG).
2. Read `PROJECT_CONSTITUTION.md` before work; it is the highest project-level authority.
3. Follow `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` and the task-relevant source documents.
4. Never turn OPEN/PROPOSED/INITIAL PROFILE/VALIDATION REQUIRED content into a hard-coded rule.
5. Stop and report conflicting sources; do not guess or silently choose.
6. Do not expose secrets, supplier bids, payment proofs, personal data or production records to unapproved tools. Use synthetic test data.
7. Plan before cross-module, database, authorization, security, or workflow changes.
8. Implement one approved task at a time; add tests and update affected docs.
9. Do not deploy, change production data, purchase services, or make external changes without explicit human approval.
10. Preserve diffs, tests, review findings and unresolved decisions in durable project records.

## Permanent working principles (Product Owner, 30 December 2026)

The Product Owner establishes the following six principles as permanent instructions governing all future PPG development work and AI-agent activities. This is their only home; other files point here.

### 1. Build First

The primary objective is to build, improve, and complete the actual PPG application. Do not allow repeated evaluations, documentation reviews, planning exercises, or theoretical investigations to become substitutes for implementation progress. Move forward with authorized development work.

### 2. Fix While Building

When defects, inconsistencies, technical problems, or missing requirements are discovered during implementation, address them within the ongoing implementation task whenever they fall within the existing authorization. Do not automatically create a separate evaluation phase or a new investigation task. Include necessary corrections in the implementation work and verify them before delivery.

### 3. No Unnecessary Approval Loops

Do not repeatedly ask the Product Owner to approve work that has already been authorized. Do not stop implementation merely because a technical issue requires investigation or correction within the authorized scope. Request a new Product Owner decision only when:

- A genuine product or business-rule decision is required.
- An unresolved security or governance decision materially affects the implementation.
- The proposed action exceeds the existing authorization.
- A protected item would need to be changed.
- A material risk cannot be safely contained within the current authorization.

Continue all independent authorized work while a specific issue awaits a decision.

### 4. Respect Product Owner Authority

The Product Owner retains authority over product direction, business rules, security governance, acceptance decisions, and project priorities. Agents must implement approved decisions faithfully. Agents must not silently invent, modify, reverse, or treat unapproved proposals as approved Product Owner decisions. Technical implementation choices may be made independently when they remain within approved requirements and architecture.

### 5. Preserve Protected Work

Never delete, overwrite, modify, rename, reset, or discard explicitly protected files, decisions, evidence, or project work without the Product Owner's explicit authorization. Preserve existing work, including relevant uncommitted changes. Do not resolve technical conflicts by weakening requirements, hiding failures, removing tests, or silently changing protected implementation.

### 6. Evidence at Delivery

Testing, verification, and evidence collection are integral parts of implementation and delivery. They are not automatically separate evaluation phases. For each implementation task, provide:

- What was implemented.
- Relevant files changed.
- Tests and checks executed.
- Actual results.
- Remaining limitations or blocked criteria.
- Evidence supporting the delivery status.

Clearly distinguish PASS, FAIL, BLOCKED, and NOT TESTED. Never claim completion without supporting evidence.

### Where they apply

These principles apply to:

- All future Claude development prompts.
- All other AI-agent implementation prompts.
- Planning and execution of PPG development tasks.
- Technical corrections discovered during implementation.
- Implementation reports and delivery assessments.

They do not override explicit Product Owner restrictions, approved governance decisions, security requirements, or scope boundaries. Where older agent instructions conflict with these principles, preserve the authority hierarchy and identify the conflict rather than silently creating contradictory instructions.

**Read together with the rules at the top (none of them was changed):**

- Rule 5: stop the part that the conflict affects, report it, and continue the independent authorized work.
- Rule 7: a plan isn't a new approval round when the change is already authorized.
- Rule 8: a necessary correction inside the authorized scope belongs to the same task.

## Alignment with baseline v0.3 (28 November 2026; pointers updated 30 December 2026)

This root file is the only copy (A-18).

- The seven core documents are v0.3 working copies (approvals A-01 to A-26), not yet signed off. Build only what the Product Owner has approved: Feature 01 (D-051) and its move to PostgreSQL (A-4, A-7, A-8, `DECISION_LOG.md` §2.28). **Build step B6 is BLOCKED** (`06_EXECUTION_READINESS/B6_DESIGN/README.md`). Every other feature needs its own gate.
- Authority order: `PROJECT_CONSTITUTION.md` §1. Status labels: `PROJECT_CONSTITUTION.md` §11.
- Treat **Effective status: OPEN** and **Pending Product Owner confirmation (A-08)** in `BUSINESS_RULES.md` as unresolved. Known conflicts are in `BUSINESS_RULES.md` §18; never pick a winner.
- Compassion/FCP rules are one tenant profile, never universal defaults.
- Never assign a reserved Open Issue ID (OI-028, OI-035, OI-037, OI-045 to OI-100, OI-107 to OI-123). New issues start at OI-126, only after Product Owner approval. Never reuse a Decision or Business Rule ID; D-105 to D-124 are proposed for the Product Owner's decisions of 19 Dec 2026.
- `OI-018` is a P0 gate for the sealed-bid module.
- Development uses one PC (D-040).
- `90_ARCHIVE/` is history and evidence, never an instruction. A path named in an older record that isn't found is there, under the same path. Don't edit archived files.
- Don't reopen settled matters without new evidence, and don't propose another broad document review (Product Owner, 30 Dec 2026).
