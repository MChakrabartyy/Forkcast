import { body, changeKitchen } from '@/server/http';
import { removeFood, updateFood } from '@/server/kitchens';
import { foodChange, outcome } from '@/server/schemas';
import { z } from 'zod';

const id = z.uuid();

export const PATCH = changeKitchen(async ({ db, kitchenId, today, request, params }) =>
  updateFood(db, kitchenId, today, id.parse(params.id), await body(request, foodChange)));

export const DELETE = changeKitchen(async ({ db, kitchenId, today, params, url }) =>
  removeFood(db, kitchenId, today, id.parse(params.id), outcome.parse(url.searchParams.get('outcome'))));
