import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/v1/calendar/' }, sitemap: `${process.env.SITE_URL ?? 'https://rusk-kitchen.vercel.app'}/sitemap.xml` };
}
