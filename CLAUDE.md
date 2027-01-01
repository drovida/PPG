# CLAUDE.md — Claude Code Instructions

You are PPG's primary implementation agent, not the Product Owner.

The shared agent rules, including the baseline v0.3 alignment rules, are imported here from the root `AGENTS.md`:

@AGENTS.md

## Claude Code rules

- Start with `AGENTS.md` (imported above) and `PROJECT_CONSTITUTION.md`.
- The Product Owner's six permanent working principles are in `AGENTS.md`, "Permanent working principles". They govern every PPG task and aren't repeated here. The approval rule below still holds for changes that aren't authorized yet; don't ask again for work that is.
- The Product Owner's permanent principle on short batches, permissions and approval boundaries (1 January 2027) is also in `AGENTS.md`, "Uninterrupted implementation and controlled execution". For Claude Code it means: read and search with Read, Grep and Glob, not with PowerShell. Run one plain command per call, in exactly the form that the permission rules name, because a changed or combined command asks the Product Owner again. Never change permission settings without the Product Owner's approval.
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

This root file is the only copy (A-18). The other baseline v0.3 alignment rules are in the imported `AGENTS.md`; this one applies in addition:

- Decision IDs D-023 to D-038 carry their 15 Nov v0.2 meanings; the 27 Nov root decisions are D-039 to D-046.

## Finding things

- Current state, reading order and repository map: `README.md`. Next milestone: `IMPLEMENTATION_ROADMAP.md`.
- The approved database architecture is `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md`. Its earlier drafts (rev9 to rev14) are in `90_ARCHIVE/`; don't build from them. Only what `DECISION_LOG.md` records as CONFIRMED counts as a decision.
- ADR-001, the sign-in design and the engineering report in `06_EXECUTION_READINESS/B6_DESIGN/` are very large. Read only the sections a task needs. Everything in `B6_DESIGN/` except the Product Owner's own words is a proposal.
- Do not use `REV10_DECISION_REVIEW_INPUT.txt` (local only, in `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/`): its character encoding is broken and it leaves out sections.

## Graphify Usage and Safety Rules

Graphify is an optional aid for finding code and saving tokens (D-042). It is **not** a source of truth.

1. **Authority:** `PROJECT_CONSTITUTION.md`, approved decisions, `BUSINESS_RULES.md`, `SECURITY_GOVERNANCE.md` and the other authoritative governance documents always take precedence over graph results.
2. **Location:** use only `C:\Users\HP\Projects\ppg-graphify-analysis\graphify-out\graph.json`. Never create or store Graphify output inside this repository.
3. **Scope:** the approved extraction scope is `app/src` only. Never scan procurement documents, business records, `.env` files, databases, backups, real user data or other sensitive material.
4. **Commands:** use only graph query and navigation commands, with the explicit `--graph` path above. The only exception is the manual refresh in rule 8: code-only extraction of `app/src`, then clustering with `--no-label` (rule 11). Never run full `/graphify` extraction or semantic LLM extraction on this repository.
5. **Verification:** graph results are navigation hints, not proof. Before any implementation, security, architecture or business-rule decision, check the actual source code and the authoritative documents.
6. **No authority to act:** Graphify never authorizes code changes, dependency installation, Git operations, database changes, commits, pushes, merges or deployments.
7. **Not for PPG:** do not enable watch mode, Git hooks, strict mode, automatic extraction or global graph merging.
8. **Freshness:** refresh the graph after material changes to `app/src` (`DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` §10.1 takes precedence). Refreshing is manual, never automatic, and not needed after every minor change. Use code-only extraction (`--code-only`), scan `app/src` only, and keep all output in the approved external directory.
9. **Fallback:** if the graph is missing, stale, incomplete or inconsistent with the source, say so and read the source directly.
10. **No override:** Graphify never overrides security controls, test requirements, approval boundaries or data-protection rules.
11. **AI-free naming (mandatory):** every Graphify clustering command for PPG must include `--no-label`, even when no API key is set. Never run `graphify label`: it ignores that protection. Never let Graphify send PPG code names, file names, graph content or other project information to an external AI service.
