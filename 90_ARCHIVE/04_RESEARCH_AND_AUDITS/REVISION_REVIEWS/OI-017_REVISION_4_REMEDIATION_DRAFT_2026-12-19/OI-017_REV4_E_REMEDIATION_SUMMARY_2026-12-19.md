# `OI-017` Revision 4: remediation summary

| | |
|---|---|
| **Label** | **PROPOSED — NOT APPROVED** |
| Date | 19 Dec 2026 |
| Written by | Claude. This is a self-report, not an independent review |

**NO CODE OR DATABASE CHANGES WERE MADE. NO B6 OR PILOT AUTHORIZATION IS IMPLIED.**

## 1. The documents and their fingerprints

| Document | File | Lines | SHA-256 | Status |
|---|---|---|---|---|
| A. Proposed Revision 4 | `PPG_OI-017_SIGN_IN_DESIGN_REVISION_4_PROPOSED_2026-12-19.md` | 2,159 | `6E69F2DEA53B641887DD679EEF7543293B5A9D31630C7FD61BC015921EBD9A3D` | PROPOSED — NOT APPROVED |
| B. Decision Pack | `OI-017_REV4_B_PRODUCT_OWNER_DECISION_PACK_2026-12-19.md` | 462 | `E90B262E4EDD32D6DB407BF6FAFB4E094D06493FBDA489A59F20D67758C15531` | Open: 27 questions |
| C. Remediation matrix | `OI-017_REV4_C_REMEDIATION_MATRIX_H01-H06_2026-12-19.md` | 176 | `CD2DE587907C88C22810C15B503367ECE34AFA80DEFE9D38F5E036F389A75F1C` | Proposed |
| D. Codex manifest | `OI-017_REV4_D_CODEX_PACKAGE_MANIFEST_2026-12-19.md` | 173 | `5CA909E1CB09B874809E3B1CEF0F977C1436C63A9733D98E48C8FFF621E57F6A` | Proposed. Nothing sent |
| E. This summary | `OI-017_REV4_E_REMEDIATION_SUMMARY_2026-12-19.md` | — | In Claude's closing message. A file can't hold its own fingerprint | Proposed |

**Source:** revision 3, `PPG_OI-017_SIGN_IN_DESIGN_2026-12-18.md`, 1,672 lines, SHA-256 `C4EB89BE44260437AAC2D854DD012D415110886DD1C8D5DDA070AFA0A2F5D674`. Unchanged. The review: SHA-256 `C50CB3BFA91D27D6DCA078C1ECAC929C3A2E22F032E185F9E1C03EBC2911226D`. Unchanged. No required source was missing.

## 2. What was corrected in the proposed text

| Finding | Correction | State |
|---|---|---|
| H-01 | Failed logouts without a person are counted instead of silent. A line is written before the last step. Four cases without a lasting record are named | AWAITING PRODUCT OWNER |
| H-02 | The boundary, and an acceptance with scope, safeguards, end date and conditions. Not accepted by the text | AWAITING PRODUCT OWNER |
| H-03 | Both options in full; what each does to `0006`; a safe way to split it | AWAITING PRODUCT OWNER |
| H-04 | One strategy for test databases; every script with its gaps | RESOLVED IN PROPOSED DESIGN, two decisions open |
| H-05 | B6 and pilot kept apart; evidence for H1 to H4; a protocol proposal with messages for approvals | PARTLY RESOLVED |
| H-06 | A manifest with a reason and a fingerprint for each file | RESOLVED IN PROPOSED DESIGN |

**"Resolved in proposed design" means that the text answers the finding. Nothing is built, tested, reviewed or approved.**

**New findings on the way** (EV8 of the design): a careless split of `0006` would let a removal stand without a name; the test data of four scripts would be refused after `0006`; `pg-cluster.ts` doesn't notice a missing `0005` or `0006`; `ppg_login` couldn't reach any test database; nothing compares the development instance with a newly built one.

## 3. What remains open

- The six blocking decisions: PO-R4-01 to PO-R4-06.
- **How PPG learns that Windows was started anew: UNRESOLVED.** No source was tested.
- **W1 or W2 for window approvals: OPEN** (PO-R4-23).
- D-054 and D-056 don't agree for a logout during a drift stop (PO-R4-04). D-056 can't be fully met on this PC (PO-R4-19).
- **H1 to H4: NOT MET.** `OI-021`, `OI-011`, `OI-124`, `OI-004`: OPEN. **`OI-017`: OPEN.**

## 4. What needs your approval

All 27 questions of the Decision Pack, each by itself. Later, separately: the SQL of `0006` by its SHA-256, each change window, the start of B6, every Codex run, and every change of the Decision Log, the register or ADR-001.

## 5. What needs a specialist (D-095, A-5: not engaged, nobody contacted)

- The risk F-02 and the stronger forms of sign-in, before real users.
- The protocol of the witness, its keys and times, and whether a finished product is better.
- How often the power must be cut for H1.
- The final password method.
- D-054's failure record (D-078 asks for an outside reviewer).

## 6. Before B6

1. PO-R4-01 to PO-R4-20, PO-R4-25 and PO-R4-26 answered.
2. Your answers written into the design, with a new fingerprint.
3. The Codex check of that version, if you allow it (PO-R4-27), and its findings dealt with.
4. The missing log reviews settled (PO-R4-24). I recommend it before the next window.
5. Your separate approval to start B6.

Migration `0006` is written in B6, gets its own review, and is applied only after you approve its SHA-256.

## 7. Before a pilot

H1 to H4 with the evidence of SD7.8; PO-R4-21 to PO-R4-23; `OI-021` in full; the specialist's answers; D-083 built (`ppg_backup`); the database isolation of D-051 shown by tests; the decision whether an injected command may stop PPG; the host; your pilot authorization (`OI-004`, RG-8, RG-9).

## 8. Is Revision 4 ready for the Codex check?

**The text is complete enough to be checked. I recommend waiting** until PO-R4-01 to PO-R4-07 are answered and written in. Otherwise Codex checks options that may fall away, and a second run is needed. Nothing has been sent.

## 9. What was checked, and what wasn't

**Checked, by reading and comparing:** every section of revision 3 is still there, and the unchanged ones are identical line by line; section, test and decision numbers point to something that exists; every file path in the five documents exists; every fingerprint in the manifest was computed from the file; the fingerprints of revision 3, the two review records, ADR-001, the migrations and the two local-only files are unchanged.

**Not checked:** nothing was run on PostgreSQL. No test, script of the project or query was started. The time of a full test run with one database per file isn't measured. No source for the start of Windows was tested. No product for a witness was looked for. Whether all logs of the five windows still exist wasn't looked at. **No one but Claude has read revision 4.**
