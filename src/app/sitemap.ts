import type { MetadataRoute } from 'next';
import { recipes } from '@/server/book';
import { siteUrl } from '@/server/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/how', '/recipes', '/keeps', '/developers', '/install', '/about', ...recipes.map(recipe => `/recipes/${recipe.id}`)].map(path => ({ url: siteUrl + path }));
}
