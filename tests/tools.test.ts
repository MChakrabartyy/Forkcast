import { beforeAll, expect, test } from 'vitest';
import { addDays } from '../src/domain/dates.ts';
import { embedded, type Database } from '../src/server/db.ts';
import { createKitchen } from '../src/server/kitchens.ts';
import { migrate } from '../src/server/migrations.ts';
import { tools } from '../src/server/tools.ts';

const today = '2026-12-24';
let db: Database;
beforeAll(async () => {
  db = await embedded();
  await migrate(db);
}, 30_000);

/** Calls a tool the way the MCP server does: the input is checked first, then run. */
async function use(kitchenId: string, name: string, input: object = {}) {
  const tool = tools.find(entry => entry.name === name)!;
  return await tool.run(tool.input.parse(input), { db, kitchenId, today }) as Record<string, any>;
}

test('an assistant can run a kitchen from shopping to dinner', async () => {
  const id = await createKitchen(db, 'Test');
  const { added } = await use(id, 'add_food', { foods: [{ name: 'chicken thighs' }, { name: 'mushrooms', amount: 'half a box' }, { name: 'cream', useBy: addDays(today, 2) }] });
  expect(added).toHaveLength(3);
  expect(added.find((food: { name: string }) => food.name === 'chicken thighs').useBy).toBe(addDays(today, 1));

  const { suggestions } = await use(id, 'tonight');
  expect(suggestions[0].uses).toContain('chicken thighs');

  await use(id, 'plan_dinner', { day: today, recipeId: suggestions[0].recipeId });
  expect((await use(id, 'plan_week')).added).toBe(6);
  expect((await use(id, 'tonight')).planned.recipeId).toBe(suggestions[0].recipeId);

  await use(id, 'cooked_dinner', { recipeId: suggestions[0].recipeId, finished: ['Chicken thighs'] });
  expect((await use(id, 'tonight')).cookedToday).toEqual([suggestions[0].title]);
  const kitchen = await use(id, 'view_kitchen');
  expect(kitchen.food.map((food: { name: string }) => food.name)).toEqual(['cream', 'mushrooms']);
  expect(kitchen.last30Days.used).toBe(1);
});

test('it asks which one instead of guessing', async () => {
  const id = await createKitchen(db, 'Two milks');
  const { added } = await use(id, 'add_food', { foods: [{ name: 'Milk' }, { name: 'Milk', useBy: today }] });
  await expect(use(id, 'finish_food', { food: 'milk', outcome: 'used' })).rejects.toMatchObject({ code: 'which_one' });
  expect((await use(id, 'finish_food', { food: added[0].id, outcome: 'tossed' })).removed).toBe('Milk');
  await expect(use(id, 'finish_food', { food: 'caviar', outcome: 'used' })).rejects.toMatchObject({ status: 404 });
});

test('a dinner is not recorded when one of its foods is unclear', async () => {
  const id = await createKitchen(db, 'Careful');
  await expect(use(id, 'cooked_dinner', { recipeId: 'carbonara', finished: ['eggs'] })).rejects.toMatchObject({ status: 404 });
  expect((await use(id, 'view_kitchen')).last30Days.used).toBe(0);
});

test('one kitchen’s tools never touch another’s food', async () => {
  const [mine, theirs] = [await createKitchen(db, 'Mine'), await createKitchen(db, 'Theirs')];
  const { added } = await use(theirs, 'add_food', { foods: [{ name: 'Butter' }] });
  await expect(use(mine, 'finish_food', { food: added[0].id, outcome: 'used' })).rejects.toMatchObject({ status: 404 });
  expect((await use(theirs, 'view_kitchen')).food).toHaveLength(1);
});

test('the open tools need no kitchen and keep to a diet', async () => {
  const { recipes } = await use('', 'search_recipes', { query: 'curry', diet: 'vegan', limit: 30 });
  expect(recipes.length).toBeGreaterThan(0);
  for (const { id } of recipes) {
    const recipe = await use('', 'get_recipe', { recipeId: id });
    expect(recipe.everyIngredientRecognised).toBe(true);
    expect(recipe.contains).not.toContain('dairy');
  }
  expect((await use('', 'how_long_food_keeps', { food: 'spinach' })).foods[0].source).toMatch(/USDA/);
  expect((await use('', 'suggest_dinners', { foods: [{ name: 'eggs' }] })).suggestions[0].link).toMatch(/\/recipes\//);
});
