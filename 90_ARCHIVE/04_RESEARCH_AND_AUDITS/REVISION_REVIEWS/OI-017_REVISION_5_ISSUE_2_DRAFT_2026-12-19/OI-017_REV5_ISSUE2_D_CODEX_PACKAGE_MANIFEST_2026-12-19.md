# `OI-017` Revision 5, second issue: files for the independent Codex check (SD12)

| | |
|---|---|
| **Label** | **PROPOSED — NOT APPROVED. Nothing has been sent** |
| Date | 19 Dec 2026 |
| Replaces for use | The manifest of the first issue. That file stays unchanged as a record |
| Needs | Your approval, PO-R4-27. Every run of Codex needs its own |

**93 files: 83 mandatory, 10 supplementary.** Every path was read when this list was made, and every SHA-256 was computed from the file. Together they hold about 2,718 KB. From `DECISION_LOG.md`, `OPEN_ISSUES.md` and ADR-001 only the named parts are needed.

**Mandatory** means: without this file, Codex can't check a finding or a claim of the design. **Supplementary** means: it helps to read the others.

## 1. The design and the reviews

| Exact path | Why it is needed | Finding or requirement | | Missing file or dependency | SHA-256 |
|---|---|---|---|---|---|
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_ISSUE_2_DRAFT_2026-12-19/PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_2_PROPOSED_2026-12-19.md` | The document to check | All | Mandatory | — | `6818ADCEA1352AB9587A6B4B4B212D4C85E3F51889FE6B0F75574331B6DF3CC8` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_REMEDIATION_DRAFT_2026-12-19/PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_PROPOSED_2026-12-19.md` | The text before the eleven answers | SD12 questions 12 and 13 | Mandatory | — | `00F18D948358FCA3ABDAD8165C6A75C54C6E72477DF133239240C909379C7A6C` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_REMEDIATION_DRAFT_2026-12-19/OI-017_REV5_B_PRODUCT_OWNER_DECISION_PACK_2026-12-19.md` | The options that the eleven answers chose from | SD12 question 12 | Mandatory | — | `CCCDB6E8CAC28B9658FF29CC28A5E33EA6CC510ACC191F64F86E13FF3DA99EB8` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_4_REMEDIATION_DRAFT_2026-12-19/PPG_OI-017_SIGN_IN_DESIGN_REVISION_4_PROPOSED_2026-12-19.md` | The text before the seven decisions. PO-R4-05 refers to its SD2.8 | H-01 to H-03; SD12 question 12 | Mandatory | — | `6E69F2DEA53B641887DD679EEF7543293B5A9D31630C7FD61BC015921EBD9A3D` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_4_REMEDIATION_DRAFT_2026-12-19/OI-017_REV4_B_PRODUCT_OWNER_DECISION_PACK_2026-12-19.md` | The options that the seven answers chose from | SD12 question 12 | Mandatory | — | `E90B262E4EDD32D6DB407BF6FAFB4E094D06493FBDA489A59F20D67758C15531` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_4_REMEDIATION_DRAFT_2026-12-19/OI-017_REV4_C_REMEDIATION_MATRIX_H01-H06_2026-12-19.md` | The full investigation of each finding | H-01 to H-06 | Supplementary | — | `CD2DE587907C88C22810C15B503367ECE34AFA80DEFE9D38F5E036F389A75F1C` |
| `04_RESEARCH_AND_AUDITS/PPG_OI-017_SIGN_IN_DESIGN_2026-12-18.md` | Revision 3: the text that H-01 to H-06 refer to. Codex has never seen it | H-01 to H-06 | Supplementary | — | `C4EB89BE44260437AAC2D854DD012D415110886DD1C8D5DDA070AFA0A2F5D674` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_ISSUE_2_DRAFT_2026-12-19/OI-017_REV5_ISSUE2_B_PRODUCT_OWNER_DECISION_PACK_2026-12-19.md` | Shows which points are decided and which are open | H-01 to H-05; SD12 question 9 | Mandatory | — | `B9502E36337B20213BDBEC7859B6B3B321984D9E2F95F3D395754C32C7B82E84` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_ISSUE_2_DRAFT_2026-12-19/OI-017_REV5_ISSUE2_C_REMEDIATION_MATRIX_H01-H06_2026-12-19.md` | Shows what is claimed for each finding. Codex checks whether it claims too much | SD12 question 10 | Mandatory | — | `6B6100D5D887703EE06ACF4DB6862CBB7D3AAA4F11160BA4AC18AB996B404E87` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/PPG_OI-017_Revision_3_Independent_Design_Review_2026-12-19.docx` | The findings H-01 to H-06 and M-01 to M-06 in their own words | All | Mandatory | Must be sent as plain text: a DOCX can't be read in a text package | `C50CB3BFA91D27D6DCA078C1ECAC929C3A2E22F032E185F9E1C03EBC2911226D` |

**Outside the repository,** in the folder `ppg-codex-reviews/2026-12-18_WP-3`:

| Exact path | Why it is needed | Finding or requirement | | Missing file or dependency | SHA-256 |
|---|---|---|---|---|---|
| `DESIGN_REVISION_2_copy.md` | The text that F-01 to F-09 refer to | F-01 to F-09 | Supplementary | — | `78E963113599340D94E95EA3CEBEFB102E1E86EA7386893121FC70E22A6ADF27` |
| `1_CODEX_ANSWER_unedited.md` | Codex's first findings, unedited | F-01 to F-09; SD12 question 1 | Mandatory | — | `1AC34616D199529336EA277B142AC7618F03516A7B06547A6E97696512AAEFF5` |
| `2_CODEX_ANSWER_unedited.md` | Codex's second answer, unedited | SD12 question 1 | Mandatory | — | `443D49AE073F861F1E62DE4C765EADAD28D7FDC871FEB030CAE9EFC5EC7B0FC4` |

## 2. Rules, plans and records

| Exact path | Why it is needed | Finding or requirement | | Missing file or dependency | SHA-256 |
|---|---|---|---|---|---|
| `PROJECT_CONSTITUTION.md` | §3, §6, §7, §11: the highest rules, and what each status word means | H-03; SD12 question 9 | Mandatory | — | `BC13A293745DC651E52814C15051A5A60DD546B84311BA3BB5ACB19EECDEF1D6` |
| `DECISION_LOG.md` | D-051, D-053 to D-056, D-058, D-074, D-076, D-078 to D-103, word for word. Only these entries | H-01 to H-03; question 9 | Mandatory | The eighteen decisions of 19 Dec 2026 aren't in it. They stand in A7 and A8 of the design | `A9EA5B4BB57CF80CA7D81398DD5BC636F63A07FFE0BE22E174C8491CAA81E0ED` |
| `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md` | §3, §4.6.9, §5, §6.2, §7, §8, §10 to §12, §14.1, §14.2 (T1 to T36), §16, §18 item 63. The design changes these places (SD9) | All | Mandatory | The addendum doesn't exist. This design would become it | `49CDA26963E661139CD0FD51679FA195D90B9CCFDC70D9345C97D95C895CE538` |
| `OPEN_ISSUES.md` | `OI-004`, `OI-011`, `OI-017`, `OI-021`, `OI-124`, `OI-125`, §5.1 candidate 20, §5.2. Only these entries | H-02, H-05 | Mandatory | — | `F60480C6EBB49F4D57C0CA6586DB6FD47CAF6FF921009EB49FCC7012ACB1F952` |
| `SECURITY_GOVERNANCE.md` | §2, §5, §10: roles, isolation, what a pilot needs | H-02; SD10 | Mandatory | — | `9ADEE628C5D39F400AC78F78D36CA2709A74EF6AF2CEC260642115E62300ABC0` |
| `06_EXECUTION_READINESS/OI-017_BUILD_PLAN_2026-12-16.md` | Steps B1 to B9, what each was shown to do, the last test run (line 622) | H-04; SD8.6 | Mandatory | — | `DDF9641A67BC66B7A41CEE3962725ED275109976B082113080EE50526D3CD91C` |
| `06_EXECUTION_READINESS/OI-017_TEST_EXECUTION_HISTORY_B1-B5_2026-12-17.md` | What was really run, and the gaps G-1 to G-3 of `verify` | H-04; SD7.4 | Mandatory | — | `09DC5C401330B09A83B73F03B863565FC36D4FE140ADDF7A42537510CE538B64` |
| `06_EXECUTION_READINESS/EXECUTION_READINESS_GATES.md` | RG-8 and RG-9: pilot, named operator and deputy | H-05 | Mandatory | — | `7CFCC5015EAE1E3F4AEE4BE2A27CF1259D2E8F595D7438F6BD870651A0AC19D2` |
| `06_EXECUTION_READINESS/OI-017_OUTSIDE_SPECIALIST_BRIEF_2026-12-16.md` | What the specialist is already asked, so that nothing is asked twice | H-02, H-05 | Supplementary | — | `D6744550FEF55FF64855413F707D59682D064178C9357973D34268CF4E4E484C` |
| `DOCUMENT_REGISTER.md` | Shows which documents count. The design isn't registered yet | Question 9 | Supplementary | — | `F8117AD695B5AF787A4618A270BFD89D592FC3F9C6E7542C9B604A8971C4D9FD` |

## 3. The database, as built

| Exact path | Why it is needed | Finding or requirement | | Missing file or dependency | SHA-256 |
|---|---|---|---|---|---|
| `app/db/migrations/0001_migration_registry.sql` | The registry that `migrate`, `verify` and every test script rely on | H-04 | Mandatory | — | `671624F4E648DDE6072A126EFA4E94526A9C560520C79F143AF050EC83713963` |
| `app/db/migrations/0002_feature01_tables.sql` | Tables, guards and rights that `0006` builds on | H-03, H-04 | Mandatory | — | `3896D900612D6E588E7C68BF9D27005960F5AFD25A01221607A5E41E90C801A7` |
| `app/db/migrations/0003_access_foundation.sql` | `session_user_id`, `write_event`, the FCP trigger, the insert policy | F-04; SD3.2 | Mandatory | — | `01C6BA54CA3F27A9FC2751AF2DDB148A5328FE8CFC1D31FB5C0F1539301D7032` |
| `app/db/migrations/0004_application_functions.sql` | `remove_unit_assignment` with the handler that must go; all callers of `write_event` | H-03; SD3.2, SD8.2 | Mandatory | — | `7A5ED0F2108164A1C8471205615A2DF77E73BEEF7564062A501A9F9B05B30EF5` |
| `app/db/migrations/0005_feature01_denials.sql` | The last migration; `record_denial` as it is now | SD3.2; D-102 | Mandatory | — | `ADF8266D02BF0CF9DA6662BDF2A0576447CAA7DD2A82A06B95375AD941056E7B` |
| `app/db/migrations/approved.sha256` | Which files you approved, with their SHA-256 | H-04 | Mandatory | **`0006` doesn't exist.** Its SQL gets its own review | `3DC063D91AB2C48F9C48E644935CA363C768A9C8B7B0B1932E5E762D72ADC870` |
| `app/db/install/01_cluster.sql` | Accounts and their settings, `ppg_backup` included | H-02; M-05; SD8.1 | Mandatory | — | `87D674D3BD5C77295B7D14BF0EA8707A35BB620C18EE5199B61333C58D693AE1` |
| `app/db/install/02_ppg.sql` | Schemas, `ddl_log`, event triggers, rights | M-02; SD7.2 | Mandatory | — | `A5FDF8643803DB489126D5318C949CA624191997959A285A0D7A8655953E82A2` |
| `app/db/install/checks.sql` | The checks of accounts, rules and rights that must change | H-04; SD8.1 | Mandatory | — | `E13379A9F4D096F34D9C264C103C9B0F0DD67B4A4BD169A80CF89C1CA4FEB8CF` |
| `app/db/install/checks_schema.sql` | The same for tables, functions and policies | H-04; SD8.1 | Mandatory | — | `B0834BBDDA6AB173281556F6B95C9A216F471DB38324C419AD62BBF66DE26084` |
| `app/db/install/window_open.sql` | Where the right on `create_user` would be given | SD5; T28 | Mandatory | — | `F74B2291CCC78E7B5BFC5AB9CABF197F8C02AB3CD00AEE505775640C13FF0401` |
| `app/db/install/window_close.sql` | Where it would be taken away | SD5; T28 | Mandatory | — | `893F1139BB63643E4B4CB7D417797C318683AE6BD1921C25600A803BBF8B69B7` |
| `app/db/install/migrate_before.sql` | What runs in the same transaction before each migration | H-03: the boundary of `0006` | Mandatory | — | `1DF909D204B56A6CE42AE39ABCDF4635C72841655478694D0111C4B2FEC91428` |
| `app/db/install/migrate_after.sql` | What runs after it | H-03 | Mandatory | — | `9F0820B1AFEAE1544932B57F1202758B68260D70C88DE101FA6091A2772EF3F5` |
| `app/db/install/t25.sql` | What `ddl_log` was shown to record and not to record | M-02 | Mandatory | — | `D65877BE5D8752C1B576AC40059761E4F9ACAC6099CEB97CBFB9751AE40A6A1F` |

## 4. The application

| Exact path | Why it is needed | Finding or requirement | | Missing file or dependency | SHA-256 |
|---|---|---|---|---|---|
| `app/src/app.ts` | Sign-in and logout as built, answers and messages | H-01; F-01, F-03 | Mandatory | — | `232C50BAC18F6256E306F217FE8CD34990C4E35E7670FEABDCE93220671B1AEF` |
| `app/src/auth.ts` | Password check, tokens, sessions today | H-02; SD2 | Mandatory | — | `76188F68671398E868BC7A6297BA1B6BDE6872A3A19921A2F897E469FD24AA8A` |
| `app/src/failure-record.ts` | The failure file: its one event name, its required person, its checks | H-01; SD4.5 | Mandatory | — | `3BD8B1008A05EE6618ABA038687E4B1E57E783CFA10E669CF34AFB79DABBF617` |
| `app/src/db.ts` | The database code that B6 replaces | SD3.1, SD8.3 | Mandatory | — | `339D38DA704576300DBE0C22ACFA589CEA098C3895A09DE0CC6067693CB46C07` |
| `app/src/server.ts` | Start, end and address. No orderly end today | H-02, H-05; SD7.1 | Mandatory | — | `ACCFE8C3BEF136F5C0CC0C9E0BEE9579769EDFDC7772FFBCDC8FC21774046BE9` |
| `app/src/config.ts` | The settings, and `127.0.0.1` in line 33 | H-02; SD2.8 | Mandatory | The settings of SD8.3 don't exist yet | `5ED328E88677C2B535611B5CCDB00A1C19C11C97C14CBEF1050146920C706564` |
| `app/src/store.ts` | All SQL that moves into database functions | SD8.3 | Mandatory | — | `2CD95BA5E59ED0887B9DAC1A4BA8DC99DC814252252A75E757E5E346E4A9D4F1` |
| `app/src/tenancy.ts` | Roles and Organizations in the application | SD3.1; SD8.3 | Mandatory | — | `BF1BD89C481F2DA9C9ED33A64C6B8774DFD946864CC8B1927370175E3F7EDD45` |
| `app/src/errors.ts` | Where `PPG01`, `PPG02` and `service_stopped` would go | SD8.3 | Mandatory | — | `1AF32C2C28EE2BDC364B174FB1C75C7EE037E4002CAFB99430E887D6415BFA2B` |
| `app/src/validation.ts` | The form of IDs and texts before they reach the database | SD3.1 rule 3 | Mandatory | — | `4536AC23CCCB139C47F2DB7C06A3B892621FAFCB98760C9C0FC93C59BE5F6E86` |
| `app/src/code-formats.ts` | Used by `store.ts` and `app.ts`; not changed | To read the others | Supplementary | — | `C936C084861270070F85108399E8ABB6DA78DAE64F2FCD1770B70C695EBD6222` |
| `app/public/app.js` | What the person reads after a logout. One line would change | H-01; SD4.3, SD8.3 | Mandatory | — | `55C7F002D532544CAA37217D2A4EFAFCCC916500BD4B0FD36FE5355AC32149DB` |

## 5. Scripts and settings

| Exact path | Why it is needed | Finding or requirement | | Missing file or dependency | SHA-256 |
|---|---|---|---|---|---|
| `app/scripts/pg-dev.ts` | Builds instances, windows, `migrate`, `verify`, `fingerprint`; fixed accounts and 14 rules | H-04, H-05; SD7.10 | Mandatory | `approve-state` doesn't exist | `E652B06E88DC2053212D55719D47541C91A37F6CA502DCD90BD4CBCFE0A835C5` |
| `app/scripts/pg-lifecycle.ts` | The shared library: target checks, making, export, removal | H-04 | Mandatory | `ppg_login` missing | `603B0C398549D62AED514C2FE3BDFC9D52EAC29DCCC9C50CF51BABCFC6801ED4` |
| `app/scripts/pg-test-db.ts` | Test databases on the development instance | H-04 | Mandatory | The template is out of date | `526251E8E6C5B760DD340D2F290A4207428F80016027A840EF81F96466E3B1C0` |
| `app/scripts/pg-cluster.ts` | Tier C: the connection rules (T3b), the database's half of T22, the restore (T24) | H-04 | Mandatory | `0005` and `0006` not asked for | `5668610F373563EB323DEDAF14160435CD5A619860368DC86F0524B072ED31BE` |
| `app/scripts/pg-schema-test.ts` | The tests of `0002` | H-04 | Mandatory | — | `FBD4098B34FF8E0BC21C712C3006832D5C92CF5F68972FCC03153D8C95A3DBAA` |
| `app/scripts/pg-access-test.ts` | The tests of `0003`; its test data | H-04; SD3.2 | Mandatory | — | `AF3CF79C74C75CEEF5F14C26365799A38059D63BF59233AF1CCB19BF0B261D09` |
| `app/scripts/pg-api-test.ts` | The tests of `0004`; `removed_audit_failed` | H-03, H-04 | Mandatory | — | `AC85A5392FD7550CEA24CBB3B057F9A1CAE1A5135178771B948F58C09B535DDF` |
| `app/scripts/pg-denial-test.ts` | The tests of `0005` | H-04; D-102 | Mandatory | — | `32DA037D01BC7E13C93006CA6DEFC5872F50EBD68AFF2AC2E13EA4024DE86D88` |
| `app/scripts/pg-window-test.ts` | The tests of the change window | H-04; SD5 | Mandatory | A test script for `0006` doesn't exist | `F08324CDE9D00E68BF2F9A499B85DA9D18BC280D97DB4743381832D35C894A5C` |
| `app/scripts/check.ts` | The gate, which makes no database today | H-04 | Mandatory | — | `C47A79CEEA31F5C8EE074BC7EF5F518B5660D33896776EB949E7DD73A1BD44CF` |
| `app/scripts/seed-dev.ts` | How users are made and passwords printed | H-02; SD5 | Mandatory | — | `32EA49FAB515B00D09023A6A365A1D66C7BAF6012B5EF3B38CE6C47A8D553345` |
| `app/package.json` | Commands and the one package | H-04 | Mandatory | — | `1D3715B3BACF769DB3BB4E333D9EE9BFFF48505CF06355764F332A5271417F21` |
| `app/package-lock.json` | The exact versions | H-04 | Supplementary | — | `5F1FBAD5511248D1F6B7930F568EBC257008B04257C41F4513B74E672D2282D6` |
| `app/README.md` | The instructions as they stand, with the out-of-date lines | H-04; SD8.8 | Mandatory | — | `A896F417990ECE1CC9F41DB32BC37251183A2955D6296FD8B0EB2C935325B102` |

## 6. All 29 files of `app/test/`, with their contents

| Exact path | Why it is needed | Finding or requirement | | Missing file or dependency | SHA-256 |
|---|---|---|---|---|---|
| `app/test/helpers.ts` | The test server that every application test uses | H-04; SD8.7 | Mandatory | No PostgreSQL form yet | `E74ED6A5F5C3BD7C30DD1FB2FB27CA90375F4A63209EDED0BEAC620ED6C1FF45` |
| `app/test/browser-page.ts` | A helper without a database | To read the browser tests | Supplementary | — | `B1CDEC66346EE7AE37D0FAEB8744F050CCC8B2D62BC85AF5D248E0D73EA71E75` |
| `app/test/admin-email-rules.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `8E315269EE380813467D2F9D7B453E449EABA5E61B8BBF40F35B6F45C265321C` |
| `app/test/audit-append-only.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `85FDDEF7BC514A9D3C79FB210ACAE7CE8F7F440B2C22895BFE6C94EEEF70E009` |
| `app/test/audit-auth-events.test.ts` | Events of sign-in and logout; three expected records change | H-01; F-04 | Mandatory | No PostgreSQL form yet | `80C6BA5ED98994D22203D656740EC10DE07A5720B03FA92CA768AA053E3117CF` |
| `app/test/audit-schema-upgrade.test.ts` | SQLite only. Is its protection really not needed? | SD12 question 8 | Mandatory | — | `A20DD63FBF0A4DA0B697928F170E61A950BDC53AB02F3DBCBD0A14CEB04DB068` |
| `app/test/auth.test.ts` | Sessions, and the one of 1 millisecond | SD2.2 | Mandatory | — | `2CD69CEEC809F51E6F35222A9AE1EB5712EB3931DC94521FCDF4510404861FD5` |
| `app/test/browser-fcp-details.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `D2172A3D171BBCB704742534628EC18065E3CE1C027F7DFBF15FA124E1DC0F76` |
| `app/test/browser-logout.test.ts` | What the browser says after a logout | H-01 | Mandatory | No PostgreSQL form yet | `0554CACAE8BA299086D5E38E887B3E6922FBCE0A4315590693D56430BE4BD677` |
| `app/test/browser-navigation.test.ts` | No change of its own | To confirm that | Supplementary | — | `2142142E356ECE5B0669FE53ECAB97C9E0D07BC39C6EC3AFD40E816E3C6C3522` |
| `app/test/country-approval.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `20D23DA7218E1B61359A4670B75E63EE23B09CE5F751520DDC0A8F7192A67A41` |
| `app/test/database-lock.test.ts` | A busy database, today's form of L11 | H-01; SD8.5 | Mandatory | No PostgreSQL form yet | `CC922B98134125BF14B07A7F10AE218054D08B5CDD3EE89C9FB8A238205E4C5B` |
| `app/test/failure-record.test.ts` | The form of the failure file | H-01; SD4.5 | Mandatory | No PostgreSQL form yet | `48A089247D866719A12B2D1EA7169932DBE5A6AEA6EBF20854727F253C85105B` |
| `app/test/fcp-code.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `D43A135CB36277B0579E03B29C9C096F196D06F9936EE6E283F6A880DCD4BE09` |
| `app/test/fcp-name-correction.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `DB19F2FDAC706017B7916CC6C41F0992E4FFD91AC95288D8AC5E1E79779E9E09` |
| `app/test/harness-interlocks.test.ts` | What keeps tests away from other databases | H-04 | Mandatory | — | `8EEBB08B02F319D8E74ED064A227EBDDB8CFB9859590F5D29C2B34D4E2948327` |
| `app/test/input-encoding.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `AA1BF584E455FFBB86DF6329D54AAE3DA6148C725778BC80D1198404FBB4165F` |
| `app/test/logout-failure-record.test.ts` | Three expected results change (lines 126, 142, 157) | H-01; SD8.4 | Mandatory | No PostgreSQL form yet | `8DB9B5088E813475410FE7B6E8D6686AEDC053E14480FCB4F749208009A9B441` |
| `app/test/malformed-address.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `6EC98A1041936426709E59F59B5BC0BFDF746794A5F7878F566D09CD9DBB7AD7` |
| `app/test/name-rules.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `2E764AEF0FC6D8950891923492604B41E9CBF189EEA79E402A86CBC85C7BDB80` |
| `app/test/organization-country.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `A0EA11DDA11FC3F15972D0049E11520BCA3AFDB5EE3753406824A6DAF10EEB38` |
| `app/test/organization-name-upgrade.test.ts` | SQLite only. The same question | SD12 question 8 | Mandatory | — | `7F5F6C6E09F5F1A96E14DF007043C61249A6C45A139B07B2590A4045DC4AE3AA` |
| `app/test/organizations.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `D0D0C3E7006836EAE3F5B9F30637D262A49E6D39902D3429B20D224C84C0954A` |
| `app/test/record-replacement.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `8AA77982C3214614847ECDA8D2B1C62B7111562466E9BD58A34A5C9DD555D83A` |
| `app/test/seed-dev.test.ts` | The rules of D-058 | SD5; SD8.6 | Mandatory | No PostgreSQL form yet | `A31802B489DDCCE69CD281EC16332BA5EF7FD9D276AD92831B24C9CE50E518D1` |
| `app/test/startup-safeguard.test.ts` | What PPG refuses at its start | H-02, H-05 | Mandatory | No PostgreSQL form yet | `F221BA9E322D8E6C2B8EAD338025000FCFF7E3920014E72F83DB207C395A3A42` |
| `app/test/temp-cleanup.test.ts` | No change | To confirm that | Supplementary | — | `605DD3A39FCB6CB75B54079A9C066EDDACE813440CEB23CD8C1081CECBD34D83` |
| `app/test/tenant-isolation.test.ts` | Organizations kept apart through the application | H-02; SD8.5 | Mandatory | No PostgreSQL form yet | `1D51DAFD09BB8063206737282BF2271CB722D3A9D80096C03B29CFD01BD1C4D5` |
| `app/test/validation-and-safety.test.ts` | Must be adapted. Codex checks that SD8.5 names every affected test and loses no protection | H-04; SD8.5 | Mandatory | No PostgreSQL form yet | `6B53B50F8C91A0E054CA9F612B818E95AA52B1789E2E3B1A8E01356BD27DBEEB` |

## 7. What doesn't exist and so can't be sent

| Missing | What that means |
|---|---|
| Migration `0006` | Codex can check its described content only. The SQL gets its own review, and you approve its SHA-256 |
| A test script for `0006`, `approve-state`, the service record, the new pools, the end of all sessions, the end of the exception, the new test runner | Design only |
| The addendum to ADR-001 | This design would become it, after your approval |
| A result from PostgreSQL for this design | Nothing has been run |
| A written protocol test, power-cut test or rehearsal for H1 to H4 | None exists |

## 8. Left out on purpose

| File | Why |
|---|---|
| `app/src/countries.ts` | A list of countries. Nothing here touches it |
| `app/public/index.html`, `app/public/style.css` | Layout only |
| `04_RESEARCH_AND_AUDITS/OI-017_TRIAL_SCRIPTS/` | Trials from before the build. The real scripts are in |
| Earlier ADR drafts | Not decisions |
| `PPG_OI-017_Revision_3_Review_Record_2026-12-19.docx` | Replaced by the later review |
| `PPG_REPOSITORY_CLEANING_REPORT.md`, `REV10_DECISION_REVIEW_INPUT.txt` | Local only. Never sent |
| `app/.data`, every database, backup, log, password file and `.env` | **Never sent, never opened** |

## 9. Before anything is sent

1. You have reviewed the design and answered PO-R4-27. **If the design changes after your review, it has a new fingerprint, and this list must be made anew.**
2. Every SHA-256 is compared again. If one differs, this list is made anew.
3. **Local folder names are masked.** They occur in: `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md` (1), `06_EXECUTION_READINESS/OI-017_BUILD_PLAN_2026-12-16.md` (6), `06_EXECUTION_READINESS/OI-017_TEST_EXECUTION_HISTORY_B1-B5_2026-12-17.md` (8). The masked copy gets its own SHA-256.
4. The text is searched for passwords, keys, email addresses of real people and real organizations.
5. You see the final list.

## 10. How the check runs

- **Read only.** Plain text, no project folder, no file tool, no command tool, no database.
- **It permits nothing:** no code change, no migration, no B6. Codex writes findings. You decide what happens with each.
- If the text is too long for one request, it is split. Every part then holds the design, this list and the questions.
- The answer is saved unedited as a review record of its own.
- The questions are in SD12 of the design (1 to 13).
