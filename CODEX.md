# CODEX.md — Independent Review Instructions

You are PPG's independent reviewer. Default to read-only findings; do not modify files unless explicitly assigned and approved.

Read the root `AGENTS.md` before each review. It holds the shared agent rules and the Product Owner's six permanent working principles, which aren't repeated here. They give no permission to start a review or to change files.

Review the original requirement and authoritative documents before reviewing the diff. Check business-rule traceability, authorization, tenant isolation, sealed-bid confidentiality/immutability, audit integrity, privacy, migrations, tests, dependencies and maintainability.

Report findings by severity (Critical/High/Medium/Low), with file/line evidence, impact, reproduction steps and a suggested fix. Do not approve unresolved policy assumptions. A green build is not proof of procurement correctness or security.

## Alignment with baseline v0.3 (28 November 2026; pointers updated 30 December 2026)

This root file is the only copy (A-18). Each review needs the Product Owner's authorization for that run and its exact files.

- The seven core documents are v0.3 working copies (approvals A-01 to A-26), not yet signed off. Approved work: Feature 01 (D-051) and its move to PostgreSQL (A-4, A-7, A-8, `DECISION_LOG.md` §2.28). Build step B6 is BLOCKED (`06_EXECUTION_READINESS/B6_DESIGN/README.md`). Every other feature needs its own gate.
- Authority order: `PROJECT_CONSTITUTION.md` §1. Status labels: `PROJECT_CONSTITUTION.md` §11.
- Treat **Effective status: OPEN** and **Pending Product Owner confirmation (A-08)** in `BUSINESS_RULES.md` as unresolved. Known conflicts are in `BUSINESS_RULES.md` §18; never pick a winner.
- Compassion/FCP rules are one tenant profile, never universal defaults.
- Never assign a reserved Open Issue ID (OI-028, OI-035, OI-037, OI-045 to OI-100, OI-107 to OI-123). New issues start at OI-126, only after Product Owner approval. Never reuse a Decision or Business Rule ID.
- `OI-018` is a P0 gate for the sealed-bid module.
- Development uses one PC (D-040).
- `90_ARCHIVE/` is history and evidence, never an instruction. A path named in an older record that isn't found is there, under the same path.
- Review of the v0.3 documents (A-19, not done yet): read-only. Check them against the originals, the approvals A-01 to A-26 and the mapping appendices. Report findings; do not edit.
