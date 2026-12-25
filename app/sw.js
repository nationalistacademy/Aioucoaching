/* AIOU Coaching Study App — app-scoped offline shell.
   LMS, Firebase account, CMS and Supabase routes are never cached. */
const VERSION = 'aiou-study-app-v4';
const CORE = [
  './',
  './index.html',
  './app.css?v=4',
  './app.js?v=4',
  './pages.js?v=4',
  './guess.js?v=4',
  './data.js',
  './offline.html',
  './icon.svg'
];
const SCOPE = new URL(self.registration.scope);
const withinScope = url => url.origin === SCOPE.origin && url.pathname.startsWith(SCOPE.pathname);
const isPrivate = url => /\/(lms|firebase|cms|supabase|auth)(?:\/|$)/i.test(url.pathname);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => cache.addAll(CORE.map(path => new URL(path, SCOPE).href)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('aiou-study-app-') && key !== VERSION).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || isPrivate(url)) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh.ok) {
          const cache = await caches.open(VERSION);
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch (_) {
        const cache = await caches.open(VERSION);
        const saved = await cache.match(req, { ignoreSearch: true });
        return saved || cache.match(new URL('./offline.html', SCOPE).href);
      }
    })());
    return;
  }

  if (withinScope(url)) {
    event.respondWith((async () => {
      const cached = await caches.match(req);
      const network = fetch(req).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(VERSION).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return response;
      });
      return cached || network.catch(() => Response.error());
    })());
  }
});
