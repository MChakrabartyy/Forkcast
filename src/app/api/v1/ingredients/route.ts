import { ingredients, searchIngredients } from '@/domain/catalogue';
import { json, open, publicCache } from '@/server/http';

export const GET = open(({ url }) => {
  const q = url.searchParams.get('q')?.slice(0, 60);
  return json({ ingredients: q ? searchIngredients(q, 20) : ingredients }, { headers: publicCache });
});
