# Merge-to-main checklist (D-027)

GitHub Free cannot protect `main` on a private repository. This checklist and the
local pre-push hook (`.githooks/pre-push`) are the protection. Complete every line
before a change reaches `main`.

- [ ] The task was approved by the Product Owner and stayed within its scope.
- [ ] The diff was reviewed; no unrelated changes.
- [ ] Required checks ran on this PC and passed (record the exact results).
- [ ] No secrets, `.env` files, real supplier data, bids, payment proofs or production exports are included.
- [ ] No `OPEN`, `PROPOSED`, `INITIAL PROFILE` or `VALIDATION REQUIRED` rule was hard-coded.
- [ ] Codex independent review done, findings recorded, accepted findings fixed (Blueprint §9).
- [ ] Affected documents updated.
- [ ] Product Owner approved the merge.

Never use `git push --no-verify`, force push, or `reset --hard` on `main` without
explicit Product Owner approval of that exact action.
