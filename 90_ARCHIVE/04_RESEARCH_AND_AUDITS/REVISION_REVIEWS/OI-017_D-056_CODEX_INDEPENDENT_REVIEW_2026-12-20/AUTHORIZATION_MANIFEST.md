# D-056 Codex review: authorization manifest

| | |
|---|---|
| **Date** | 20 December 2026 |
| **Status** | **Waiting for your authorization. Nothing was sent, and Codex wasn't started** |
| **Package** | `C:\PPG_D056_REVIEW`, a temporary folder outside the project: 141 files, about 5.7 MB. 140 are in the list below; the last one is the list itself |
| **Fingerprint of the whole list** | `SHA256SUMS.txt` in the package, SHA-256 `4E625229D7B4332DEFE1E267B5E15C9BCC0043B518115336FF9207CEF84CA8A7`. A copy lies beside this file as `PACKAGE_SHA256SUMS.txt` |
| **Prepared by** | Claude, who also wrote the report under review |

Your authorization would cover exactly this package and one run.

## 1. How the run would work

- Codex 0.173.0, one run, read-only mode, started in the package folder. Codex may open any file in that folder, and what it opens goes to OpenAI.
- Its answer is saved unedited as `D-056_CODEX_INDEPENDENT_REVIEW.md` in this folder.
- Afterwards I write the one decision package. Nothing else is created.
- Before the start I compare every file with the list. If one differs, I don't start.

## 2. What would be sent

| Part | Files | Content |
|---|---|---|
| `project/` | 68 | Cleaned review copies: 39 documents and setup files, 29 files from `app/test/` |
| `REVIEW_TASK.md` | 1 | Your two instruction texts word for word, with my notes on the package in front |
| `PRODUCT_OWNER_WORDS.md` | 1 | Six of your messages of 19 December 2026, word for word, because they aren't in the Decision Log |
| `postgresql/` | 70 | Public and unchanged: 32 source files of version 18.7 and 38 pages of the version 18 manual. Chosen by me; Codex is told to name any that is missing |
| `SHA256SUMS.txt` | 1 | The list of fingerprints |

`REVIEW_TASK.md`: `880E4ABADC134C5786A2F439F40D4EF9FD65663CA00C6A5A092ABEAE17B53F41`
`PRODUCT_OWNER_WORDS.md`: `0F1B74BD34D819FCABC268433724872571096DEAE0482874F299D7D462C73161`

### 2.1 Copies with redactions (15 files)

