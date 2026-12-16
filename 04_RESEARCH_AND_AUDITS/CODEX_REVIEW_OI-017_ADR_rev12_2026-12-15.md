# Codex review: `OI-017` ADR revision 12

**Status:** Evidence record, not a decision. Codex CLI 0.173.0, model `gpt-6-luna`, reasoning effort `high`, read-only, no network, 15 December 2026, under the Product Owner's request of the same day ("Conduct an independent Codex review"; workstream 1 of `06_EXECUTION_READINESS/OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md`). Codex ran no test, SQL or PostgreSQL tool. Claude wrote revision 12, so this is the independent review of it.

**Result: NOT READY.** No Critical finding. **Four High findings:** R12-01 (R3), R12-02 (M2), R12-03 (D10), R12-04 (D7). Eight Medium: R12-05 to R12-12. One Low: R12-13. All arise because older text still describes decided items as open, which the header rule of revision 12 did not cure.

**What was reviewed:** revision 12, SHA-256 `3fc4dfc3b9c609398ed38477e895d354ff39a60e5135b1468695577de3032fd7`. The review copy, `C:\Users\HP\Projects\ppg-review-copy`, held only documents: revisions 11 and 12, their difference, `DECISION_LOG.md`, `OPEN_ISSUES.md`, `BUSINESS_RULES.md`, the closure plan, the master execution plan and the revision 11 review record. No application code, no database and no real records. The copy was deleted after the review.

**After the review:** every finding was corrected and three follow-up checks were run; the third found no open finding. See "Fixes and follow-up checks" at the end.

## Review

### Findings

Ordered by impact. I found no open Critical finding, but the High findings below make revision 12 **NOT READY**.

**R12-01 — High — R3’s adoption is contradicted by stale design and test language.** [ADR §5.1, §4.6.4–§4.6.5, T11, §15 and §19](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 513 of the reviewed version) still describe the isolation check as proposed, conditional on adoption, or not adopted. The §19 note even says it is adopted under D-086 and then says the proposals “are PROPOSED, not adopted.” An implementer could omit R3, although D-086 adopts it. **Smallest fix:** mark R3 adopted throughout, pending validation by T11; remove the contradictory sentence in §19. Keep open whether `login`/`logout` also need the check.

**R12-02 — High — M2 is selected, but §8.5 and T28 still say no option is selected.** [ADR §8.5 and T28](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 1015 of the reviewed version) say nothing is adopted, label the M2 assessment “not a decision,” and say T28 does not select an option. D-082 selects M2 for `ppg_migrator`, subject to testing and outside review. **Smallest fix:** state consistently that M2 is selected for the migrator; retain T28 as validation, not as a decision test. Keep the remaining `ppg_backup` and `postgres` controls open.

**R12-03 — High — D10 option (c) is selected, but current risks and test branches still describe options (a) and (b) as live.** [ADR §3.1, §9.1, T27 and §15](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 1086 of the reviewed version) say the backup credential can read session hashes and T27 retains successful reads under (a)/(b). The risk register repeats that exposure. D-083 selects (c), under which the backup role cannot read sessions. This could lead readers to implement the wrong grant or misstate current exposure. **Smallest fix:** describe (a)/(b) as rejected alternatives and make the current risk and executable T27 path reflect only (c); keep the `pg_dump` lock behavior as a validation question.

**R12-04 — High — D7’s “no trigger for now” conflicts with the listed trigger design.** [ADR §3.4 and §8.1](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 239 of the reviewed version) list `on_unit_insert()` as a trigger and say audit rows come from “the trigger.” D-081 says `unit.created` is not written by a trigger for now; trigger and function approaches must first be compared. An implementer could treat the trigger as decided. **Smallest fix:** mark the trigger entry as an unselected alternative and record that the comparison remains open.

