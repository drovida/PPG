import { randomBytes, randomUUID } from 'node:crypto';
import { DUMMY_PASSWORD_HASH, verifyPasswordAsync } from './auth.ts';
import { causeGroup, HttpError, postgresCode, SaveUnclear, ServiceStopped, unauthenticated } from './errors.ts';
import { recordLogout, unidentifiedLogouts } from './failure-record.ts';
import type { Postgres, Query } from './postgres.ts';
import type { User } from './store.ts';

// Signing in and out on PostgreSQL, with the functions of migration 0006 (D-053, D-054; PO-R4-01 to -03, -08).

/** The signed-in person, as the database knows them, or null. */
export async function profile(query: Query): Promise<User | null> {
  const [row] = await query('SELECT id, email, display_name, is_platform_admin FROM ppg_api.current_user_profile()');
  return row ? toUser(row) : null;
}
const toUser = (r: { id: string; email: string; display_name: string; is_platform_admin: boolean }): User =>
  ({ id: r.id, email: r.email, displayName: r.display_name, isPlatformAdmin: r.is_platform_admin });

/** How one step of a logout ended. none: no session is left. unclear: PPG asked to save, and got no answer. */
type Step<T> = { state: 'saved'; value: T } | { state: 'none' } | { state: 'failed' | 'unclear'; error: unknown };
async function attempt<T>(work: Promise<T>): Promise<Step<T>> {
  try {
    return { state: 'saved', value: await work };
  } catch (error) {
    if (error instanceof HttpError || (error as { code?: string }).code === 'PPG01') return { state: 'none' };
    return { state: error instanceof SaveUnclear ? 'unclear' : 'failed', error };
  }
}

const halted = (step: Step<unknown>) => 'error' in step && step.error instanceof ServiceStopped;
/** While PPG is stopped, no sign-out reaches the database, and the user is told so (PO-R4-04). */
export const notSignedOut = () => new ServiceStopped('You were not signed out on the server, because PPG has stopped. Your session stays open there until it expires.');

