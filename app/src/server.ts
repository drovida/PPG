import { requiredStopPlace } from './config.ts';
import { start } from './start.ts';

await start(async (settings) => {
  const place = requiredStopPlace();
  // Loaded only on PostgreSQL, so the SQLite version never needs its driver.
  const [{ openStop }, { openLook }] = [await import('./stop.ts'), await import('./postgres.ts')];
  return openStop(place, (lost) => openLook(settings, lost));
});