**R12-05 — Medium — D-094’s deputy approval is missing from the assignment flow and test.** [ADR §4.6.2, §4.6.6, §4.6.8 and T34](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 477 of the reviewed version) still frame approval as the PF’s action; the §4.6.8 table says approval in the PF’s absence is open, and T34 omits the deputy path. D-094 decides that, for the Compassion/FCP profile only, an advance-named deputy PF may approve with a time limit and audit record, never the Organization administrator. The introduction to §4.6.8 does capture the profile limit and the still-open deputy naming/time-limit details, but does not correct these flow and test passages. **Smallest fix:** reflect the deputy route in §4.6.2 and T34, and update the question row while retaining who names the deputy and the time limit as open.

**R12-06 — Medium — D-088’s development choice is not applied to T26.** [ADR §6.3, §10 and T26(d′)](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 750 of the reviewed version) still list `CONNECTION LIMIT` as an unselected development option and describe its test as conditional on adoption. D-088 decides there is no such limit in development; login rate limiting is handled with `OI-021` before the pilot. **Smallest fix:** remove or mark the development connection-limit test not applicable; distinguish the still-open pilot-host choice if one remains.

**R12-07 — Medium — §14.1’s approval annotations leave old “open” and “needs approval” text in place.** [ADR §14.1 and §17 blocker 7a](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 1218 of the reviewed version) still call the provisioning paths and shared library unapproved, say the library choice is undecided, and say the approved test arrangement needs approval before the harness is built. Parenthetical notes record D-089 to D-092, but do not replace the contradictory status claims. D-089 approves the arrangement as written, keeps Tier C automatic deletion off until item 63 is demonstrated; D-090 approves the development evidence arrangement; D-091 selects Tier P; D-092 selects the shared library. **Smallest fix:** replace those old status clauses with the decisions and their remaining conditions. Keep automatic deletion disabled until item 63 is demonstrated.

**R12-08 — Medium — D-093’s accepted development risk is still presented as an open choice.** [ADR §8.5.5 and §17](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 1080 of the reviewed version) calls the assessment “not a decision” and says whether to accept the schema-owner reach is still open. D-093 accepts it for development as detection only, with outside review before the pilot. **Smallest fix:** state that decision directly; leave the outside review and pilot risk disposition as pending.

**R12-09 — Medium — §12 retains decided D1 and D16 items as open.** [ADR §12 steps 3, 5 and 7](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 1167 of the reviewed version) says disabled/deleted organization name reuse is open and individual resets and broader provisioning are “not designed here,” then appends D-077 and D-085 notes. The notes identify the decisions but do not remove the stale text. **Smallest fix:** make the no-reuse rule part of the migration plan; state that account creation and password-reset processes belong in the accounts and roles feature, while their designs remain open.

**R12-10 — Medium — D-079’s chosen process is absent from §8.1.** [ADR §8.1](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 857 of the reviewed version) lists open flood controls, monitoring and retention without saying that real traffic is measured first, engineering then proposes per-user, per-session and network limits with alert thresholds for approval, or that denial-record retention follows `OI-011`. Those details appear in §19, but §8.1 is where this is implemented. **Smallest fix:** add that decision path to §8.1; keep values and approval open.

**R12-11 — Medium — §17’s open-items lists are incomplete.** [ADR §17](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 1479 of the reviewed version) does not list several open details that §19 records, including D6’s allow-list entries, D7’s comparison, D9’s `ppg_backup`/`postgres` controls, D10’s backup tooling and key custody, D11’s driver version/assessment and pilot host, D15’s matrix, D16’s feature design, and D18’s per-feature column lists. The header’s pointer to §19 helps a reader find them, but does not make §17 a complete blocker/open-work list. **Smallest fix:** add these items to §17 or explicitly make §19 the complete open-details register and cross-reference it from §17.

