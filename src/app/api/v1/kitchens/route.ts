import { body, caller, json, startSession, withDb } from '@/server/http';
import { issueKey } from '@/server/keys';
import { addFood, createKitchen, snapshot } from '@/server/kitchens';
import { limit } from '@/server/limits';
import { newKitchen } from '@/server/schemas';

export const POST = withDb(async ({ db, request, today }) => {
  const input = await body(request, newKitchen);
  await limit(db, `create:${caller(request)}`, Number(process.env.KITCHENS_PER_VISITOR ?? 20), 24 * 60, 'That is a lot of new kitchens from one place. Try again tomorrow.');
  // Everyone together. If this runs out, new kitchens wait until tomorrow and existing ones carry on.
  await limit(db, 'create:everyone', 300, 24 * 60, 'Rusk has opened all the new kitchens it can today. Try again tomorrow.');
  const id = await createKitchen(db, input.name, input.preferences);
  if (input.foods.length) await addFood(db, id, today, input.foods);
  const session = await issueKey(db, id, 'session');
  return json(await snapshot(db, id, today), { status: 201, headers: { 'Set-Cookie': startSession(request, session) } });
});
