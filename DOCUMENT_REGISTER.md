# Document Register — Partnership Procurement Governance (PPG)

`DOCUMENT_REGISTER.csv` is the master register. The handoff package includes extracted-text copies of the main AI engineering blueprint, technical validation decisions, Kinyarwanda procurement procedure source, supplier anonymity discussion note, standalone Business Rules and Decision Log, and the Business Rules Audit copies. Original DOCX files remain in the ChatGPT Library where noted.

**One archive remains Library-only:** `FCP_Procurement_Governance_Graphify_Update_v0.2.zip` could not be materialized into this package. It is not required for Claude's first document audit; retrieve it from the Library before making a final Graphify adoption decision.

The unrelated `Pasted text(3).txt` was inspected and excluded because it contains unrelated shopping/product material.

The package's document inventory is complete for the PPG-relevant items located in the Library listing, subject to the explicit Library-only Graphify archive and original-file provenance notes in the CSV. Claude must still verify file presence and compare duplicate/version candidates before declaring the baseline fully reconciled.


## Addendum — 27 November 2026

Updated core documents: `BUSINESS_RULES.md`, `SYSTEM_ARCHITECTURE.md`, `SECURITY_GOVERNANCE.md`, `OPEN_ISSUES.md`, and `DECISION_LOG.md`. The new requirements are recorded as D-043 to D-046 (numbered D-034 to D-037 in the 27 Nov root files; renumbered under A-03). `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` is deliberately unchanged because these are procurement-domain rules, not development-environment decisions.

## Consolidation — 28 November 2026 (baseline v0.3)

Prepared in `PPG_Working` under approvals A-01 to A-26. Not yet signed off (independent review A-19 and Product Owner sign-off pending). The originals in `PPG_Project` are unchanged (A-01, A-02).

- **Core documents at v0.3:** `DECISION_LOG.md`, `OPEN_ISSUES.md`, `BUSINESS_RULES.md`, `PROJECT_CONSTITUTION.md`, `SECURITY_GOVERNANCE.md`, `SYSTEM_ARCHITECTURE.md`, `IMPLEMENTATION_ROADMAP.md`. `PRODUCT_VISION.md` stays at 0.1 (not changed). `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md` is not changed.
- **Correction (A-26), Foundation Pack v0.2 ZIP:** it was described as "Canonical baseline source" and "Current baseline, subject to consolidation audit". It actually holds the v0.1 (08 Nov 2026) versions of the files. The approved v0.2 baseline is the standalone Business Rules and Decision Log copies in `03_ORIGINAL_SOURCE_MATERIAL/`.
- **Correction (A-26), Foundation Pack extracted text:** `FCP_Procurement_Governance_Foundation_Pack_extracted.txt` is incomplete. It stops inside the Decision Log at D-012. Use the original DOCX for anything after that point.
- **Exclusions (A-17):** `Library_Pasted_text_3.txt` (an AliExpress product page) and `Library_Pasted_text_legacy_June_2026.txt` (Closetly material) are not PPG material. Both stay in place; nothing was deleted.
- **Missing (still):** the 15 Nov 2026 v0.2 `OPEN_ISSUES.md` and `PROJECT_CONSTITUTION.md`.
- **Register format note:** in `DOCUMENT_REGISTER.csv` the header has 4 columns, but the four rows from `Library_Pasted_text_2.txt` to `FCP_Procurement_Governance_Foundation_Pack_original.docx` have 5 fields. This was kept as found; fixing it needs a decision on the column layout.
- Rows were added to the CSV for `PROJECT_CONSTITUTION.md` and `IMPLEMENTATION_ROADMAP.md`, which the register did not list.

## Addendum — 30 November 2026

- `DECISION_LOG.md`: new §2.2 records D-047 (temporary interim documentation merge policy) and D-048 (PPG never processes DAO funds; universal rule), both explicitly approved by the Product Owner on 30 Nov 2026. The document stays a v0.3 working copy. No other document was changed by this addendum.

## Addendum — 10 December 2026

Committing any of the files below needs separate Product Owner approval; this addendum does not give it.