**R12-12 — Medium — §16 leaves review sequencing ambiguous.** [ADR §16](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 1442 of the reviewed version) says implementation is ready only after an independent review of §6–§8, including final D2 selection and login redesign, while its sequence note puts the outside specialist’s review before the pilot. The [master execution plan M-1](../06_EXECUTION_READINESS/OI-017_MASTER_EXECUTION_PLAN_2026-12-15.md) (line 76) identifies this disagreement. **Smallest fix:** specify whether “independent review” at implementation readiness means Codex’s development review or an outside specialist review, and define any second review stage.

**R12-13 — Low — The project-registration statement at the end is stale.** [ADR status statement](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 1841 of the reviewed version) says the folder is uncommitted and not listed in the document register, while the header says such statements are out of date and that the ADR is committed locally and registered. This is not a decision or closure error, but leaves inconsistent provenance. **Smallest fix:** remove or update the stale project-change bullets.

### Fidelity, status and closure

The D-075 to D-096 entries are substantially faithful to `DECISION_LOG.md` §2.19. D-094 retains its Compassion/FCP profile limit and leaves only deputy naming and the time limit open. D-096 keeps Argon2id as a candidate, not a final selection. D-089 to D-093 are recorded across §14.1, §8.5.5 and §17, though some old wording conflicts with those updates as noted above.

The status lines correctly say **DRAFT**, **NOT APPROVED**, not reviewed by Codex, and that `OI-017` remains **OPEN**. The closure language in §16 states conditions for future closure; it does not claim those conditions are met. The stale registration statement in R12-13 does not change the ADR’s approval or issue status.

The technical choices are coherent on paper: R3 supports the revocation design if the context-function check is implemented and T11 validates it; M2 makes change windows planned downtime under the fail-closed drift check; option (c) keeps session rows outside the backup role’s reach; and D-093 explicitly accepts schema-owner reach for development detection only. D-088 fits application-layer hashing, with rate limiting still assigned to `OI-021`. The remaining contradictions and test wording need correction before implementation guidance is reliable.

### Still open before final approval

Revision 12’s §19 contains many of the open details, but §17 is not a complete checklist. Before final approval, the remaining work includes:

- Assign the ADR identifier and location; decide whether the FCP boundary is required before the Feature 01 merge.
- Complete the login redesign and have the outside specialist assess Argon2id, its settings, input-byte limit, upgrade rule and measurements; choose the final algorithm/settings after that review.
- Define the logout failure-record design and its readers, investigation, retention, deletion and alerting; measure denial traffic, propose limits and alert thresholds for approval, and resolve denial retention through `OI-011`.
- Define the strict allow-list entries; compare trigger versus function handling for `unit.created`.
- Validate M2 and complete the remaining `ppg_backup` and `postgres` controls; choose backup tooling and key custody, resolve `pg_dump` behavior under option (c), and complete the driver version assessment and pilot-host decisions.
- Approve the `audit_events` role matrix before any read path; design the controlled account and password-reset processes in the accounts and roles feature.
- Define D18’s named free-text columns per feature and measure slowdown; resolve the statistics restore/upgrade question.
- Complete remaining technical work: N3 audit behavior, the production-unreachable fault-injection seam, whether login/logout need the isolation check, the long-transaction threshold and pilot approach, Tier C memory/runtime, `NOLOGIN` session behavior, function-name resolution, and `PUBLIC EXECUTE`.
- Complete the FCP design, including assignment-role and supplier details (`OI-023`), the deputy/time-limit details, and the still-open Feature 01 merge boundary.

### Sequencing (M-1)

This is a real textual ambiguity with an apparent contradiction: “ready to implement” requires an independent §6–§8 review including the D2 outcome, while the sequence note puts the outside specialist before the pilot. The note distinguishes a Codex development review from the specialist’s pre-pilot review, but §16 does not say which one satisfies implementation readiness. D-096 also leaves final D2 selection until the specialist’s assessment.

My view: clarify the stages explicitly. I recommend a specialist design review before implementation, followed by a focused review of the implemented controls before the pilot. That resolves the timing conflict and lets the specialist assess D2 before its selection is finalized.

### Verdict

