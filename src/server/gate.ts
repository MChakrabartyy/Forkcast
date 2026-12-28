import { ApiError } from './errors.ts';

const perMinute = Number(process.env.VISITS_PER_MINUTE ?? 120);
let minute = 0;
let visits = new Map<string, number>();

/**
 * Turns away a flood before it reaches the database, because every query keeps the database awake and uses its free hours.
 * It counts in memory. That is exact on Cloudflare, where one Durable Object runs the whole site, and approximate on a host
 * that runs several copies. Cloudflare's own counter in cloudflare/worker.ts lets a few extra through, so it is only the first door.
 */
export function gate(visitor: string): void {
  const now = Math.floor(Date.now() / 60_000);
  if (now !== minute) [minute, visits] = [now, new Map()];
  const count = (visits.get(visitor) ?? 0) + 1;
  visits.set(visitor, count);
  if (count > perMinute) throw new ApiError(429, 'too_many_requests', 'Too many requests. Wait a minute and try again.');
}
