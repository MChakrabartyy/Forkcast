import { inKitchen } from '@/server/http';
import { z } from 'zod';

export const DELETE = inKitchen(async ({ db, kitchenId, params }) => {
  await db.query(`delete from access_keys where id = $1 and kitchen_id = $2 and kind <> 'session'`, [z.uuid().parse(params.id), kitchenId]);
  return new Response(null, { status: 204 });
}, ['session']);