**NOT READY** to serve as the basis for completing the FCP design and final ADR: the High findings leave the adopted R3, M2, D7 and D10 decisions contradicted by implementation-facing text.

This review was read-only. I modified no files and ran nothing.
## Fixes and follow-up checks (15 December 2026)

Claude corrected revision 12 in place, without a new revision; revision 11 and earlier are unchanged. Each round's changes are listed in revision 12 §26. Each check below was read-only Codex (same CLI, model and settings), working on a documents-only copy that held the version checked, the corrected version, their difference, the earlier findings and `DECISION_LOG.md`. Each copy was deleted afterwards.

| Round | What was corrected | Codex check | Result |
|---|---|---|---|
| 1 | R12-01 to R12-13 (50 edits; R12-12 recorded as an open question for the Product Owner, M-1, not decided) | Follow-up check 1 | **RESOLVED** (no open Critical or High). R12-02, R12-05, R12-07 and R12-08 partly resolved; four new Medium findings, R12-14 to R12-17 |
| 2 | The rest of R12-02, R12-05, R12-07, R12-08; R12-14 to R12-17 | Follow-up check 2 | **NOT RESOLVED**: one new Medium, R12-18 (two more places still called the development evidence location and retention open, contrary to D-090). The rest RESOLVED. It confirmed T34's new deputy-PF case (iv) follows the existing §4.6.2 rules and that no decision's meaning changed |
| 3 | R12-18 (§14.1 and the §15 test-harness risk row) | Follow-up check 3 | **RESOLVED: no open finding.** No other passage found presenting D-090, D-091 or D-092 as open |

### Final status of every finding

| Finding | Severity | Final status |
|---|---|---|
| R12-01 R3 adopted | High | RESOLVED (check 1) |
| R12-02 M2 selected | High | RESOLVED (check 2) |
| R12-03 D10 option (c) | High | RESOLVED (check 1) |
| R12-04 no `unit.created` trigger for now | High | RESOLVED (check 1) |
| R12-05 deputy PF | Medium | RESOLVED (check 2) |
| R12-06 no `CONNECTION LIMIT` in development | Medium | RESOLVED (check 1) |
| R12-07 test arrangement approved | Medium | RESOLVED (check 3) |
| R12-08 schema-owner reach accepted for development | Medium | RESOLVED (check 2) |
| R12-09 D1 and D16 in §12 | Medium | RESOLVED (check 1) |
| R12-10 D-079 process in §8.1 | Medium | RESOLVED (check 1) |
| R12-11 open lists incomplete | Medium | RESOLVED (check 1) |
| R12-12 review sequencing | Medium | **Handling RESOLVED (check 1); the question itself waits for the Product Owner's decision (M-1)** |
| R12-13 stale project statement | Low | RESOLVED (check 1) |
| R12-14 §8.5.5 "decides nothing" | Medium | RESOLVED (check 2) |
| R12-15 "whichever of M1–M4" | Medium | RESOLVED (check 2) |
| R12-16 Tier P and evidence status | Medium | RESOLVED (check 3) |
| R12-17 "D14, OPEN" | Medium | RESOLVED (check 2) |
| R12-18 evidence still called open | Medium | RESOLVED (check 3) |

**Revision 12 after all corrections:** SHA-256 `6b164638d6437c5548c4060bef2f277f9c2f160d6dd6725b69d4a111296afdca` (the version check 3 saw). Afterwards only the status lines recording these results were added (the header note and the end of §26); with them, SHA-256 `f478d733a1bb545f288f22745c969f2190ac824051d586bd9e5f5ac94cdea0b7`.

**What this does and doesn't show.** It shows that revision 12, as corrected, records D-075 to D-096 without open contradictions that Codex found, in the sections reviewed. It is a desk review of a document. It is not approval of the ADR (that is the Product Owner's, P-12), not a test of anything, and not the outside specialist's review. Codex's view on M-1 (it recommends a specialist design review before implementation and a second review before the pilot) is advice; the decision is the Product Owner's.

