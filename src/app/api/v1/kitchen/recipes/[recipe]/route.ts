import { body, changeKitchen } from '@/server/http';
import { keepRecipe, dropRecipe } from '@/server/kitchens';
import { ownRecipe, recipeKey } from '@/server/schemas';

export const PUT = changeKitchen(async ({ db, kitchenId, today, params, request }) =>
  keepRecipe(db, kitchenId, today, { ...await body(request, ownRecipe), id: recipeKey.parse(params.recipe) }));
export const DELETE = changeKitchen(async ({ db, kitchenId, today, params }) => dropRecipe(db, kitchenId, today, recipeKey.parse(params.recipe)));
