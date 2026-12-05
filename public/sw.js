// Network first, cached copy when offline. API data is never cached.
const CACHE = 'notes-v1';
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const page = await fetch('/');
    const html = await page.clone().text();
    await cache.put('/', page);
    const assets = [...new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) || [])];
    await cache.addAll(assets);
    self.skipWaiting();
  })());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request)));
});
