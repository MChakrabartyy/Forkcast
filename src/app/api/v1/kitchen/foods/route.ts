import { body, changeKitchen } from '@/server/http';
import { addFood } from '@/server/kitchens';
import { foods } from '@/server/schemas';

export const POST = changeKitchen(async ({ db, kitchenId, today, request }) =>
  addFood(db, kitchenId, today, (await body(request, foods)).foods));
