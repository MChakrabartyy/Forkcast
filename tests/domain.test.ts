import { describe, expect, test } from 'vitest';
import recipeData from '../data/recipes.json' with { type: 'json' };
import { findIngredient, ingredients, searchIngredients } from '../src/domain/catalogue.ts';
import { addDays, dayLabel, daysBetween, isDay, weekday } from '../src/domain/dates.ts';
import { needsFor } from '../src/domain/groceries.ts';
import { addAmounts, findTimers, formatAmount, parseLine } from '../src/domain/parse.ts';
import { fillPlan } from '../src/domain/plan.ts';
import { match, rank, rankFor, suits } from '../src/domain/rank.ts';
import { suggestUseBy } from '../src/domain/shelf.ts';
import { readFoods } from '../src/server/suggest.ts';
import { defaultPreferences, type PantryItem, type Place, type Recipe } from '../src/domain/types.ts';

const recipes = recipeData as unknown as Recipe[];
const today = '2026-12-24';
const food = (ingredientId: string, days: number | null, place: Place = 'fridge'): PantryItem => ({
  id: ingredientId, ingredientId, name: ingredientId, place, amount: null, useBy: days === null ? null : addDays(today, days), addedOn: today,
});

describe('days', () => {
  test('counts across a year end and a leap day', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
    expect(weekday('2026-12-24')).toBe(3);
    expect(isDay('2026-02-30')).toBe(false);
  });
  test('names the day a cook would', () => {
    expect(dayLabel(today, today)).toBe('Today');
    expect(dayLabel(addDays(today, 2), today)).toBe('Saturday');
    expect(dayLabel(addDays(today, 9), today)).toBe('Jan 2');
    expect(dayLabel(addDays(today, -3), today)).toBe('3 days over');
  });
});

describe('ingredient lines', () => {
  test('never offers raw chicken to a recipe that starts from cooked', () => {
    expect(parseLine('2 cups Chicken, cooked and chopped').item).toBe('cooked-chicken');
    expect(parseLine('2 lb chicken breasts, uncooked').item).toBe('chicken-breast');
    const casserole = recipes.find(recipe => recipe.id === 'easy-chicken-and-rice-casserole')!;
    expect(match(casserole, [food('chicken-thighs', 0)], today).uses).toEqual([]);
  });
  test('takes "anything you like" as a choice, not a need', () => {
    expect(parseLine('Any ingredients you want. ie, veggies, chicken, or beans')).toMatchObject({ item: null, optional: true });
    expect(parseLine('1-2 tortillas. You can decide if you want it folded.')).toMatchObject({ item: 'tortillas', optional: false });
  });
  test.each([
    ['400g (15 oz) potatoes (firm/waxy)', 400, 'g', 'potatoes'],
    ['1 1/2 cups flour', 1.5, 'cup', 'flour'],
    ['½ tsp cumin seeds', 0.5, 'tsp', 'cumin'],
    ['2 Garlic cloves minced', 2, 'clove', 'garlic'],
    ['3 cloves of minced garlic', 3, 'clove', 'garlic'],
    ['1 T soy sauce', 1, 'tbsp', 'soy-sauce'],
    ['2-3 onions', 3, 'piece', 'onions'],
    ['salt', null, null, 'salt'],
    ['green peppers', null, null, 'bell-peppers'],
    ['2 cups chicken stock', 2, 'cup', 'broth'],
    ['zucchini or bok choy', null, null, 'zucchini'],
  ])('%s', (text, qty, unit, item) => {
    expect(parseLine(text)).toMatchObject({ qty, unit, item });
  });
  test.each([
    ['1 tablespoon/~14 grams unsalted butter', 'unsalted butter'], ['1 cup/240 milliliters heavy cream', 'heavy cream'],
    ['1 1/4 lbs (600 grams) tomatoes', 'tomatoes'], ['30g+ Butter', 'Butter'],
  ])('drops the second measure from %s', (text, rest) => {
    expect(parseLine(text).rest).toBe(rest);
  });

  test('leaves lengths alone', () => {
    expect(parseLine('4cm ginger')).toMatchObject({ qty: null, rest: '4cm ginger' });
  });
  test('adds spoons to cups but not onions to grams', () => {
    expect(Math.round(addAmounts({ qty: 1, unit: 'cup' }, { qty: 2, unit: 'tbsp' })!.qty)).toBe(266);
    expect(addAmounts({ qty: 1, unit: 'piece' }, { qty: 100, unit: 'g' })).toBeNull();
  });
  test('writes amounts the way each system does', () => {
    expect(formatAmount(907, 'g', 'us')).toBe('2 lb');
    expect(formatAmount(907, 'g', 'metric')).toBe('905 g');
    expect(formatAmount(0.5, 'cup', 'us')).toBe('½ cup');
  });
  test('finds timers in a step', () => {
    expect(findTimers('Simmer for 10-15 minutes, then rest 1 hour.').map(timer => timer.seconds)).toEqual([600, 3600]);
  });
});

