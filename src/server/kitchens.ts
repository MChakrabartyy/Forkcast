import { randomUUID } from 'node:crypto';
import { findIngredient, ingredient } from '../domain/catalogue.ts';
import { addDays, type Day } from '../domain/dates.ts';
import { needsFor } from '../domain/groceries.ts';
import { fillPlan } from '../domain/plan.ts';
import { suggestUseBy } from '../domain/shelf.ts';
import { defaultPreferences, type GroceryItem, type PantryItem, type Place, type PlannedMeal, type Preferences } from '../domain/types.ts';
import { recipes, recipesById } from './book.ts';
import type { Database, Queryable } from './db.ts';
import { ApiError, notFound } from './errors.ts';

export interface Snapshot {
  kitchen: { id: string; name: string };
  preferences: Preferences;
  pantry: PantryItem[];
  plan: PlannedMeal[];
  groceries: GroceryItem[];
  saved: string[];
  cooked: { recipeId: string; day: Day }[];
  tally: { used: number; tossed: number };
}

export interface NewFood {
  id: string;
  name: string;
  ingredientId?: string | null;
  place?: Place;
  amount?: string | null;
  useBy?: Day | null;
}

export async function createKitchen(db: Queryable, name: string, preferences: Partial<Preferences> = {}): Promise<string> {
  const id = randomUUID();
  await db.query('insert into kitchens (id, name, preferences) values ($1, $2, $3)', [id, name, JSON.stringify({ ...defaultPreferences, ...preferences })]);
  return id;
}

export async function deleteKitchen(db: Queryable, id: string): Promise<void> {
  await db.query('delete from kitchens where id = $1', [id]);
}

const pantryColumns = `id, ingredient_id as "ingredientId", name, place, amount, use_by::text as "useBy", added_on::text as "addedOn"`;

export async function snapshot(db: Queryable, id: string, today: Day): Promise<Snapshot> {
  const [kitchen] = await db.query<{ id: string; name: string; preferences: Preferences }>('select id, name, preferences from kitchens where id = $1', [id]);
  if (!kitchen) throw notFound('kitchen');
  const [pantry, plan, groceries, saved, cooked, tally] = await Promise.all([
    db.query<PantryItem>(`select ${pantryColumns} from pantry_items where kitchen_id = $1 order by use_by nulls last, name`, [id]),
    db.query<PlannedMeal>(`select day::text, recipe_id as "recipeId", serves, cooked from planned_meals
      where kitchen_id = $1 and day >= $2::date - 7 order by day`, [id, today]),
    db.query<GroceryItem>(`select id, ingredient_id as "ingredientId", name, amount, got from grocery_items
      where kitchen_id = $1 and not dismissed order by created_at, name`, [id]),
    db.query<{ id: string }>('select recipe_id as id from saved_recipes where kitchen_id = $1 order by recipe_id', [id]),
    db.query<{ recipeId: string; day: Day }>(`select recipe_id as "recipeId", day::text from cooked_meals where kitchen_id = $1 order by day desc, created_at desc limit 60`, [id]),
    db.query<{ outcome: 'used' | 'tossed'; count: number }>(`select outcome, count(*)::int as count from outcomes
      where kitchen_id = $1 and day > $2::date - 30 group by outcome`, [id, today]),
  ]);
  return {
    kitchen: { id: kitchen.id, name: kitchen.name },
    preferences: { ...defaultPreferences, ...kitchen.preferences },
    // A recipe can leave the collection. A plan that points at one is quietly dropped.
    pantry, plan: plan.filter(meal => recipesById.has(meal.recipeId)), groceries,
    saved: saved.map(row => row.id).filter(recipe => recipesById.has(recipe)),
    cooked: cooked.filter(meal => recipesById.has(meal.recipeId)),
    tally: { used: tally.find(row => row.outcome === 'used')?.count ?? 0, tossed: tally.find(row => row.outcome === 'tossed')?.count ?? 0 },
  };
}

/** Takes the kitchen's row lock first, so two phones changing the plan at once can't leave a half-built list. */
function change<Result>(db: Database, id: string, work: (tx: Queryable) => Promise<Result>): Promise<Result> {
  return db.transaction(async tx => {
    const rows = await tx.query('select id from kitchens where id = $1 for update', [id]);
    if (!rows.length) throw notFound('kitchen');
    return work(tx);
  });
}

/** Rebuilds the planned half of the shopping list. Ticks and removals on rows that are still needed are kept. */
async function syncGroceries(tx: Queryable, id: string, today: Day): Promise<void> {
  const state = await snapshot(tx, id, today);
  const needs = needsFor(state.plan, recipesById, state.pantry, today, state.preferences.units);
  await tx.query(`delete from grocery_items where kitchen_id = $1 and origin = 'plan' and not (ingredient_id = any($2)) and not got`,
    [id, needs.map(need => need.ingredientId)]);
  for (const need of needs) {
    await tx.query(
      `insert into grocery_items (id, kitchen_id, ingredient_id, name, amount, origin) values ($1, $2, $3, $4, $5, 'plan')
       on conflict (kitchen_id, ingredient_id) where origin = 'plan' do update set amount = excluded.amount`,
      [randomUUID(), id, need.ingredientId, need.name, need.amount]);
  }
}

