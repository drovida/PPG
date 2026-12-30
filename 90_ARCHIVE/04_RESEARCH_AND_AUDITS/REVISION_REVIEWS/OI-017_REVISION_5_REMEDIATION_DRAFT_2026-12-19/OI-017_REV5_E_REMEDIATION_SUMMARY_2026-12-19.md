# `OI-017` Revision 5: remediation summary

| | |
|---|---|
| **Label** | **PROPOSED — NOT APPROVED** |
| Date | 19 Dec 2026 |
| Written by | Claude. This is a self-report, not an independent review |

**NO CODE OR DATABASE CHANGES WERE MADE. MIGRATION `0006` DOESN'T EXIST. NO B6, REAL-USER OR PILOT AUTHORIZATION IS IMPLIED.**

## 1. The documents and their fingerprints

| Document | File | Lines | SHA-256 | Status |
|---|---|---|---|---|
| A. Proposed revision 5 | `PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_PROPOSED_2026-12-19.md` | 2,380 | `00F18D948358FCA3ABDAD8165C6A75C54C6E72477DF133239240C909379C7A6C` | PROPOSED — NOT APPROVED |
| B. Decision Pack | `OI-017_REV5_B_PRODUCT_OWNER_DECISION_PACK_2026-12-19.md` | 336 | `CCCDB6E8CAC28B9658FF29CC28A5E33EA6CC510ACC191F64F86E13FF3DA99EB8` | 7 decided, 21 open |
| C. Remediation matrix | `OI-017_REV5_C_REMEDIATION_MATRIX_H01-H06_2026-12-19.md` | 127 | `73E6A9D823B5C260703AFB85A2F0C69ED705449A18CDCC86E476B7A964D65E43` | Proposed |
| D. Codex manifest | `OI-017_REV5_D_CODEX_PACKAGE_MANIFEST_2026-12-19.md` | 176 | `95D23A2BDF205B8080947244AB5012D6B78DE5BE70DDA358100196D447DF4D0E` | Proposed. Nothing sent |
| E. This summary | `OI-017_REV5_E_REMEDIATION_SUMMARY_2026-12-19.md` | — | In Claude's closing message. A file can't hold its own fingerprint | Proposed |

**Source:** proposed revision 4, 2,159 lines, SHA-256 `6E69F2DEA53B641887DD679EEF7543293B5A9D31630C7FD61BC015921EBD9A3D`. It and its four companions are unchanged.

## 2. The seven decisions, and what they changed

| Decision | In the design | Effect today |
|---|---|---|
| PO-R4-01 | D-054 is met for development by an honest attempt. An outside record is a condition for any pilot | Design only |
| PO-R4-02 | A logout that the database never answered has its own rule | Design only |
| PO-R4-03 | Such failures are counted. Exact times, and an unwritten number after a crash, are lost: accepted | Design only |
| PO-R4-04 | D-056 comes first. All sessions end before PPG serves again (SD7.10). **If that can't be confirmed, PPG stays stopped** | Design only. The way it is done is a proposal |
| PO-R4-05 | F-02 is accepted for made-up data on this PC | **No effect until the five safeguards are built and tested** |
| PO-R4-06 | No record, no removal | Design only |
| PO-R4-07 | One migration `0006`, with a separate review of its SQL, rollback, privileges and tests | `0006` doesn't exist |

**The decisions aren't in `DECISION_LOG.md`.** They stand in A7 of the design, in your words.

## 3. New risks and inconsistencies found

1. **A drift stop whose line was lost looks like a crash.** So "after every drift stop" can't be kept without an answer to PO-R5-01.
2. **On this PC some stops can't be noticed at all.** Then no sessions are ended either (PO-R4-19).
3. **The end of all sessions leaves no event in the database's audit trail,** only in the service record and the server's log (PO-R4-11).
4. A command smuggled into a page can stop PPG, **and that now signs everyone out** (PO-R4-10).
5. If the disk loses the deletion after PPG has checked it, old sessions could live again for at most 8 hours.
6. Revision 4 said that no file in `app/public/` changes. With PO-R4-04 one line of `app.js` must.
7. The fifth safeguard of F-02 had no test. It has one now (T17.4).

## 4. What blocks B6

1. Your answers to eleven questions: PO-R4-08, 09, 10, 11, 12, 14, 15, 17, 18, 19 and PO-R5-01. They must be written into the design.
2. The Codex check that D-097 asks for (PO-R4-27), and its findings dealt with.
3. Your approval of the design (PO-R4-26).
4. Your separate approval to start B6. The setup change and the SQL of `0006` need their own later.

I also recommend recording your decisions in `DECISION_LOG.md` first. The missing log reviews (PO-R4-24) should be settled before the next change window.

**What can wait:** PO-R4-13, 16, 20 to 25.

## 5. What stays open whatever you answer

- **How PPG learns that Windows was started anew: UNRESOLVED.** No source was tested.
- **W1 or W2 for window approvals: OPEN** (PO-R4-23).
- **H1 to H4: NOT MET.** The outside record of PO-R4-01: not designed.
- `OI-021`, `OI-011`, `OI-124`, `OI-004`: OPEN. **`OI-017`: OPEN.**
- The outside specialist (D-095, A-5): not engaged, nobody contacted.

## 6. Is revision 5 ready for the Codex check?

**The package is complete, and every listed file exists. I recommend waiting** until the eleven answers are written in, because some of them change the text that Codex would check. If you want an earlier opinion, it can be sent as it is, with your permission. A changed design needs a new manifest.

## 7. What was checked, and what wasn't

**Checked, by reading and comparing:** every section of revision 4 is still there, and the sections named in EV9 are identical line by line; section, test and decision numbers point to something that exists; every file path named in the design exists; every fingerprint in the manifest was computed from the file; the fingerprints of revisions 3 and 4, the review records, ADR-001, the Decision Log, the register and the two local-only files are unchanged.

**Not checked:** nothing was run on PostgreSQL. No test, project script or query was started. The steps of SD7.10 were thought through, not tried out. **No one but Claude has read revision 5.**
