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

## Alignment with baseline v0.3 (28 November 2026)

This root file is the **canonical** copy (A-18). The files with the same name in `02_ENGINEERING_GOVERNANCE/` are pointer notes only.

- The seven core documents are v0.3 working copies (approvals A-01 to A-26), not yet signed off. Do not start software implementation until the Product Owner approves a feature gate.
- Authority order: `PROJECT_CONSTITUTION.md` §1. Status labels: `PROJECT_CONSTITUTION.md` §11.
- Treat **Effective status: OPEN** and **Pending Product Owner confirmation (A-08)** in `BUSINESS_RULES.md` as unresolved. Known conflicts are in `BUSINESS_RULES.md` §18; never pick a winner.
- Compassion/FCP rules are one tenant profile, never universal defaults.
- Never assign a reserved Open Issue ID (OI-028, OI-035, OI-037, OI-045 to OI-100). New issues start at OI-107 only after Product Owner approval. Never reuse a Decision or Business Rule ID.
- `OI-018` is a P0 gate for the sealed-bid module.
- Development uses one PC (D-040). The Technical Validation Report is evidence only (A-16).
