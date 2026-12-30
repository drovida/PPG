# Codex review: `OI-017` ADR revision 11

**Status:** Evidence record, not a decision. Codex CLI 0.173.0, model `gpt-6-luna`, reasoning effort `high`, read-only, no network, 15 December 2026, with the Product Owner's approval of the same day ("Yes, run the review"). Codex ran no test, SQL or PostgreSQL tool. Claude wrote revision 11, so this is the independent review of it.

**Result: READY WITH CONDITIONS, with no Critical or High finding.** One Medium finding is open: **R11-01** (which database roles the FCP row policies cover). Codex's condition: resolve it before the FCP design is approved.

**What was reviewed:** revision 11, SHA-256 `0409898a65b1875e57a4d9ac1819a909cc4c3a9fada988c76a94e69c9b3e6d4a` (the same file as in the project at the time of the review). The review copy, `C:\Users\HP\Projects\ppg-review-copy`, held only documents: revision 11, revision 10, the FCP separation draft, `DECISION_LOG.md`, `OPEN_ISSUES.md`, `BUSINESS_RULES.md`, the trial results record, the closure plan, the difference between revisions 10 and 11, and three files of the synthetic trial evidence (`REPORT.md`, `results.json`, `memory.json`). No application code, no database and no real records. The copy was deleted after the review.

**How it ran:** the first start was refused by Codex because the copy was not a Git folder. The second start used Codex's `--skip-git-repo-check` option, so no Git repository or commit was created.

**After the review:** first only the records were updated. Later the same day, with the Product Owner's approval ("Yes, fix R11-01"), R11-01 was fixed in revision 11 (§4.6.5, §7.1, T36) and its review status was updated (header, §25). The fixed file's SHA-256 is `b3b240e64ae44006a0a2a725246d714329b87a6abfb837d6f8fdec70eb0d26cb`. **Codex then checked the fix the same day, with the Product Owner's approval ("Yes, run the check"): R11-01 RESOLVED, no new findings** (see "Check of the R11-01 fix" at the end). Afterwards only the status lines in revision 11 changed (header, the §25 row and the Review line), so its fingerprint changed again; the fix text is the one Codex checked.

## Review

### Findings

**R11-01 — Medium — FCP row-policy scope**  
[Revision 11, §4.6.5](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev11_DRAFT.md) (line 520)

Both restrictive guards apply only `TO ppg_app`, while §4.6.5 says each FCP table will also have role-specific permissive policies. The draft does not say that every other database role with access to an FCP table is denied access or constrained by equivalent guards. That leaves the broad claim that the database checks both boundaries underspecified for any such role or definer function.

**Smallest fix:** specify that every role or function that can access FCP rows must be constrained by both guards, or explicitly prohibit other roles from accessing those tables and require any definer function to enforce both checks.

### Checked and found correct

- **Decisions:** D-071 to D-074 match Decision Log §2.18, including D-072’s condition, D-073’s remaining open items, and D-074’s assignment of the new issue ID `OI-124`. No open decision is presented as decided.
- **Trial corrections:** §4.5, §8.3b, T19, T25(2), T25(3), and the §18 notes reflect the evidence reviewed. In particular, `wrong_function_at_drop` is recorded as succeeding, `end_rows` records four marker rows, and `old_statistics_left` records statistics remaining on all three columns until cleared. The listed leakproof marks match the results. I found no unsupported “as expected” item in the §18 observed-items list.
- **D18 and PostgreSQL 18:** The rule includes `pg_clear_attribute_stats`, names PostgreSQL 18 as the minimum, distinguishes the observed text and UUID operators from the non-leakproof `numeric` operators, and accepts Organization and FCP ID columns as residual risk. The trial supports those stated observations.
- **FCP alignment:** The checks for approved assignments, Organization membership, administrator exclusion, and `READ COMMITTED` context are consistently described. Missing FCP grants and assignment-function design are marked as not yet designed or granted. The draft acknowledges unresolved PF authority and other access paths.
- **§4.7:** The cited business-rule wording and statuses align with the listed rules. Proposed PF, supplier, public, job, and offline directions are labeled as proposals rather than approved requirements.
- **Status and closure:** Revision 11 says `OI-017` remains OPEN and the ADR is NOT APPROVED. Its closure language is conditional on approval, proven and accepted isolation, and a Decision Log entry; it does not claim those criteria are met.

### Verdict

**READY WITH CONDITIONS** for the Product Owner to use revision 11 as the basis for remaining decisions, subject to resolving R11-01 before approving the FCP design.

This was a read-only review. I made no changes and ran no tests, SQL, or PostgreSQL sessions.
## Check of the R11-01 fix (15 December 2026)

**Status:** Evidence record, not a decision. Codex CLI 0.173.0, model `gpt-6-luna`, reasoning effort `high`, read-only, no network, with the Product Owner's approval of the same day ("Yes, run the check"). Codex ran nothing.

**What was checked:** only the change. The review copy held the version reviewed above (rebuilt by undoing the fix; its SHA-256 matched `0409898a65b1875e57a4d9ac1819a909cc4c3a9fada988c76a94e69c9b3e6d4a` exactly), the fixed version (SHA-256 `b3b240e64ae44006a0a2a725246d714329b87a6abfb837d6f8fdec70eb0d26cb`), the difference between them and the report above. The copy was deleted after the check.

**Result: R11-01 RESOLVED. No new findings. Verdict on revision 11: READY WITH CONDITIONS**: the new test conditions have not been run and stay subject to the draft's stated validation.

### R11-01: RESOLVED

The revision now says the restrictive guards apply only to `ppg_app`, requires equivalent Organization and FCP checks for any later role that gets access, and addresses definer functions under their owner’s policies. It also identifies the migrator, backup role, and superusers as remaining bypass risks.

That matches PostgreSQL 18 behavior: policies apply only to roles named by `TO`; with RLS enabled and forced, a role with table privileges but no applicable policy sees no rows and cannot write. The draft correctly marks the per-role default-deny case **VALIDATION REQUIRED** and adds a test for it. A `SECURITY DEFINER` function uses its owner’s privileges and policies, not the caller’s. Superusers and roles with `BYPASSRLS` bypass RLS.

### Test conditions and references

The conditions are testable and sufficient **as written together**: T36 checks the no-policy default-deny case; T2 explicitly requires failure if another role has an FCP policy without both restrictive guards targeting that role. T36 alone would not catch a role that has a policy but lacks a guard; that case depends on T2’s catalog and manifest checks.

The cited sections support the change’s claims: §4.5 S12 states default deny while marking the per-role case for validation; §4.6.6 gap 5 records migrator, backup, and superuser access as remaining risk; §7.1 describes definer-function ownership and adds the FCP checks; §4.7 identifies PF and job access as possible future cases; T36 tests default deny.

The status lines accurately say that Codex reviewed revision 11, the text records R11-01 as fixed, and Codex has not checked the fix. They do not mark the ADR approved. **No new findings.**

### Verdict

**READY WITH CONDITIONS** for the Product Owner to use as the basis for remaining decisions. The policy scope issue is resolved in the draft; the new conditions have not been executed and remain subject to the draft’s stated validation.

This review was read-only. I modified no files and ran nothing.