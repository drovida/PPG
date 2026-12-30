# Backup and restore procedure (Blueprint §5.2, §14)

**Status:** Procedure in use since 28 November 2026. Backup frequency approved by the Product Owner on 28 November 2026.

## What protects the project

| Copy | Where | Protection |
|---|---|---|
| Working copy | `C:\Users\HP\Projects\partnership-procurement-governance` on the development PC | Windows account |
| Remote Git | Private GitHub repository `drovida/partnership-procurement-governance` (until 24 Dec 2026 the account was named `AI-Wardrobe-coder`) | GitHub sign-in; private visibility |
| Encrypted backup | A 7-Zip AES-256 archive (file names also encrypted) uploaded to the Product Owner's cloud storage | Password held only by the Product Owner in a password manager |

No USB or external drive was available on 28 Nov 2026, so the separate backup lives in cloud storage from a provider other than GitHub. A physical encrypted drive can be added later.

## Making a backup

1. Create a full-history Git bundle in a temporary folder outside the repository:
   `git -C <repo> bundle create <temp>\ppg-YYYY-MM-DD.bundle --branches --remotes --tags HEAD`
   This takes every local branch, remote-tracking branch and tag, plus `HEAD`, as on 17 and 18 Dec 2026. Don't use `--all`: it also takes every other ref, including Codex checkpoint refs (`refs/codex/…`), which can hold copies of the two local-only files.
2. Check it: `git -C <repo> bundle verify <temp>\ppg-YYYY-MM-DD.bundle`
3. Encrypt it. The Product Owner types the password at the prompt; it is never written in a command, file, chat or log:
   `7z a -t7z -mhe=on -p C:\Users\HP\Projects\ppg-backups\ppg-backup-YYYY-MM-DD.7z <temp>\ppg-YYYY-MM-DD.bundle`
4. Delete the unencrypted bundle.
5. Run the restore test below. 7-Zip asks for the password only once, so this test is what catches a mistyped password.
6. The Product Owner uploads the `.7z` file to cloud storage.

## Restore test

1. Extract into a temporary folder (the password is typed at the prompt):
   `7z x C:\Users\HP\Projects\ppg-backups\ppg-backup-YYYY-MM-DD.7z -o<temp>\restore`
2. Rebuild the repository from it: `git clone <temp>\restore\ppg-YYYY-MM-DD.bundle <temp>\restore\clone`
3. Pass only if `git fsck --full` reports no errors and the restored `HEAD` commit and its tree match the source repository.
4. Delete the decrypted copy.

## Frequency (approved by the Product Owner, 28 Nov 2026)

- After every merge to `main`.
- At least weekly while development is active.
- Keep the last 4 backups; delete older ones from cloud storage.

## Record

| Date | Commit | Archive SHA-256 | Restore test |
|---|---|---|---|
| 2026-11-28 | `600602a` | `0EC90255433818AE91684C684F1A09C9FD4310BD20C889C053B457905B4A4910` | Passed: HEAD and tree identical, fsck clean, 29 files. Uploaded to Google Drive by the Product Owner the same day. |
| 2026-11-29 | `f2ce068` | `2A63D6935C6E5EFB03B561D06011C7873C755262DCA9BD2FFDA05AB0CBFD78E3` | Passed: HEAD and tree identical, fsck clean, 45 Git objects. Uploaded to Google Drive by the Product Owner on 29 November 2026. |
| 2026-12-17 | `8a566d9` | `DCF347F97BFB2B7D612A7DFD5FAEF95B08C637F93D8837012F6EA465388662DE` | Passed: HEAD, tree and all 5 branch tips identical, fsck clean, 506 Git objects. File `ppg-backup-2026-12-17-8a566d9.7z`, 1,093,522 bytes. Bundle made with `--branches --remotes --tags HEAD` instead of `--all`: `--all` would also have taken a Codex checkpoint ref (`refs/codex/turn-diffs/…`) that holds the two local-only files. Uploaded to Google Drive: confirmed by the Product Owner on 18 December 2026; the Drive copy was not hash-checked. |
| 2026-12-18 | `69fd1bc` | `583AB36602A2A68D2B0BF961D2734014A071B5A7FA76EB7CBA0BFA43969CF53D` | Passed: HEAD, tree, all 5 branch tips and both remote refs identical, fsck clean, 525 Git objects. Both local-only files, in their own archive, came back byte-identical. Files listed below. Bundle made as on 2026-12-17, without the Codex checkpoint ref. Uploaded to Google Drive: confirmed by the Product Owner on 18 December 2026; the Drive copies were not hash-checked. |
| 2026-12-18, second backup | `1a3bc9f` | `A1B293DD7365604F4BF00FFA8937531FD78FE8AD18D5DEBA993B43B49878BA78` | Passed: HEAD, tree, all 5 branch tips and both remote refs identical, all 40 commits present, fsck clean, 528 Git objects. The restored working copy was clean, with 166 files, and its `BACKUP_PROCEDURE.md` matched the committed version. Files listed below. Bundle made as on 2026-12-17; the Codex checkpoint was left out on purpose. Uploaded to Google Drive: confirmed by the Product Owner on 18 December 2026; the Drive copies were not hash-checked. |
| 2026-12-24 | `5427cf0` | `2AC05656481B20D1DB4B72B8ED5AD6ADA4A141B3802554902912093E5F82342C` | Passed: HEAD, tree, all 5 branch tips and both remote refs identical, all 42 commits present, fsck clean, 538 Git objects. The restored working copy was clean, with 167 files identical to the source. The 50 drafts that are not in Git, in their own archive, came back identical to their originals. Files listed below. Bundle made as on 2026-12-17; the Codex checkpoint was left out on purpose. Uploaded to Google Drive: confirmed by the Product Owner on 24 December 2026; the Drive copies were not hash-checked. |

