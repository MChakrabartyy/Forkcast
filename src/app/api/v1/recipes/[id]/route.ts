import { recipesById } from '@/server/book';
import { notFound } from '@/server/errors';
import { json, open, publicCache } from '@/server/http';

export const GET = open(({ params }) => {
  const recipe = recipesById.get(params.id!);
  if (!recipe) throw notFound('recipe');
  return json(recipe, { headers: publicCache });
});
