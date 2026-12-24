import { body, changeKitchen } from '@/server/http';
import { addGrocery } from '@/server/kitchens';
import { grocery } from '@/server/schemas';

export const POST = changeKitchen(async ({ db, kitchenId, request }) => addGrocery(db, kitchenId, await body(request, grocery)));
