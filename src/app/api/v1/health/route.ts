import { json, withDb } from '@/server/http';

export const GET = withDb(async ({ db }) => {
  await db.query('select 1');
  return json({ ok: true });
});