### Codex follow-up check 1 (verbatim, links shortened)

#### R12-01 to R12-13

| Finding | Status | Reason |
|---|---|---|
| R12-01 | **RESOLVED** | R3 is identified as adopted in the context functions, revocation summary, T11, risk text and decision register. T11 remains validation, not a decision gate. |
| R12-02 | **PARTLY RESOLVED** | §8.5 and T28 now select M2 for the migrator, subject to testing and outside review. But §8.5.4 item 6 still says “Whichever of M1–M4 you choose,” leaving the selection sounding open. See R12-15. |
| R12-03 | **RESOLVED** | Option (c) is treated as selected; options (a) and (b) are described as rejected alternatives. The backup tooling and key custody remain open as D-083 allows. |
| R12-04 | **RESOLVED** | The trigger is marked unselected, and §8.1 says `unit.created` may come from the trigger only if the comparison selects it. |
| R12-05 | **PARTLY RESOLVED** | The assignment flow records the deputy route and administrator block. T34 says the deputy cases will be added after the deputy naming and time-limit details are decided, although D-094 already decides the route and its safeguards in principle. |
| R12-06 | **RESOLVED** | T26(d′) says the connection-limit test is not applicable in development, consistent with D-088. It is retained conditionally for a pilot host. |
| R12-07 | **PARTLY RESOLVED** | The test arrangement and development evidence approach are recorded as approved, but §14.1 retains open-status wording about per-run Tier P and evidence location/retention. See R12-16. |
| R12-08 | **PARTLY RESOLVED** | §8.5.5 states D-093’s development-only, detection-only acceptance, but its heading says the section “decides nothing,” which contradicts that decision. See R12-14. |
| R12-09 | **RESOLVED** | §12 step 3 prohibits reuse of disabled or deleted Organizations’ names; steps 5 and 7 place account creation and password-reset design in the accounts and roles feature. |
| R12-10 | **RESOLVED** | §8.1 records D-079’s measure-first process, proposed limits and alert thresholds for approval, and retention under `OI-011`. |
| R12-11 | **RESOLVED** | §17 now identifies §19 as the complete register of still-open D1–D18 details and lists the outstanding items. |
| R12-12 | **RESOLVED as handling** | §16 records the sequencing issue as open for the Product Owner’s decision, as M-1 requires. The sequencing itself remains undecided. |
| R12-13 | **RESOLVED** | The status statement now says the earlier folder is committed and registered, and that revision 12 itself is not yet committed. |

#### New findings

| ID | Severity | Location | Problem | Smallest fix |
|---|---|---|---|---|
| R12-14 | Medium | [§8.5.5](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 1066 of the version checked) | The heading says this section “records risks, decides nothing,” despite D-093 accepting the schema-owner reach for development as detection only. | Change the heading to say it records the risk and D-093’s development-only acceptance. |
| R12-15 | Medium | [§8.5.4 item 6](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 1062 of the version checked) | “Whichever of M1–M4 you choose” still presents the migrator option as undecided, although D-082 selected M2. | State the remaining authority under selected M2; retain open choices only for the still-open `ppg_backup` and `postgres` controls. |
| R12-16 | Medium | [§14.1](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 1370 of the version checked) | The text says evidence location and retention stay open and per-run Tier P is “not adopted,” despite D-090 deciding the development evidence arrangement and D-091 selecting Tier P. | Replace those status clauses with the D-090 and D-091 decisions; distinguish the pilot retention still open under `OI-011`. |
| R12-17 | Medium | [§6.2](OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev12_DRAFT.md) (line 711 of the version checked) | “Independent security review (D14, OPEN)” overstates what remains undecided: D-095 decided the reviewer type; the reviewer’s identity and engagement approval remain open. | Say the reviewer type is decided and identify only the person and engagement approval as open. |

