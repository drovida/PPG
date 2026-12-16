# PPG `OI-017`, ADR D7: how "FCP created" is recorded in the audit trail

| | |
|---|---|
| Date | 16 Dec 2026 |
| Written by | Claude, at the Product Owner's request ("Write it up") |
| Status | **Decided by the Product Owner, 16 Dec 2026: "Option T, trigger"** (`DECISION_LOG.md` §2.25, D-100). Condition 2 corrected the same day (C5, after Codex finding D7-01). The trigger's design (§4) stays PROPOSED, VALIDATION REQUIRED. This note itself decides nothing. Codex checked it with the ADR (`CODEX_REVIEW_OI-017_ADR_rev14_2026-12-16.md` §5) |
| Decision it completes | D-081 (`DECISION_LOG.md` §2.19): "`unit.created` is not written by a trigger for now. A trigger is first compared with writing the record inside the function." This is that comparison |
| Sources | ADR revision 14 (`OI-017_ADR_DRAFTS/PPG_OI-017_ADR_rev14_DRAFT.md`: §3.4, §3.5, §4.1, §7.1, §7.2, §8.2, §12a, §14.2); the decision package (`OI-017_ADR_DRAFTS/PPG_OI-017_PO_DECISION_PACKAGE_D1-D18_v1.0.md` §9); Feature 01 (`app/src/store.ts` `createUnit`, `app/src/app.ts` `createUnit`). Desk work only: nothing was run |

## 1. The problem in one paragraph

Today, in Feature 01, creating an FCP and writing its `unit.created` audit event happen together in one transaction: if either fails, neither is saved (`store.ts`). In the PostgreSQL design the application role `ppg_app` adds an FCP with a direct `INSERT` (§4.1), but it isn't allowed to write audit events (§3.5: only `ppg_security` and `ppg_provisioner` may call `write_event`). D-081 set the trigger aside for now. **So, as the ADR stands, creating an FCP would no longer be audited** (§12a; confirmed by Codex on 16 Dec 2026). This must be settled before Feature 01 moves to PostgreSQL.

## 2. The two ways

**Option T, a trigger.** The database writes the event automatically whenever a row is added to `units`. The ADR already sketches it: `ppg_audit.on_unit_insert()`, owned by `ppg_audit_writer` (§3.5, §7.2), marked "not selected" under D-081.
- It runs after each new FCP row, in the same transaction.
- It takes the actor from the session (`session_user_id()`) and the Organization from the new row, which the tenant rule already forced to be the caller's own Organization.
- It records the name and code, as Feature 01 does.
- It has no error handler: if the event can't be written, the new FCP is undone too.
- `ppg_app` keeps its direct `INSERT`, exactly as approved under A-2.

**Option F, a function.** A new definer function, `create_unit(name, code)`, does both things: it adds the FCP and writes the event. It works like `correct_unit_name`, which A-2 already approved for name corrections.
- `ppg_app` loses its direct `INSERT` on `units`; the function becomes the only way in.
- The function checks that the caller is `org_admin` of the current Organization, adds the row, and writes the event in the same transaction.

**Set aside, for completeness.** Letting the application call `write_event` itself, or a small "record that an FCP was created" function it calls after the insert. Either way the application could leave the event out, or, with `write_event`, write false events. That fails the first test below, so neither is proposed.

## 3. The comparison

The six questions are the ones the decision package set for D7 (§9).

| Question | T: trigger | F: function |
|---|---|---|
| Is every new FCP reliably recorded? | **Yes.** It fires on every insert into `units` by any ordinary role; the application can't skip it | **Yes**, once `ppg_app` has no direct `INSERT`: the function is the only way in |
| Can it record an event twice? | No: one event per new row. A multi-row insert gives one event per FCP | No: one event per call |
| Does a rollback also remove the event? | Yes: same transaction | Yes: same transaction |
| Are the actor and Organization trustworthy? | Yes: actor from the session token, Organization from the row that the tenant rule checked | Yes: both come from the session context, as in `correct_unit_name` |
| Does it bypass the tenant protections? | No. The insert still goes through `ppg_app`'s tenant rules (§4.1). The trigger only writes the event | No, but the function runs as its owner, not as `ppg_app`. So it must check the Organization itself, as §7.1 requires of every definer function. That is one more place where the check could be wrong |
| Would recording it in application code be more appropriate? | Not needed: the database records it, and the application can't forget it | This *is* the "inside the function" approach, but in the database, not in the application |

**What else differs:**