describe('catalogue', () => {
  test('ids are unique and every recipe line points at one', () => {
    const ids = new Set(ingredients.map(item => item.id));
    expect(ids.size).toBe(ingredients.length);
    for (const recipe of recipes) for (const line of recipe.lines) if (line.item) expect(ids).toContain(line.item);
  });
  test('search puts the exact food first', () => {
    expect(searchIngredients('milk')[0]!.id).toBe('milk');
    expect(searchIngredients('courg')[0]!.id).toBe('zucchini');
    expect(findIngredient('something nobody eats')).toBeUndefined();
  });
  test('leftover rice keeps like leftovers and cooks like rice', () => {
    const [rice, stew] = readFoods([{ name: 'leftover rice' }, { name: 'leftovers' }], today);
    expect(rice!.ingredientId).toBe('rice');
    expect(rice!.useBy).toBe(stew!.useBy);
    expect(stew!.ingredientId).toBe('leftovers');
  });
  test('dates come from storage life, and only where one helps', () => {
    expect(suggestUseBy('chicken-breast', 'fridge', today)).toBe('2026-12-25');
    expect(suggestUseBy('chicken-breast', 'freezer', today)).toBeNull();
    expect(suggestUseBy('rice', 'cupboard', today)).toBeNull();
  });
});

describe('suggestions', () => {
  test('food about to turn beats food that keeps', () => {
    const pantry = [food('mushrooms', 0), food('onions', 30, 'cupboard'), food('sour-cream', 1), food('garlic', 25, 'cupboard')];
    const [top] = rank(recipes, { pantry, today, preferences: defaultPreferences });
    expect(top!.uses.map(item => item.id)).toContain('mushrooms');
  });
  test('a typed list gets dinners that use it', () => {
    const ask = (...names: string[]) => rankFor(recipes, { pantry: names.map(name => { const item = findIngredient(name)!; return { ...food(item.id, null, item.home), useBy: suggestUseBy(item.id, item.home, today) }; }), today, preferences: defaultPreferences }).slice(0, 3);
    const uses = (result: { uses: PantryItem[] }) => result.uses.map(item => item.id);
    for (const result of ask('eggs', 'spinach').slice(0, 2)) expect(uses(result)).toEqual(['spinach', 'eggs']);
    for (const result of ask('eggs', 'spinach')) expect(uses(result)).toContain('spinach');
    for (const result of ask('tofu', 'broccoli')) expect(uses(result).sort()).toEqual(['broccoli', 'tofu']);
    expect(rankFor(recipes, { pantry: [], today, preferences: defaultPreferences })).toEqual([]);
  });
  test('food past its day is never counted as something you have', () => {
    const recipe = recipes.find(item => item.id === 'carbonara')!;
    expect(match(recipe, [food('eggs', -1)], today).missing).toContain('eggs');
  });
  test('a diet only allows recipes that were read in full', () => {
    const vegan = recipes.filter(recipe => suits(recipe, { diet: 'vegan', avoid: [] }));
    expect(vegan.length).toBeGreaterThan(15);
    for (const recipe of vegan) {
      expect(recipe.known).toBe(true);
      expect(recipe.lines.map(line => line.raw).join(' ')).not.toMatch(/\b(chicken|beef|pork|bacon|egg yolks?|milk powder|cheddar)\b/i);
    }
  });
  test('avoiding gluten removes pasta', () => {
    expect(rank(recipes, { pantry: [], today, preferences: { ...defaultPreferences, avoid: ['gluten'] } }).map(item => item.recipe.id)).not.toContain('carbonara');
  });
});

describe('planning', () => {
  const pantry = [food('spinach', 1), food('chicken-breast', 1), food('eggs', 20), food('bell-peppers', 6), food('ground-beef', 0), food('rice', null, 'cupboard')];
  test('cooks what turns first and never repeats a dinner', () => {
    const plan = fillPlan({ recipes, pantry, plan: [], today, days: 5, preferences: defaultPreferences });
    expect(plan).toHaveLength(5);
    expect(new Set(plan.map(meal => meal.recipeId)).size).toBe(5);
    const first = match(recipes.find(recipe => recipe.id === plan[0]!.recipeId)!, pantry, today);
    expect(first.uses.map(item => item.id)).toContain('ground-beef');
  });
  test('leaves nights that are already planned alone', () => {
    const plan = [{ day: addDays(today, 1), recipeId: 'carbonara', serves: 2, cooked: false }];
    const added = fillPlan({ recipes, pantry, plan, today, days: 3, preferences: defaultPreferences });
    expect(added.map(meal => meal.day)).toEqual([today, addDays(today, 2)]);
  });
});

describe('groceries', () => {
  const book = new Map(recipes.map(recipe => [recipe.id, recipe]));
  test('adds up the same food, skips what is home, and leaves out staples', () => {
    const plan = ['carbonara', 'spaghetti-all-amatriciana'].map((recipeId, index) => ({ day: addDays(today, index), recipeId, serves: 4, cooked: false }));
    const needs = needsFor(plan, book, [food('eggs', 10)], today);
    const ids = needs.map(need => need.ingredientId);
    expect(ids).not.toContain('eggs');
    expect(ids).not.toContain('salt');
    expect(new Set(ids).size).toBe(ids.length);
  });
  test('food that will be off by the night it is needed goes on the list', () => {
    const plan = [{ day: addDays(today, 4), recipeId: 'chicken-parmesan', serves: 2, cooked: false }];
    expect(needsFor(plan, book, [food('chicken-breast', 1)], today).map(need => need.ingredientId)).toContain('chicken-breast');
  });
  test('ignores cooked and past dinners', () => {
    const plan = [{ day: today, recipeId: 'carbonara', serves: 2, cooked: true }, { day: addDays(today, -1), recipeId: 'paella', serves: 2, cooked: false }];
    expect(needsFor(plan, book, [], today)).toEqual([]);
  });
});