The focused checks of **D-094’s deputy-PF scope, D-077’s name-reuse rule, §8.1, §14.1 item 5, T26(d′), and the substance of §8.5.5** found no changed decision meaning or unsupported widening. The corrections also showed no broken table or wrong section reference.

**Verdict: RESOLVED** under the requested threshold: there are no open Critical or High findings. The remaining findings are Medium.

This check was read-only: I modified no files and ran no tests, SQL, builds, or project code.
### Codex follow-up check 2 (verbatim)

#### Status

| Finding | Status | Reason |
|---|---|---|
| R12-02 | **RESOLVED** | §8.5.3 and T28 identify M2 as selected for the migrator, subject to testing and outside review. Item 6 no longer presents that choice as open; `ppg_backup` and `postgres` controls remain open. |
| R12-05 | **RESOLVED** | §4.6.2 and T34 include the deputy route, its safeguards, and the Organization administrator block. Case (iv) follows the existing rules that an approver cannot be the requester or the person assigned. |
| R12-07 | **PARTLY RESOLVED** | §14.1 and §17 record the approved arrangement, but §14.1 still says evidence location and retention “stay OPEN,” contradicting the development decision in D-090. |
| R12-08 | **RESOLVED** | §8.5.5 now says the schema-owner reach is accepted for development as detection only, with pilot handling still to be decided. |
| R12-14 | **RESOLVED** | The §8.5.5 heading no longer says the section “decides nothing.” |
| R12-15 | **RESOLVED** | §8.5.4 item 6 states that M2 is selected and leaves the other roles’ controls open. |
| R12-16 | **PARTLY RESOLVED** | §14.1 item 5 and §17 record D-090’s development evidence arrangement, but a stale §14.1 sentence still says location and retention are open. |
| R12-17 | **RESOLVED** | §6.2 says the reviewer type is decided and leaves the person’s identity and engagement approval open, matching D-095. |

#### Decision fidelity and consistency

T34 case (iv) is supported by §4.6.2’s general safeguards: the approver cannot be the requester, and neither the requester nor approver can be the person assigned. The new deputy cases stay within D-094’s Compassion/FCP-only scope. The audit record naming the deputy is consistent with the assignment’s `approved_by` field and the requirement to audit both steps.

The §8.5.4 item 6 correction preserves M2’s meaning under D-082. §8.5.5 and §6.2 also accurately reflect D-093 and D-095. I found no other changed decision meaning or unsupported addition.

**R12-18 — Medium — §14.1 evidence-preservation paragraph and §15 test-harness risk row.** The evidence-preservation paragraph still says location and retention stay open; the risk row says evidence location and retention are open. Both conflict with D-090’s development decision. **Smallest fix:** limit those open-status statements to pilot retention and unresolved stronger integrity; state that the development location and retention are decided under D-090.

The corrections add no broken table. T34’s long cell remains part of its table row. I found no other wrong reference introduced by the changes.

**Verdict: NOT RESOLVED.** R12-18 remains open.

This check was read-only. I modified no files, accessed no network, and ran nothing.
### Codex follow-up check 3 (verbatim)

| Finding | Status | Reason |
|---|---|---|
| R12-07 | **RESOLVED** | §14.1 and §17 now reflect the approved test arrangement and state that development evidence location and retention are decided under D-090. |
| R12-16 | **RESOLVED** | The stale open-status wording is replaced in §14.1; development interim evidence follows D-090. |
| R12-18 | **RESOLVED** | §14.1 and the §15 risk row now distinguish decided development evidence handling from pilot retention, which remains open under `OI-011`. The risk row also identifies the shared library as decided under D-092. |

I found no other in-scope passage presenting development evidence location or retention, per-run Tier P, or the shared lifecycle library as open. The open pilot retention under `OI-011` is legitimate and excluded.

The corrections preserve the decisions’ meaning. The §15 risk row remains a valid table row.

**New findings:** None.

**Verdict: RESOLVED** — no open finding from this review.

This check was read-only. I ran no tests, scripts, or application commands, and used no network.