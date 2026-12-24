// Keeps the app opening and the recipes readable without signal. Kitchen data is never cached here: the app keeps its own copy.
const shell = 'rusk-shell-v1';
const photos = 'rusk-photos-v1';
const recipes = '/api/v1/recipes?limit=500';

async function saveShell() {
  const cache = await caches.open(shell);
  const page = await fetch('/app', { cache: 'no-store' });
  if (!page.ok) return;
  const files = [...(await page.clone().text()).matchAll(/["'(](\/_next\/static\/[^"'()\\?]+)/g)].map(match => match[1]);
  await cache.put('/app', page);
  await Promise.all([...new Set([...files, recipes, '/manifest.webmanifest', '/icons/192.png'])].map(async file => {
    if ((file.startsWith('/_next/') || file === recipes) && await cache.match(file)) return;
    const response = await fetch(file).catch(() => null);
    if (response?.ok) await cache.put(file, response);
  }));
}

self.addEventListener('install', event => event.waitUntil(saveShell().then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name !== shell && name !== photos) await caches.delete(name);
  await self.clients.claim();
})()));

async function cacheFirst(request, name) {
  const cache = await caches.open(name);
  const saved = await cache.match(request, { ignoreVary: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function networkFirst(request, key) {
  const cache = await caches.open(shell);
  const saved = await cache.match(key, { ignoreVary: true });
  try {
    // With a saved copy at hand, a weak signal gets three seconds.
    const response = await fetch(request, saved ? { signal: AbortSignal.timeout(3000) } : undefined);
    if (response.ok) await cache.put(key, response.clone());
    return response.ok || !saved ? response : saved;
  } catch (error) {
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate' && /^\/app(\/|$)/.test(url.pathname)) {
    event.respondWith(networkFirst(request, '/app'));
    event.waitUntil(saveShell().catch(() => undefined));
  } else if (url.pathname.startsWith('/_next/static/')) event.respondWith(cacheFirst(request, shell));
  else if (url.pathname.startsWith('/photos/')) event.respondWith(cacheFirst(request, photos));
  else if (url.pathname + url.search === recipes) event.respondWith(networkFirst(request, recipes));
});
