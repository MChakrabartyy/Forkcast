import { body, caller, json, startSession, withDb } from '@/server/http';
import { issueKey, redeem } from '@/server/keys';
import { snapshot } from '@/server/kitchens';
import { limit } from '@/server/limits';
import { join } from '@/server/schemas';

export const POST = withDb(async ({ db, request, today }) => {
  await limit(db, `join:${caller(request)}`, 10, 15);
  const { code } = await body(request, join);
  const id = await redeem(db, code);
  const session = await issueKey(db, id, 'session');
  return json(await snapshot(db, id, today), { headers: { 'Set-Cookie': startSession(request, session) } });
});
