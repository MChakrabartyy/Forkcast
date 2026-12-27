import { calendar } from '@/server/calendar';
import { notFound } from '@/server/errors';
import { connect, open, openKitchen } from '@/server/http';
import { possible } from '@/server/keys';
import { snapshot } from '@/server/kitchens';

/** Calendar apps can't sign in, so the link itself is the key. It can read dinners and use-by days and nothing else. */
export const GET = open(({ params, today, url }) => {
  const key = params.feed!.replace(/\.ics$/, '');
  if (!possible(key, ['feed'])) throw notFound('calendar');
  return connect(async db => {
    const kitchenId = await openKitchen(db, key, ['feed']);
    if (!kitchenId) throw notFound('calendar');
    return new Response(calendar(await snapshot(db, kitchenId, today), url.origin), {
      headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'private, max-age=900' },
    });
  });
});
