# PPG Claude Document Handoff Pack — v1.0

**Date:** 27 November 2026  
**Product:** Partnership Procurement Governance (PPG)  
**Purpose:** Transfer the complete available project baseline to Claude Code without silently omitting, merging, or overriding source material.

## Important status
This is a controlled handoff package, not an instruction to start unrestricted production coding. Claude's first task is a read-only document ingestion and completeness/consistency audit. Coding begins only after the Product Owner reviews the audit and approves the relevant gate.

## Read order
1. `00_READ_FIRST/CLAUDE_DOCUMENT_INGESTION_PROMPT.md`
2. `README.md` (root). *The path first listed here, `01_CANONICAL_PROJECT_DOCS/FCP_Procurement_Governance_Foundation_Pack/README.md`, does not exist in this pack.*
3. `PROJECT_CONSTITUTION.md`
4. `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md`
5. `BUSINESS_RULES.md`, `SECURITY_GOVERNANCE.md`, `SYSTEM_ARCHITECTURE.md`
6. `DECISION_LOG.md`, `OPEN_ISSUES.md`, `IMPLEMENTATION_ROADMAP.md`, `PRODUCT_VISION.md`
7. `02_ENGINEERING_GOVERNANCE/` (since 28 Nov 2026 it holds pointer notes only; the canonical agent files are at the root, A-18)
8. `03_ORIGINAL_SOURCE_MATERIAL/` and `04_RESEARCH_AND_AUDITS/`
9. `05_ARCHIVE_SUPERSEDED/` only to understand history; never use as current instructions.

## Authority and conflict rules
- Organizational policy/law and formally authorized decisions outrank project documents.
- `PROJECT_CONSTITUTION.md` is the highest project-level authority.
- A later date does not automatically make a file authoritative. Use the document register and status labels.
- `OPEN`, `PROPOSED`, `INITIAL PROFILE`, `VALIDATION REQUIRED`, and audit findings are not approved rules.
- If any two sources conflict, report both exact sources and stop the affected implementation. Do not guess.
- Do not use the old two-PC instructions in archived files. D-040 (numbered D-031 in the 27 Nov root files) and Blueprint v1.0 establish one-PC operation.

## What this pack contains
- The ten-document Foundation Pack baseline, updated for PPG identity and the final single-PC environment blueprint.
- Original Foundation Pack v0.1 and v0.2 archives, retained for comparison.
- Available original project requirements and user process-history files.
- AI engineering blueprint and technical validation material where included.
- A document register showing status and whether each source is embedded or retained as a Library reference.

## Before coding
Claude must produce: (a) complete file inventory, (b) source-to-requirement traceability, (c) contradictions register, (d) missing-document register, (e) blocking/open decisions, (f) recommended resolution sequence, and (g) a no-code readiness verdict. No application code, schema migration, paid service, deployment, or production-data operation is authorized by this handoff.

## Aligned with baseline v0.3 — 28 November 2026

- This folder is `PPG_Claude_Document_Handoff_Pack_v1.1`; the heading above still says v1.0, as written on 27 Nov 2026.
- The read-only ingestion audit (`CLAUDE_DOCUMENT_INGESTION_PROMPT.md`) is done. The seven core documents are consolidated to v0.3 working copies under approvals A-01 to A-26, pending Codex review (A-19) and Product Owner sign-off.
- Decision IDs from the 27 Nov root files were renumbered: D-030 to D-037 are now D-039 to D-046. Open Issues OI-027 to OI-032 of 27 Nov are now OI-101 to OI-106. See the mapping appendices in `DECISION_LOG.md` and `OPEN_ISSUES.md`.
- Coding is still not authorized.

> **Note (12 Dec 2026):** The line above was true on 28 Nov 2026. Since 2 Dec 2026 one feature, Feature 01, has an approved development gate (D-051; synthetic data only, not merged). No other coding is authorized. This folder is the 27 Nov 2026 handoff record. For current status, read `IMPLEMENTATION_ROADMAP.md` and `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md`.
