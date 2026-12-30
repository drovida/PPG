# DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md

**Product:** Partnership Procurement Governance (PPG)  
**Version:** 1.0  
**Status:** Approved operating direction; installation and hardware-specific configuration remain gated  
**Date:** 27 November 2026  
**Owner:** Product Director / Product Owner  

## 1. Purpose and engineering standard

This blueprint defines a cost-conscious, secure, maintainable, single-workstation engineering environment for PPG. The objective is not to maximize the number of tools or use the most expensive model for every task. The objective is to build dependable software with traceable decisions, tested business rules, strong tenant isolation, protected procurement records, controlled operating cost, and a recovery path if the workstation fails.

The product must be designed for an initial Rwanda FCP pilot while retaining a credible path to hundreds of FCPs, multiple countries, and other organizations. A small pilot is not permission to ignore tenant isolation, auditability, security, or migration discipline.

## 2. Current facts, assumptions, and gates

### Confirmed project decisions
- Product name: **Partnership Procurement Governance (PPG)**.
- One development PC will be used. The former two-PC synchronization workflow is retired.
- Claude Code is the primary implementation agent.
- Codex is the independent, read-only reviewer by default.
- Graphify is a candidate local code-knowledge graph, not the project source of truth.
- `PROJECT_CONSTITUTION.md` is the highest project-level authority. Approved organizational policy and applicable law remain above it.
- No local LLM is required for the initial toolchain.
- The user is not a native programmer; setup and daily operation must be guided step-by-step, with understandable explanations and approval gates.

### Must be re-verified before installation
- Exact PC make/model, CPU, RAM, storage capacity/free space, Windows edition/build, administrator rights, and backup options.
- Whether the active machine is still the previously recorded HP EliteBook 820 G4 (i5-7300U, 8 GB RAM). Do not assume it is; the user has not reconfirmed the current machine.
- Current Claude plan, Claude Code availability, Codex access, and current usage limits/pricing.
- Current versions, installation commands, licenses, and security posture of Graphify and any optional Skills.

> **Gate 0 verification (29 Nov 2026):** The development PC was checked with read-only commands. The two bullets above are kept as history.
>
> | Item | Verified value |
> |---|---|
> | Device | HP EliteBook 840 G6 |
> | CPU | Intel Core i5-8365U @ 1.60 GHz, 4 cores / 8 threads |
> | RAM | 8 GB installed (7.82 GB usable by Windows) |
> | Windows | Windows 11 Pro, version 26H2, build 26300.10075, 64-bit |
> | Disk | C: 475.7 GB total; 356.5 GB free when checked |
> | Administrator rights | The user account belongs to the local Administrators group; the session used for the check was not elevated |
> | Backup destination | Separate encrypted backup in cloud storage, as recorded in `BACKUP_PROCEDURE.md` |
> | Tools on PATH | Codex CLI, Node.js and npm were not found |
>
> - **Correction:** the active machine is **not** the previously recorded HP EliteBook 820 G4 (i5-7300U). That record (D-014) is history only.
> - Free memory was 0.77 GB when checked, with normal applications open. This was a single snapshot, not a benchmark. Memory pressure stays open under `OI-026`.
> - Still to verify before installation: current Claude plan and usage limits, Codex access, and versions, licenses and security of Graphify and any optional Skills.
> - Native Windows versus WSL2 is **not** decided by this verification. D-028 stays PROPOSED (`OI-041`).

> **Gate 2 verification (29 Nov 2026):** Claude Code access was checked with read-only commands. The usage figures were read from the `/usage` screen and reported by the Product Owner.
>
> | Item | Verified value |
> |---|---|
> | Claude Code | CLI v2.1.332, installed through the native Windows installer at `C:\Users\HP\.local\bin\claude.exe` |
> | Sign-in | Through claude.ai with the Claude Pro subscription, not API Console billing |
> | API key | No `ANTHROPIC_API_KEY` is set for the user or the machine |
> | Model observed | Claude Opus 5.5 (observation only; §8 still applies) |
> | Repository use | Claude Code reads the PPG project instructions and operates in the repository |
> | Usage status | Session 5%, current week 17%, usage credits shown as Unlimited, prompt cache 97% |
> | PATH | The executable's directory is not on PATH |
>
> - The Pro plan differs from the plan recorded in D-020 (Claude Max 5x, "USER SELECTED; VERIFY CURRENT TERMS"). D-020 is not changed by this note (`OI-044`).
> - Permission scope (§7.1, §16) still needs Product Owner review. No permission rules were changed.

