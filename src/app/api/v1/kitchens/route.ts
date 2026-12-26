import { body, caller, json, startSession, withDb } from '@/server/http';
import { issueKey } from '@/server/keys';
import { addFood, createKitchen, snapshot } from '@/server/kitchens';
import { limit } from '@/server/limits';
import { newKitchen } from '@/server/schemas';

export const POST = withDb(async ({ db, request, today }) => {
  await limit(db, `create:${caller(request)}`, 60, 60);
  const input = await body(request, newKitchen);
  const id = await createKitchen(db, input.name, input.preferences);
  if (input.foods.length) await addFood(db, id, today, input.foods);
  const session = await issueKey(db, id, 'session');
  return json(await snapshot(db, id, today), { status: 201, headers: { 'Set-Cookie': startSession(request, session) } });
});
