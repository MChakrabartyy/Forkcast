import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Queryable } from './db.ts';
import { ApiError } from './errors.ts';

export type KeyKind = 'session' | 'invite' | 'recovery' | 'api' | 'feed';

// Crockford's alphabet has no I, L, O or U, so a code survives being read out loud.
const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function code(length: number): string {
  return Array.from(randomBytes(length), byte => alphabet[byte % 32]).join('');
}

const shapes: Record<KeyKind, { make: () => string; days: number | null }> = {
  session: { make: () => `rs_${randomBytes(32).toString('base64url')}`, days: 400 },
  api: { make: () => `rk_${randomBytes(32).toString('base64url')}`, days: null },
  feed: { make: () => `rf_${randomBytes(24).toString('base64url')}`, days: null },
  invite: { make: () => code(8).replace(/(.{4})/, '$1-'), days: 1 },
  recovery: { make: () => code(20).match(/.{5}/g)!.join('-'), days: null },
};

export function normalise(key: string): string {
  const text = key.trim();
  if (/^r[skf]_/.test(text)) return text;
  return text.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
}

/** Tells a made-up key from a possible one without asking the database. */
export function possible(key: string, kinds: KeyKind[]): boolean {
  const text = normalise(key);
  const patterns: Record<KeyKind, RegExp> = {
    session: /^rs_[\w-]{43}$/, api: /^rk_[\w-]{43}$/, feed: /^rf_[\w-]{32}$/, invite: /^[0-9A-Z]{8}$/, recovery: /^[0-9A-Z]{20}$/,
  };
  return kinds.some(kind => patterns[kind].test(text));
}

export const hashKey = (key: string) => createHash('sha256').update(normalise(key)).digest('hex');

export async function issueKey(db: Queryable, kitchenId: string, kind: KeyKind, label = ''): Promise<string> {
  await db.query('delete from access_keys where kitchen_id = $1 and expires_at < now()', [kitchenId]);
  if (kind === 'api') {
    const [row] = await db.query<{ count: number }>(`select count(*)::int as count from access_keys where kitchen_id = $1 and kind = 'api'`, [kitchenId]);
    if (row!.count >= 10) throw new ApiError(409, 'full', 'This kitchen has 10 API keys. Remove one first.');
  }
  // The 30 phones that joined last stay signed in.
  if (kind === 'session') await db.query(`delete from access_keys where id in (select id from access_keys where kitchen_id = $1 and kind = 'session' order by created_at desc offset 29)`, [kitchenId]);
  const key = shapes[kind].make();
  const days = shapes[kind].days;
  await db.query(
    `insert into access_keys (id, kitchen_id, kind, hash, label, expires_at)
     values ($1, $2, $3, $4, $5, now() + make_interval(days => $6::int))`,
    [randomUUID(), kitchenId, kind, hashKey(key), label, days],
  );
  return key;
}

export async function findKitchen(db: Queryable, key: string, kinds: KeyKind[]): Promise<string | null> {
  if (!possible(key, kinds)) return null;
  const [row] = await db.query<{ kitchen_id: string }>(
    'select kitchen_id from access_keys where hash = $1 and kind = any($2) and (expires_at is null or expires_at > now())',
    [hashKey(key), kinds],
  );
  return row?.kitchen_id ?? null;
}

/** Invites work once. The recovery key keeps working, because losing it twice would lose the kitchen. */
export async function redeem(db: Queryable, key: string): Promise<string> {
  const [invite] = await db.query<{ kitchen_id: string }>(
    `delete from access_keys where hash = $1 and kind = 'invite' and expires_at > now() returning kitchen_id`, [hashKey(key)]);
  const kitchenId = invite?.kitchen_id ?? await findKitchen(db, key, ['recovery']);
  if (!kitchenId) throw new ApiError(404, 'unknown_code', 'That code doesn’t open a kitchen. Invite codes work once and last a day.');
  return kitchenId;
}
