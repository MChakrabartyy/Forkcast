import type { Queryable } from './db.ts';
import { ApiError } from './errors.ts';

/** A fixed-window counter in Postgres, so the limit holds across every server instance. */
export async function limit(db: Queryable, bucket: string, max: number, minutes: number, message = 'Too many tries. Wait a few minutes and try again.'): Promise<void> {
  const [row] = await db.query<{ hits: number }>(
    `insert into rate_limits (bucket, window_start) values ($1, date_bin(make_interval(mins => $2::int), now(), timestamptz '2000-01-01'))
     on conflict (bucket, window_start) do update set hits = rate_limits.hits + 1 returning hits`, [bucket, minutes]);
  if (row!.hits === 1) await db.query(`delete from rate_limits where window_start < now() - interval '1 day'`);
  if (row!.hits > max) throw new ApiError(429, 'too_many_requests', message);
}
