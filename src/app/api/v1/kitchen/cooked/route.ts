import { body, changeKitchen } from '@/server/http';
import { markCooked } from '@/server/kitchens';
import { cooked } from '@/server/schemas';

export const POST = changeKitchen(async ({ db, kitchenId, today, request }) =>
  markCooked(db, kitchenId, today, await body(request, cooked)));
