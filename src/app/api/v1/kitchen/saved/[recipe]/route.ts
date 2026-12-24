import { changeKitchen } from '@/server/http';
import { saveRecipe } from '@/server/kitchens';

export const PUT = changeKitchen(async ({ db, kitchenId, params }) => saveRecipe(db, kitchenId, params.recipe!, true));
export const DELETE = changeKitchen(async ({ db, kitchenId, params }) => saveRecipe(db, kitchenId, params.recipe!, false));
