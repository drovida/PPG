import type { Check } from '../src/stop.ts';

/**
 * A check that is always clear, for the tests of PPG's pages and rules: those run without the watcher (D-056). It can only be handed
 * over by a program. PPG's own server has no setting for it. The stop itself is tested in stop.test.ts and scripts/pg-stop-test.ts.
 */
export const allClear: Check = { ask: async () => {}, stopped: () => false, onStop: () => {}, ticket: '', saving: () => () => {}, stop: () => {}, close: async () => {} };
