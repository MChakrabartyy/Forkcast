import { ingredient, isStaple } from './catalogue.ts';
import type { Day } from './dates.ts';
import { addAmounts, formatAmount } from './parse.ts';
import { standsFor, usable } from './rank.ts';
import type { Aisle, PantryItem, PlannedMeal, Recipe, Unit } from './types.ts';

export interface Need {
  ingredientId: string;
  name: string;
  amount: string | null;
}

export const aisles: { id: Aisle; name: string }[] = [
  { id: 'produce', name: 'Produce' }, { id: 'bakery', name: 'Bakery' }, { id: 'meat', name: 'Meat and fish' }, { id: 'dairy', name: 'Dairy and eggs' },
  { id: 'dry', name: 'Dry goods' }, { id: 'cans', name: 'Cans and jars' }, { id: 'sauces', name: 'Oils and sauces' }, { id: 'spices', name: 'Spices' },
  { id: 'frozen', name: 'Frozen' }, { id: 'other', name: 'Everything else' },
];

/** What the uncooked dinners still need, with the same food added up across recipes. */
export function needsFor(plan: PlannedMeal[], recipes: Map<string, Recipe>, pantry: PantryItem[], today: Day, units: 'us' | 'metric' = 'us'): Need[] {
  const totals = new Map<string, { qty: number; unit: Unit }[]>();
  for (const meal of [...plan].sort((a, b) => a.day.localeCompare(b.day))) {
    const recipe = recipes.get(meal.recipeId);
    if (!recipe || meal.cooked || meal.day < today) continue;
    const stock = usable(pantry, meal.day);
    const scale = meal.serves / (recipe.serves ?? 4);
    for (const line of recipe.lines) {
      if (!line.item || line.optional || isStaple(line.item)) continue;
      if (stock.some(item => standsFor(item.ingredientId!, line.item!))) continue;
      const list = totals.get(line.item) ?? [];
      totals.set(line.item, list);
      if (line.qty === null || line.unit === null) continue;
      const amount = { qty: line.qty * scale, unit: line.unit };
      const index = list.findIndex(entry => addAmounts(entry, amount));
      if (index >= 0) list[index] = addAmounts(list[index]!, amount)!;
      else list.push(amount);
    }
  }
  return [...totals].map(([id, list]) => ({
    ingredientId: id,
    name: ingredient(id)!.name,
    // You can't buy a third of an onion.
    amount: list.map(({ qty, unit }) => formatAmount(['piece', 'can', 'clove', 'bunch', 'slice'].includes(unit) ? Math.ceil(qty - 0.05) : qty, unit, units)).join(' + ') || null,
  }));
}
