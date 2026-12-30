# PPG `OI-017`: brief for the outside security specialist (workstream 7, part 1)

| | |
|---|---|
| Date | 16 Dec 2026 |
| Written by | Claude, for workstream 7 of the master execution plan of 15 Dec 2026 (archived; the live status is in `EXECUTION_READINESS_GATES.md` §4) |
| Status | **PROPOSED. Not approved.** Engaging anyone and accepting the cost is A-5. **Nobody has been contacted**, nothing has been shared and nothing has been spent |
| Decisions it follows | D-095 (an independent PostgreSQL and application-security specialist who did not design the controls; engaging one is a paid service needing separate approval); D-097 (one review, **after** implementation; the final password method waits for it); D-096 (Argon2id is the candidate for the reviewer to assess); D-078 (the reviewer checks the failure record's database version); D-082 (migrator option M2, subject to the outside review); D-093 (the schema owner's reach, asked before the pilot) |
| Who it is | OPEN (D-095) |

## 1. Purpose

One independent review, by a person (not an AI tool), of PPG's database isolation and login security **as built and tested** in phase 3. Codex's reviews of the ADR are not this review. The specialist's findings must be fixed and checked again before the pilot, and the password method they select is then built and its tests rerun (D-097).

## 2. When

After phase 3 (gate G): PostgreSQL installed, Feature 01 moved to it, and tests T1–T36 run. **Before the pilot.** Choosing the specialist can start earlier, so that the review isn't delayed once phase 3 ends.

## 3. Scope

**In scope:**

| # | Area | Where it is described |
|---|---|---|
| 1 | Organization isolation in the database: roles, grants, row-level security (including `FORCE`), restrictive guards, session context | ADR §3, §4, §5 |
| 2 | The FCP boundary inside an Organization, as approved (A-2): FCP-owned data, assignment approval, removal, and the administrator block | ADR §4.6, tests T29–T36 |
| 3 | Trusted functions: `SECURITY DEFINER`, pinned `search_path`, their grants, and the privileged identities' remaining authority | ADR §3.5, §3.6, §7 |
| 4 | The migrator under option M2 (D-082), the change windows and the drift check | ADR §8.4, §8.5 |
| 5 | The schema owner's reach, accepted for development as detection only (D-093): what to do before the pilot | ADR §8.5.5, §17 |
| 6 | Audit: the event log, and the failure record when an audit write fails (D-054, D-078) | ADR §7.5, §8 |
| 7 | Login and sessions in the application: the login redesign, session tokens, logout and expiry | ADR §5, §5.1, §6, §7.5 |
| 8 | **Selecting the password method (D-096):** algorithm, settings, byte limit with no silent truncation, upgrade rule; measured on the development PC and the pilot host | ADR §6.2, §6.3 |
| 9 | How the application uses the connector (`pg` 8.23.1 recommended; A-4 PENDING): one transaction per request, parameters only, reset and destruction of connections | ADR §10; `04_RESEARCH_AND_AUDITS/PPG_OI-017_POSTGRESQL_DRIVER_ASSESSMENT_2026-12-16.md` §6 |
| 10 | The test evidence: whether T1–T36 prove what they claim, including the bypass attempts | ADR §14 |

**Out of scope:** hosting, storage and authentication providers (`OI-124`); the sealed-bid module (`OI-018`); other features; physical security; social engineering; load or denial-of-service testing; any production system (none exists).

## 4. What the specialist must deliver

1. **A written report.** Every finding has a severity (Critical, High, Medium, Low), the exact place, how to reproduce it, its effect and a recommended fix.
2. **The password method (D-096),** with reasons: the algorithm and its settings, the byte limit, the upgrade rule, and the measurements it depends on.
3. **A written opinion on each named question:** the D-078 failure record; the migrator controls (D-082); the schema owner's reach before the pilot (D-093); whether the remaining risks in ADR §3.6 are acceptable for a pilot.
4. **A recheck** after PPG fixes the findings, with written confirmation of what is fixed and what isn't.
5. **A short statement of independence** and of what was and wasn't reviewed.

## 5. Who qualifies

