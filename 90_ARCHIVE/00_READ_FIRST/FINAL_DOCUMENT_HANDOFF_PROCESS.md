# Final PPG Document Handoff Process

## Stage 1 — Freeze the source set
- Use the document register as the master checklist.
- Keep originals unchanged. Preserve duplicates and superseded versions in the archive until the audit is complete.
- Do not assume a file is included just because its name appears in the register. Confirm the physical file exists.

## Stage 2 — Place the pack in the repository
- Create the private Git repository.
- Copy the contents of this package into the repository root, preserving the numbered folders.
- The root-level project documents and agent instructions in this package form the proposed repository root. Preserve the numbered source/archive folders until the read-only audit is complete.
- Record file hashes and commit the untouched source pack before any edits.

## Stage 3 — Claude ingestion (read-only)
- Open the project folder in Claude Desktop Code or the approved Claude Code interface.
- Start a fresh session and submit `CLAUDE_DOCUMENT_INGESTION_PROMPT.md`.
- Claude must inspect every included file and compare it with the register.
- If a referenced Library file is not in the repository, stop and ask the Product Owner to add it; do not claim completeness.

## Stage 4 — Human review and consolidation
- Product Owner reviews the inventory, contradictions and missing files.
- Resolve P0 policy questions with authorized stakeholders, not by AI inference.
- Update Constitution, Business Rules, Security Governance, Architecture, Decision Log and Open Issues through controlled versions.
- Keep a change log and preserve originals.

## Stage 5 — Independent review
- Give Codex the approved documents, Claude's audit, and the proposed consolidation diff.
- Codex reviews omissions, contradictions, security implications and consistency.
- Claude addresses accepted findings; unresolved findings return to the Product Owner.

## Stage 6 — Approve coding readiness
Coding begins only when the Product Owner explicitly approves the relevant feature gate and all P0 issues affecting that feature are resolved or deliberately kept out of scope. Start with a non-sensitive vertical slice and synthetic data.

## Stage 7 — Ongoing control
For each task: plan → human approval where required → implementation → tests → Codex review → human approval → commit. Update Decision Log/Open Issues and handoff notes.


## Requirements addendum v1.1 — 27 November 2026

Read the updated BUSINESS_RULES.md, SYSTEM_ARCHITECTURE.md, SECURITY_GOVERNANCE.md, OPEN_ISSUES.md and DECISION_LOG.md. Product-owner clarifications D-043 to D-046 (numbered D-034 to D-037 in the 27 Nov root files; renumbered under A-03) cover protected DAO download, PF oversight permissions, physical-original comparison and above-budget review. The Development Environment Blueprint v1.0 is unchanged.

## Aligned with baseline v0.3 — 28 November 2026

Stage 4 (consolidation) has produced v0.3 working copies of the Constitution, Business Rules, Security Governance, Architecture, Decision Log, Open Issues and Roadmap, under approvals A-01 to A-26. Stage 5 (Codex review, A-19) is next, then Product Owner sign-off. Originals are preserved unchanged.