| File | Original SHA-256 | SHA-256 of the cleaned copy |
|---|---|---|
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_PO-R5-04_2026-12-19/RESULTS.md` | `C9FDAFB78733024FDE5121CDD6DE866A36242037888FEA0A1D6C85CC2719EBCE` | `3BECF25CAFB45CAD1BAB68DE2B6324FC8F7580BAB7DAB2C671641645103DEA7E` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_PO-R5-04_2026-12-19/run-output.txt` | `A4EA2D88854F13173C45CAE564F84CB4910475D3617D2DD8D459CD81CB99B938` | `A382E101EB17C2BCDF8F1D24B9FDAEDA657897820E34FC08A91609972D61CF9F` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_2_PO-R5-04_2026-12-19/RESULTS.md` | `8A69A1E649D45F39BD7968A46E093A22CC5438C12ABC50FBDE06F261F2DD940E` | `D15F6048092619C81D092C8AD9449FBFB55FFC8F9BEAB496322158A39AE3F768` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_2_PO-R5-04_2026-12-19/run-output.txt` | `33A697CF6C3639DDA71150E7C8EB8ED370EED384E22BBC863D309D30DAB5B837` | `91EBB05AAD52632309B39CC4286F3353A504428C0A7171432CDEB4B3800FF902` |
| `DECISION_LOG.md` | `A9EA5B4BB57CF80CA7D81398DD5BC636F63A07FFE0BE22E174C8491CAA81E0ED` | `CBB5355AD548A30E65981A91360E9358B4DA64BF7B77C0C7E478A40483308643` |
| `OPEN_ISSUES.md` | `F60480C6EBB49F4D57C0CA6586DB6FD47CAF6FF921009EB49FCC7012ACB1F952` | `A856551CC3BC6DD9EE616449A90D170B630AEA07254FA16AE4E0B8017EA2EA12` |
| `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md` | `49CDA26963E661139CD0FD51679FA195D90B9CCFDC70D9345C97D95C895CE538` | `71DEE9B04188C2F5A747489B44B09E95064D30AB544E9D9DABC748B50280723A` |
| `PROJECT_CONSTITUTION.md` | `BC13A293745DC651E52814C15051A5A60DD546B84311BA3BB5ACB19EECDEF1D6` | `1123E602824D4FD5F3DFA9E4D388A34C0BA303D821B46607010983113EEB82E5` |
| `AGENTS.md` | `9324001ED48AC3D55D108FD12EA1ADD5F2788FCBAE1B1FFC1077011E46C9AC2A` | `FD210DF47B23CD6B76E4587A4C984A026CBE4D3ECC4AF88C6DB5D6AE4B04906C` |
| `CODEX.md` | `DD1AAB70E1502C811398E6564DD431B0F3EBD9143D8CFC9F859F37B39DCC9932` | `FCDAFEA9C2E76910E37402CCEFCC3FC9A4A3D3BE1DF7BCA952ADCE1B0F9018A5` |
| `app/test/country-approval.test.ts` | `20D23DA7218E1B61359A4670B75E63EE23B09CE5F751520DDC0A8F7192A67A41` | `B1A4CA42346F0360EAB93C5A4CD07AAEF795D34E280EB04BB1567671C96472F7` |
| `app/test/fcp-code.test.ts` | `D43A135CB36277B0579E03B29C9C096F196D06F9936EE6E283F6A880DCD4BE09` | `8EA31A4C775EF8E69E7CD6939FF1A185CC6BA64D405B6BCBE5E982D4580E34D9` |
| `app/test/helpers.ts` | `E74ED6A5F5C3BD7C30DD1FB2FB27CA90375F4A63209EDED0BEAC620ED6C1FF45` | `6DD02063DBB3866838C3D6A2207151F828F4457ECD0EF286814D1B44588A21E1` |
| `app/test/organization-country.test.ts` | `A0EA11DDA11FC3F15972D0049E11520BCA3AFDB5EE3753406824A6DAF10EEB38` | `D1E607A3F503D123EB377D360576CEDDACC50D272FC8AE6954B59ADB34DF48FA` |
| `app/test/record-replacement.test.ts` | `8AA77982C3214614847ECDA8D2B1C62B7111562466E9BD58A34A5C9DD555D83A` | `61BC91F63A32F1ED387C39B61DADC45E5113793172844FFEBF6AB615ACDD9510` |

### 2.2 Copies identical to the original (53 files)

