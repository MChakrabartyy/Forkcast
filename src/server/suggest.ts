import type { z } from 'zod';
import { findIngredient } from '../domain/catalogue.ts';
import type { Day } from '../domain/dates.ts';
import { rankFor, reason } from '../domain/rank.ts';
import { suggestUseBy } from '../domain/shelf.ts';
import { defaultPreferences, type PantryItem } from '../domain/types.ts';
import { recipes } from './book.ts';
import type { suggest } from './schemas.ts';

/** Turns food names into pantry items, working out a use-by day wherever none was given. */
export function readFoods(foods: { name: string; useBy?: Day | null }[], today: Day): PantryItem[] {
  return foods.map((food, index) => {
    const known = findIngredient(food.name);
    const place = known?.home ?? 'fridge';
    // Leftover rice keeps like leftovers and cooks like rice.
    const cooksAs = known?.id === 'leftovers' ? findIngredient(food.name.replace(/\b(left ?overs?|cooked)\b/i, '').trim()) ?? known : known;
    return {
      id: String(index), name: food.name, ingredientId: cooksAs?.id ?? null, place, amount: null, addedOn: today,
      useBy: food.useBy === undefined ? suggestUseBy(known?.id ?? null, place, today) : food.useBy,
    };
  });
}

/** Ranks dinners for a list of foods without storing anything. */
export function suggestDinners(input: z.output<typeof suggest>, today: Day) {
  const pantry = readFoods(input.foods, today);
  const results = rankFor(recipes, { pantry, today, preferences: { ...defaultPreferences, ...input.preferences }, courses: input.courses });
  const shown = results.slice(0, input.limit);
  return {
    unknown: pantry.filter(item => !item.ingredientId).map(item => item.name),
    /** Foods Rusk knows that no dinner in this answer uses. */
    unused: pantry.filter(item => item.ingredientId && !shown.some(result => result.uses.includes(item))).map(item => item.name),
    suggestions: shown.map(result => ({
      recipe: { id: result.recipe.id, title: result.recipe.title, minutes: result.recipe.minutes, serves: result.recipe.serves, photo: result.recipe.photo ? `/photos/${result.recipe.id}.webp` : null },
      reason: reason(result, today), uses: result.uses.map(item => ({ name: item.name, useBy: item.useBy })), missing: result.missing,
    })),
  };
}
