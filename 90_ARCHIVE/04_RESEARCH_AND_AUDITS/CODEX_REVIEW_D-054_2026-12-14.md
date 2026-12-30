# Codex independent review: separate record of a failed logout audit (D-054)

**Status:** Evidence record, not a decision. Codex CLI 0.173.0, model `gpt-6-luna`, reasoning effort `high`, read-only, 14 December 2026, in a separate copy without any database. Codex ran no tests. The review text is unchanged except that file links point into this repository.

| Finding | Result after checking |
|---|---|
| F-01 Medium: no clear warning when the session could not be ended | Fixed with a test. Codex: RESOLVED |
| F-02 Medium: the whole file is read at each failure | Fixed with a test. Codex: PARTLY RESOLVED, because the start check still reads the whole file. Accepted for made-up data; at about 230 bytes a line, a problem needs an extremely large number of failures |
| F-03 Low: an unrelated empty file is accepted | Not changed: PPG creates the same empty file at its first start. The start message shows the path |
| F-04 Low: README sentence | Fixed. Codex: RESOLVED |
| New, Low: after a damaged last line of more than 64 KB, the next line gets a wrong fingerprint | Not changed: PPG's own lines are far shorter, the file is reported as damaged in any case, and the fault adds a warning and never hides one |

## First review

## Findings

### F-01 — Medium — logout can leave the session active after an audit failure

[app.ts](../app/src/app.ts) line 92

If the audit write fails and SQLite rolls back the transaction, the fallback `deleteSession` runs before the separate-record attempt. If that deletion also fails—for example, because the disk is still full—the handler exits before attempting the separate record. The session remains valid, and the user is not told they are signed out. The server’s generic error handler logs the thrown error, but there is no specific logout-failure warning. This also weakens the previous behavior in which deletion happened before the audit write.

**Smallest fix:** handle fallback deletion failure explicitly: attempt to record the logout failure and emit a specific warning, while keeping the response truthful that sign-out was not confirmed.  
**Confidence:** Medium. The path is clear from the code; actual disk-full behavior was not exercised.

### F-02 — Medium — failure-record reads have no size bound

[failure-record.ts](../app/src/failure-record.ts) line 34

Every failed logout reads the entire record file into memory to find its last line; startup also reads the whole file. If the file becomes very large, the synchronous read and parsing can stall or exhaust the process after the session has been deleted but before the failure record, warning, and response are completed. The code comment mentions whole-file reads, but neither the code nor README sets an operational size limit.

**Smallest fix:** impose and enforce a documented file-size bound, with a defined response when the bound is reached.  
**Confidence:** High that the read is unbounded; Medium on the practical impact for this synthetic-data development server.

### F-03 — Low — an existing empty wrong file is accepted as the record file

[failure-record.ts](../app/src/failure-record.ts) line 93

Startup accepts an empty file as a valid new record file. If `PPG_FAILURE_RECORD` is accidentally set to an unrelated empty file, a later logout failure appends to that file. The database, folder, and arbitrary non-record-file checks do not catch this case.

**Smallest fix:** distinguish a newly created record file from an existing empty file, and reject the latter unless it has an explicit record-file marker.  
**Confidence:** High.

### F-04 — Low — README’s general audit-failure statement conflicts with the logout behavior

[README.md](../app/README.md) line 35

The README says an audit-write failure means “the action is not allowed” and “nothing is created,” then notes that logout still ends the session. On logout, the session is ended and a separate record may be created. The later D-054 section explains the behavior, but the general statement remains misleading.

**Smallest fix:** scope that sentence to the other audited actions and describe logout’s separate failure path there or in the sentence itself.  
**Confidence:** High.

## Checked and found correct