export async function updateKitchen(db: Database, id: string, today: Day, input: { name?: string; preferences?: Partial<Preferences> }): Promise<void> {
  await change(db, id, async tx => {
    if (input.name) await tx.query('update kitchens set name = $2 where id = $1', [id, input.name]);
    if (input.preferences) {
      await tx.query('update kitchens set preferences = preferences || $2::jsonb where id = $1', [id, JSON.stringify(input.preferences)]);
      if (input.preferences.units) await syncGroceries(tx, id, today);
    }
  });
}

/** Far more than a home needs, and little enough that one kitchen can't fill the free database. */
export const most = { foods: 500, groceries: 300, dinnersADay: 20, outcomesADay: 300 };

async function checkRoom(tx: Queryable, id: string, table: 'pantry_items' | 'grocery_items', max: number, what: string): Promise<void> {
  const [row] = await tx.query<{ count: number }>(`select count(*)::int as count from ${table} where kitchen_id = $1`, [id]);
  if (row!.count > max) throw new ApiError(409, 'full', `A kitchen holds up to ${max} ${what}. Take some out first.`);
}

async function insertFood(tx: Queryable, id: string, today: Day, food: NewFood): Promise<void> {
  const known = food.ingredientId === undefined ? findIngredient(food.name) : ingredient(food.ingredientId);
  const place = food.place ?? known?.home ?? 'fridge';
  const useBy = food.useBy === undefined ? suggestUseBy(known?.id ?? null, place, today) : food.useBy;
  await tx.query(
    `insert into pantry_items (id, kitchen_id, ingredient_id, name, place, amount, use_by, added_on)
     values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (id) do nothing`,
    [food.id, id, known?.id ?? null, food.name, place, food.amount ?? null, useBy, today]);
}

export async function addFood(db: Database, id: string, today: Day, foods: NewFood[]): Promise<void> {
  await change(db, id, async tx => {
    for (const food of foods) await insertFood(tx, id, today, food);
    await checkRoom(tx, id, 'pantry_items', most.foods, 'foods');
    await syncGroceries(tx, id, today);
  });
}

export async function updateFood(db: Database, id: string, today: Day, itemId: string, input: Partial<Pick<PantryItem, 'name' | 'place' | 'amount' | 'useBy'>>): Promise<void> {
  await change(db, id, async tx => {
    const [item] = await tx.query<PantryItem>(`select ${pantryColumns} from pantry_items where id = $1 and kitchen_id = $2`, [itemId, id]);
    if (!item) throw notFound('food');
    const next = { ...item, ...input };
    // Moving food to the freezer changes how long it keeps, unless the cook set the day.
    if (input.place && input.place !== item.place && input.useBy === undefined) next.useBy = suggestUseBy(item.ingredientId, input.place, today);
    await tx.query('update pantry_items set name = $3, place = $4, amount = $5, use_by = $6 where id = $1 and kitchen_id = $2',
      [itemId, id, next.name, next.place, next.amount, next.useBy]);
    await syncGroceries(tx, id, today);
  });
}

async function takeFood(tx: Queryable, id: string, today: Day, itemIds: string[], outcome: 'used' | 'tossed' | null): Promise<void> {
  const gone = await tx.query<{ ingredient_id: string | null; name: string }>(
    'delete from pantry_items where kitchen_id = $1 and id = any($2) returning ingredient_id, name', [id, itemIds]);
  if (!outcome || !gone.length) return;
  await tx.query('delete from outcomes where kitchen_id = $1 and day < $2::date - 400', [id, today]);
  const [row] = await tx.query<{ count: number }>('select count(*)::int as count from outcomes where kitchen_id = $1 and day = $2', [id, today]);
  if (row!.count >= most.outcomesADay) return;
  for (const item of gone) {
    await tx.query('insert into outcomes (id, kitchen_id, ingredient_id, name, outcome, day) values ($1, $2, $3, $4, $5, $6)',
      [randomUUID(), id, item.ingredient_id, item.name, outcome, today]);
  }
}

export async function removeFood(db: Database, id: string, today: Day, itemId: string, outcome: 'used' | 'tossed' | null): Promise<void> {
  await change(db, id, async tx => {
    await takeFood(tx, id, today, [itemId], outcome);
    await syncGroceries(tx, id, today);
  });
}

export async function planMeal(db: Database, id: string, today: Day, day: Day, recipeId: string, serves?: number): Promise<void> {
  if (!recipesById.has(recipeId)) throw notFound('recipe');
  if (day < addDays(today, -31) || day > addDays(today, 60)) throw new ApiError(400, 'too_far', 'Rusk plans up to 60 days ahead.');
  await change(db, id, async tx => {
    await tx.query(
      `insert into planned_meals (kitchen_id, day, recipe_id, serves)
       select $1, $2, $3, coalesce($4::int, (preferences->>'serves')::int, 2) from kitchens where id = $1
       on conflict (kitchen_id, day) do update set recipe_id = excluded.recipe_id, serves = excluded.serves, cooked = false`,
      [id, day, recipeId, serves ?? null]);
    await syncGroceries(tx, id, today);
  });
}

