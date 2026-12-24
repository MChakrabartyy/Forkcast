import type { MetadataRoute } from 'next';
import { recipes } from '@/server/book';

const site = process.env.SITE_URL ?? 'https://rusk-kitchen.vercel.app';
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/recipes', '/keeps', '/developers', '/install', '/about', ...recipes.map(recipe => `/recipes/${recipe.id}`)].map(path => ({ url: site + path }));
}
