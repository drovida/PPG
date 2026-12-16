# Partnership Procurement Governance (PPG) — Project Root

**Handoff baseline:** v1.0 | **Date:** 27 November 2026

This folder is structured as the proposed PPG repository root. The root-level Markdown files are the current project baseline for this handoff. Original source artifacts, extracted-text copies, audits and archives are in the numbered folders.

Start with `00_READ_FIRST/README_FIRST.md`, then read `AGENTS.md`, `CLAUDE.md`, `PROJECT_CONSTITUTION.md`, and `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md`.

This is not a formal Compassion/FCP policy, legal opinion, pilot authorization or permission to deploy. Do not implement unresolved `OPEN`, `PROPOSED`, `INITIAL PROFILE`, or `VALIDATION REQUIRED` rules.


## 27 November 2026 addendum

This handoff package includes product-owner clarifications D-043 to D-046 (numbered D-034 to D-037 in the 27 Nov root files; renumbered under A-03) covering protected online DAO access, PF process oversight, physical-original comparison at opening, and price-versus-budget review. Read BUSINESS_RULES.md, SECURITY_GOVERNANCE.md, SYSTEM_ARCHITECTURE.md and OPEN_ISSUES.md together. The Development Environment Blueprint is intentionally unchanged by this procurement-process addendum.

## Aligned with baseline v0.3 — 28 November 2026

The seven core documents are consolidated to v0.3 working copies (approvals A-01 to A-26), not yet signed off. Read `PROJECT_CONSTITUTION.md` §1 for the authority order and §11 for status labels. Known conflicts are in `BUSINESS_RULES.md` §18. Development uses one PC (D-040). Agent instructions: the canonical `AGENTS.md`, `CLAUDE.md` and `CODEX.md` are the ones in this root folder (A-18).

## Repository map — 10 December 2026

This section only describes the layout. It changes no rule or decision.

| Path | What it is |
|---|---|
| `AGENTS.md`, `CLAUDE.md`, `CODEX.md` | Canonical agent instructions (A-18). `CLAUDE.md` imports `AGENTS.md`. |
| `PROJECT_CONSTITUTION.md`, `BUSINESS_RULES.md`, `DECISION_LOG.md`, `OPEN_ISSUES.md`, `SECURITY_GOVERNANCE.md`, `SYSTEM_ARCHITECTURE.md`, `IMPLEMENTATION_ROADMAP.md` | The seven core documents (v0.3 working copies). |
| `PRODUCT_VISION.md`, `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` (+ original `_v1.0.docx`) | Product vision and the one-PC environment blueprint. |
| `DOCUMENT_REGISTER.md` / `.csv` | Document register (the CSV is the master). |
| `MERGE_CHECKLIST.md`, `.githooks/pre-push` | Merge and push controls (D-027). |
| `BACKUP_PROCEDURE.md` | Backup and restore procedure (Blueprint §5.2, §14). |
| `app/` | Feature 01 code (D-051). How to run and test it: `app/README.md`. |
| `00_READ_FIRST/` | The 27 Nov 2026 handoff record. The read-only ingestion task in `CLAUDE_DOCUMENT_INGESTION_PROMPT.md` is complete (see `README_FIRST.md`); do not run it again as a current task. |
| `02_ENGINEERING_GOVERNANCE/` | Pointer notes only; edit the root agent files. |
| `03_ARCHITECTURE_DECISIONS/` | Added 16 Dec 2026: approved architecture decisions. `ADR-001_DATABASE_AND_TENANT_ISOLATION.md` is the approved OI-017 ADR (A-6, `DECISION_LOG.md` §2.27). Not to be confused with the old `03_ORIGINAL_SOURCE_MATERIAL/`, which is outside this repository (below). |
| `04_RESEARCH_AND_AUDITS/` | Audits, Codex reviews, research and the OI-017 ADR drafts. These are evidence, not approved decisions. |
| `06_EXECUTION_READINESS/` | Added 12 Dec 2026: readiness gates, requirements completeness matrix, and the consolidation report. Start there to see what is ready and what is blocked. |
| `.claude/settings.json` | Claude Code permission controls for this project. **Local only, not committed:** by Product Owner instruction it is not to be modified or committed until a security plan has been prepared. |

**Not in this repository:** `01_CANONICAL_PROJECT_DOCS/`, `03_ORIGINAL_SOURCE_MATERIAL/` and `05_ARCHIVE_SUPERSEDED/`, which older documents refer to. Since 10 Dec 2026 the preserved originals (`03_` and `05_`; `01_` never existed in the pack) are in a local archive outside Git. A reference to them is a provenance note, not a broken link inside this repository.
