import { ingredient, isStaple } from './catalogue.ts';
import { daysBetween, type Day } from './dates.ts';
import type { PantryItem, Preferences, Recipe } from './types.ts';

/** Foods that stand in for each other without changing the method. */
const swaps = [
  ['spaghetti', 'pasta'], ['chicken-breast', 'chicken-thighs', 'whole-chicken'], ['onions', 'shallots'], ['parmesan', 'pecorino'],
  ['rice', 'brown-rice', 'short-rice'], ['lemons', 'lemon-juice'], ['ground-beef', 'ground-pork'], ['tomatoes', 'cherry-tomatoes', 'canned-tomatoes'],
  ['frozen-peas', 'snap-peas'], ['corn', 'frozen-corn'], ['bacon', 'pancetta'], ['red-lentils', 'lentils'], ['cream', 'sour-cream'],
  ['ramen', 'egg-noodles'], ['cheddar', 'gruyere'], ['kale', 'chard', 'collard-greens', 'spinach'],
];

export function standsFor(have: string, need: string): boolean {
  return have === need || swaps.some(group => group.includes(have) && group.includes(need));
}

/** The foods a recipe can't be made without, leaving out salt, oil, water and anything optional. */
export function essentials(recipe: Recipe): string[] {
  return [...new Set(recipe.lines.filter(line => line.item && !line.optional && !isStaple(line.item)).map(line => line.item!))];
}

export function suits(recipe: Recipe, preferences: Pick<Preferences, 'diet' | 'avoid'>): boolean {
  const has = (flag: string) => recipe.contains.includes(flag);
  const { diet, avoid } = preferences;
  if (diet !== 'anything' || avoid.length) {
    // With an unread ingredient line we can't promise anything.
    if (!recipe.known) return false;
    if (diet !== 'anything' && has('meat')) return false;
    if ((diet === 'vegetarian' || diet === 'vegan') && (has('fish') || has('shellfish'))) return false;
    if (diet === 'vegan' && (has('dairy') || has('egg') || has('honey'))) return false;
  }
  return !avoid.some(has);
}

export interface Match {
  recipe: Recipe;
  score: number;
  /** Food at home this recipe uses, most urgent first. */
  uses: PantryItem[];
  /** Ingredient ids still to buy. */
  missing: string[];
}

function urgency(left: number | null): number {
  if (left === null) return 0;
  if (left <= 0) return 34;
  if (left === 1) return 28;
  if (left === 2) return 21;
  if (left === 3) return 15;
  if (left <= 5) return 9;
  return left <= 7 ? 5 : 1;
}

/** Food past its day never counts as something you have. The cook decides on that, not us. */
export function usable(pantry: PantryItem[], today: Day): PantryItem[] {
  return pantry.filter(item => item.ingredientId && item.ingredientId !== 'leftovers' && (!item.useBy || item.useBy >= today));
}

export function match(recipe: Recipe, pantry: PantryItem[], today: Day): Match {
  const stock = usable(pantry, today);
  const needs = essentials(recipe);
  const uses = new Set<PantryItem>();
  const missing: string[] = [];
  for (const need of needs) {
    const options = stock.filter(item => standsFor(item.ingredientId!, need))
      .sort((a, b) => Number(b.ingredientId === need) - Number(a.ingredientId === need) || (a.useBy ?? '9').localeCompare(b.useBy ?? '9'));
    if (options[0]) uses.add(options[0]);
    else missing.push(need);
  }
  for (const line of recipe.lines) {
    if (!line.optional || !line.item) continue;
    const extra = stock.find(item => item.ingredientId === line.item);
    if (extra) uses.add(extra);
  }
  const used = [...uses].sort((a, b) => (a.useBy ?? '9').localeCompare(b.useBy ?? '9'));
  const pressing = used.map(item => urgency(item.useBy ? daysBetween(today, item.useBy) : null)).sort((a, b) => b - a)
    .reduce((sum, value, index) => sum + value / (1 + index * 0.35), 0);
  const covered = needs.length ? (needs.length - missing.length) / needs.length : 0;
  const slow = Math.max(0, (recipe.minutes ?? 45) - 35) / 6;
  const score = pressing + covered * 34 - missing.length * 5 - Math.min(slow, 24) + (recipe.photo ? 6 : 0);
  return { recipe, score, uses: used, missing };
}

export interface RankOptions {
  pantry: PantryItem[];
  today: Day;
  preferences: Preferences;
  /** Recipes cooked lately, which drop down the list. */
  recent?: string[];
  courses?: Recipe['course'][];
}

/** What a typed list adds to a food's urgency. Someone who names spinach wants a dinner with spinach in it. */
function named(item: PantryItem, today: Day): number {
  if (!item.useBy) return 6;
  return daysBetween(today, item.useBy) <= 10 ? 38 : 22;
}

/**
 * Ranks dinners for a list someone typed to ask what they can cook. Every dinner uses at least one of the foods,
 * and one that uses more of them, or the ones that spoil first, beats one that is only easy to shop for. A typed list is
 * never the whole kitchen, so things to buy count for less than they do at home.
 */
export function rankFor(recipes: Recipe[], options: RankOptions): Match[] {
  return rank(recipes, options).filter(result => result.uses.length)
    .map(result => ({ ...result, score: result.score + result.missing.length * 3 + result.uses.reduce((sum, item) => sum + named(item, options.today), 0) }))
    .sort((a, b) => b.score - a.score || a.recipe.title.localeCompare(b.recipe.title));
}

export function rank(recipes: Recipe[], options: RankOptions): Match[] {
  const { pantry, today, preferences, recent = [], courses = ['dinner', 'soup', 'light'] } = options;
  return recipes
    .filter(recipe => courses.includes(recipe.course) && suits(recipe, preferences) &&
      (!preferences.maxMinutes || (recipe.minutes !== null && recipe.minutes <= preferences.maxMinutes)))
    .map(recipe => {
      const result = match(recipe, pantry, today);
      return recent.includes(recipe.id) ? { ...result, score: result.score - 30 } : result;
    })
    .sort((a, b) => b.score - a.score || a.recipe.title.localeCompare(b.recipe.title));
}

/** The reason a dinner came up, in the order a cook would give it. */
export function reason(result: Match, today: Day): string {
  const pressing = result.uses.filter(item => item.useBy && daysBetween(today, item.useBy) <= 4).slice(0, 2).map(item => item.name.toLowerCase());
  const missing = result.missing.map(id => ingredient(id)?.name.toLowerCase() ?? id);
  const uses = pressing.length ? `Uses up the ${pressing.join(' and ')}.` : result.uses.length ? `Uses ${result.uses.length === 1 ? `the ${result.uses[0]!.name.toLowerCase()}` : `${result.uses.length} things`} you have.` : '';
  const buy = !missing.length ? 'Nothing to buy.' : missing.length <= 2 ? `You need ${missing.join(' and ')}.` : `${missing.length} things to buy.`;
  return `${uses} ${buy}`.trim();
}
