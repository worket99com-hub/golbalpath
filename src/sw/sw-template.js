/* GlobalPath service worker. Built by scripts/sw-build.mjs; do not edit dist/sw.js. */
/*INJECT*/
const STATIC = `gp-static-${VERSION}`;
const PAGES = 'gp-pages';
const MAX_PAGES = 40;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(cachesToDelete(names, VERSION).map((n) => caches.delete(n)))),
    // No clients.claim(): taking over an open page mid-navigation aborts its view transition. Pages come under the
    // worker from the next navigation.
  );
});

async function trim(cache) {
  const keys = await cache.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_PAGES))) await cache.delete(k);
}

async function page(request) {
  const cache = await caches.open(PAGES);
  return networkFirst(request, {
    fetch: (r) => fetch(r),
    match: (r) => caches.match(r, { ignoreSearch: true }),
    put: async (r, res) => { await cache.put(r, res); await trim(cache); },
    offline: async () => (await caches.match('/offline/')) || Response.error(),
    timeoutMs: 3000,
  });
}

async function asset(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) (await caches.open(STATIC)).put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const route = routeFor(request.url, self.location.origin, request.mode);
  if (route === 'page') event.respondWith(page(request));
  else if (route === 'asset') event.respondWith(asset(request));
});
