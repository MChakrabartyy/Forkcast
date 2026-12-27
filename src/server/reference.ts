import { z } from 'zod';
import * as schemas from './schemas.ts';

interface Endpoint { method: 'get' | 'post' | 'put' | 'patch' | 'delete'; path: string; does: string; open?: boolean; body?: z.ZodType; query?: Record<string, string> }

/** One list feeds both the developers page and the OpenAPI file, so they can't disagree. */
export const endpoints: Endpoint[] = [
  { method: 'post', path: '/suggestions', does: 'Ranks dinners for the foods you send. Nothing is stored.', open: true, body: schemas.suggest },
  { method: 'get', path: '/recipes', does: 'Searches the recipes.', open: true, query: { q: 'Words to find in the title or ingredients', course: 'dinner, soup, light, breakfast, side or sweet', diet: 'pescatarian, vegetarian or vegan', avoid: 'Comma-separated, such as nut,dairy', maxMinutes: 'Longest total time', limit: 'Up to 500', offset: 'Where to start' } },
  { method: 'get', path: '/recipes/{id}', does: 'Returns one recipe.', open: true },
  { method: 'get', path: '/ingredients', does: 'Lists foods with how long each keeps.', open: true, query: { q: 'Part of a name' } },
  { method: 'get', path: '/products/{barcode}', does: 'Looks a barcode up in Open Food Facts.', open: true },
  { method: 'get', path: '/kitchen', does: 'Returns the whole kitchen: food, plan, shopping list and settings.' },
  { method: 'patch', path: '/kitchen', does: 'Changes the name or preferences.', body: schemas.kitchenChange },
  { method: 'post', path: '/kitchen/foods', does: 'Adds food. Leave out useBy and Rusk works it out.', body: schemas.foods },
  { method: 'patch', path: '/kitchen/foods/{id}', does: 'Changes one food.', body: schemas.foodChange },
  { method: 'delete', path: '/kitchen/foods/{id}', does: 'Removes one food.', query: { outcome: 'used or tossed' } },
  { method: 'put', path: '/kitchen/plan/{day}', does: 'Plans a dinner for a day.', body: schemas.planned },
  { method: 'delete', path: '/kitchen/plan/{day}', does: 'Clears a day.' },
  { method: 'post', path: '/kitchen/plan/fill', does: 'Fills the open days, soonest use-by first.', body: schemas.fill },
  { method: 'post', path: '/kitchen/cooked', does: 'Records a dinner and takes finished food out.', body: schemas.cooked },
  { method: 'post', path: '/kitchen/groceries', does: 'Adds to the shopping list.', body: schemas.grocery },
  { method: 'patch', path: '/kitchen/groceries/{id}', does: 'Ticks or unticks an item.', body: schemas.tick },
  { method: 'delete', path: '/kitchen/groceries/{id}', does: 'Removes an item.' },
  { method: 'post', path: '/kitchen/groceries/put-away', does: 'Moves ticked items into the kitchen.' },
  { method: 'post', path: '/kitchen/recipes/read', does: 'Reads a recipe from a web page, for you to check. Stores nothing.', body: schemas.recipeLink },
  { method: 'put', path: '/kitchen/recipes/{recipe}', does: 'Adds your own recipe, or replaces it. You choose the id, a UUID.', body: schemas.ownRecipe },
  { method: 'delete', path: '/kitchen/recipes/{recipe}', does: 'Deletes one of your own recipes.' },
  { method: 'put', path: '/kitchen/saved/{recipe}', does: 'Saves a recipe.' },
  { method: 'delete', path: '/kitchen/saved/{recipe}', does: 'Removes a saved recipe.' },
];

export function openApi(origin: string) {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const { method, path, does, open, body, query } of endpoints) {
    const inPath = [...path.matchAll(/\{(\w+)\}/g)].map(match => ({ name: match[1], in: 'path', required: true, schema: { type: 'string' } }));
    const inQuery = Object.entries(query ?? {}).map(([name, description]) => ({ name, in: 'query', description, schema: { type: 'string' } }));
    (paths[path] ??= {})[method] = {
      summary: does, security: open ? [] : [{ key: [] }], parameters: [...inPath, ...inQuery],
      ...(body && { requestBody: { required: true, content: { 'application/json': { schema: z.toJSONSchema(body, { io: 'input', target: 'openapi-3.0' }) } } } }),
      responses: { 200: { description: open ? 'The result' : 'The whole kitchen, after the change' }, 400: { description: 'Something in the request is wrong. error.message says what.' } },
    };
  }
  return {
    openapi: '3.0.3', info: { title: 'Rusk', version: '1', description: 'Dinners from the food you already have.' }, servers: [{ url: `${origin}/api/v1` }],
    components: { securitySchemes: { key: { type: 'http', scheme: 'bearer' } } }, paths,
  };
}
