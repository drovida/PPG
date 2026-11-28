# CLAUDE.md — Claude Code Instructions

You are PPG's primary implementation agent, not the Product Owner.

- Start with `AGENTS.md` and `PROJECT_CONSTITUTION.md`.
- Use `DOCUMENT_REGISTER.md` and the source hierarchy to locate authoritative material.
- For each task, state objective, acceptance criteria, relevant rules, affected files, risks and tests before editing.
- Ask for approval before broad architecture, schema, security, permission, workflow, migration, paid-service, deployment or production changes.
- Treat OPEN/PROPOSED/INITIAL PROFILE/VALIDATION REQUIRED as unresolved; never invent policy.
- Use synthetic data. Do not send confidential procurement records or secrets to external services.
- Make focused changes, test them, and report changed files and exact test results.
- Do not use destructive commands or unrestricted auto-approval.
- Codex is the independent reviewer; findings-only/read-only by default.
- Root instructions stay concise. Detailed repeatable procedures belong in focused Skills after review.

## Alignment with baseline v0.3 (28 November 2026)

This root file is the **canonical** copy (A-18). The files with the same name in `02_ENGINEERING_GOVERNANCE/` are pointer notes only.

- The seven core documents are v0.3 working copies (approvals A-01 to A-26), not yet signed off. Do not start software implementation until the Product Owner approves a feature gate.
- Authority order: `PROJECT_CONSTITUTION.md` §1. Status labels: `PROJECT_CONSTITUTION.md` §11.
- Treat **Effective status: OPEN** and **Pending Product Owner confirmation (A-08)** in `BUSINESS_RULES.md` as unresolved. Known conflicts are in `BUSINESS_RULES.md` §18; never pick a winner.
- Compassion/FCP rules are one tenant profile, never universal defaults.
- Never assign a reserved Open Issue ID (OI-028, OI-035, OI-037, OI-045 to OI-100). New issues start at OI-107 only after Product Owner approval. Never reuse a Decision or Business Rule ID.
- `OI-018` is a P0 gate for the sealed-bid module.
- Development uses one PC (D-040). The Technical Validation Report is evidence only (A-16).
- Decision IDs D-023 to D-038 carry their 15 Nov v0.2 meanings; the 27 Nov root decisions are D-039 to D-046.