/** `app` connects as ppg_app, `login` as ppg_login: only the second may look up a password hash and open a session. */
export function postgresAccounts(app: Postgres, login: Postgres, failureRecord: string) {
  const unidentified = unidentifiedLogouts(failureRecord);
  let cleaning = Promise.resolve();

  return {
    /** null: a wrong password or an unknown email. Both do the same work and leave one audit event. */
    async signIn(email: string, password: string, ttlMs: number): Promise<{ token: string; user: User } | null> {
      const [found] = await login.transaction({ token: '' }, (query) => query('SELECT user_id, password_hash FROM ppg_api.login_lookup($1)', [email]));
      // Outside any transaction: hashing takes far longer than the database calls (D-103).
      const passwordOk = await verifyPasswordAsync(password, found?.password_hash ?? DUMMY_PASSWORD_HASH);
      if (!found || !passwordOk) {
        await login.transaction({ token: '' }, (query) => query('SELECT ppg_api.login_fail($1)', [found?.user_id ?? null]));
        return null;
      }
      const token = randomBytes(32).toString('base64url');
      const [user] = await login.transaction({ token }, (query) =>
        query('SELECT id, email, display_name, is_platform_admin FROM ppg_api.login_succeed($1, $2)', [found.user_id, ttlMs]));
      return { token, user: toUser(user) };
    },

    /**
     * Removes sessions that have already expired. Runs after the answer to a sign-in, and its result changes nothing for the user.
     * One after another, so that many of them at once never take the connections that signing in needs.
     */
    cleanUp(): Promise<void> {
      cleaning = cleaning.then(() => login.transaction({ token: '' }, (query) => query('SELECT ppg_api.purge_expired_sessions() AS removed'))).then(
        ([{ removed }]) => { if (removed) console.log(`Expired sessions removed: ${removed}`); },
        (err) => console.error(`Expired sessions were not removed: ${postgresCode(err) ?? causeGroup(err)}`),
      );
      return cleaning;
    },

    async whoIs(token: string): Promise<User> {
      const user = await app.transaction({ token }, profile);
      if (!user) throw unauthenticated();
      return user;
    },

    /**
     * Returns only when the session has ended and the audit event is saved. Otherwise the session is ended all the same if
     * the database allows it (D-054): together with a failure row, and if that fails too, by itself, because no record may
     * keep a session open. The file gets a line, and the user is told no more than the database has confirmed.
     */
    async signOut(token: string): Promise<void> {
      const asked: { user?: User } = {}; // empty until the database has said who is asking
      const normal = () => attempt(app.transaction({ token }, async (query) => {
        asked.user = (await profile(query)) ?? undefined;
        if (!asked.user) throw unauthenticated();
        await query('SELECT ppg_api.logout()');
      }));
      let first = await normal();
      // The question changes nothing, so it is safe to ask it once more on a new connection.
      if (first.state === 'failed' && !asked.user && causeGroup(first.error) === 'connection_lost') first = await normal();
      if (first.state === 'saved') return;
      if (first.state === 'none') throw unauthenticated();
      if (!asked.user) {
        unidentified.add(causeGroup(first.error));
        throw halted(first) ? notSignedOut() : first.error;
      }

      const incident = randomUUID();
      const userId = asked.user.id;
      let session: 'ended' | 'not_ended' | 'unknown';
      let auditEvent = first.state === 'unclear' ? 'unknown' : 'missing';
      let failureRow = 'none';
      let failureRowCause: string | null = null;
      let why = ''; // why the last step failed: for the server's log only
      let stopped = false; // PPG stopped before the last step
      const second = await attempt(app.transaction({ token }, (query) => query('SELECT ppg_api.revoke_session() AS id')));
      if (second.state === 'saved') {
        // It still found the session, so the first step was not saved.
        [session, auditEvent, failureRow] = ['ended', 'missing', second.value[0].id];
      } else if (second.state === 'none') {
        [session, failureRowCause] = ['ended', 'already_ended'];
      } else {
        failureRowCause = causeGroup(second.error);
        if (second.state === 'unclear') [auditEvent, failureRow] = ['missing', 'unknown']; // it found the session before it asked to save
        // The next step leaves nothing in the database, so the file says first that PPG is about to try. A stopped PPG doesn't try.
        if (!halted(second)) recordLogout(failureRecord, { event: 'logout_end_attempt', incident, userId, session: 'unknown' });
        const third: Step<void> = halted(second) ? { state: 'failed', error: second.error } : await attempt(login.transaction({ token }, async (query) => {
          if (!(await query('SELECT ppg_api.end_session() AS found'))[0].found) throw unauthenticated();
        }));
        if (third.state === 'saved' || third.state === 'unclear') [auditEvent, failureRow] = ['missing', 'none']; // it still found the session
        if (third.state === 'saved' || third.state === 'none') session = 'ended';
        else {
          session = [first, second, third].some((step) => step.state === 'unclear') ? 'unknown' : 'not_ended';
          why = ` (${postgresCode(third.error) ?? causeGroup(third.error)})`;
          stopped = halted(third);
        }
      }

      const ended = session === 'ended';
      const recorded = recordLogout(failureRecord, {
        event: ended ? 'logout_audit_failed' : 'logout_unconfirmed', incident, userId, session, auditEvent, failureRow, cause: causeGroup(first.error), failureRowCause,
      });
      const what = !ended ? `a logout failed and the session may still be open${why}`
        : auditEvent === 'missing' ? 'a logout is missing from the audit trail' : 'it is not known whether a logout is in the audit trail';
      console.error(`SECURITY: ${what}. Separate record saved: ${recorded ? 'yes' : 'NO'}.`);
      if (!ended) {
        const told = `Your session may still be open on the server until it expires. The failed sign-out was ${recorded ? 'recorded' : 'NOT recorded, so please tell your administrator'}.`;
        throw stopped ? new ServiceStopped(`PPG has stopped. ${told}`) : new HttpError(500, 'internal_error', told);
      }
      throw new HttpError(500, 'logout_audit_failed', auditEvent === 'missing'
        ? 'You are signed out, but the security record of this sign-out could not be saved. Please tell your administrator.'
        : 'You are signed out, but PPG could not confirm that the security record of this sign-out was saved. Please tell your administrator.');
    },

    /** A sign-out that came while PPG was stopped: it is counted, and nobody is named (PO-R4-03, PO-R4-04). */
    refuseSignOut(): ServiceStopped {
      unidentified.add('service_stopped');
      return notSignedOut();
    },

    /** An orderly end: the counted logouts are written first. */
    async close(): Promise<void> {
      unidentified.flush();
      await cleaning;
    },
  };
}
