import { exactIngredient, findIngredient } from '../domain/catalogue.ts';
import type { Ingredient, Place } from '../domain/types.ts';
import type { Database } from './db.ts';
import { ApiError } from './errors.ts';
import { limit } from './limits.ts';
import { siteUrl } from './site.ts';

export interface Product {
  barcode: string;
  name: string;
  brand: string | null;
  size: string | null;
  image: string | null;
  ingredientId: string | null;
  place: Place | null;
  source: string;
}

export function validBarcode(code: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(code) || /^0+$/.test(code)) return false;
  const digits = [...code].map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((total, digit, index) => total + digit * (index % 2 ? 1 : 3), 0);
  return (10 - sum % 10) % 10 === check;
}

const clean = (value: unknown, max: number) => typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;

// Shelves in the catalogue, not foods. "Cheeses" is on a brie as well as on a cheddar.
const shelves = new Set(['beans', 'beef', 'berries', 'breads', 'cheeses', 'chicken', 'chickens', 'meats', 'poultries', 'fishes', 'fruits', 'noodles', 'oils', 'pastas', 'pastries', 'pork', 'syrups', 'doughs', 'dried fruits', 'starches', 'waters', 'hams', 'sausages', 'sauces', 'condiments', 'groceries', 'food', 'legumes', 'vegetables', 'foods', 'mixed vegetables', 'plant based foods']);
// Something made from a food is not that food: chicken nuggets are not raw chicken.
const made = /\b(meals?|kits?|dishes|pizzas?|pies|sandwich(es)?|burgers?|hamburgers|nuggets|breaded|battered|fried|cooked|prepared|preparations?|desserts?|puddings?|ice ?creams?|sorbets|ice pops|snacks?|bars?|candies|confectioneries|biscuits|cakes|breakfast cereals|beverages|drinks|juices|smoothies|flavou?red|salads|soups|ravioli|gyoza|frittatas?|stuffed|marinated|seasoned|substitutes?|analogues?|baby foods|dietary supplements|freeze dried|in [a-z ]*sauce)\b/;
const packing = /\bin( \d+%?)?( [a-z]+){0,2} (oil|brine|water)\b/g;

const plain = (text: string) => text.toLowerCase().replace(/-/g, ' ').replace(packing, ' ')
  .replace(/\b(organic|fresh|raw|plain|natural|frozen|canned|and their products|and its products)\b/g, ' ').replace(/\bspinachs\b/g, 'spinach').replace(/\s+/g, ' ').trim();

/** Says which food a product is, or null. A wrong answer plans dinner around food nobody has, so doubt means null. */
function matchFood(name: string, tags: string[], frozen: boolean, packed: boolean): Ingredient | null {
  const labels = tags.map(tag => tag.slice(3).toLowerCase().replace(/-/g, ' ')).filter(label => !/foods and beverages$/.test(label));
  if ([...labels, name.toLowerCase()].some(label => made.test(label) && !exactIngredient(label)) || /\bdried\b/i.test(name) && !exactIngredient(name)) return null;
  const named = findIngredient(plain(name));
  const nameWords = ` ${plain(name)} `;
  const mentioned = (food: Ingredient) => [food.name, ...food.aliases].some(alias => nameWords.includes(` ${alias.toLowerCase()} `));
  // Categories run from broad to narrow, so only the narrow end says what this is.
  for (const label of [...labels.filter(label => !shelves.has(plain(label))).slice(-3).reverse(), name]) {
    const food = exactIngredient(label) ?? exactIngredient(plain(label));
    if (!food) continue;
    if (named && named.id !== food.id && !mentioned(food)) return null;
    // A tin of pineapple keeps for years and a fresh one for days, so they can't share an entry.
    if (packed && (food.home !== 'cupboard' || food.aisle === 'produce')) return null;
    if (frozen && !food.keeps.freezer) return null;
    return food;
  }
  return null;
}

export function readProduct(barcode: string, item: Record<string, unknown>): Product | null {
  const name = clean(item.product_name_en, 80) ?? clean(item.product_name, 80);
  if (!name) return null;
  const image = clean(item.image_front_small_url, 300);
  const tags = Array.isArray(item.categories_tags) ? item.categories_tags.filter((tag): tag is string => typeof tag === 'string' && tag.startsWith('en:')) : [];
  const frozen = tags.some(tag => /\bfrozen\b/i.test(tag)) && !tags.some(tag => /^en:fresh-/.test(tag));
  const packed = tags.some(tag => /\b(canned|pickled|in-brine|in-water|in-([a-z]+-)?oil)\b/i.test(tag));
  return {
    barcode, name,
    brand: clean(item.brands, 80), size: clean(item.quantity, 40)?.replace(/(?:\s+e|\s*℮)$/, '') || null,
    image: image && /^https:\/\/images\.openfoodfacts\.org\//.test(image) ? image : null,
    ingredientId: matchFood(name, tags, frozen, packed)?.id ?? null,
    place: frozen ? 'freezer' : packed ? 'cupboard' : null,
    source: `https://world.openfoodfacts.org/product/${barcode}`,
  };
}

export async function lookUp(db: Database, barcode: string): Promise<Product> {
  if (!validBarcode(barcode)) throw new ApiError(400, 'bad_barcode', 'Check the digits under the barcode. One of them looks wrong.');
  const [saved] = await db.query<{ payload: Product }>(`select payload from products where barcode = $1 and fetched_at > now() - interval '30 days'`, [barcode]);
  if (saved) return saved.payload;

  await limit(db, 'product:everyone', 2000, 24 * 60, 'Rusk has looked up all the barcodes it can today. Type the food in instead.');
  const fields = 'product_name,product_name_en,brands,quantity,image_front_small_url,categories_tags';
  let response: Response;
  try {
    response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}?fields=${fields}`, {
      headers: { Accept: 'application/json', 'User-Agent': `Rusk/2.0 (${siteUrl})` }, signal: AbortSignal.timeout(6000),
    });
  } catch {
    throw new ApiError(503, 'catalogue_down', 'Open Food Facts isn’t answering. Type the food in instead.');
  }
  if (response.status !== 404 && !response.ok) throw new ApiError(503, 'catalogue_down', 'Open Food Facts isn’t answering. Type the food in instead.');
  const data = response.status === 404 ? {} : await response.json() as { product?: Record<string, unknown> };
  const product = data.product ? readProduct(barcode, data.product) : null;
  if (!product) throw new ApiError(404, 'unknown_barcode', 'Nobody has added that barcode to Open Food Facts yet. Type the food in instead.');
  await db.query('insert into products (barcode, payload) values ($1, $2) on conflict (barcode) do update set payload = excluded.payload, fetched_at = now()',
    [barcode, JSON.stringify(product)]);
  return product;
}
