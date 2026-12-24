import { body, inKitchen, json } from '@/server/http';
import { issueKey } from '@/server/keys';
import { limit } from '@/server/limits';
import { newKey } from '@/server/schemas';

/** Only a signed-in phone can make or list keys. An API key can't make more of itself. */
export const GET = inKitchen(async ({ db, kitchenId }) => json({
  keys: await db.query(`select id, kind, label, created_at as "createdAt" from access_keys
    where kitchen_id = $1 and kind in ('api', 'feed', 'recovery') order by created_at`, [kitchenId]),
}), ['session']);

export const POST = inKitchen(async ({ db, kitchenId, request }) => {
  await limit(db, `keys:${kitchenId}`, 20, 60);
  const { kind, label } = await body(request, newKey);
  const key = await db.transaction(async tx => {
    // A kitchen has one recovery key and one calendar link, so a new one retires the old.
    if (kind === 'recovery' || kind === 'feed') await tx.query('delete from access_keys where kitchen_id = $1 and kind = $2', [kitchenId, kind]);
    return issueKey(tx, kitchenId, kind, label);
  });
  return json({ kind, key }, { status: 201 });
}, ['session']);