**Gate:** Do not install heavy tools, choose hardware-dependent settings, or purchase subscriptions until the actual workstation is inventoried.

## 3. Target operating model

| Layer | Selected direction | Guardrail |
|---|---|---|
| Workstation | One Windows PC if confirmed; native Windows first where supported | Verify OS and hardware before setup; avoid unnecessary WSL2 overhead |
| Project source | One private Git repository | Git is the source/version history, not a live cloud-sync folder |
| Primary developer | Claude Code | One bounded task at a time; plan before broad changes |
| Independent reviewer | OpenAI Codex | Review-only by default; no simultaneous edits in the same working tree |
| Code knowledge | Local Graphify, only after a small safe test | Derived index, never authoritative; exclude secrets and real procurement data |
| Documentation | Markdown in repository | One authoritative home for each rule; maintain a document register |
| Tests | Automated checks plus procurement workflow simulations | A passing build is not proof of policy or security correctness |
| Backups | Private remote Git + separate encrypted backup | Test restoration; Git alone is not a complete backup strategy |
| Local AI models | Not included initially | Reconsider only after measured need and hardware review |
| Hosted MCP / cloud code graph | Deferred | Requires data-flow, privacy, tenant-isolation and vendor review |

## 4. Source-of-truth and document authority

The following order governs project interpretation:
1. Applicable law, donor requirements, and formally approved Compassion/FCP/organization policy.
2. `PROJECT_CONSTITUTION.md` for project-level principles and agent boundaries.
3. Approved `BUSINESS_RULES.md` and `SECURITY_GOVERNANCE.md`.
4. Approved `SYSTEM_ARCHITECTURE.md` and accepted technical decisions.
5. `DECISION_LOG.md` and `OPEN_ISSUES.md` for status, rationale, and unresolved matters.
6. `IMPLEMENTATION_ROADMAP.md` and approved task specifications.
7. Code, tests, generated plans, Graphify output, agent notes, and chat history.

> **Correction (12 Dec 2026):** This order differs from the approved authority order in `PROJECT_CONSTITUTION.md` §1 (A-13, 28 Nov 2026), which governs. There, CONFIRMED entries in `DECISION_LOG.md` rank **above** `BUSINESS_RULES.md`, `SECURITY_GOVERNANCE.md` and `SYSTEM_ARCHITECTURE.md`. The list above is kept as history. Do not use it to settle a conflict.

If two sources conflict, stop the affected work, quote the exact sections, describe the consequence, and request a human decision. Never infer that a later file date alone makes its contents authoritative. Never turn a `PROPOSED`, `OPEN`, `INITIAL PROFILE`, or `VALIDATION REQUIRED` item into a hard-coded rule without approval.

## 5. Single-PC workstation policy

### 5.1 Operating system and resource strategy
- Prefer native Windows 11 and PowerShell for supported tools. Use WSL2 only if a required tool cannot run reliably on native Windows or a validated workflow requires it.
- Do not run local LLMs initially.
- Avoid running Claude Code, Codex, Graphify indexing, multiple browser-heavy research sessions, and large builds simultaneously on constrained hardware.
- Measure RAM, CPU, disk and indexing time during setup. If the PC is underpowered, simplify the workflow before buying hardware.
- Keep source code and working files on a reliable local SSD with adequate free space; exact minimum capacity is to be determined after hardware inventory.

### 5.2 Single-PC failure protection
A single workstation creates a single point of failure. Therefore:
- Push approved source/document changes to a private remote Git repository regularly.
- Maintain a separate encrypted backup of the repository and essential project documents on a different physical or approved storage destination.
- Do not treat OneDrive/Dropbox live synchronization as a substitute for Git or tested backups.
- Define backup frequency and recovery objectives before production data is introduced.
- Perform a restore test before declaring the environment ready.
- Do not store production procurement records, supplier bid files, or credentials in development backups unless explicitly authorized and protected.