- A normal successful logout returns success only after the session deletion and audit event commit together. An audit failure does not produce a success response.
- In the handled audit-failure path, the session is deleted before the user is told they are signed out. If deletion succeeds, the response says the normal security record could not be saved; it never claims that it was saved.
- The separate record stores a UUID user ID, a timestamp, a fixed cause value, and a fingerprint. It does not store the thrown error message, token, password, email, or request text. The logout warning is fixed text and does not include those values.
- The fingerprint links each line to the previous line. The checker detects malformed or cut lines; an appended record after a cut line links to that cut line and the checker continues to report the damage. An empty file starts a chain with a null predecessor. The README correctly says that an external fingerprint is needed to detect changes to the tail.
- Startup requires both paths and opens the database before preparing the failure-record file. The checked cases reject a database file, folder, missing parent folder, and invalid content with no valid records. Existing records with problems are retained and reported.
- The `withTransaction` change skips rollback when SQLite has already ended the transaction, preserving the original error in that case. Its callers are synchronous: database setup/migration, sign-in, store writes, and logout. I found no unsafe asynchronous caller.
- The tests cover successful logout, audit-trigger failure, SQLite auto-rollback, a simulated COMMIT failure, a simulated rollback failure, a database write limit, a held database lock, record-file write failure, chain edits, cut lines, and startup path safeguards.

## Could not check

I did not run tests or commands that write, open a database, or use the network. I could not verify behavior under actual physical disk exhaustion, OS-level write/flush failures, process termination at each step, multi-process access to one record file, or an actual unwritable file. The “full disk” test uses SQLite’s `max_page_count`, not a physically full disk. The implementation itself documents a one-process-per-file assumption; the README does not.

## Verdict

**FIT WITH CONDITIONS** for synthetic-data development: address F-01 and F-02 before relying on the logout-failure path; document or prevent the wrong-empty-file case in F-03; clarify the README statement in F-04. Keep the stated synthetic-data-only restriction.

**D-054 may not be called complete.** The README and decision record correctly leave it incomplete. Who investigates, who may read the file, retention, deletion, and alerting remain open.

## Second review, of the fixes only

## Prior findings

- **F-01 — RESOLVED.** If the fallback session deletion fails, [app.ts:93](../app/src/app.ts) line 93 now emits a fixed `SECURITY` warning and returns through the existing generic error path. It does not claim the user is signed out. Not writing a separate record is consistent with that file being for sessions that ended.

- **F-02 — PARTLY RESOLVED.** [failure-record.ts:34](../app/src/failure-record.ts) line 34 bounds the read when recording a failure to 64 KB. Startup still reads and parses the entire file in `checkFailureRecord`, so a very large file can still slow or exhaust memory during startup.

- **F-03 — OPEN.** Startup still accepts an empty file. PPG creating that file on first start explains why an empty file can be legitimate, but it does not distinguish that file from an unrelated empty file named by mistake. The startup message helps identify the configured path; it does not resolve the ambiguity.

- **F-04 — RESOLVED.** The README now describes logout as the exception to the general audit failure behavior, and documents the one-process-per-file limit in its D-054 limitations.

## New defect

- **Low — A final line longer than 64 KB gets the wrong predecessor fingerprint.** [failure-record.ts:35](../app/src/failure-record.ts) line 35 reads only the file’s tail; [failure-record.ts:38](../app/src/failure-record.ts) line 38 treats the tail’s last fragment as the full previous line. If the file ends with a cut or malformed line over 64 KB, the next record fingerprints only that fragment. On the next check, the new record’s predecessor fingerprint will not match the actual preceding line, so the file reports an additional chain problem. **Smallest fix:** detect when the tail has no newline before its start and stream the full final line into the fingerprint, or explicitly avoid writing a record with a false predecessor.

The empty-file case and `a+` mode do not appear to introduce separate defects: a zero-byte file yields no predecessor, and the descriptor is closed in `finally`, including on early returns or read/write errors. I did not run tests or commands that write, open a database, or use the network.

## Verdict

**FIT WITH CONDITIONS** for synthetic-data development, with the oversized-line chain issue and remaining startup/read and empty-file limitations understood.

**D-054 may not be called complete.** The README itself says investigation, access, retention, and alerting decisions remain open.
