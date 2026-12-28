/** Where Rusk is served from. Set SITE_URL on every host, so links, the sitemap and the API examples are right. */
export const siteUrl = (process.env.SITE_URL ?? 'https://rusk.maniishaachakraborty.workers.dev').replace(/\/$/, '');