## 6. Git and change-control workflow

- Create one private repository named `partnership-procurement-governance` (availability and account ownership to be checked).
- Keep `main` as the stable integration branch. Use short-lived task branches for implementation and review.
- Before work: inspect current branch and working-tree changes; never overwrite uncommitted work.
- For every task: create a checkpoint/commit before risky changes where practical; review the diff; run required checks; obtain Codex review; obtain Product Owner approval before merging.
- Never run destructive Git commands (`reset --hard`, `clean -fd`, force push, bulk deletion) without explaining the exact effect and receiving explicit approval.
- GitHub Free private-repository protection features must be checked at setup time. If automated branch protection is unavailable for the selected plan, enforce the merge gate manually and with local/CI checks; do not falsely claim the branch is technically protected.
- Keep `.env`, credentials, tokens, private keys, real supplier records, bid files, payment proofs, and production database dumps out of Git. Commit `.env.example` with placeholders only.

## 7. Claude Code and user interaction

### 7.1 Primary interaction
- Prefer Claude Desktop's Code experience when available and suitable, because it provides a graphical entry point and reduces the need for the user to operate Terminal directly.
- If CLI/PowerShell is necessary, the assistant must provide one step at a time, explain what the command does in plain Kinyarwanda, identify whether it reads, writes, installs, deletes, or transmits data, and wait for the user's confirmation before consequential commands.
- The user must never be asked to paste a command they do not understand into an administrator shell.
- Do not grant broad auto-approval or unrestricted filesystem/network access by default. Start with the narrowest practical permissions and approve sensitive actions individually.

### 7.2 Claude's operating rules
- Claude Code is the primary implementer, not the project owner.
- Read `CLAUDE.md`, `AGENTS.md`, the Constitution, and the task-relevant source documents before acting.
- At the start of a task, identify objective, acceptance criteria, relevant rules, affected files, risks, and tests.
- Propose a plan before architecture, schema, permission, workflow, data migration, or security-sensitive changes.
- Implement one coherent task at a time. Do not expand scope silently.
- Add or update tests and documentation with every meaningful change.
- Report files changed, commands run, tests and results, risks, and unresolved questions.
- Do not deploy, alter production systems, send external messages, incur paid services, or change organization policy without explicit human approval.

## 8. Model-selection policy

Do not hard-code a specific model name into the environment blueprint. Model names, capabilities, availability, plan entitlements, and prices change. At the start of each substantial task, select the least expensive model that meets the quality and reasoning needs, and verify the current options in the actual Claude Code account.

| Work type | Default model class | Escalation |
|---|---|---|
| File inventory, formatting, routine docs, simple UI/code tasks | Fast/standard coding model (e.g., current Sonnet-class option if available) | Escalate only if it fails or reveals complexity |
| Normal feature implementation and tests | Strong general coding model (usually Sonnet-class) | Use higher reasoning for cross-module changes |
| Architecture, complex data model, concurrency, multi-tenant boundaries | Highest-reasoning available model (Opus-class or equivalent) | Independent Codex review; specialist audit if needed |
| Critical security/threat analysis and complex incident/debugging | Highest-reasoning available model; consider a second independent analysis | Human security review; tests and evidence required |
| Repetitive low-risk tasks | Lower-cost model if quality is demonstrated | Sample review and automated tests |

A model marketed as strongest is not automatically the right choice for every task. Measure quality, time, usage and rework across representative tasks. Subscription usage limits and API token prices are different cost models; do not compare them as if they were the same.

## 9. Codex independent review

- Codex receives the task requirement, relevant authoritative documents, changed-file diff, and test evidence.
- Default mode is findings-only/read-only. It must not silently modify files.
- Review business-rule compliance, authorization, tenant isolation, sealed-bid confidentiality, audit integrity, data migration safety, privacy, dependencies, tests and maintainability.
- Findings must identify severity, evidence, affected file/line, consequence and suggested remediation.
- Claude addresses accepted findings; unresolved disagreement goes to the Product Owner.
- Human approval is required before merge/release. AI review is not a security certification.

## 10. Graphify and Skills policy

