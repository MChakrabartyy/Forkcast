import { endSession, inKitchen, readCookie } from '@/server/http';
import { hashKey } from '@/server/keys';

export const POST = inKitchen(async ({ db, kitchenId, request }) => {
  await db.query('delete from access_keys where kitchen_id = $1 and hash = $2', [kitchenId, hashKey(readCookie(request)!)]);
  return new Response(null, { status: 204, headers: { 'Set-Cookie': endSession(request) } });
}, ['session']);
