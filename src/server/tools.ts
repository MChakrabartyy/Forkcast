import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { findIngredient, ingredient, searchIngredients } from '../domain/catalogue.ts';
import { daysBetween, type Day } from '../domain/dates.ts';
import { toDraft, toRecipe } from '../domain/own.ts';
import { rank, reason, suits } from '../domain/rank.ts';
import { bookWith, recipes, recipesById } from './book.ts';
import type { Database } from './db.ts';
import { ApiError, notFound } from './errors.ts';
import * as kitchens from './kitchens.ts';
import * as schemas from './schemas.ts';
import { siteUrl } from './site.ts';
import { suggestDinners } from './suggest.ts';

export interface ToolCall { db: Database; kitchenId: string; today: Day }

interface Tool<Input extends z.ZodObject = z.ZodObject> {
  name: string;
  title: string;
  description: string;
  input: Input;
  /** Tools without a kitchen work for anyone. The rest need an API key. */
  kitchen: boolean;
  /** True when the tool only looks things up. */
  reads: boolean;
  /** True when it removes something that can't be put back by calling another tool. */
  destroys?: boolean;
  run: (input: z.output<Input>, call: ToolCall) => Promise<object> | object;
}
const tool = <Input extends z.ZodObject>(definition: Tool<Input>) => definition as unknown as Tool;

const link = (id: string) => `${siteUrl}/recipes/${id}`;
const nameOf = (id: string) => ingredient(id)?.name ?? id;
const recipeId = z.string().max(80).describe('A recipe id from a search, a suggestion or the plan');

/** The kitchen as an assistant needs it: names and days, with ids only where another tool takes one. */
async function describe({ db, kitchenId, today }: ToolCall) {
  const state = await kitchens.snapshot(db, kitchenId, today);
  const book = bookWith(state.own);
  return {
    today, name: state.kitchen.name, preferences: state.preferences,
    food: state.pantry.map(item => ({
      id: item.id, name: item.name, place: item.place, amount: item.amount, useBy: item.useBy,
      daysLeft: item.useBy ? daysBetween(today, item.useBy) : null,
    })),
    plan: state.plan.filter(meal => meal.day >= today).map(meal => ({ day: meal.day, recipeId: meal.recipeId, title: book.get(meal.recipeId)!.title, serves: meal.serves, cooked: meal.cooked })),
    shoppingList: state.groceries.map(item => ({ name: item.name, amount: item.amount, got: item.got })),
    ownRecipes: state.own.map(recipe => ({ recipeId: recipe.id, title: recipe.title })),
    last30Days: state.tally,
  };
}

/** Finds one food by id or by name, and refuses to guess between two. */
async function findFood(call: ToolCall, wanted: string) {
  const { pantry } = await kitchens.snapshot(call.db, call.kitchenId, call.today);
  const text = wanted.trim().toLowerCase();
  const known = findIngredient(wanted)?.id;
  const byId = pantry.filter(item => item.id === text);
  const byName = pantry.filter(item => item.name.toLowerCase() === text);
  const hits = byId.length ? byId : byName.length ? byName : pantry.filter(item => known && item.ingredientId === known);
  if (!hits.length) throw notFound('food');
  if (hits.length > 1) throw new ApiError(409, 'which_one', `There is more than one: ${hits.map(item => `${item.name} (${item.useBy ?? 'no date'}, id ${item.id})`).join('; ')}. Use the id.`);
  return hits[0]!;
}

