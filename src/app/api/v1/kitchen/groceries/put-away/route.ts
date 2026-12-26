import { changeKitchen } from '@/server/http';
import { putAway } from '@/server/kitchens';

export const POST = changeKitchen(async ({ db, kitchenId, today }) => putAway(db, kitchenId, today));