| | T: trigger | F: function |
|---|---|---|
| Change to the FCP design you approved (A-2) | **None.** `ppg_app` keeps its approved `INSERT` on `units` | **Yes.** It removes `ppg_app`'s `INSERT` grant and the `units_insert` policy (§3.4, §4.1), and adds a new function and its grants. That needs your approval as a change to A-2 |
| Effect on the tests already written | Small. T16 gets the case "event can't be written, so the FCP is undone". T2 checks that the trigger exists and is enabled. T22, the drift check, also fails if it's disabled | Larger. T11(g) inserts an FCP directly as `ppg_app`, and T6 and T8 test direct inserts into the tenant table, which in Feature 01 is `units`. They would be rewritten to go through the function or a test-only table |
| Who could get round it | Only the table owner or a superuser, by disabling the trigger. That is the same privileged exception as for the truncate guards (D17), and the drift check would detect it | The table owner or a superuser could insert directly and write no event. The same privileged exception |
| Inserts by privileged roles (migrations, reseed) | **Refused (correction C5, 16 Dec 2026).** With no logged-in user the trigger blocks the insert, so no FCP exists without a known creator. A one-time data load, such as a restore or moving Feature 01's existing FCPs, is expected to load its rows before the trigger is created (not yet verified: T24 and the move plan must confirm it). *(Before C5 this row said such inserts were recorded with an empty actor; Codex finding D7-01 showed that wasn't defined well enough to build or test)* | Not recorded, because they don't go through the function |
| How easy to read and review | The event is written "out of sight". Someone reading the application code won't see it, so the ADR must say clearly that it exists | Everything is in one visible place, like the other FCP functions |
| What still needs checking on a real database | Whether firing the trigger needs `EXECUTE` for `ppg_app` (§7.2 says "to be confirmed"; VALIDATION REQUIRED, tested in Tier L) | Nothing new beyond the usual definer-function checks |
| Size of the change | Small: one trigger, already sketched in the ADR | Medium: one function, changed grants and policies, several tests rewritten |

## 4. Recommendation: option T, the trigger

- The application can't skip it.
- It needs no change to the FCP design you approved.
- It leaves the tenant tests as they are.
- The ADR already has most of it.

Its one real drawback is that the event is written out of sight. That is handled by saying so in the ADR, and by tests T2, T16 and T22.

**Conditions (all PROPOSED, VALIDATION REQUIRED until tested):**
1. `AFTER INSERT … FOR EACH ROW` on `ppg.units`. Definer function owned by `ppg_audit_writer`, following §7.1's rules: pinned `search_path`, everything named in full, no dynamic SQL, no error handler around the audit write.
2. The actor comes from `session_user_id()` and the Organization from the new row; the details are the FCP's name and code, as in Feature 01. If there is no logged-in user (a privileged insert), the trigger refuses the insert with a generic error, so no FCP and no event are saved. It never invents an actor. A one-time data load, such as a restore or moving Feature 01's existing FCPs, loads its rows before the trigger is created (to be confirmed by T24 and the move plan). *(Correction C5, approved 16 Dec 2026, after Codex finding D7-01.)*
3. A failed audit write undoes the new FCP. That is T16's baseline for every action except logout, which D-054 handles differently.
4. Tests:
   - T2: the trigger exists, is enabled and has the right owner.
   - T16: the failure case, and the refused insert with no logged-in user (C5).
   - T22: a disabled trigger fails the drift check.
   - A Tier L check that firing needs no extra grant for `ppg_app`, or, if it does, the narrowest grant.
5. The application no longer writes `unit.created` itself after the move. Feature 01's test for the event moves with it (§12 step 6).

**Choose option F instead if you prefer every FCP change to go through one visible function, like `correct_unit_name`, and accept the change to A-2 and the larger test rewrite.**

## 5. What a decision would change

- **Decision Log:** a new entry. It needs a Decision ID, which you approve; the next free one is D-100. M-4, recording your closure rule, is also waiting for an ID. *(Done 16 Dec 2026: D-100 for D7, D-101 for the closure rule.)*
- **ADR revision 14:** these places, as corrections you approve:
  - §3.5, §7.2 and §8.2: "not selected" becomes "selected", or the new function is added;
  - §12a: the audit table row for `unit.created`;
  - §14.2: T2, T16 and T22, and under option F also T6, T8 and T11;
  - §19: D7 and the revision 14 table.
- **Not changed by either option:** Feature 01's code now, the approved FCP design under option T, every other decision.
