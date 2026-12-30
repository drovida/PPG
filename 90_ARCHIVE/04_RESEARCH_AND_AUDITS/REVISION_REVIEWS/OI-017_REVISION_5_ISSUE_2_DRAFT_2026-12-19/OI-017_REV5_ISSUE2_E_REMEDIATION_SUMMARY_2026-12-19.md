# `OI-017` Revision 5, second issue: remediation summary

| | |
|---|---|
| **Label** | **PROPOSED — NOT APPROVED** |
| Date | 19 Dec 2026 |
| Written by | Claude. This is a self-report, not an independent review |

**NO CODE OR DATABASE CHANGES WERE MADE. NO TEST WAS RUN. MIGRATION `0006` DOESN'T EXIST. NOTHING WAS SENT TO CODEX. NO B6, REAL-USER OR PILOT AUTHORIZATION IS IMPLIED.**

## 1. The documents and their fingerprints

| Document | File | Lines | SHA-256 | Status |
|---|---|---|---|---|
| **A. The proposed design** | `PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_2_PROPOSED_2026-12-19.md` | 2,621 | `6818ADCEA1352AB9587A6B4B4B212D4C85E3F51889FE6B0F75574331B6DF3CC8` | **For your review.** PROPOSED — NOT APPROVED |
| B. Decision Pack | `OI-017_REV5_ISSUE2_B_PRODUCT_OWNER_DECISION_PACK_2026-12-19.md` | 132 | `B9502E36337B20213BDBEC7859B6B3B321984D9E2F95F3D395754C32C7B82E84` | 18 decided, 2 before B6, 8 for later |
| C. Remediation matrix | `OI-017_REV5_ISSUE2_C_REMEDIATION_MATRIX_H01-H06_2026-12-19.md` | 137 | `6B6100D5D887703EE06ACF4DB6862CBB7D3AAA4F11160BA4AC18AB996B404E87` | Proposed |
| D. Codex manifest | `OI-017_REV5_ISSUE2_D_CODEX_PACKAGE_MANIFEST_2026-12-19.md` | 178 | `938179648F64D1EA0C00AA2A70F4666E2319BDF4A24383995D4A594E73FFA033` | Prepared. Nothing sent |
| E. This summary | `OI-017_REV5_ISSUE2_E_REMEDIATION_SUMMARY_2026-12-19.md` | — | In Claude's closing message. A file can't hold its own fingerprint | Proposed |

**Source:** the first issue of revision 5, 2,380 lines, SHA-256 `00F18D948358FCA3ABDAD8165C6A75C54C6E72477DF133239240C909379C7A6C`. It, its four companions, revision 4 and revision 3 are unchanged.

## 2. Your eleven answers, and what they changed

| Answer | In the design |
|---|---|
| PO-R4-08 A | The account `ppg_login` is decided. Its rights are unchanged, and a test compares them as a whole |
| PO-R4-09 A | The three time limits of D-103 apply to it |
| PO-R4-10 A, development only | PPG stops on every new number, whoever caused it. The accepted risk is written down, and T22.14 shows it, a second stop right after the recovery included |
| PO-R4-11 A | SD6 is the list for Feature 01 in development. One reference ties the service record, your approval record and the server's log together. The text says plainly that the audit trail holds no event. `sessions_exist` has its tests |
| PO-R4-12 B | "Test run" is defined. The runner refuses a used, foreign or shared database. Four test files are split so that each has one database. No expectation may be weakened |
| PO-R4-14 A2 | B6 is "built, not accepted" until B7 has moved the required tests and they have passed |
| PO-R4-15 A | Only you approve. The fingerprint of your approval record goes into the service record |
| PO-R4-17 A, PO-R4-18 A | Both rules are decided. Nobody may call the detection of a Windows start reliable before T22.6 |
| PO-R5-01 A | All sessions end in every recovery. If that can't be confirmed, PPG stays stopped |
| PO-R4-19 A, temporary | A section of its own (SD7.11): the date and a mark for B9 stand in the code, and PPG checks them at its start and at every request |

**None of this is in `DECISION_LOG.md`.** Your words stand in A7 and A8 of the design.

## 3. What still doesn't fit with confirmed decisions

The full list is in EV10 of the design.

| With | What | State |
|---|---|---|
| **D-056** | Not satisfied on this PC in the cases of SD7.5 | A temporary exception (PO-R4-19) |
| **D-056** | A changed and restored account setting isn't noticed. Your exception doesn't name this case | **Open.** It stands in the way of accepting B6 |
| **D-056** | No way to notice a start of Windows is chosen or tested | **Open until T22.6** |
| **D-080** | The record of ending all sessions lies outside the database's audit trail | Accepted for Feature 01 in development |
| **D-091** | "One database per run" now means one for each test file | Decided, not recorded |
| **D-097** | Codex hasn't checked revision 3, 4 or 5 | **Open:** PO-R4-27 |
| **D-097, D-101** | The specialist's review comes after B9. By then the exception has ended, and PPG no longer runs here | **A new decision is needed before that work** |
| **D-103** | Names only `ppg_app` | Decided, not recorded |
| **ADR-001** | The design differs in the places of SD9 | Only an addendum can settle it, after PO-R4-26 |
| **The build plan** | The seed's four tests are moved in B7, the seed itself in B8. So B6 can't be accepted at the end of B7 | Your decision when B7 is planned |

## 4. What blocks B6

1. Your review of this issue, the readings in part 1 of the Decision Pack included.
2. The Codex check that D-097 asks for (PO-R4-27), and its findings dealt with.
3. Your approval of the design (PO-R4-26).
4. Your separate approval to start B6. The setup change and the SQL of `0006` need their own later.

I also recommend recording your eighteen decisions in `DECISION_LOG.md` before B6. That needs your permission.

## 5. What stays open

- PO-R4-13, 16 and 20 to 25, on purpose, each for its later stage. **W1 or W2 for window approvals (PO-R4-23) wasn't touched.**
- **How PPG learns that Windows was started anew: UNRESOLVED.**
- **H1 to H4: NOT MET.** The outside record of PO-R4-01: not designed.
- `OI-021`, `OI-011`, `OI-124`, `OI-004`: OPEN. **`OI-017`: OPEN.**
- The outside specialist (D-095, A-5): not engaged, nobody contacted.

## 6. Is the package ready for the Codex check?

**It is prepared, and it isn't sent.** Every listed file exists, and every fingerprint was computed from the file. If your review changes the design, the manifest must be made anew. Masking the local folder names and the last search for secrets come directly before sending.

## 7. What was checked, and what wasn't

**Checked, by reading and comparing:** your eleven answers stand in A8 word for word; every section of the first issue is still there; section, test and decision numbers point to something that exists; every file path named exists; the functions of SD1, the list of SD6 and the rights agree; every fingerprint in the manifest fits its file; revisions 3 and 4, the first issue, the review records, ADR-001, the Decision Log, the Open Issues, the register and the two local-only files are unchanged.

**Not checked:** nothing was run on PostgreSQL. No test, project script or query was started. Whether the server's log shows the passage of SD7.10 as described, and how long 26 test databases take, is unknown. **No one but Claude has read this issue.**
