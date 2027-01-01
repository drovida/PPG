# Partnership Procurement Governance (PPG)

This is the start page. It says where PPG stands, what to read and where things are. It makes no rule and approves nothing.

**PPG is a development build with synthetic data only.** Nothing here authorizes a pilot, a deployment or real records, and nothing here is formal Compassion/FCP policy or legal advice. Rules marked `OPEN`, `PROPOSED`, `INITIAL PROFILE` or `VALIDATION REQUIRED` must not be built as if they were decided.

## Where PPG stands (1 January 2027)

- **Works today:** Feature 01, Organizations and FCPs, with sign-in and an audit trail. It runs on SQLite. It isn't merged into `main`.
- **Works in disposable test installations only:** Organizations and FCPs on PostgreSQL, the database that enforces their separation itself (build steps B1 to B5), with sign-in, sign-out and made-up accounts (milestones M1 and M2). PPG stops there when somebody changes the database's protection, and it stays stopped (M3 part 1). All of these are accepted within their authorized scope.
- **BLOCKED:** build step B6, PPG's full move to that database.
- **Next:** milestone M3 part 2 in `IMPLEMENTATION_ROADMAP.md`: PPG can come back after a stop. It isn't authorized, and waits for the Product Owner's answers to questions 4 to 8 in `06_EXECUTION_READINESS/B6_DESIGN/B6_PO_DECISIONS_AND_M3_READINESS.md`.

The full picture is in `PPG_DOCUMENT_GOVERNANCE_RESET_AND_DEVELOPMENT_BASELINE.md`, sections 11 to 14.

## What to read

1. `PROJECT_CONSTITUTION.md`: the highest project authority. §1 has the order of authority, §11 the status labels.
2. `AGENTS.md`, and `CLAUDE.md` or `CODEX.md`: how agents work here.
3. `IMPLEMENTATION_ROADMAP.md`: the plan and the next milestone.
4. `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md`: what is ready and what is blocked.
5. For the task itself:

| Task | Read |
|---|---|
| What was decided | `DECISION_LOG.md` |
| What is still open | `OPEN_ISSUES.md`; known rule conflicts in `BUSINESS_RULES.md` §18 |
| Procurement rules | `BUSINESS_RULES.md` |
| Security | `SECURITY_GOVERNANCE.md` |
| Architecture, database | `SYSTEM_ARCHITECTURE.md`, `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md` |
| Moving PPG to PostgreSQL | `06_EXECUTION_READINESS/OI-017_BUILD_PLAN_2026-12-16.md`, `06_EXECUTION_READINESS/B6_DESIGN/README.md` |
| Running and testing the app | `app/README.md` |
| PC, tools, environment gates | `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` |
| Merging, backups | `MERGE_CHECKLIST.md`, `BACKUP_PROCEDURE.md` |

`DOCUMENT_REGISTER.md` lists every active document with its role and status.

## Folders

| Path | What it holds |
|---|---|
| Root | The core documents, agent instructions and procedures |
| `03_ARCHITECTURE_DECISIONS/` | Approved architecture decisions |
| `04_RESEARCH_AND_AUDITS/` | Research and audits that active documents still rely on. Evidence, not decisions |
| `06_EXECUTION_READINESS/` | Gates, requirements coverage, the build plan, test history, the next feature's proposed scope |
| `06_EXECUTION_READINESS/B6_DESIGN/` | The open design of build step B6 and what blocks it |
| `app/` | The code (D-051). Never open `app/.data`: it holds real records |
| `90_ARCHIVE/` | Superseded documents, reviews and test evidence. History, never an instruction |
| `.githooks/`, `.claude/settings.json` | The push check (D-027) and the permission settings for Claude Code |

**If a path named in an older document isn't found, look for the same path under `90_ARCHIVE/`.** The list is `90_ARCHIVE/ARCHIVE_INDEX.csv`.

**Outside this repository:** `01_CANONICAL_PROJECT_DOCS/`, `03_ORIGINAL_SOURCE_MATERIAL/` and `05_ARCHIVE_SUPERSEDED/`, which older documents name. The original sources are kept in a local archive outside Git; `01_` never existed. These names are notes about where something came from.