| File | SHA-256 of original and copy |
|---|---|
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_D-056_OPTIONS_CLARIFICATION_2026-12-19/D-056_OPTIONS_CLARIFICATION.md` | `37EE606F34D764BEA035A2906418D06009B14821402291D2636E2F521756C40C` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_D-056_OPTIONS_REPORT_2026-12-19/D-056_OPTIONS_REPORT.md` | `1502462FC70CF25A37AD83F66BF4090F5710056E6F3C1E71FA59784E39E4B80F` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_ISSUE_2_DRAFT_2026-12-19/OI-017_REV5_ISSUE2_B_PRODUCT_OWNER_DECISION_PACK_2026-12-19.md` | `B9502E36337B20213BDBEC7859B6B3B321984D9E2F95F3D395754C32C7B82E84` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_ISSUE_2_DRAFT_2026-12-19/OI-017_REV5_ISSUE2_C_REMEDIATION_MATRIX_H01-H06_2026-12-19.md` | `6B6100D5D887703EE06ACF4DB6862CBB7D3AAA4F11160BA4AC18AB996B404E87` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_ISSUE_2_DRAFT_2026-12-19/OI-017_REV5_ISSUE2_D_CODEX_PACKAGE_MANIFEST_2026-12-19.md` | `938179648F64D1EA0C00AA2A70F4666E2319BDF4A24383995D4A594E73FFA033` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_ISSUE_2_DRAFT_2026-12-19/OI-017_REV5_ISSUE2_E_REMEDIATION_SUMMARY_2026-12-19.md` | `28DFE657E434118EB0E2EAEDF533EBC04ED19CDA2200AC806FBD849DF07791EA` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_REVISION_5_ISSUE_2_DRAFT_2026-12-19/PPG_OI-017_SIGN_IN_DESIGN_REVISION_5_ISSUE_2_PROPOSED_2026-12-19.md` | `6818ADCEA1352AB9587A6B4B4B212D4C85E3F51889FE6B0F75574331B6DF3CC8` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_PO-R5-04_2026-12-19/repetitions.csv` | `0C582267C55BAC11B6EEA43FDB81CE1D6A341EA52A2238A78664834BCAFAA09D` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_PO-R5-04_2026-12-19/experiment.mjs` | `10C49659E5C560A8E862D64A67E323E242E65925C1BB4E892EA97CEBB3C2BA1C` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_2_PO-R5-04_2026-12-19/detections.csv` | `98CC40F9F0ED9D20D486D0B169C4479F64A3FF47FD85691FDBEE4F8461F6F69B` |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_2_PO-R5-04_2026-12-19/experiment2.mjs` | `E39B8BF899EBCE7E09B502DED5936B68EEA8BB8E31819A3A500B26AE8E6E3C49` |
| `app/package.json` | `1D3715B3BACF769DB3BB4E333D9EE9BFFF48505CF06355764F332A5271417F21` |
| `app/db/install/01_cluster.sql` | `87D674D3BD5C77295B7D14BF0EA8707A35BB620C18EE5199B61333C58D693AE1` |
| `app/db/install/02_ppg.sql` | `A5FDF8643803DB489126D5318C949CA624191997959A285A0D7A8655953E82A2` |
| `app/db/install/checks.sql` | `E13379A9F4D096F34D9C264C103C9B0F0DD67B4A4BD169A80CF89C1CA4FEB8CF` |
| `app/db/install/checks_schema.sql` | `B0834BBDDA6AB173281556F6B95C9A216F471DB38324C419AD62BBF66DE26084` |
| `app/db/install/window_open.sql` | `F74B2291CCC78E7B5BFC5AB9CABF197F8C02AB3CD00AEE505775640C13FF0401` |
| `app/db/install/window_close.sql` | `893F1139BB63643E4B4CB7D417797C318683AE6BD1921C25600A803BBF8B69B7` |
| `app/db/migrations/0001_migration_registry.sql` | `671624F4E648DDE6072A126EFA4E94526A9C560520C79F143AF050EC83713963` |
| `app/db/migrations/0002_feature01_tables.sql` | `3896D900612D6E588E7C68BF9D27005960F5AFD25A01221607A5E41E90C801A7` |
| `app/db/migrations/0003_access_foundation.sql` | `01C6BA54CA3F27A9FC2751AF2DDB148A5328FE8CFC1D31FB5C0F1539301D7032` |
| `app/db/migrations/0004_application_functions.sql` | `7A5ED0F2108164A1C8471205615A2DF77E73BEEF7564062A501A9F9B05B30EF5` |
| `app/db/migrations/0005_feature01_denials.sql` | `ADF8266D02BF0CF9DA6662BDF2A0576447CAA7DD2A82A06B95375AD941056E7B` |
| `app/db/migrations/approved.sha256` | `3DC063D91AB2C48F9C48E644935CA363C768A9C8B7B0B1932E5E762D72ADC870` |
| `app/scripts/pg-dev.ts` | `E652B06E88DC2053212D55719D47541C91A37F6CA502DCD90BD4CBCFE0A835C5` |
| `app/scripts/pg-lifecycle.ts` | `603B0C398549D62AED514C2FE3BDFC9D52EAC29DCCC9C50CF51BABCFC6801ED4` |
| `app/scripts/pg-test-db.ts` | `526251E8E6C5B760DD340D2F290A4207428F80016027A840EF81F96466E3B1C0` |
| `app/scripts/pg-cluster.ts` | `5668610F373563EB323DEDAF14160435CD5A619860368DC86F0524B072ED31BE` |
| `app/scripts/pg-window-test.ts` | `F08324CDE9D00E68BF2F9A499B85DA9D18BC280D97DB4743381832D35C894A5C` |
| `app/test/admin-email-rules.test.ts` | `8E315269EE380813467D2F9D7B453E449EABA5E61B8BBF40F35B6F45C265321C` |
| `app/test/audit-append-only.test.ts` | `85FDDEF7BC514A9D3C79FB210ACAE7CE8F7F440B2C22895BFE6C94EEEF70E009` |
| `app/test/audit-auth-events.test.ts` | `80C6BA5ED98994D22203D656740EC10DE07A5720B03FA92CA768AA053E3117CF` |
| `app/test/audit-schema-upgrade.test.ts` | `A20DD63FBF0A4DA0B697928F170E61A950BDC53AB02F3DBCBD0A14CEB04DB068` |
| `app/test/auth.test.ts` | `2CD69CEEC809F51E6F35222A9AE1EB5712EB3931DC94521FCDF4510404861FD5` |
| `app/test/browser-fcp-details.test.ts` | `D2172A3D171BBCB704742534628EC18065E3CE1C027F7DFBF15FA124E1DC0F76` |
| `app/test/browser-logout.test.ts` | `0554CACAE8BA299086D5E38E887B3E6922FBCE0A4315590693D56430BE4BD677` |
| `app/test/browser-navigation.test.ts` | `2142142E356ECE5B0669FE53ECAB97C9E0D07BC39C6EC3AFD40E816E3C6C3522` |
| `app/test/browser-page.ts` | `B1CDEC66346EE7AE37D0FAEB8744F050CCC8B2D62BC85AF5D248E0D73EA71E75` |
| `app/test/database-lock.test.ts` | `CC922B98134125BF14B07A7F10AE218054D08B5CDD3EE89C9FB8A238205E4C5B` |
| `app/test/failure-record.test.ts` | `48A089247D866719A12B2D1EA7169932DBE5A6AEA6EBF20854727F253C85105B` |
| `app/test/fcp-name-correction.test.ts` | `DB19F2FDAC706017B7916CC6C41F0992E4FFD91AC95288D8AC5E1E79779E9E09` |
| `app/test/harness-interlocks.test.ts` | `8EEBB08B02F319D8E74ED064A227EBDDB8CFB9859590F5D29C2B34D4E2948327` |
| `app/test/input-encoding.test.ts` | `AA1BF584E455FFBB86DF6329D54AAE3DA6148C725778BC80D1198404FBB4165F` |
| `app/test/logout-failure-record.test.ts` | `8DB9B5088E813475410FE7B6E8D6686AEDC053E14480FCB4F749208009A9B441` |
| `app/test/malformed-address.test.ts` | `6EC98A1041936426709E59F59B5BC0BFDF746794A5F7878F566D09CD9DBB7AD7` |
| `app/test/name-rules.test.ts` | `2E764AEF0FC6D8950891923492604B41E9CBF189EEA79E402A86CBC85C7BDB80` |
| `app/test/organization-name-upgrade.test.ts` | `7F5F6C6E09F5F1A96E14DF007043C61249A6C45A139B07B2590A4045DC4AE3AA` |
| `app/test/organizations.test.ts` | `D0D0C3E7006836EAE3F5B9F30637D262A49E6D39902D3429B20D224C84C0954A` |
| `app/test/seed-dev.test.ts` | `A31802B489DDCCE69CD281EC16332BA5EF7FD9D276AD92831B24C9CE50E518D1` |
| `app/test/startup-safeguard.test.ts` | `F221BA9E322D8E6C2B8EAD338025000FCFF7E3920014E72F83DB207C395A3A42` |
| `app/test/temp-cleanup.test.ts` | `605DD3A39FCB6CB75B54079A9C066EDDACE813440CEB23CD8C1081CECBD34D83` |
| `app/test/tenant-isolation.test.ts` | `1D51DAFD09BB8063206737282BF2271CB722D3A9D80096C03B29CFD01BD1C4D5` |
| `app/test/validation-and-safety.test.ts` | `6B53B50F8C91A0E054CA9F612B818E95AA52B1789E2E3B1A8E01356BD27DBEEB` |

## 3. Redactions

The removed values are deliberately not written here.

| File | Kind of information | Places | Replaced by |
|---|---|---|---|
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_PO-R5-04_2026-12-19/RESULTS.md` | Personal Windows path | 1 | Shortened to a relative path |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_PO-R5-04_2026-12-19/run-output.txt` | Personal Windows path | 3 | Shortened to a relative path |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_2_PO-R5-04_2026-12-19/RESULTS.md` | Personal Windows path | 1 | Shortened to a relative path |
| `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/OI-017_EXPERIMENT_2_PO-R5-04_2026-12-19/run-output.txt` | Personal Windows path | 3 | Shortened to a relative path |
| `DECISION_LOG.md` | Real centre code | 2 | `[FCP_CODE_REDACTED]` |
| `DECISION_LOG.md` | Child code | 1 | `[CHILD_CODE_REDACTED]` |
| `DECISION_LOG.md` | Partner organization name | 31 | `[PARTNER_ORGANIZATION]` |
| `OPEN_ISSUES.md` | Partner organization name | 5 | `[PARTNER_ORGANIZATION]` |
| `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md` | Partner organization name | 10 | `[PARTNER_ORGANIZATION]` |
| `03_ARCHITECTURE_DECISIONS/ADR-001_DATABASE_AND_TENANT_ISOLATION.md` | Personal Windows path | 1 | Shortened to a relative path |
| `PROJECT_CONSTITUTION.md` | Partner organization name | 10 | `[PARTNER_ORGANIZATION]` |
| `AGENTS.md` | Partner organization name | 1 | `[PARTNER_ORGANIZATION]` |
| `CODEX.md` | Partner organization name | 1 | `[PARTNER_ORGANIZATION]` |
| `app/test/country-approval.test.ts` | Real centre code | 1 | `[FCP_CODE_REDACTED]` |
| `app/test/country-approval.test.ts` | Partner organization name | 1 | `[PARTNER_ORGANIZATION]` |
| `app/test/fcp-code.test.ts` | Real centre code | 9 | `[FCP_CODE_REDACTED]` |
| `app/test/fcp-code.test.ts` | Child code | 11 | `[CHILD_CODE_REDACTED]` |
| `app/test/fcp-code.test.ts` | Other code that could be real | 17 | `[OTHER_FCP_CODE_A_REDACTED]` to `F` |
| `app/test/helpers.ts` | Partner organization name | 1 | `[PARTNER_ORGANIZATION]` |
| `app/test/organization-country.test.ts` | Real centre code | 10 | `[FCP_CODE_REDACTED]` |
| `app/test/organization-country.test.ts` | Child code | 1 | `[CHILD_CODE_REDACTED]` |
| `app/test/organization-country.test.ts` | Other code that could be real | 2 | `[OTHER_FCP_CODE_A_REDACTED]` to `F` |
| `app/test/organization-country.test.ts` | Partner organization name | 12 | `[PARTNER_ORGANIZATION]` |
| `app/test/record-replacement.test.ts` | Partner organization name | 1 | `[PARTNER_ORGANIZATION]` |

