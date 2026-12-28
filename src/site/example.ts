import { addDays, weekday } from '../domain/dates.ts';
import { fillPlan } from '../domain/plan.ts';
import { match } from '../domain/rank.ts';
import { defaultPreferences } from '../domain/types.ts';
import { recipes, recipesById } from '../server/book.ts';
import { readFoods } from '../server/suggest.ts';

/** A real plan, made by the planner when the site is built. It picks from the recipes that have a photo. */
export function exampleWeek() {
  const monday = '2026-01-05';
  const shelf: [string, number | null][] = [['Tomatoes', 1], ['Eggs', 2], ['Tofu', 3], ['Potatoes', 4], ['Chicken thighs', 0], ['Shrimp', 1], ['Leeks', 5], ['Cream', 5], ['Broccoli', 6], ['Bell peppers', 4], ['Onions', null], ['Garlic', null], ['Rice', null], ['Pasta', null]];
  const pantry = readFoods(shelf.map(([name, days]) => ({ name, useBy: days === null ? null : addDays(monday, days) })), monday);
  let stock = pantry;
  const week = fillPlan({ recipes: recipes.filter(recipe => recipe.photo), pantry, plan: [], today: monday, days: 7, preferences: defaultPreferences }).map(meal => {
    const recipe = recipesById.get(meal.recipeId)!;
    const uses = match(recipe, stock, meal.day).uses.filter(item => item.useBy);
    stock = stock.filter(item => !uses.includes(item));
    return { day: weekday(meal.day), recipe, uses: uses.map(item => item.name.toLowerCase()) };
  });
  const fridge = pantry.filter(item => item.useBy).sort((a, b) => a.useBy!.localeCompare(b.useBy!));
  return { fridge, monday, week };
}
