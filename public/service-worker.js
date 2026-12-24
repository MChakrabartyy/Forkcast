// The first Rusk registered its worker under this name. This one clears what it saved and steps aside for sw.js.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (!/^rusk-(shell|photos)-v1$/.test(name)) await caches.delete(name);
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  await self.registration.unregister();
  for (const page of windows) page.navigate(page.url).catch(() => undefined);
})()));