- `DECISION_LOG.md`:
  - D-049 (§2.3), D-050 (§2.4) and D-051 (§2.5) were added on 2 Dec 2026.
  - §2.6 (6 Dec 2026) records eight principles the Product Owner agreed for `OI-017` database-draft items. They are recorded as D-052 to D-059 (IDs assigned on 11 Dec 2026 with the Product Owner's approval) and are CONFIRMED for the agreed principle only. Their unresolved implementation and technical details stay OPEN, and PostgreSQL and row-level security remain unapproved proposals. On 10 Dec 2026 the section's title, introduction and rationales were clarified, and ADR D2's wording was corrected so that it no longer implies an adopted PostgreSQL architecture.
  - §2.7 records Product Owner instructions communicated on 10 December 2026.
  - §2.8 (added 11 Dec 2026) records the Product Owner's final approval of the D-052 to D-059 ID assignment on 11 December 2026. It covers ID assignment only.
  - The document stays a v0.3 working copy.
- `OPEN_ISSUES.md`: `OI-016` stays OPEN; its priority changed from P1 to P3 (Product Owner, 2 Dec 2026). Its previous next action is kept as history.
- `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md`: Gate 2 verification note (29 Nov 2026). On 29 Nov 2026 at 23:43 local time, the Product Owner approved recording the status "Gate 2 remains PARTLY COMPLETE because permission scope still requires Product Owner review." (record corrected 11 Dec 2026). That approval covers recording the status only; the permission scope was not approved or finalized and still requires Product Owner review.
- `DOCUMENT_REGISTER.csv`: the four rows from `Library_Pasted_text_2.txt` to `FCP_Procurement_Governance_Foundation_Pack_original.docx` now have 4 fields, which resolves the 28 Nov register format note above. Each row's location moved to the start of its Handling note ("Path: …"), and every original value was kept word for word. Approved by the Product Owner on 10 Dec 2026.
- New rows in `DOCUMENT_REGISTER.csv` (evidence and drafts, not approved decisions):
  - `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_FEATURE01_2026-12-02.md`
  - `04_RESEARCH_AND_AUDITS/PPG_PHASE1_COMPETITOR_STUDY_2026-11-30.md`
  - `04_RESEARCH_AND_AUDITS/PPG_REPOSITORY_CLEANING_REPORT.md` (local only, not committed)
  - the six files in `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/` other than `REV10_DECISION_REVIEW_INPUT.txt`
- Not registered:
  - `REV10_DECISION_REVIEW_INPUT.txt` is not to be committed (broken encoding; it leaves out rev10 §1, §2 and §2a).
  - `.claude/settings.json` is local only until a security plan has been prepared.

## Addendum — 12 December 2026

Prepared under the Product Owner's documentation consolidation assignment of 12 Dec 2026. The documents below were accepted as the working baseline for execution and committed locally the same day, with Product Owner approval (`DECISION_LOG.md` §2.12). Nothing was pushed. Formal sign-off follows the Codex review (A-19).

- **Out of date above:** the 10 Dec addendum says PostgreSQL and row-level security "remain unapproved proposals". Since 12 Dec 2026 they are the preferred design basis for continued technical design (D-060, `DECISION_LOG.md` §2.9). They are still not an adopted architecture, and installation is not approved. *(15 Dec 2026: a one-off trial installation was approved and run, trial approval 5, synthetic data only; an installation for development is still not approved.)*
- **New Decision IDs:** D-061 to D-064 were assigned on 12 Dec 2026 with Product Owner approval (`DECISION_LOG.md` §2.10 and §2.11). D-065 to D-067 were added on 13 Dec 2026 on the Product Owner's instruction (§2.13 and §2.14), then D-068 and D-069 (§2.15). D-068 partly supersedes D-067. D-070 was added on 14 Dec 2026 (§2.16) and supersedes nothing.
- **Updated 13 Dec 2026 for D-068 and D-069:** `DECISION_LOG.md`, `BUSINESS_RULES.md`, `OPEN_ISSUES.md`, `IMPLEMENTATION_ROADMAP.md`, `06_EXECUTION_READINESS/REQUIREMENTS_COMPLETENESS_MATRIX.md` and `app/README.md`.
- **Updated 14 Dec 2026 for D-070:** the same files except `BUSINESS_RULES.md`. The same day, after a Codex review, `DECISION_LOG.md`, `OPEN_ISSUES.md`, `IMPLEMENTATION_ROADMAP.md`, the matrix, `app/README.md` and both registers were corrected (`DECISION_LOG.md`, change log). A later correction that day changed the Stage A status in `DECISION_LOG.md`, the matrix, `EXECUTION_READINESS_GATES.md`, `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md`, `app/README.md` and both registers.
- **New on 14 Dec 2026, not approved as decisions:** `06_EXECUTION_READINESS/PPG_REMEDIATION_AND_PF_PILOT_READINESS_PACKAGE_2026-12-14.md` (recommendations and evidence) and `06_EXECUTION_READINESS/PF_SLICE_1_SCOPE_2026-12-14.md` (proposed scope of the first PF feature, no code). The D-054 prototype folder named here earlier no longer exists: its code was built into `app/` the same day, with Product Owner approval (`DECISION_LOG.md` §2.17).
- **Commit state:** fourteen files were committed locally in `a8f9c47` on 12 Dec 2026, with Product Owner authorization. Nothing was pushed.
- **New folder `06_EXECUTION_READINESS/`:**
  - `EXECUTION_READINESS_GATES.md`: gate status and the `OI-017` order of steps
  - `REQUIREMENTS_COMPLETENESS_MATRIX.md`: coverage of the 27 domains, security completeness and acceptance criteria
  - `CONSOLIDATION_REPORT_2026-12-12.md`: the dated record of this consolidation
- **Updated with dated notes:** all seven core documents, `PRODUCT_VISION.md`, `DEVELOPMENT_ENVIRONMENT_BLUEPRINT.md`, `BACKUP_PROCEDURE.md`, `README.md`, `00_READ_FIRST/README_FIRST.md`, and five `OI-017` documents. Revision 9 was not changed in this assignment.
- **New draft:** `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_FCP_SEPARATION_rev11_INPUT_DRAFT.md`, design input for ADR revision 11. Not approved.
- **New on 15 Dec 2026:** `06_EXECUTION_READINESS/OI-017_RESOLUTION_AND_CLOSURE_PLAN_2026-12-15.md` (PROPOSED; its decisions P-1 to P-6 were approved the same day, `DECISION_LOG.md` §2.18) and `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev11_DRAFT.md` (ADR revision 11: DRAFT, NOT APPROVED; Codex review of 15 Dec 2026: READY WITH CONDITIONS, in `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_ADR_rev11_2026-12-15.md`. Its one Medium finding, R11-01, was fixed the same day, and Codex's check of the fix found it RESOLVED, with no new findings). Revision 10 is kept unchanged. The FCP separation draft moved into revision 11 (§4.6) and is now history. The closure plan's §8 is the answer sheet for the next decisions (P-7 to P-11). The gates (§4), `IMPLEMENTATION_ROADMAP.md`, `SYSTEM_ARCHITECTURE.md` and `REV10_OPEN_ITEMS.md` were brought up to date the same day.
- **After the commit:** `04_RESEARCH_AND_AUDITS/OI-017_ADR_DRAFTS/PPG_OI-017_LOCAL_TRIAL_PLAN_v1.0.md` was written as a draft. Since 14 Dec 2026 the Product Owner accepts it as the reference for the scripts; installing and running are not approved. `04_RESEARCH_AND_AUDITS/OI-017_TRIAL_SCRIPTS/` has 21 files: the runner, its helper file with tests, its README, the fingerprint list and 16 SQL files. They were corrected to match the plan on 14 Dec 2026 and were never run. The first Codex review (12 Dec 2026) answered NOT READY. The second, of the corrected scripts (15 Dec 2026, `04_RESEARCH_AND_AUDITS/CODEX_REVIEW_OI-017_TRIAL_SCRIPTS_2026-12-15.md`), also answered NOT READY. After fixes, the third (`…_2026-12-15b.md`) left two High findings open: NOT READY. Both were fixed the same day, with Product Owner approval, and plan §6.2 changed to match. The fourth review (`…_2026-12-15c.md`) left one High finding open, which Claude's check found to be a misreading of the data: NOT READY. A check that proves the point during the run was added the same day, with Product Owner approval. The fifth review (`…_2026-12-15d.md`) said READY WITH CONDITIONS, with no open Critical or High finding: successful under plan §9. Committed locally on 15 Dec 2026 (`e91f6a1`). Run once the same day, with trial approval 5: COMPLETE (`04_RESEARCH_AND_AUDITS/OI-017_TRIAL_RESULTS_2026-12-15.md`). Git history shows what is committed.
- **CSV:** 20 rows added for documents that had no row, and stale notes corrected. All rows have 4 fields.
- **Not changed in the 12 Dec consolidation:** `CLAUDE.md`, `app/README.md`. *(Note of 14 Dec 2026: `CLAUDE.md` still waits for a separate review. `app/README.md` has changed since then: on 12 Dec in commit `b10d55d`, and on 13 and 14 Dec together with the Feature 01 code. Those later changes are reviewed with that code.)*
- **Still not registered:** `REV10_DECISION_REVIEW_INPUT.txt` and `.claude/settings.json`. The cleaning report keeps its "local only, not committed" note.
- **Documents named in decisions that are still PROPOSED, and that do not exist:** `ACCEPTANCE_CRITERIA.md` (D-035) and `DOCUMENTATION_STANDARD.md` (D-038). Neither is required until its decision is confirmed. Part C of the matrix holds the acceptance criteria for now.