**Together:** real centre code 22, child code 13, other code that could be real 19, partner organization name 73, personal windows path 9.

**The meaning is kept:**
- Each copy has the same number of lines as its original, and only lines with a redaction differ.
- Some tests use a code in a wrong form on purpose, for example in lower case or with a hyphen. A short note after the placeholder keeps that visible.
- The same letter in `[OTHER_FCP_CODE_…]` always means the same code.
- The copies with redactions are for reading only. They wouldn't run as tests.

## 4. Excluded

| Excluded | Reason |
|---|---|
| `app/.data`, the preview database, the development database and both throwaway installations | Databases; the first holds real records. Not opened |
| Passwords, keys, `.env` files, password files | Secrets |
| All backups | May hold real data; not needed |
| The two local-only files | Not allowed to leave this PC |
| Server logs, process lists, command output and file inventories of both experiments | Not needed; they describe this PC in detail. The results, the single repetitions and the scripts are included |
| Everything else in the project | Not needed for D-056 |

**This folder rule isn't a full technical lock.** Read-only mode stops changes. It doesn't stop Codex from reading elsewhere on this PC; the task text forbids that. After the run I check Codex's own record of what it opened, and report it.

## 5. Final screening

All 68 copies and both text files were searched again after cleaning. **Found: none** of these: the real centre code in any form, the other redacted codes, child codes, the partner organization's name, the personal Windows path, private keys, stored database passwords, service keys, email addresses outside made-up domains, Rwandan phone numbers. This was a search by patterns, not a reading of every line by a person.

## 6. Remaining concerns

1. **The partner organization can still be guessed** from the context: Rwanda, the words FCP and PF, and the number of centres. Removing that would change the meaning of decisions.
2. **The codes that start with RW9 and names such as churches or branches in the tests** are called made up in the tests. Those names stay, because the tests check their special letters. I can't prove that no real centre has the same name or code.
3. **The documents describe PPG's open weaknesses,** this PC's model and Windows version, and the security event of 16 December 2026 (`OI-125`). They also say that a database with real records exists, but nothing from it.
4. **How long OpenAI keeps the text** depends on your account's settings. I haven't checked them.
5. **Codex runs on this PC,** so it may see the Windows user name by itself.

## 7. Confirmation

- No original project file was changed. The protected files match their earlier fingerprints, and Git shows no changed tracked file.
- New in the project: only this folder, with this manifest and the copy of the fingerprint list.
- No test, database, migration, installation, commit or Codex run took place.
- D-056 remains **OPEN**. B6 remains **BLOCKED**.
