import { body, changeKitchen } from '@/server/http';
import { fillWeek } from '@/server/kitchens';
import { fill } from '@/server/schemas';

export const POST = changeKitchen(async ({ db, kitchenId, today, request }) =>
  fillWeek(db, kitchenId, today, (await body(request, fill)).days));