**Files of the 2026-12-18 backup.** Branch `feature/01-postgresql-move`, commit `69fd1bca325bf3c38642d6a6a5ec609d362d12a6` (`feat(db): add D-102 denial migration and D-103 timeouts`):

| File | Holds | Size (bytes) | SHA-256 |
|---|---|---:|---|
| `ppg-backup-2026-12-18-69fd1bc.7z` | The Git bundle, encrypted | 1,107,458 | `583AB36602A2A68D2B0BF961D2734014A071B5A7FA76EB7CBA0BFA43969CF53D` |
| `ppg-local-only-files-2026-12-18.7z` | The two local-only files, which are not in Git, encrypted | 66,560 | `4B6660738B36BEB8464D8F955E306E5B59921CFE2FCF3A5771E111EC7250B43C` |
| `ppg-backup-2026-12-18-69fd1bc-MANIFEST.md` | Manifest and restoration guide, not encrypted | 8,444 | `32D016FF328EDE03AC599AF282266B53FE1797F66E5114EF382F6AE74EA59F8E` |

**Google Drive, 2026-12-18:** the Product Owner confirmed that these three files and the 2026-12-17 archive were uploaded to the same Google Drive location as the previous PPG backups. The sizes and SHA-256 values in this record were verified on the local files only.

**Files of the second 2026-12-18 backup.** Branch `feature/01-postgresql-move`, commit `1a3bc9f7dbdd78b9d3ce5ad2213550d553976c81` (`docs(backup): record verified Dec 17–18 backups and safe bundle procedure`):

| File | Holds | Size (bytes) | SHA-256 |
|---|---|---:|---|
| `ppg-backup-2026-12-18-1a3bc9f.7z` | The Git bundle, encrypted | 1,108,690 | `A1B293DD7365604F4BF00FFA8937531FD78FE8AD18D5DEBA993B43B49878BA78` |
| `ppg-backup-2026-12-18-1a3bc9f-MANIFEST.md` | Manifest and restoration guide, not encrypted | 9,152 | `53F42E5FE99247BF91FCABDF10ED0EB4DE3CBD854A120FCF6B9B0C25302954F7` |

The two local-only files were not archived again. They had not changed, so `ppg-local-only-files-2026-12-18.7z`, listed above, still covers them.

**Google Drive, second 2026-12-18 backup:** the Product Owner confirmed that both files were uploaded to the existing PPG backup location on 18 December 2026. Their sizes and SHA-256 values were verified on the local files only.

**Files of the 2026-12-24 backup.** Branch `feature/01-postgresql-move`, commit `5427cf0295429e18d09ef9850c17d4347ec5eaa2` (`docs(security): close OI-125 and record D-104`):

| File | Holds | Size (bytes) | SHA-256 |
|---|---|---:|---|
| `ppg-backup-2026-12-24-5427cf0.7z` | The Git bundle, encrypted | 1,117,394 | `2AC05656481B20D1DB4B72B8ED5AD6ADA4A141B3802554902912093E5F82342C` |
| `ppg-drafts-not-in-git-2026-12-24.7z` | 50 drafts that are not in Git, encrypted | 400,048 | `5302A1BB42C7232E0E852F5A446AE58B1BA7B2CC295DD0506C8F228C0EF17F76` |
| `ppg-backup-2026-12-24-5427cf0-MANIFEST.md` | Manifest and restoration guide, not encrypted | 11,113 | `2BFEB03D85C0A5B9983D25588AC5A0DBC6B12D1220A7CAFDE99DE634341F7FB3` |

The 50 drafts are the OI-017 sign-in design of 18 Dec 2026, the 44 files in `04_RESEARCH_AND_AUDITS/REVISION_REVIEWS/`, and five D-056 reports of 22 and 23 Dec 2026, copied from a temporary folder because they are not in the project folder. Being in this backup doesn't approve any of them.

The two local-only files had not changed, so `ppg-local-only-files-2026-12-18.7z`, listed above, still covers them. The `OI-125` evidence on the Product Owner's Desktop is not in this backup, because the Product Owner said not to share or upload it.

**Google Drive, 2026-12-24 backup:** the Product Owner was asked to upload these three files to the same place as the previous PPG backups, and confirmed the upload on 24 December 2026. Their sizes and SHA-256 values were verified on the local files only.

Also on 2026-11-28: a restore test by cloning from GitHub passed (same commit and tree; the 24 source documents match `PPG_Working`).

> **Gap found on 12 Dec 2026, since closed:** When checked on that date, no repository backup after 29 Nov 2026 was recorded or present in `C:\Users\HP\Projects\ppg-backups`, so the weekly backup was overdue. GitHub then had only `main` at `da2dac4`, and all of Feature 01, commit `a8f9c47` and the uncommitted documents existed **only on this PC**.
>
> The backups of 17 and 18 Dec 2026 closed this gap. All three are in that folder and passed the restore test (see the record above). A Git bundle holds commits only, so uncommitted files need a commit or a separate encrypted copy, as was made for the two local-only files on 18 Dec 2026.
>
> The folder also holds `ppg-historical-source-archive-2026-12-10.7z` (SHA-256 `9d551e22538a015299ebe03b225cc8bc912cdc0e00f442eeffcb01aaa34e0356`). It contains the historical source documents, not the repository.

## Never

- Never back up `.env` files, credentials, real supplier records, bids, payment proofs or production data.
- Never write the backup password in the repository, a command line, chat or any log.
- If the password is lost, the archive cannot be recovered. Make a fresh backup with a new password.