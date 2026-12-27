import { z } from 'zod';
import { isDay } from '../domain/dates.ts';

export const day = z.string().refine(isDay, 'Use a real date written as YYYY-MM-DD.');
const name = z.string().trim().min(1, 'Give it a name.').max(80);
const place = z.enum(['fridge', 'freezer', 'cupboard']);
const amount = z.string().trim().max(40).nullable();
export const avoidable = ['gluten', 'dairy', 'egg', 'nut', 'fish', 'shellfish', 'soy', 'sesame', 'pork', 'alcohol'] as const;
export const diets = ['anything', 'pescatarian', 'vegetarian', 'vegan'] as const;

export const preferences = z.object({
  serves: z.int().min(1).max(12),
  diet: z.enum(diets),
  avoid: z.array(z.enum(avoidable)),
  maxMinutes: z.int().min(5).max(600).nullable(),
  units: z.enum(['us', 'metric']),
}).partial();

export const food = z.object({ id: z.uuid(), name, ingredientId: z.string().max(40).nullish(), place: place.optional(), amount: amount.optional(), useBy: day.nullish() })
  .transform(({ useBy, ingredientId, ...rest }) => ({ ...rest, ...(useBy !== undefined && { useBy }), ...(ingredientId !== undefined && { ingredientId }) }));
export const foods = z.object({ foods: z.array(food).min(1).max(60) });
export const foodChange = z.object({ name, place, amount, useBy: day.nullable() }).partial();
export const outcome = z.enum(['used', 'tossed']).nullable();

export const newKitchen = z.object({ name: name.max(60).default('Our kitchen'), preferences: preferences.optional(), foods: z.array(food).max(60).default([]) });
export const kitchenChange = z.object({ name: name.max(60), preferences }).partial();
export const join = z.object({ code: z.string().trim().min(8).max(40) });
export const planned = z.object({ recipeId: z.string().max(80), serves: z.int().min(1).max(20).optional() });
export const fill = z.object({ days: z.int().min(1).max(7).default(7) });
export const cooked = z.object({
  id: z.uuid().optional(),
  recipeId: z.string().max(80),
  finished: z.array(z.uuid()).max(60).default([]),
  leftovers: z.object({ id: z.uuid(), portions: z.int().min(1).max(20) }).nullish(),
});
export const recipeKey = z.uuid();
export const ownRecipe = z.object({
  title: z.string().trim().min(1, 'Give it a name.').max(80),
  course: z.enum(['dinner', 'soup', 'light', 'breakfast', 'side', 'sweet']).default('dinner'),
  minutes: z.int().min(1).max(2880).nullable().default(null),
  serves: z.int().min(1).max(20).nullable().default(null),
  ingredients: z.array(z.string().trim().min(1).max(200)).min(1, 'Add at least one ingredient.').max(60),
  steps: z.array(z.string().trim().min(1).max(1500)).min(1, 'Add at least one step.').max(40),
  source: z.url({ protocol: /^https?$/ }).max(500).nullable().default(null),
}).refine(recipe => JSON.stringify(recipe).length <= 16_000, 'That recipe is too long for Rusk.');
export const recipeLink = z.object({ url: z.string().trim().min(1).max(500) });
export const grocery = z.object({ id: z.uuid(), name, amount: amount.optional() });
export const tick = z.object({ got: z.boolean() });
export const newKey = z.object({ kind: z.enum(['invite', 'recovery', 'api', 'feed']), label: z.string().trim().max(40).default('') });
export const suggest = z.object({
  foods: z.array(z.object({ name, useBy: day.nullable().optional() })).min(1).max(60),
  preferences: preferences.optional(),
  courses: z.array(z.enum(['dinner', 'soup', 'light', 'breakfast', 'side', 'sweet'])).optional(),
  limit: z.int().min(1).max(30).default(5),
});