### 10.1 Graphify
- Begin with local/on-device Graphify only after checking the exact package, publisher, repository, license, commands and data handling.
- Treat graph output as derived and potentially stale. Verify important findings against source code and current documents.
- Regenerate/update the graph after material source changes; record the source commit/version used to generate it.
- Exclude `.env`, secrets, supplier bids, bank evidence, personal data, production exports and unrelated folders from graph inputs.
- Do not enable hosted Graphify MCP or remote HTTP sharing until data flow, access control, retention, tenant isolation and vendor terms have been reviewed and approved.
- Distinguish local open-source Graphify tooling from any hosted Graphify.com service or subscription. Similar names/domains do not prove identical software, publisher, license or privacy behavior.

### 10.2 Skills, including Hallmark
- Add only Skills with a documented purpose, trusted source, reviewed license, bounded permissions and clear data exposure.
- Hallmark may be tested as an experimental UI/UX design aid; it is not a required foundation component and cannot override PPG usability, accessibility, security or product requirements.
- Skills are instructions, not security boundaries. Review their files and any scripts before installation/use.
- Keep root `CLAUDE.md` concise; put repeatable specialist procedures in focused Skills and link them from the root instructions.

## 11. Security and privacy controls

Data classes:
- **Public:** published product information and public notices.
- **Internal:** non-public project and technical documentation.
- **Confidential:** supplier identities, sealed bids, payment evidence, complaints, internal procurement data.
- **Restricted:** passwords, API keys, private keys, production credentials, highly sensitive personal data.

Rules:
- Use synthetic test data by default.
- Never place Restricted data in prompts, source control, logs, Skills, Graphify inputs, MCP tools, or handoff notes.
- Do not send Confidential procurement records to external AI services unless the exact service, purpose, legal basis, controls and human authorization are approved.
- Enforce authorization server-side and at database/storage layers; UI hiding is not security.
- Require tenant-scoped access on every query and action.
- Keep sealed bids inaccessible until the authorized opening state; privileged/admin users must not have an undocumented bypass.
- Record actor, role, tenant, action, target, timestamp, reason, policy version and evidence reference for critical events, while minimizing sensitive data in logs.
- Use least privilege, MFA where available, secure secrets storage, dependency review, vulnerability checks, encryption in transit/at rest and tested backups.

## 12. Testing and quality gates

Before a change is accepted, select the relevant checks:
- formatting, lint and static analysis;
- type checks and build;
- unit tests for business rules and calculations;
- integration tests for workflows and persistence;
- API/database/storage authorization tests;
- tenant-isolation tests;
- sealed-bid pre-opening confidentiality and immutability tests;
- approval and separation-of-duties tests;
- audit-event completeness and tamper-evidence tests;
- migration/rollback tests;
- accessibility, usability and performance checks where relevant;
- dependency and secret scanning.

Critical rules must have traceable test cases. A green build, successful demo, or AI assertion is not sufficient evidence.

## 13. Token and context efficiency

- Use one focused task per session.
- Keep model and stable instruction prefix consistent within a task when practical; change model when quality requires it.
- Use `/clear` for an unrelated task; use `/compact` only when continuing the same task and the retained context is useful.
- Persist decisions, test results, changed files and next steps in repository documents before ending a session.
- Keep `CLAUDE.md` short; Constitution and detailed documents remain linked sources, not duplicated blocks.
- Use subagents only for independent work whose isolation/parallelism justifies additional usage. They can increase total usage.
- Use Graphify to locate relevant code relationships, but verify source files.
- Track actual usage/time/rework on the first 3–5 representative tasks. Do not promise fixed token savings from caching, Graphify, compaction or subagents.

Useful Claude Code commands may include `/status`, `/context`, `/usage` or `/cost`, `/doctor`, `/compact`, `/clear`, and `/help`; verify command availability in the installed version. `/doctor` checks tool health, not the correctness of project documentation.

## 14. Backup, incident and recovery

- Keep a private remote Git repository with restricted access and MFA.
- Maintain a separate encrypted backup on a distinct storage destination, with a documented schedule.
- Back up essential project documents, source, lockfiles, migration scripts, test fixtures (synthetic only), and configuration templates; never back up plaintext secrets.
- Document how to restore the repository and rebuild tools/Graphify from clean state.
- Test restoration before production readiness and periodically thereafter.
- If a device is lost or compromised: revoke tokens/sessions, rotate exposed credentials, assess remote repository access, restore from a clean environment, and record the incident.

