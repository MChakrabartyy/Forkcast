import { randomUUID } from 'node:crypto';
import { findIngredient, ingredient } from '../domain/catalogue.ts';
import { addDays, type Day } from '../domain/dates.ts';
import { needsFor } from '../domain/groceries.ts';
import { fillPlan } from '../domain/plan.ts';
import { suggestUseBy } from '../domain/shelf.ts';
import { defaultPreferences, type GroceryItem, type PantryItem, type Place, type PlannedMeal, type Preferences, type Recipe } from '../domain/types.ts';
import { room, toRecipe, type Draft } from '../domain/own.ts';
import { bookWith, recipes, recipesById } from './book.ts';
import type { Database, Queryable } from './db.ts';
import { ApiError, notFound } from './errors.ts';

export interface Snapshot {
  kitchen: { id: string; name: string };
  preferences: Preferences;
  pantry: PantryItem[];
  plan: PlannedMeal[];
  groceries: GroceryItem[];
  saved: string[];
  /** Recipes this kitchen added. Nobody else can see them. */
  own: Recipe[];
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

type StoredDraft = Omit<Draft, 'id'>;
interface Stored extends Omit<Snapshot, 'kitchen' | 'own' | 'tally'> {
  id: string;
  name: string;
  drafts: { id: string; draft: StoredDraft }[];
  used: number;
  tossed: number;
}

/** Reads the whole kitchen in one query. The database is a network trip away, so seven would take seven times as long. */
export async function snapshot(db: Queryable, id: string, today: Day): Promise<Snapshot> {
  const rows = (query: string, order: string) => `(select coalesce(jsonb_agg(to_jsonb(r) order by ${order}), '[]') from (${query}) r)`;
  const [kitchen] = await db.query<Stored>(`select id, name, preferences,
    ${rows(`select ${pantryColumns} from pantry_items where kitchen_id = $1`, `r."useBy" nulls last, r.name`)} as pantry,
    ${rows(`select day::text, recipe_id as "recipeId", serves, cooked from planned_meals where kitchen_id = $1 and day >= $2::date - 7`, 'r.day')} as plan,
    (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'ingredientId', ingredient_id, 'name', name, 'amount', amount, 'got', got) order by created_at, name), '[]')
      from grocery_items where kitchen_id = $1 and not dismissed) as groceries,
    (select coalesce(jsonb_agg(recipe_id order by recipe_id), '[]') from saved_recipes where kitchen_id = $1) as saved,
    (select coalesce(jsonb_agg(jsonb_build_object('recipeId', recipe_id, 'day', day::text) order by day desc, created_at desc), '[]')
      from (select recipe_id, day, created_at from cooked_meals where kitchen_id = $1 order by day desc, created_at desc limit 60) c) as cooked,
    (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'draft', draft) order by created_at desc, id), '[]') from kitchen_recipes where kitchen_id = $1) as drafts,
    (select count(*)::int from outcomes where kitchen_id = $1 and day > $2::date - 30 and outcome = 'used') as used,
    (select count(*)::int from outcomes where kitchen_id = $1 and day > $2::date - 30 and outcome = 'tossed') as tossed
    from kitchens where id = $1`, [id, today]);
  if (!kitchen) throw notFound('kitchen');
  const { pantry, plan, groceries, saved, cooked, drafts, used, tossed } = kitchen;
  const own = drafts.map(row => toRecipe({ ...row.draft, id: row.id }));
  const book = bookWith(own);
  return {
    kitchen: { id: kitchen.id, name: kitchen.name },
    preferences: { ...defaultPreferences, ...kitchen.preferences },
    // A recipe can leave the collection. A plan that points at one is quietly dropped.
    pantry, own, plan: plan.filter(meal => book.has(meal.recipeId)), groceries,
    saved: saved.filter(recipe => book.has(recipe)),
    cooked: cooked.filter(meal => book.has(meal.recipeId)),
    tally: { used, tossed },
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
  const needs = needsFor(state.plan, bookWith(state.own), state.pantry, today, state.preferences.units);
  await tx.query(`delete from grocery_items where kitchen_id = $1 and origin = 'plan' and not (ingredient_id = any($2)) and not got`,
    [id, needs.map(need => need.ingredientId)]);
  if (!needs.length) return;
  await tx.query(
    `insert into grocery_items (id, kitchen_id, ingredient_id, name, amount, origin)
     select id, $1, "ingredientId", name, amount, 'plan' from jsonb_to_recordset($2::jsonb) as n(id uuid, "ingredientId" text, name text, amount text)
     on conflict (kitchen_id, ingredient_id) where origin = 'plan' do update set amount = excluded.amount`,
    [id, JSON.stringify(needs.map(need => ({ ...need, id: randomUUID() })))]);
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
export const most = { foods: 500, groceries: 300, recipes: room.recipes, recipeText: room.text, dinnersADay: 20, outcomesADay: 300 };

async function checkRoom(tx: Queryable, id: string, table: 'pantry_items' | 'grocery_items' | 'kitchen_recipes', max: number, what: string): Promise<void> {
  const [row] = await tx.query<{ count: number }>(`select count(*)::int as count from ${table} where kitchen_id = $1`, [id]);
  if (row!.count > max) throw new ApiError(409, 'full', `A kitchen holds up to ${max} ${what}. Take some out first.`);
}

async function insertFoods(tx: Queryable, id: string, today: Day, foods: NewFood[]): Promise<void> {
  if (!foods.length) return;
  const rows = foods.map(food => {
    const known = food.ingredientId === undefined ? findIngredient(food.name) : ingredient(food.ingredientId);
    const place = food.place ?? known?.home ?? 'fridge';
    return {
      id: food.id, ingredient: known?.id ?? null, name: food.name, place, amount: food.amount ?? null,
      due: food.useBy === undefined ? suggestUseBy(known?.id ?? null, place, today) : food.useBy,
    };
  });
  await tx.query(
    `insert into pantry_items (id, kitchen_id, ingredient_id, name, place, amount, use_by, added_on)
     select id, $1, ingredient, name, place, amount, due, $2
     from jsonb_to_recordset($3::jsonb) as f(id uuid, ingredient text, name text, place text, amount text, due date) on conflict (id) do nothing`,
    [id, today, JSON.stringify(rows)]);
}

export async function addFood(db: Database, id: string, today: Day, foods: NewFood[]): Promise<void> {
  await change(db, id, async tx => {
    await insertFoods(tx, id, today, foods);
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
  await tx.query(`insert into outcomes (id, kitchen_id, ingredient_id, name, outcome, day)
    select id, $1, ingredient_id, name, $2, $3 from jsonb_to_recordset($4::jsonb) as o(id uuid, ingredient_id text, name text)`,
    [id, outcome, today, JSON.stringify(gone.map(item => ({ ...item, id: randomUUID() })))]);
}

export async function removeFood(db: Database, id: string, today: Day, itemId: string, outcome: 'used' | 'tossed' | null): Promise<void> {
  await change(db, id, async tx => {
    await takeFood(tx, id, today, [itemId], outcome);
    await syncGroceries(tx, id, today);
  });
}

/** Looks in the collection, then among this kitchen's own recipes. */
async function findRecipe(db: Queryable, id: string, recipeId: string): Promise<Recipe> {
  const known = recipesById.get(recipeId);
  if (known) return known;
  const [row] = await db.query<{ id: string; draft: StoredDraft }>('select id, draft from kitchen_recipes where kitchen_id = $1 and id::text = $2', [id, recipeId]);
  if (!row) throw notFound('recipe');
  return toRecipe({ ...row.draft, id: row.id });
}

/** Adds a kitchen's own recipe, or replaces the one with the same id. */
export async function keepRecipe(db: Database, id: string, today: Day, { id: recipeId, ...draft }: Draft): Promise<void> {
  await change(db, id, async tx => {
    const kept = await tx.query(
      `insert into kitchen_recipes (id, kitchen_id, draft) values ($1, $2, $3)
       on conflict (id) do update set draft = excluded.draft where kitchen_recipes.kitchen_id = excluded.kitchen_id returning id`,
      [recipeId, id, JSON.stringify(draft)]);
    if (!kept.length) throw new ApiError(409, 'taken', 'That recipe id is taken. Use a new one.');
    await checkRoom(tx, id, 'kitchen_recipes', most.recipes, 'recipes of your own');
    // They are all read and sent with every answer, so a hundred very long ones would slow the site down for everyone.
    const [text] = await tx.query<{ size: number }>('select sum(length(draft::text))::int as size from kitchen_recipes where kitchen_id = $1', [id]);
    if (text!.size > most.recipeText) throw new ApiError(409, 'full', 'Your own recipes take up all the room a kitchen has. Take one out first.');
    await syncGroceries(tx, id, today);
  });
}

export async function dropRecipe(db: Database, id: string, today: Day, recipeId: string): Promise<void> {
  await change(db, id, async tx => {
    const gone = await tx.query('delete from kitchen_recipes where kitchen_id = $1 and id = $2 returning id', [id, recipeId]);
    if (!gone.length) return;
    await tx.query('delete from planned_meals where kitchen_id = $1 and recipe_id = $2', [id, recipeId]);
    await tx.query('delete from saved_recipes where kitchen_id = $1 and recipe_id = $2', [id, recipeId]);
    await syncGroceries(tx, id, today);
  });
}

export async function planMeal(db: Database, id: string, today: Day, day: Day, recipeId: string, serves?: number): Promise<void> {
  if (day < addDays(today, -31) || day > addDays(today, 60)) throw new ApiError(400, 'too_far', 'Rusk plans up to 60 days ahead.');
  await change(db, id, async tx => {
    await findRecipe(tx, id, recipeId);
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
    const added = fillPlan({ recipes: [...recipes, ...state.own], pantry: state.pantry, plan: state.plan.filter(meal => meal.day >= today), today, days, preferences: state.preferences, recent });
    if (added.length) {
      await tx.query(`insert into planned_meals (kitchen_id, day, recipe_id, serves)
        select $1, day, "recipeId", serves from jsonb_to_recordset($2::jsonb) as m(day date, "recipeId" text, serves smallint)`, [id, JSON.stringify(added)]);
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
  await change(db, id, async tx => {
    const recipe = await findRecipe(tx, id, input.recipeId);
    const added = await tx.query('insert into cooked_meals (id, kitchen_id, recipe_id, day) values ($1, $2, $3, $4) on conflict (id) do nothing returning id',
      [input.id ?? randomUUID(), id, recipe.id, today]);
    if (!added.length) return;
    const [row] = await tx.query<{ count: number }>('select count(*)::int as count from cooked_meals where kitchen_id = $1 and day = $2', [id, today]);
    if (row!.count > most.dinnersADay) throw new ApiError(409, 'full', `Rusk counts up to ${most.dinnersADay} dinners a day.`);
    await tx.query('update planned_meals set cooked = true where kitchen_id = $1 and day = $2 and recipe_id = $3', [id, today, recipe.id]);
    await takeFood(tx, id, today, input.finished, 'used');
    if (input.leftovers) {
      await insertFoods(tx, id, today, [{
        id: input.leftovers.id, name: recipe.title.slice(0, 80), ingredientId: 'leftovers', place: 'fridge',
        amount: input.leftovers.portions === 1 ? '1 portion' : `${input.leftovers.portions} portions`,
      }]);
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
    await insertFoods(tx, id, today, bought.map(item => ({ id: item.id, name: item.name, ingredientId: item.ingredient_id })));
    await checkRoom(tx, id, 'pantry_items', most.foods, 'foods');
    await syncGroceries(tx, id, today);
    return bought.length;
  });
}

export async function saveRecipe(db: Queryable, id: string, recipeId: string, saved: boolean): Promise<void> {
  if (saved) await findRecipe(db, id, recipeId);
  if (saved) await db.query('insert into saved_recipes (kitchen_id, recipe_id) values ($1, $2) on conflict do nothing', [id, recipeId]);
  else await db.query('delete from saved_recipes where kitchen_id = $1 and recipe_id = $2', [id, recipeId]);
}
