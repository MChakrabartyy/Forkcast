import { body, changeKitchen } from '@/server/http';
import { planMeal, unplanMeal } from '@/server/kitchens';
import { day, planned } from '@/server/schemas';

export const PUT = changeKitchen(async ({ db, kitchenId, today, request, params }) => {
  const { recipeId, serves } = await body(request, planned);
  await planMeal(db, kitchenId, today, day.parse(params.day), recipeId, serves);
});

export const DELETE = changeKitchen(async ({ db, kitchenId, today, params }) => unplanMeal(db, kitchenId, today, day.parse(params.day)));