## 15. Setup sequence and acceptance gates

**Gate 0 — Workstation discovery:** verify exact device, OS, RAM, CPU, storage/free space, permissions and backup destination.

> **Status: COMPLETE (29 Nov 2026).** Results recorded in §2. The Product Owner approved recording them.

**Gate 1 — Project repository:** create private Git repository; establish initial commit and backup; verify restore path.

> **Evidence (12 Dec 2026): PARTLY COMPLETE.** Private repository, first commits, two encrypted backups and two passed restore tests exist (`BACKUP_PROCEDURE.md`, 28 and 29 Nov 2026). **Open:** repository ownership, collaborators and MFA are not verified. The repository is under the account `AI-Wardrobe-coder`, which the Product Owner said is not to be treated as an approved organizational owner (30 Nov 2026). The weekly backup is overdue.

**Gate 2 — Beginner-friendly agent access:** install/open Claude Code through the simplest supported GUI or guided native installer; sign in; verify model and usage status. Introduce PowerShell only with guided explanation.

> **Status: PARTLY COMPLETE (29 Nov 2026).** Installed, signed in, model and usage status checked; results in §2. Open: permission scope needs Product Owner review.
>
> **Approval note (corrected 11 Dec 2026):** on 29 Nov 2026 at 23:43 local time, the Product Owner approved recording this status: "Gate 2 remains PARTLY COMPLETE because permission scope still requires Product Owner review." That approval covers recording the status only. It did **not** approve or finalize the permission scope, which still requires Product Owner review, and it approves no other Gate 2 requirement, security permission, implementation or deployment. This note replaces a 10 Dec 2026 review note, which wrongly said that no traceable approval had been found.

**Gate 3 — Codex reviewer:** install/sign in; configure review-only defaults; test on a harmless documentation diff.

> **Evidence (12 Dec 2026): PARTLY COMPLETE.** Codex CLI 0.173.0 reviewed Feature 01 in a read-only sandbox on 2 Dec 2026 (`04_RESEARCH_AND_AUDITS/CODEX_REVIEW_FEATURE01_2026-12-02.md`). **Open:** the documentation-diff test, the v0.3 document review (A-19), and review of commits `c5472b2` and `64bb570`.

**Gate 4 — Documentation baseline:** place the complete PPG source pack in the repository; create document register, `AGENTS.md`, `CLAUDE.md`, `CODEX.md`; run read-only completeness and contradiction audit.

> **Evidence (12 Dec 2026): PARTLY COMPLETE.** The registers, agent files and v0.3 documents exist. A completeness and contradiction review was made on 12 Dec 2026 (`06_EXECUTION_READINESS/`). **Open:** independent review (A-19) and Product Owner sign-off. Original source files are kept outside Git on purpose (`README.md`).

**Gate 5 — Graphify pilot:** verify source/license and local-only behavior; index only the documentation/code sandbox; measure resource use; keep disabled if performance or privacy is unsatisfactory.

