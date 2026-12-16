# PPG security event, 16 Dec 2026: Kaspersky blocked Git Bash

| | |
|---|---|
| Status | **OPEN: requires investigation.** Neither malicious nor a false positive is assumed. **Step 4 done 16 Dec 2026: both hash lookups clean (§4a).** Interpreting the results (step 6) is the Product Owner's |
| Reported by | The Product Owner, 16 Dec 2026 |
| Written by | Claude, at the Product Owner's request; facts only, plus a proposed verification plan |
| Issue ID | **`OI-125`** (assigned 16 Dec 2026 with the Product Owner's approval; `OPEN_ISSUES.md` §7) |
| System changes made | **None.** Nothing was run, restored, excluded, whitelisted, downloaded or installed, and Kaspersky's settings were not touched |

## 1. What Kaspersky reported (as given by the Product Owner)

| Field | Value |
|---|---|
| Application | `bash.exe` |
| Path | `C:\Program Files\Git\usr\bin\bash.exe` |
| Detection | `PDM:Exploit.Win32.Generic` |
| Threat level | High |
| MD5 | `3C9A4759891A5BC188C5B84B6925E889` |
| Time, action taken, process chain | Not yet known: in Kaspersky's own report (§4 step 1) |

`PDM` is Kaspersky's behaviour-based detection: it reacts to what a running process does, not only to what the file contains.

## 2. Why it matters to PPG's work

- **This file is the shell that Claude Code's Bash tool runs.** Claude used that tool throughout this work: for text edits through Node scripts, searches, file copies, `git diff --no-index`, and starting the Codex reviews. Codex ran with its Windows sandbox in "elevated" mode.
- **The Product Owner disputes a reply recorded at the same time.** The session log records a message reading "Approve pg 8.23.1". The Product Owner states that they reported a Kaspersky alert, not an approval. A-4 is back to PENDING (`DECISION_LOG.md` §2.23).

## 3. Facts found so far (read-only checks, 16 Dec 2026)

**The file** (properties, signature and hash only; nothing run):

| Check | Result |
|---|---|
| Present | Yes: not quarantined or deleted at the time of the check |
| MD5 | `3C9A4759891A5BC188C5B84B6925E889`: **the same file** Kaspersky reported |
| SHA-256 | `5490D0DA5E7CF9D92068CC48FCC590F2BCF8564ADD8FF91C3B5FE541EB2D72E3` |
| Size | 2,449,886 bytes |
| Dates (UTC) | Modified 26 Oct 2026 19:03; created on this PC 28 Nov 2026 10:05 |
| Digital signature | **Not signed.** No version information in the file |
| Installed Git | Git for Windows 2.56.1 (`git.exe` 2.56.1.windows.1, modified 26 Oct 2026 18:34 UTC), installed 28 Nov 2026 |
| `git.exe` signature | Valid: Johannes Schindelin (the Git for Windows maintainer), Bruehl, DE |
| `C:\Program Files\Git\bin\bash.exe` (a separate launcher) | Signed, valid; SHA-256 `1F654B9227B44ACAE4D388DAA44564624ADF42C48CD29373645A9FCDE9FC7F99` |

**What these facts do and don't show.** The file's date sits half an hour after `git.exe`'s build time, and it hasn't changed since Git was installed. That fits a file from the official 2.56.1 package, but it isn't proof: dates can be set, and an unsigned file can't be checked by signature. Only the comparison in step 3 settles it.

**Kaspersky's Windows event log:** it exists but holds no records, so the detection time must come from Kaspersky's own report.

**The session log** (this session's record on this PC, read-only; times in UTC):

| Time | Event |
|---|---|
| 05:46:36 | A Bash tool call was cut off: "the session ended before this call's result was recorded" |
| 05:49:12 | The app sent "Something went wrong while you were working. Please continue" |
| 05:49 to 05:51 | Three Bash calls ran and worked |
| 05:53:30 | A Bash call started at 05:53:26 failed: `CreateProcessW failed for 'C:\Program Files\Git\bin\..\usr\bin\bash.exe', errno 13` and `fork: Permission denied`. Claude saw only this error and didn't know about the alert |
| 05:53 to 06:00 | Thirteen more Bash calls ran and worked |
| 05:54:26 | A message reading "Approve pg 8.23.1" was received, labelled as a human message from the desktop app |
| 06:01:18 | The Product Owner's correction arrived. **Since then Claude hasn't used the Bash tool** |

The message labels can't tell typed text from a reply button clicked under Claude's question: the same labels are on other messages from the Product Owner, including the correction. The other approvals received on 16 Dec 2026 carry the same labels: "Accept all proposals", "Approve with D-098", "Keep it in the repo" and "Approve D-099" (§5).

## 4. Proposed verification plan

Each step says whether it needs your approval. **Throughout:** the file is not run, restored, excluded or whitelisted; Kaspersky stays on; Claude uses only PowerShell and its file tools, never the Bash tool.

| Step | What | Who | Approval |
|---|---|---|---|
| 1 | From Kaspersky's report, note: the exact time; the action taken (process blocked, ended or quarantined); the parent process and command line if shown; any other detection the same day | You, in the Kaspersky app | None: reading only |
| 2 | The local read-only facts (§3) | Claude | Done |
| 3 | **Compare with the official source.** Download the Git for Windows 2.56.1 64-bit package from its official release page (`https://github.com/git-for-windows/git/releases/tag/v2.56.1.windows.1`) into a new empty folder. Check its SHA-256 against the release page and its signature (Johannes Schindelin). Take `usr\bin\bash.exe` out of it **without running anything**: with Windows' own `Expand-Archive` if the zip edition contains the file, otherwise with a tool you approve separately. Compare its SHA-256 with §3 | Claude | **Yes: a download** |
| 4 | **Hash-only lookups** of the SHA-256 on VirusTotal and on Kaspersky's own threat portal (OpenTIP). Only the hash is sent, never the file | Claude or you | **Yes: sends the hash to outside services** |
| 5 | **An independent scan of this one file**, by a second scanner. Examples: Microsoft Defender's command-line scan of a single file, if Defender can run next to Kaspersky; or Kaspersky's own on-demand scan of the file | You, or Claude with approval | **Yes: runs a scan** |
| 6 | **Interpret the results** (below) and decide what follows | You | Yes |

**How to read the results:**
- **Hash matches the official file, the lookups and scans are clean:** most likely a false positive of the behaviour detection, set off by how the shell was used (many short processes started by an automation tool). You might report it to Kaspersky as a false positive. Whether Claude may use Git Bash again is your separate decision; no exclusion is proposed.
- **Hash doesn't match, or a lookup or scan finds malware:** treat this PC as possibly compromised:
  - stop work and pushes from it;
  - keep Kaspersky's quarantine and have the PC checked thoroughly;
  - reinstall Git from the official source;
  - change the passwords and tokens used on it (GitHub, Claude, Codex);
  - check the repository against its remote.
- **Mixed results** (for example the hash matches but several scanners flag it): ask a security professional before going on.

## 4a. Results of step 4: hash-only lookups (16 Dec 2026)

Done after the Product Owner's "you have my all approval". Only the SHA-256 was sent, as part of each site's web address; the file never left the PC. Read in the app's built-in browser: no sign-in, no upload, no cookie banner accepted.

| Source | Result |
|---|---|
| VirusTotal | **0 of 69 security vendors flag it**, Kaspersky and Microsoft among them. Same MD5 and size (2,449,886 bytes). Built 20 Aug 2026 13:45 UTC; first submitted 20 Aug 2026; last analysed 15 Dec 2026. Names it was seen under include `Program Files\Git\usr\bin\bash.exe`, `Program Files\Git\usr\bin\sh.exe` and a `git-2.56.1…\usr\bin\bash.exe` path |
| Kaspersky Threat Intelligence Portal (OpenTIP) | **Clean.** About 10,000,000 hits; first seen 20 Aug 2026, last seen 8 Dec 2026; no detection names; not signed |

**What this shows.** Kaspersky's own file intelligence and 68 other scanners treat this exact file as clean, and it is seen very widely under Git for Windows paths. Kaspersky gives the prefix `PDM:` to detections by its behaviour monitoring, which judges what a running program does rather than the file itself (from Kaspersky's public naming, not checked today). This fits the first outcome above: **most likely a false positive of the behaviour detection, set off by how the shell was used.** It doesn't prove that this copy came from the official package; only step 3 does.

**Steps 3 and 5.**
- **Step 5 isn't needed:** the lookups already give 69 scanners' results for this exact file.
- **Step 3 is optional** and needs a download, which Claude asks for separately. The official release page lists `PortableGit-2.56.1-64-bit.7z.exe` with SHA-256 `9dd04a608ceb5f6ab32a73709e0ecb159d211da71b697c45ff81f6dd0c6b49c7`; its size wasn't read.

**Unchanged:** the file wasn't run, restored, excluded or whitelisted; Kaspersky stays on; Claude still doesn't use the Bash tool.
## 5. Decisions needed from you

1. Approve steps 3, 4 and 5, or tell Claude which of them to skip. **16 Dec 2026:** you wrote "you have my all approval". Step 4 is done (§4a); step 5 isn't needed; step 3 is optional and needs a download (§4a).
2. Confirm that the other approvals received on 16 Dec 2026 were yours. They were all received the same way as the disputed one: "Accept all proposals" (D-097, D-098), "Approve with D-098" (A-2), "Keep it in the repo" (D-099) and "Approve D-099". *(16 Dec 2026: you have disputed none of them, and you later wrote "you have my all approval".)*
3. Whether to give this event an Open Issue ID (the next unused is OI-125, if you approve it). **Done 16 Dec 2026: `OI-125`** ("you have my all approval"; `OPEN_ISSUES.md` §7).
4. For high-stakes approvals (installation, cost, merge), whether Claude should repeat the request back and wait for your reply in your own words before recording it. *(Until you say otherwise, Claude does.)*
5. **New, 16 Dec 2026:** whether Claude may use Git Bash again. Claude's recommendation: no. PowerShell does everything the work needs, and using Git Bash again could set off the same detection. No exclusion is proposed. You may report the false positive to Kaspersky from its app.
