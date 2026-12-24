import type { MetadataRoute } from 'next';
import { siteUrl } from '@/server/site';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/v1/calendar/' }, sitemap: `${siteUrl}/sitemap.xml` };
}
