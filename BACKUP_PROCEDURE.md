# Backup and restore procedure (Blueprint §5.2, §14)

**Status:** Procedure in use since 28 November 2026. Backup frequency approved by the Product Owner on 28 November 2026.

## What protects the project

| Copy | Where | Protection |
|---|---|---|
| Working copy | `C:\Users\HP\Projects\partnership-procurement-governance` on the development PC | Windows account |
| Remote Git | Private GitHub repository `AI-Wardrobe-coder/partnership-procurement-governance` | GitHub sign-in; private visibility |
| Encrypted backup | A 7-Zip AES-256 archive (file names also encrypted) uploaded to the Product Owner's cloud storage | Password held only by the Product Owner in a password manager |

No USB or external drive was available on 28 Nov 2026, so the separate backup lives in cloud storage from a provider other than GitHub. A physical encrypted drive can be added later.

## Making a backup

1. Create a full-history Git bundle in a temporary folder outside the repository:
   `git -C <repo> bundle create <temp>\ppg-YYYY-MM-DD.bundle --all`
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
| 2026-12-17 | `8a566d9` | `DCF347F97BFB2B7D612A7DFD5FAEF95B08C637F93D8837012F6EA465388662DE` | Passed: HEAD, tree and all 5 branch tips identical, fsck clean, 506 Git objects. File `ppg-backup-2026-12-17-8a566d9.7z`, 1,093,522 bytes. Bundle made with `--branches --remotes --tags HEAD` instead of `--all`: `--all` would also have taken a Codex checkpoint ref (`refs/codex/turn-diffs/…`) that holds the two local-only files. Upload by the Product Owner: pending. |

Also on 2026-11-28: a restore test by cloning from GitHub passed (same commit and tree; the 24 source documents match `PPG_Working`).

> **Gap (checked 12 Dec 2026):** No repository backup is recorded, and none exists in `C:\Users\HP\Projects\ppg-backups`, after 29 Nov 2026. The weekly backup is therefore overdue. GitHub has only `main` at `da2dac4`. All of Feature 01, commit `a8f9c47` and the uncommitted documents exist **only on this PC**. A Git bundle holds commits only, so uncommitted files need a commit or a separate encrypted copy.
>
> The folder also holds `ppg-historical-source-archive-2026-12-10.7z` (SHA-256 `9d551e22538a015299ebe03b225cc8bc912cdc0e00f442eeffcb01aaa34e0356`). It contains the historical source documents, not the repository.

## Never

- Never back up `.env` files, credentials, real supplier records, bids, payment proofs or production data.
- Never write the backup password in the repository, a command line, chat or any log.
- If the password is lost, the archive cannot be recovered. Make a fresh backup with a new password.