> **Status (13 Dec 2026): PASS (GREEN)**, for the exact version and operating limits below. *(Until 13 Dec 2026 this line read "NOT STARTED".)* Graphify stays optional (D-042), so this gate blocks nothing.
>
> **Tool checked:** PyPI package `graphifyy` (double "y") 0.9.129, installed with uv 0.13.15 in its own Python 3.13.17 environment. Publisher: `Graphify-Labs/graphify` on GitHub. Other packages with similar names are not this tool.
>
> | Criterion | Result | Method and evidence (13 Dec 2026) |
> |---|---|---|
> | Verify source | **PASS** | The published wheel was read into memory; its SHA-256 is `b69f013759072f0d74b3465e414e73bfbb7513cc6977e98e3dcd98612736bfc6`, as PyPI lists. All its files are identical to the installed ones. The same holds for the 30 packages it uses. PyPI records that the project's own GitHub workflow published it |
> | Verify licence | **PASS** | Apache-2.0 in the package, on PyPI and on GitHub. The other 30 packages have permissive licences (MIT, BSD, Apache-2.0) |
> | Local-only behaviour | **PASS** | One extraction and one clustering run were observed: no network call in any Graphify process, and no connection in Windows' connection table. Both gave the same graph with network calls denied. A control program proved that the monitor notices connections. None of its 57 native files links to a Windows network library. Four graph queries made no connection |
> | Index only the sandbox | **PASS** | Only the 9 files of `app/src` are in the graph. Outside its own installation, Graphify read only those files, ignore rules, `app/package.json` and its own settings. It wrote only to the external folder |
> | Measure resource use | **PASS** | Extraction: 2.6 s, 66 MB peak in the largest process, available memory fell by at most 116 MB. Clustering: 1.6 s, 60 MB. Queries: about 1 s, 46 to 56 MB. Disk: 151 MB for the tool |
> | Keep disabled if performance or privacy is unsatisfactory | **PASS** | Both are satisfactory within the limits below. Outside them, Graphify must not be used for PPG |
>
> **Commands checked:** `graphify extract <app/src> --code-only --out <external folder>` and `graphify cluster-only <external folder> --no-label`.
> **Graph checked:** 91 nodes, 251 edges, commit `2241e38` **plus uncommitted changes** in `app/src`. It equals the graph in daily use. The file fingerprints are in the evidence.
> **Evidence:** `C:\Users\HP\Projects\ppg-graphify-analysis\gate5-2026-12-13\evidence\` (outside Git). SHA-256 of its list `SHA256SUMS.txt`: `cc55c40c9adfe4d71c4e5cccf14dde375ea48c20431410618357383a8cdd6cc1`.
>
> **Operating limits (full rules: `CLAUDE.md`, "Graphify Usage and Safety Rules"):** `app/src` only; code-only; output only in `C:\Users\HP\Projects\ppg-graphify-analysis`; every clustering command with `--no-label`; never `graphify label`; manual refresh only; no watch mode, hooks, strict mode, automatic extraction, global merging or hosted service.
>
> **Findings kept on record**
> - **Clustering is not local by default (earlier result: FAIL).** Without `--no-label` it asks an AI service for names if it finds an API key or the `claude` command. The gate passes because `--no-label` is now mandatory, and the runs above used it. This is a written rule, not a technical block.
> - **The original installation was not observed (earlier result: NOT VERIFIED).** This can no longer be done. The comparison with the published files replaces it.
> - **`graph.html` is not offline.** Clustering also creates this page. Opening it loads a script from `unpkg.com`. Do not open it, or add `--no-viz`.
> - **Query results reach the AI assistant that asked for them,** like any code it reads.
> - **Network calls were denied inside Graphify's own processes,** not by Windows. The short local `git` commands it starts (`ls-files`, `config`, `rev-parse`) were recorded but not monitored themselves.
> - **The publisher record was read from PyPI.** Its digital signature was not checked separately.
> - **The installation changed files outside this repository:** it created `~/.claude/CLAUDE.md` (applies to all projects), `~/.claude/skills/graphify/`, two programs in `~/.local/bin` and `~/.cache/graphify`.
> - **Not decided here:** `OI-025` (MCP), `OI-026` (8 GB RAM) and `OI-043` stay open.
>
> **Check again** before using another Graphify version, another scope or any other command.

**Gate 6 — Quality/security foundation:** establish lint, typecheck, test framework, secret scanning, dependency review, backup/restore and human approval rules.

> **Evidence (12 Dec 2026): PARTLY COMPLETE.** Present: tests and the local quality gate (`node --run check`), the pre-push hook, `MERGE_CHECKLIST.md` and the backup procedure. **Missing:** lint, type checking, CI, secret scanning and dependency review. `app/README.md` mentions "Gate 6b", which this Blueprint does not define; splitting Gate 6 was a proposal that was never approved.
>
> **Type checking (14 Dec 2026): still missing as a permanent check.** It was run by hand with a temporary compiler and passed on the committed code (`DECISION_LOG.md` §2.16, criterion 7). Nothing repeats it automatically. A lasting solution means adding the compiler to the project, which is part of the stack decision (`OI-017`).

**Gate 7 — Architecture approval:** resolve blocking policy and architecture issues; complete competitor/product research required by the roadmap; obtain explicit Product Owner approval before production feature coding.

> **Status (12 Dec 2026): NOT COMPLETE.** Competitor research is no longer part of this gate (D-050). Architecture approval is still needed: `OI-017` is OPEN. Feature 01 was approved as pilot development only (D-051). That did not complete this gate.

> **Other gates.** The gates above cover the engineering environment. Gates for requirements, architecture, security, pilot and deployment are in `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md`, which shows how the two sets connect.

## 16. Definition of environment readiness

The environment is ready only when:
- [x] Exact PC hardware/OS facts are recorded. *(Gate 0, 29 Nov 2026; see §2.)*
- [ ] Private repository ownership and access are verified.
- [x] Initial commit and independent encrypted backup exist. *(28 and 29 Nov 2026, `BACKUP_PROCEDURE.md`. No repository backup since then.)*
- [x] A restore test has succeeded. *(28 and 29 Nov 2026, `BACKUP_PROCEDURE.md`.)*
- [ ] Claude Code can read project instructions and operate within scoped permissions. *(Reads instructions: yes. Permission scope: waiting for Product Owner review.)*
- [ ] Codex can review a diff without modifying it by default. *(Used read-only once, 2 Dec 2026. Gate 3 test not done.)*
- [ ] The complete document inventory and file-presence audit pass. *(Prepared 12 Dec 2026; waiting for review.)*
- [ ] PPG project name and authority hierarchy are consistent. *(Corrected 12 Dec 2026; waiting for review.)*
- [ ] Open policy/security blockers are visible and not silently implemented. *(Listed 12 Dec 2026; waiting for review.)*
- [ ] Secrets and real procurement data are excluded from prompts, Git, Graphify and test fixtures. *(Rules and `.gitignore` exist. No secret scan has been run.)*
- [ ] Required checks run successfully on the actual PC. *(`node --run check` passed, 108 of 108, on 10 Dec 2026. Lint, type checking and scanning do not exist yet.)*
- [ ] Product Owner approves the next implementation gate.

*Ticks and notes of 12 Dec 2026 record existing evidence only. They approve nothing.*

> **Update (30 Dec 2026), replacing older words in §15 and §16:**
> - **Gate 1:** backups were made and restored on 17, 18 (two) and 24 Dec 2026 (`BACKUP_PROCEDURE.md`), so "the weekly backup is overdue" and "no repository backup since then" no longer hold. The GitHub account is now named `drovida`. Ownership, collaborators and MFA are still not verified.
> - **Gate 3:** Codex reviewed the ADR revisions, the trial scripts and the D-054 record in December 2026. The saved reviews are in `90_ARCHIVE/04_RESEARCH_AND_AUDITS/`. The review of the v0.3 documents (A-19) is still open, and no Codex run is authorized now.
> - **Gate 4:** the documents were reorganized on 30 Dec 2026 (`PPG_DOCUMENT_GOVERNANCE_RESET_AND_DEVELOPMENT_BASELINE.md`). Independent review and sign-off are still open.
> - **Gate 6:** the last recorded run of the app's own suite is 400 of 400 on 27 Dec 2026. Type check, lint, CI and secret scan are still missing.
> - **Gate 7:** the database architecture is approved (ADR-001). `OI-017` is OPEN, and hosting is open (`OI-124`). The gate is not complete.

## 17. Official references to re-check at setup

- Claude Code first-day guide: https://support.claude.com/en/articles/14552382-your-first-day-in-claude-code
- Claude Code FAQ: https://support.claude.com/en/articles/14554922-claude-code-user-faq
- Codex CLI guide: https://learn.chatgpt.com/docs/cli
- Codex source and Windows installer: https://github.com/openai/codex
- GitHub protected branches: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches
- Graphify local tooling documentation: https://docs.graphify.com *(corrected 13 Dec 2026 from the package's own details. The earlier link, `graphiffy.com`, is a different address and was not checked. Do not use it.)*

Re-check these references during setup. Do not treat this list as an endorsement of every third-party extension, MCP server, Skill, or hosted service with a similar name.
