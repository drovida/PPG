// PPG's server program, with the check that is always clear (all-clear.ts). For tests only: everything else is as in src/server.ts.
import { start } from '../src/start.ts';
import { allClear } from './all-clear.ts';

await start(async () => allClear);
