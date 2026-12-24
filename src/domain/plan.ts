import { addDays, type Day } from './dates.ts';
import { rank } from './rank.ts';
import type { PantryItem, PlannedMeal, Preferences, Recipe } from './types.ts';

const proteins = ['pork', 'shellfish', 'fish', 'meat'];
const kind = (recipe: Recipe) => proteins.find(flag => recipe.contains.includes(flag)) ?? 'plants';

export interface FillOptions {
  recipes: Recipe[];
  pantry: PantryItem[];
  plan: PlannedMeal[];
  today: Day;
  days: number;
  preferences: Preferences;
  recent?: string[];
}

/**
 * Fills the empty nights in order. Each night only counts food that will still be good that day,
 * and food given to one dinner is gone for the next, so whatever turns first is cooked first.
 */
export function fillPlan({ recipes, pantry, plan, today, days, preferences, recent = [] }: FillOptions): PlannedMeal[] {
  const byId = new Map(recipes.map(recipe => [recipe.id, recipe]));
  const taken = new Set(plan.map(meal => meal.recipeId));
  let stock = [...pantry];
  let previous: Recipe | undefined;
  const added: PlannedMeal[] = [];

  for (let index = 0; index < days; index++) {
    const day = addDays(today, index);
    const existing = plan.find(meal => meal.day === day);
    const candidates = rank(recipes, { pantry: stock, today: day, preferences, recent });
    const spread = (recipe: Recipe) => previous
      ? (recipe.cuisine && recipe.cuisine === previous.cuisine ? 9 : 0) + (kind(recipe) === kind(previous) && kind(recipe) !== 'plants' ? 7 : 0) : 0;
    // Tomorrow's food can wait a night. Food on its last day can't.
    const value = (result: (typeof candidates)[number]) =>
      result.score - spread(result.recipe) + (result.uses.some(item => item.useBy === day) ? 30 : 0);
    const best = existing
      ? candidates.find(result => result.recipe.id === existing.recipeId)
      : candidates.filter(result => !taken.has(result.recipe.id))
        .reduce<(typeof candidates)[number] | undefined>((top, result) =>
          !top || value(result) > value(top) ? result : top, undefined);
    if (!existing && best) {
      taken.add(best.recipe.id);
      added.push({ day, recipeId: best.recipe.id, serves: preferences.serves, cooked: false });
    }
    // Only food with a date runs out. A bag of rice lasts the week.
    if (best && !existing?.cooked) stock = stock.filter(item => !item.useBy || !best.uses.includes(item));
    previous = best?.recipe ?? (existing && byId.get(existing.recipeId)) ?? previous;
  }
  return added;
}
