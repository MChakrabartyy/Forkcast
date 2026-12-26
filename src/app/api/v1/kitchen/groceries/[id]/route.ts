import { body, changeKitchen } from '@/server/http';
import { removeGrocery, tickGrocery } from '@/server/kitchens';
import { tick } from '@/server/schemas';
import { z } from 'zod';

const id = z.uuid();

export const PATCH = changeKitchen(async ({ db, kitchenId, request, params }) =>
  tickGrocery(db, kitchenId, id.parse(params.id), (await body(request, tick)).got));

export const DELETE = changeKitchen(async ({ db, kitchenId, params }) => removeGrocery(db, kitchenId, id.parse(params.id)));
