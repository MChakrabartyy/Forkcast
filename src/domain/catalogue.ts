import data from '../../data/ingredients.json' with { type: 'json' };
import type { Ingredient } from './types.ts';

export const ingredients = data as unknown as Ingredient[];
const byId = new Map(ingredients.map(item => [item.id, item]));

export function ingredient(id: string | null | undefined): Ingredient | undefined {
  return id ? byId.get(id) : undefined;
}

export function isStaple(id: string | null): boolean {
  return ingredient(id)?.flags.includes('staple') ?? false;
}

export function words(text: string): string[] {
  return text.toLowerCase().replace(/\([^)]*\)?/g, ' ').replace(/[^\p{L}' -]/gu, ' ').replace(/-/g, ' ')
    .split(/\s+/).filter(Boolean);
}

function singular(word: string): string {
  if (/(oes|shes|ches)$/.test(word)) return word.slice(0, -2);
  if (/ies$/.test(word) && word.length > 4) return `${word.slice(0, -3)}y`;
  return /[^s]s$/.test(word) ? word.slice(0, -1) : word;
}

interface Alias { id: string; size: number }
const exact = new Map<string, Alias>();
const loose = new Map<string, Alias>();
let longest = 1;
for (const item of ingredients) {
  for (const alias of [item.name, ...item.aliases]) {
    const parts = words(alias);
    longest = Math.max(longest, parts.length);
    const entry = { id: item.id, size: parts.length };
    if (!exact.has(parts.join(' '))) exact.set(parts.join(' '), entry);
    const key = parts.map(singular).join(' ');
    if (!loose.has(key)) loose.set(key, entry);
  }
}

/** Finds the longest known food name inside free text. The first one wins when two are the same length. */
export function findIngredient(text: string): Ingredient | undefined {
  const parts = words(text);
  for (let size = Math.min(longest, parts.length); size > 0; size--) {
    for (const [index, join] of [[exact, (list: string[]) => list.join(' ')], [loose, (list: string[]) => list.map(singular).join(' ')]] as const) {
      for (let start = 0; start + size <= parts.length; start++) {
        const hit = index.get(join(parts.slice(start, start + size)));
        if (!hit) continue;
        // "3 cloves of minced garlic" means garlic, not the spice.
        if (hit.id === 'cloves' && parts.includes('garlic')) return byId.get('garlic');
        return byId.get(hit.id);
      }
    }
  }
  return undefined;
}

/** Finds a food only when the whole text is its name, for places where a wrong guess is worse than none. */
export function exactIngredient(text: string): Ingredient | undefined {
  const parts = words(text);
  return byId.get((exact.get(parts.join(' ')) ?? loose.get(parts.map(singular).join(' ')))?.id ?? '');
}

/** Ranks foods for a type-ahead box. */
export function searchIngredients(query: string, limit = 8): Ingredient[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const score = (item: Ingredient) => {
    const names = [item.name.toLowerCase(), ...item.aliases];
    if (names.includes(needle)) return 0;
    if (names[0]!.startsWith(needle)) return 1;
    if (names.some(name => name.startsWith(needle))) return 2;
    if (names.some(name => name.includes(` ${needle}`))) return 3;
    return 9;
  };
  return ingredients.map(item => ({ item, rank: score(item) })).filter(hit => hit.rank < 9)
    .sort((a, b) => a.rank - b.rank || a.item.name.length - b.item.name.length).slice(0, limit).map(hit => hit.item);
}
