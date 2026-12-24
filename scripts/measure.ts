// Measures how much dated food a week of dinners uses in time, on generated kitchens.
// This is a simulation of the planner, not a study of real households.
// Usage: npm run measure
import { ingredients } from '../src/domain/catalogue.ts';
import { addDays, daysBetween, type Day } from '../src/domain/dates.ts';
import { fillPlan } from '../src/domain/plan.ts';
import { essentials, match } from '../src/domain/rank.ts';
import { defaultPreferences, type PantryItem, type Recipe } from '../src/domain/types.ts';
import { recipes } from '../src/server/book.ts';

const kitchens = Number(process.argv[2] ?? 1000);
const today: Day = '2026-01-05';
const nights = 7;

// A fixed seed, so everyone who runs this gets the same kitchens.
let seed = 20261224;
function random(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)]!;

const dinners = recipes.filter(recipe => ['dinner', 'soup', 'light'].includes(recipe.course));
// People buy what they cook, so a food turns up as often as the dinners call for it.
const bought = dinners.flatMap(essentials);
const byId = new Map(ingredients.map(item => [item.id, item]));

function kitchen(): PantryItem[] {
  const ids = new Set<string>();
  while (ids.size < 14) ids.add(pick(bought));
  return [...ids].map(id => {
    const { name, home, keeps } = byId.get(id)!;
    const days = keeps[home]?.[0] ?? null;
    // Bought some time in the part of its life that is still ahead.
    const left = days === null || days > 60 ? null : Math.floor(random() * (days + 1));
    return { id, ingredientId: id, name, place: home, amount: null, addedOn: today, useBy: left === null ? null : addDays(today, left) };
  });
}

/** Cooks one recipe a night and returns the dated food that was eaten by its day. */
function eaten(pantry: PantryItem[], week: (Recipe | undefined)[]): Set<string> {
  const used = new Set<string>();
  week.forEach((recipe, night) => {
    if (!recipe) return;
    const stock = pantry.filter(item => !used.has(item.id));
    for (const item of match(recipe, stock, addDays(today, night)).uses) if (item.useBy) used.add(item.id);
  });
  return used;
}

/** Dinners that use something at home, picked without looking at dates. */
function withoutDates(pantry: PantryItem[], choose: (options: Recipe[], stock: PantryItem[]) => Recipe): Recipe[] {
  const week: Recipe[] = [];
  for (let night = 0; night < nights; night++) {
    const used = eaten(pantry, week);
    const stock = pantry.filter(item => !used.has(item.id)).map(item => ({ ...item, useBy: null }));
    const left = dinners.filter(recipe => !week.includes(recipe));
    const options = left.filter(recipe => match(recipe, stock, today).uses.length > 0);
    week.push(choose(options.length ? options : left, stock));
  }
  return week;
}

const byRecipe = new Map(recipes.map(recipe => [recipe.id, recipe]));
const ways: Record<string, (pantry: PantryItem[]) => (Recipe | undefined)[]> = {
  'Rusk': pantry => {
    const plan = fillPlan({ recipes, pantry, plan: [], today, days: nights, preferences: defaultPreferences });
    return Array.from({ length: nights }, (_, night) => byRecipe.get(plan.find(meal => meal.day === addDays(today, night))?.recipeId ?? ''));
  },
  'Dinner that uses the most food at home, dates ignored': pantry => withoutDates(pantry, (options, stock) => {
    const count = (recipe: Recipe) => match(recipe, stock, today).uses.length;
    return options.reduce((best, recipe) => count(recipe) > count(best) ? recipe : best);
  }),
  'Any dinner that uses something at home': pantry => withoutDates(pantry, options => pick(options)),
};

const totals = Object.fromEntries(Object.keys(ways).map(name => [name, { used: 0 }]));
let dated = 0;
for (let index = 0; index < kitchens; index++) {
  const pantry = kitchen();
  const due = pantry.filter(item => item.useBy && daysBetween(today, item.useBy) < nights);
  dated += due.length;
  for (const [name, plan] of Object.entries(ways)) {
    const used = eaten(pantry, plan(pantry));
    totals[name]!.used += due.filter(item => used.has(item.id)).length;
  }
}
console.log(`${kitchens} generated kitchens, ${dated} foods due within ${nights} days (${(dated / kitchens).toFixed(1)} each)`);
for (const [name, { used }] of Object.entries(totals)) console.log(`${(100 * used / dated).toFixed(1)}%  ${name}`);