export const tools: Tool[] = [
  tool({
    name: 'suggest_dinners', title: 'Suggest dinners', kitchen: false, reads: true,
    description: 'Ranks real recipes for a list of foods, putting food with the least time left first. Works without a kitchen. Use tonight for a kitchen you are signed in to.',
    input: schemas.suggest,
    run: (input, { today }) => {
      const { suggestions, unknown, unused } = suggestDinners(input as z.output<typeof schemas.suggest>, today);
      return { suggestions: suggestions.map(entry => ({ ...entry, missing: entry.missing.map(nameOf), link: link(entry.recipe.id) })), unknown, unused };
    },
  }),
  tool({
    name: 'search_recipes', title: 'Search recipes', kitchen: false, reads: true,
    description: 'Searches Rusk’s public domain recipes by words in the title or ingredients.',
    input: z.object({
      query: z.string().trim().max(80).default('').describe('A dish or an ingredient'),
      diet: z.enum(schemas.diets).default('anything'), avoid: z.array(z.enum(schemas.avoidable)).default([]),
      maxMinutes: z.int().min(1).optional(), limit: z.int().min(1).max(30).default(10),
    }),
    run: ({ query, diet, avoid, maxMinutes, limit }) => {
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      const found = recipes.filter(recipe => suits(recipe, { diet, avoid }) && (!maxMinutes || (recipe.minutes !== null && recipe.minutes <= maxMinutes)) &&
        words.every(word => `${recipe.title} ${recipe.cuisine ?? ''} ${recipe.lines.map(line => line.raw).join(' ')}`.toLowerCase().includes(word)));
      return { total: found.length, recipes: found.slice(0, limit).map(({ id, title, course, minutes, serves }) => ({ id, title, course, minutes, serves, link: link(id) })) };
    },
  }),
  tool({
    name: 'get_recipe', title: 'Read a recipe', kitchen: false, reads: true,
    description: 'Returns one recipe with its ingredients and steps. Allergens are read from the ingredient list and can be incomplete, so say so when an allergy matters.',
    input: z.object({ recipeId }),
    run: input => {
      const recipe = recipesById.get(input.recipeId);
      if (!recipe) throw notFound('recipe');
      return {
        id: recipe.id, title: recipe.title, note: recipe.note, author: recipe.author, minutes: recipe.minutes, serves: recipe.serves,
        ingredients: recipe.lines.map(line => line.raw), steps: recipe.steps, contains: recipe.contains, everyIngredientRecognised: recipe.known, link: link(recipe.id),
      };
    },
  }),
  tool({
    name: 'how_long_food_keeps', title: 'How long food keeps', kitchen: false, reads: true,
    description: 'Looks up how many days a food keeps in the fridge, freezer and cupboard, from USDA FoodKeeper data. These are estimates of quality, not a promise that food is safe.',
    input: z.object({ food: z.string().trim().min(1).max(80) }),
    run: ({ food }) => {
      const best = findIngredient(food);
      const found = best ? [best] : searchIngredients(food, 5);
      if (!found.length) throw new ApiError(404, 'unknown_food', `Rusk doesn’t know ${food} yet.`);
      return { foods: found.map(item => ({ name: item.name, daysShortestAndLongest: item.keeps, source: item.source === 'Rusk' ? 'Rusk’s own estimate' : item.source ? `USDA FoodKeeper: ${item.source}` : 'Doesn’t spoil' })) };
    },
  }),

  tool({
    name: 'view_kitchen', title: 'View the kitchen', kitchen: true, reads: true,
    description: 'Returns the food at home with its use-by days, the planned dinners, the shopping list and the preferences.',
    input: z.object({}),
    run: (_, call) => describe(call),
  }),
  tool({
    name: 'tonight', title: 'Tonight’s dinner', kitchen: true, reads: true,
    description: 'Suggests dinners for tonight from the food in the kitchen, following its diet and time limits. Also says what is planned for tonight and what was cooked today.',
    input: z.object({ maxMinutes: z.int().min(5).max(600).optional(), limit: z.int().min(1).max(10).default(3) }),
    run: async ({ maxMinutes, limit }, { db, kitchenId, today }) => {
      const state = await kitchens.snapshot(db, kitchenId, today);
      const book = bookWith(state.own);
      const planned = state.plan.find(meal => meal.day === today);
      const cooked = state.cooked.filter(meal => meal.day === today).map(meal => book.get(meal.recipeId)!.title);
      const results = rank([...recipes, ...state.own], {
        pantry: state.pantry, today, preferences: maxMinutes ? { ...state.preferences, maxMinutes } : state.preferences,
        recent: state.cooked.filter(meal => daysBetween(meal.day, today) < 10).map(meal => meal.recipeId),
      });
      return {
        planned: planned ? { recipeId: planned.recipeId, title: book.get(planned.recipeId)!.title, cooked: planned.cooked } : null,
        cookedToday: cooked,
        suggestions: results.slice(0, limit).map(result => ({
          recipeId: result.recipe.id, title: result.recipe.title, minutes: result.recipe.minutes, reason: reason(result, today),
          uses: result.uses.map(item => item.name), missing: result.missing.map(nameOf), link: result.recipe.own ? `${siteUrl}/app/recipes/${result.recipe.id}` : link(result.recipe.id),
        })),
      };
    },
  }),
  tool({
    name: 'add_food', title: 'Add food', kitchen: true, reads: false,
    description: 'Adds food to the kitchen. Leave out useBy and Rusk works it out from storage data.',
    input: z.object({
      foods: z.array(z.object({
        name: z.string().trim().min(1).max(80), amount: z.string().trim().max(40).optional().describe('In words, such as half a bag'),
        place: z.enum(['fridge', 'freezer', 'cupboard']).optional(), useBy: schemas.day.optional(),
      })).min(1).max(60),
    }),
    run: async ({ foods }, call) => {
      const added = foods.map(food => ({ ...food, id: randomUUID() }));
      await kitchens.addFood(call.db, call.kitchenId, call.today, added);
      const { food } = await describe(call);
      return { added: food.filter(item => added.some(entry => entry.id === item.id)) };
    },
  }),
  tool({
    name: 'finish_food', title: 'Finish a food', kitchen: true, reads: false, destroys: true,
    description: 'Takes one food out of the kitchen because it was eaten or thrown away. Use cooked_dinner for food that went into a dinner.',
    input: z.object({ food: z.string().max(80).describe('The food’s name or id'), outcome: z.enum(['used', 'tossed']) }),
    run: async ({ food, outcome }, call) => {
      const item = await findFood(call, food);
      await kitchens.removeFood(call.db, call.kitchenId, call.today, item.id, outcome);
      return { removed: item.name, outcome };
    },
  }),
  tool({
    name: 'plan_week', title: 'Plan the week', kitchen: true, reads: false,
    description: 'Fills the nights that have no dinner yet, starting with the food that goes off first, and puts what is missing on the shopping list. Dinners already planned stay.',
    input: schemas.fill,
    run: async (input, call) => {
      const added = await kitchens.fillWeek(call.db, call.kitchenId, call.today, (input as z.output<typeof schemas.fill>).days);
      const { plan, shoppingList } = await describe(call);
      return { added, plan, shoppingList };
    },
  }),
  tool({
    name: 'plan_dinner', title: 'Plan a dinner', kitchen: true, reads: false, destroys: true,
    description: 'Puts one recipe on one day. It replaces whatever was planned for that day.',
    input: z.object({ day: schemas.day, recipeId, serves: z.int().min(1).max(20).optional() }),
    run: async ({ day, recipeId, serves }, call) => {
      await kitchens.planMeal(call.db, call.kitchenId, call.today, day, recipeId, serves);
      const { plan, shoppingList } = await describe(call);
      return { plan, shoppingList };
    },
  }),
  tool({
    name: 'cooked_dinner', title: 'Record a cooked dinner', kitchen: true, reads: false, destroys: true,
    description: 'Records that a recipe was cooked today, and takes out the foods it finished. Only list foods the cook says are gone.',
    input: z.object({ recipeId, finished: z.array(z.string().max(80)).max(60).default([]).describe('Names or ids of foods that are now gone') }),
    run: async ({ recipeId, finished }, call) => {
      const items = [];
      for (const food of finished) items.push(await findFood(call, food));
      const { own } = await kitchens.snapshot(call.db, call.kitchenId, call.today);
      await kitchens.markCooked(call.db, call.kitchenId, call.today, { recipeId, finished: items.map(item => item.id) });
      return { cooked: bookWith(own).get(recipeId)!.title, finished: items.map(item => item.name) };
    },
  }),
  tool({
    name: 'read_own_recipe', title: 'Read one of your recipes', kitchen: true, reads: true,
    description: 'Returns the ingredients and steps of a recipe this kitchen added. view_kitchen lists their ids.',
    input: z.object({ recipeId }),
    run: async (input, { db, kitchenId, today }) => {
      const recipe = (await kitchens.snapshot(db, kitchenId, today)).own.find(entry => entry.id === input.recipeId);
      if (!recipe) throw notFound('recipe');
      return { ...toDraft(recipe), contains: recipe.contains, everyIngredientRecognised: recipe.known };
    },
  }),
  tool({
    name: 'add_own_recipe', title: 'Add your own recipe', kitchen: true, reads: false,
    description: 'Adds a recipe the cook gave you to this kitchen. Only the kitchen can see it. Write one food per ingredient line, and never make up amounts or steps.',
    input: schemas.ownRecipe,
    run: async (input, call) => {
      const draft = { ...input as z.output<typeof schemas.ownRecipe>, id: randomUUID() };
      await kitchens.keepRecipe(call.db, call.kitchenId, call.today, draft);
      return { recipeId: draft.id, title: draft.title, notRecognised: toRecipe(draft).lines.filter(line => !line.item).map(line => line.raw) };
    },
  }),
  tool({
    name: 'add_to_shopping_list', title: 'Add to the shopping list', kitchen: true, reads: false,
    description: 'Adds items to the shopping list the household shares.',
    input: z.object({ items: z.array(z.object({ name: z.string().trim().min(1).max(80), amount: z.string().trim().max(40).optional() })).min(1).max(40) }),
    run: async ({ items }, call) => {
      for (const item of items) await kitchens.addGrocery(call.db, call.kitchenId, { ...item, id: randomUUID() });
      return { shoppingList: (await describe(call)).shoppingList };
    },
  }),
];
