import { body, inKitchen, json } from '@/server/http';
import { importRecipe } from '@/server/import';
import { limit } from '@/server/limits';
import { recipeLink } from '@/server/schemas';

/** Reads a recipe page for the cook to check. Nothing is stored until they save it. */
export const POST = inKitchen(async ({ db, kitchenId, request }) => {
  const { url } = await body(request, recipeLink);
  await limit(db, `read:${kitchenId}`, 20, 60, 'That’s a lot of links. Try again in an hour, or copy the recipe in.');
  await limit(db, 'read:everyone', 1000, 1440, 'Rusk has read all the links it can today. Copy the recipe in instead.');
  return json({ recipe: await importRecipe(url) });
});
