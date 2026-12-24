import { findIngredient } from '../domain/catalogue.ts';
import type { Database } from './db.ts';
import { ApiError } from './errors.ts';
import { siteUrl } from './site.ts';

export interface Product {
  barcode: string;
  name: string;
  brand: string | null;
  size: string | null;
  image: string | null;
  ingredientId: string | null;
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

export function readProduct(barcode: string, item: Record<string, unknown>): Product | null {
  const name = clean(item.product_name_en, 80) ?? clean(item.product_name, 80);
  if (!name) return null;
  const image = clean(item.image_front_small_url, 300);
  const tags = Array.isArray(item.categories_tags) ? item.categories_tags.filter((tag): tag is string => typeof tag === 'string' && tag.startsWith('en:')) : [];
  // Categories run from broad to narrow, so the last one that names a food is the best guess.
  const byCategory = [...tags].reverse().map(tag => findIngredient(tag.slice(3).replace(/-/g, ' '))).find(Boolean);
  return {
    barcode, name,
    brand: clean(item.brands, 80), size: clean(item.quantity, 40),
    image: image && /^https:\/\/images\.openfoodfacts\.org\//.test(image) ? image : null,
    ingredientId: (byCategory ?? findIngredient(name))?.id ?? null,
    source: `https://world.openfoodfacts.org/product/${barcode}`,
  };
}

export async function lookUp(db: Database, barcode: string): Promise<Product> {
  if (!validBarcode(barcode)) throw new ApiError(400, 'bad_barcode', 'Check the digits under the barcode. One of them looks wrong.');
  const [saved] = await db.query<{ payload: Product }>(`select payload from products where barcode = $1 and fetched_at > now() - interval '30 days'`, [barcode]);
  if (saved) return saved.payload;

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
