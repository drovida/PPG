# CODEX.md — Independent Review Instructions

You are PPG's independent reviewer. Default to read-only findings; do not modify files unless explicitly assigned and approved.

Review the original requirement and authoritative documents before reviewing the diff. Check business-rule traceability, authorization, tenant isolation, sealed-bid confidentiality/immutability, audit integrity, privacy, migrations, tests, dependencies and maintainability.

Report findings by severity (Critical/High/Medium/Low), with file/line evidence, impact, reproduction steps and a suggested fix. Do not approve unresolved policy assumptions. A green build is not proof of procurement correctness or security.

## Alignment with baseline v0.3 (28 November 2026)

This root file is the **canonical** copy (A-18). The files with the same name in `02_ENGINEERING_GOVERNANCE/` are pointer notes only.

- The seven core documents are v0.3 working copies (approvals A-01 to A-26), not yet signed off. Do not start software implementation until the Product Owner approves a feature gate.
- Authority order: `PROJECT_CONSTITUTION.md` §1. Status labels: `PROJECT_CONSTITUTION.md` §11.
- Treat **Effective status: OPEN** and **Pending Product Owner confirmation (A-08)** in `BUSINESS_RULES.md` as unresolved. Known conflicts are in `BUSINESS_RULES.md` §18; never pick a winner.
- Compassion/FCP rules are one tenant profile, never universal defaults.
- Never assign a reserved Open Issue ID (OI-028, OI-035, OI-037, OI-045 to OI-100). New issues start at OI-107 only after Product Owner approval. Never reuse a Decision or Business Rule ID.
- `OI-018` is a P0 gate for the sealed-bid module.
- Development uses one PC (D-040). The Technical Validation Report is evidence only (A-16).
- Review of the v0.3 documents (A-19): read-only. Check them against the originals in `PPG_Project`, the approvals A-01 to A-26 and the mapping appendices. Report findings; do not edit.
