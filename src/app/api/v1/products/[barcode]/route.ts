import { caller, json, withDb } from '@/server/http';
import { limit } from '@/server/limits';
import { lookUp } from '@/server/products';

export const GET = withDb(async ({ db, params, request }) => {
  await limit(db, `product:${caller(request)}`, 60, 15);
  return json(await lookUp(db, params.barcode!));
});