**Required:**
- Shown experience securing PostgreSQL: roles and privileges, row-level security (how permissive and restrictive policies combine, `FORCE`), definer functions and `search_path` attacks, event triggers, `pg_hba` and SCRAM.
- Shown experience in application security: authentication, sessions, password hashing settings (Argon2id), and reviewing code for multi-tenant data isolation.
- Can read TypeScript on Node.js.
- Produces written reports with reproducible findings, and offers a recheck.
- **Independent (D-095):** didn't design PPG's controls, has no tie to PPG's suppliers or to Claude's or Codex's providers that would affect the review, and declares any conflict.
- Accepts a confidentiality agreement and the data rules in §6.

**Helpful, not required:** public work on PostgreSQL security (talks, articles, reported vulnerabilities); a security certification; experience with procurement or financial systems.

## 6. The review package and its data rules

**Contents (prepared after phase 3):**
- the approved final ADR;
- the code of `app/` and the database migration scripts;
- the test results of T1–T36, from synthetic data only;
- the Codex review records and the relevant Decision Log entries.

**Never included:**
- the real development database or anything from it;
- real procurement records, or real personal or organizational data;
- the Compassion archive;
- secrets, passwords, tokens or `.env` files.

**How it's shared** (a channel you choose) and **sharing it at all** need your approval, as part of A-5. The specialist deletes the package when the work is done and confirms it in writing.

## 7. Cost estimate (indicative only)

**Effort, Claude's estimate:**

| Part | Reviewer-days |
|---|---|
| Database isolation, FCP boundary, functions, privileged roles (§3 rows 1–6) | 3–5 |
| Login, sessions, password method, connector use (rows 7–9) | 2–3 |
| Test evidence and report (row 10, deliverables 1–3, 5) | 1–2 |
| Recheck (deliverable 4) | 1–2 |
| **Total** | **7–12** |

**Market prices found on 16 Dec 2026** (US dollars, US and European market pages; mostly vendors' own guides, so rough):
- Freelance application-security consultants: about $120–$275 an hour (about $960–$2,200 a day), from a 2026 rates guide.
- Firms' security audits with a formal report: about $1,200–$3,000 or more a day.
- A focused test of one web application: about $5,000–$15,000. A complex one with several roles: $15,000–$35,000 or more.
- One freelance PostgreSQL row-level-security audit listing: from $1,500 for about a week. Firms such as PostgreSQL consultancies don't publish prices.

**Indicative range:** about **$7,000–$25,000** for 7–12 days, depending on who is chosen and the final scope. Only written quotes against this brief give a real figure. A narrower scope (for example, rows 1–3 and 7–8 only) costs less but leaves the rest unreviewed.

## 8. Recommended arrangement

1. **You choose two or three candidates** (an independent specialist or a small firm meeting §5). Claude can describe what to look for, but doesn't contact anyone.
2. **Each candidate quotes against this brief**, after a confidentiality agreement, before seeing any of the package.
3. **Fixed price for the scope, with one recheck included**, and the deliverables of §4.
4. **You approve the engagement and the cost (A-5)**, and how the package is shared.
5. **The review starts after phase 3.** Findings are fixed and checked again before the pilot.

## 9. Not covered by this brief

- Which candidates; contacting anyone; any payment (A-5).
- The pilot host (D11, OPEN), which the password measurements also need.
- This brief hasn't been reviewed by Codex.

## 10. Sources for §7 (read 16 Dec 2026)

- [Freelance cybersecurity consultant rates in 2026](https://www.biztoolkit.co/post/freelance-cybersecurity-consultant-rates-in-2026)
- [Flexiple: cost to hire a code review developer](https://flexiple.com/cost-to-hire/code-review-developer)
- [Invicti: penetration testing pricing guide](https://www.invicti.com/blog/web-security/penetration-testing-pricing-guide)
- [Astra: penetration testing cost 2026](https://www.getastra.com/blog/penetration-testing/cost/)
- [Bright Defense: penetration testing pricing in 2026](https://www.brightdefense.com/resources/penetration-testing-pricing)
- [Contra: Postgres and Supabase security audit listing](https://contra.com/s/LUqQqQWU-postgres-and-supabase-security-audit-rls-billing)

These came from web search results; the figures were taken from the search summaries, not checked page by page.
