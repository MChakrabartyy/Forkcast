import { suits } from '@/domain/rank';
import { recipes } from '@/server/book';
import { json, open, publicCache } from '@/server/http';
import { avoidable, diets } from '@/server/schemas';
import { z } from 'zod';

const query = z.object({
  q: z.string().trim().max(80).default(''),
  course: z.enum(['dinner', 'soup', 'light', 'breakfast', 'side', 'sweet']).optional(),
  diet: z.enum(diets).default('anything'),
  avoid: z.string().default('').transform(text => text.split(',').filter(Boolean)).pipe(z.array(z.enum(avoidable))),
  maxMinutes: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export const GET = open(({ url }) => {
  const { q, course, diet, avoid, maxMinutes, limit, offset } = query.parse(Object.fromEntries(url.searchParams));
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = recipes.filter(recipe => (!course || recipe.course === course) && suits(recipe, { diet, avoid }) &&
    (!maxMinutes || (recipe.minutes !== null && recipe.minutes <= maxMinutes)) &&
    words.every(word => `${recipe.title} ${recipe.cuisine ?? ''} ${recipe.lines.map(line => line.raw).join(' ')}`.toLowerCase().includes(word)));
  return json({ total: found.length, recipes: found.slice(offset, offset + limit) }, { headers: publicCache });
});
