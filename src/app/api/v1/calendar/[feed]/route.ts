import { calendar } from '@/server/calendar';
import { notFound } from '@/server/errors';
import { withDb } from '@/server/http';
import { findKitchen } from '@/server/keys';
import { snapshot } from '@/server/kitchens';

/** Calendar apps can't sign in, so the link itself is the key. It can read dinners and use-by days and nothing else. */
export const GET = withDb(async ({ db, params, today, url }) => {
  const kitchenId = await findKitchen(db, params.feed!.replace(/\.ics$/, ''), ['feed']);
  if (!kitchenId) throw notFound('calendar');
  return new Response(calendar(await snapshot(db, kitchenId, today), url.origin), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'private, max-age=900' },
  });
});
