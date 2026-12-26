import { body, changeKitchen, endSession, inKitchen, json } from '@/server/http';
import { deleteKitchen, snapshot, updateKitchen } from '@/server/kitchens';
import { kitchenChange } from '@/server/schemas';

export const GET = inKitchen(async ({ db, kitchenId, today }) => json(await snapshot(db, kitchenId, today)));

export const PATCH = changeKitchen(async ({ db, kitchenId, today, request }) =>
  updateKitchen(db, kitchenId, today, await body(request, kitchenChange)));

export const DELETE = inKitchen(async ({ db, kitchenId, request }) => {
  await deleteKitchen(db, kitchenId);
  return new Response(null, { status: 204, headers: { 'Set-Cookie': endSession(request) } });
}, ['session']);