export async function unplanMeal(db: Database, id: string, today: Day, day: Day): Promise<void> {
  await change(db, id, async tx => {
    await tx.query('delete from planned_meals where kitchen_id = $1 and day = $2', [id, day]);
    await syncGroceries(tx, id, today);
  });
}

export async function fillWeek(db: Database, id: string, today: Day, days: number): Promise<number> {
  return change(db, id, async tx => {
    const state = await snapshot(tx, id, today);
    const recent = state.cooked.filter(meal => meal.day > addDays(today, -10)).map(meal => meal.recipeId);
    const added = fillPlan({ recipes, pantry: state.pantry, plan: state.plan.filter(meal => meal.day >= today), today, days, preferences: state.preferences, recent });
    for (const meal of added) {
      await tx.query('insert into planned_meals (kitchen_id, day, recipe_id, serves) values ($1, $2, $3, $4)', [id, meal.day, meal.recipeId, meal.serves]);
    }
    await syncGroceries(tx, id, today);
    return added.length;
  });
}

export interface CookedInput {
  /** Chosen by the phone, so a request sent twice still counts as one dinner. */
  id?: string;
  recipeId: string;
  /** Pantry items this dinner finished off. */
  finished: string[];
  leftovers?: { id: string; portions: number } | null;
}

export async function markCooked(db: Database, id: string, today: Day, input: CookedInput): Promise<void> {
  const recipe = recipesById.get(input.recipeId);
  if (!recipe) throw notFound('recipe');
  await change(db, id, async tx => {
    const added = await tx.query('insert into cooked_meals (id, kitchen_id, recipe_id, day) values ($1, $2, $3, $4) on conflict (id) do nothing returning id',
      [input.id ?? randomUUID(), id, recipe.id, today]);
    if (!added.length) return;
    const [row] = await tx.query<{ count: number }>('select count(*)::int as count from cooked_meals where kitchen_id = $1 and day = $2', [id, today]);
    if (row!.count > most.dinnersADay) throw new ApiError(409, 'full', `Rusk counts up to ${most.dinnersADay} dinners a day.`);
    await tx.query('update planned_meals set cooked = true where kitchen_id = $1 and day = $2 and recipe_id = $3', [id, today, recipe.id]);
    await takeFood(tx, id, today, input.finished, 'used');
    if (input.leftovers) {
      await insertFood(tx, id, today, {
        id: input.leftovers.id, name: recipe.title.slice(0, 80), ingredientId: 'leftovers', place: 'fridge',
        amount: input.leftovers.portions === 1 ? '1 portion' : `${input.leftovers.portions} portions`,
      });
    }
    await syncGroceries(tx, id, today);
  });
}

export async function addGrocery(db: Database, id: string, item: { id: string; name: string; amount?: string | null }): Promise<void> {
  await change(db, id, async tx => {
    await tx.query(
      `insert into grocery_items (id, kitchen_id, ingredient_id, name, amount, origin) values ($1, $2, $3, $4, $5, 'manual') on conflict (id) do nothing`,
      [item.id, id, findIngredient(item.name)?.id ?? null, item.name, item.amount ?? null]);
    await checkRoom(tx, id, 'grocery_items', most.groceries, 'things on the list');
  });
}

export async function tickGrocery(db: Queryable, id: string, itemId: string, got: boolean): Promise<void> {
  const rows = await db.query('update grocery_items set got = $3 where id = $1 and kitchen_id = $2 returning id', [itemId, id, got]);
  if (!rows.length) throw notFound('item');
}

export async function removeGrocery(db: Queryable, id: string, itemId: string): Promise<void> {
  await db.query(`update grocery_items set dismissed = true, got = false where id = $1 and kitchen_id = $2 and origin = 'plan'`, [itemId, id]);
  await db.query(`delete from grocery_items where id = $1 and kitchen_id = $2 and origin = 'manual'`, [itemId, id]);
}

/** Moves everything ticked into the kitchen, each with its own use-by day. */
export async function putAway(db: Database, id: string, today: Day): Promise<number> {
  return change(db, id, async tx => {
    const bought = await tx.query<{ id: string; ingredient_id: string | null; name: string }>(
      'delete from grocery_items where kitchen_id = $1 and got returning id, ingredient_id, name', [id]);
    for (const item of bought) await insertFood(tx, id, today, { id: item.id, name: item.name, ingredientId: item.ingredient_id });
    await checkRoom(tx, id, 'pantry_items', most.foods, 'foods');
    await syncGroceries(tx, id, today);
    return bought.length;
  });
}

export async function saveRecipe(db: Queryable, id: string, recipeId: string, saved: boolean): Promise<void> {
  if (!recipesById.has(recipeId)) throw new ApiError(404, 'not_found', 'That recipe isn’t in the collection.');
  if (saved) await db.query('insert into saved_recipes (kitchen_id, recipe_id) values ($1, $2) on conflict do nothing', [id, recipeId]);
  else await db.query('delete from saved_recipes where kitchen_id = $1 and recipe_id = $2', [id, recipeId]);
}
