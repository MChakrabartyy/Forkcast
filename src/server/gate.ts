import { worker } from './db.ts';
import { ApiError } from './errors.ts';

const perMinute = Number(process.env.VISITS_PER_MINUTE ?? 120);
let minute = 0;
let visits = new Map<string, number>();

/**
 * Turns away a flood before it reaches the database, because every query keeps the database awake and uses its free hours.
 * It counts in memory, so it is approximate when a host runs several copies. The counters in Postgres are the exact ones.
 */
export function gate(visitor: string): void {
  // On Cloudflare, cloudflare/worker.ts has already counted this request.
  if (worker()) return;
  const now = Math.floor(Date.now() / 60_000);
  if (now !== minute) [minute, visits] = [now, new Map()];
  const count = (visits.get(visitor) ?? 0) + 1;
  visits.set(visitor, count);
  if (count > perMinute) throw new ApiError(429, 'too_many_requests', 'Too many requests. Wait a minute and try again.');
}
