import type { z } from 'zod';
import { findIngredient } from '../domain/catalogue.ts';
import type { Day } from '../domain/dates.ts';
import { rank, reason } from '../domain/rank.ts';
import { suggestUseBy } from '../domain/shelf.ts';
import { defaultPreferences, type PantryItem } from '../domain/types.ts';
import { recipes } from './book.ts';
import type { suggest } from './schemas.ts';

/** Turns food names into pantry items, working out a use-by day wherever none was given. */
export function readFoods(foods: { name: string; useBy?: Day | null }[], today: Day): PantryItem[] {
  return foods.map((food, index) => {
    const known = findIngredient(food.name);
    const place = known?.home ?? 'fridge';
    return {
      id: String(index), name: food.name, ingredientId: known?.id ?? null, place, amount: null, addedOn: today,
      useBy: food.useBy === undefined ? suggestUseBy(known?.id ?? null, place, today) : food.useBy,
    };
  });
}

/** Ranks dinners for a list of foods without storing anything. */
export function suggestDinners(input: z.output<typeof suggest>, today: Day) {
  const pantry = readFoods(input.foods, today);
  const results = rank(recipes, { pantry, today, preferences: { ...defaultPreferences, ...input.preferences }, courses: input.courses });
  return {
    unknown: pantry.filter(item => !item.ingredientId).map(item => item.name),
    suggestions: results.slice(0, input.limit).map(result => ({
      recipe: { id: result.recipe.id, title: result.recipe.title, minutes: result.recipe.minutes, serves: result.recipe.serves },
      reason: reason(result, today), uses: result.uses.map(item => ({ name: item.name, useBy: item.useBy })), missing: result.missing,
    })),
  };
}
