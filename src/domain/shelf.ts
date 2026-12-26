import { ingredient } from './catalogue.ts';
import { addDays, type Day } from './dates.ts';
import type { Ingredient, Place } from './types.ts';

/** Food that lasts longer than this gets no use-by day. Nobody needs to be told about rice. */
export const longLife = 60;

export function shelfDays(item: Ingredient | undefined, place: Place): number | null {
  const life = item?.keeps[place];
  return life && life[0] <= longLife ? life[0] : null;
}

/** True only for food we know keeps. No use-by day can also mean that we can't tell. */
export function keepsForMonths(ingredientId: string | null, place: Place): boolean {
  const item = ingredient(ingredientId);
  return !!item && (item.source === null || (item.keeps[place]?.[0] ?? 0) > longLife);
}

/** Uses the short end of the USDA range, counted from the day the food came home. */
export function suggestUseBy(ingredientId: string | null, place: Place, from: Day): Day | null {
  const days = shelfDays(ingredient(ingredientId), place);
  return days === null ? null : addDays(from, days);
}

export function placesFor(item: Ingredient | undefined): Place[] {
  const known = (['fridge', 'freezer', 'cupboard'] as const).filter(place => item?.keeps[place]);
  return known.length ? known : ['fridge', 'freezer', 'cupboard'];
}
