// Offline + slow-internet support. On the first visit the main app code, brand images and an offline page are saved;
// after that every page, card data, image and font that was opened is saved too.
// - pages and public data: internet first, but after 3 seconds (slow internet) or with no internet the saved copy is used
// - app files, images, fonts: the saved copy is used straight away (they never change under the same name)
// - admin data, logins and form sending always go to the internet (private / must be live)
const V = 'tiptop-v4';
const SCOPE = new URL(self.registration.scope).pathname; // e.g. /cardmaker/
const STATIC = V + '-static', PAGES = V + '-pages', DATA = V + '-data', MEDIA = V + '-media';
const LIMIT = { [PAGES]: 80, [DATA]: 120, [MEDIA]: 250 }; // oldest entries are removed beyond these
const OFFLINE = SCOPE + 'dist/offline.html';

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(STATIC);
  try {
    const list = await (await fetch(SCOPE + 'dist/precache.json', { cache: 'no-store' })).json();
    await c.addAll(list.map(f => SCOPE + 'dist/' + f));
  } catch { await c.add(OFFLINE).catch(() => {}); } // offline page at least
  self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => !k.startsWith(V)).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const trim = async name => {
  const c = await caches.open(name), keys = await c.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - LIMIT[name]))) await c.delete(k);
};
const save = (name, req, res) => {
  if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(name).then(c => c.put(req, copy)).then(() => trim(name)); }
  return res;
};
const fromCache = req => caches.match(req, { ignoreVary: true });

// internet first; on slow internet (3 s) or none, the saved copy - the internet answer still updates the saved copy
function networkFirst(e, name, fallback) {
  const net = fetch(e.request).then(res => save(name, e.request, res));
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise(r => setTimeout(r, 3000)).then(() => fromCache(e.request)).then(hit => hit || net);
  return Promise.race([net.catch(() => fromCache(e.request)), slow])
    .then(res => res || fromCache(e.request))
    .then(res => res || (fallback ? caches.match(fallback) : Response.error()))
    .catch(() => fromCache(e.request).then(hit => hit || (fallback ? caches.match(fallback) : Response.error())));
}
// saved copy first (files that never change under the same name)
const cacheFirst = (e, name) => fromCache(e.request).then(hit => hit || fetch(e.request).then(res => save(name, e.request, res)));
// saved copy at once, refreshed in the background (Google fonts)
function staleWhileRevalidate(e, name) {
  const net = fetch(e.request).then(res => save(name, e.request, res)).catch(() => null);
  return fromCache(e.request).then(hit => { if (hit) { e.waitUntil(net); return hit; } return net.then(res => res || Response.error()); });
}

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(staleWhileRevalidate(e, MEDIA));
  if (u.origin !== location.origin || !u.pathname.startsWith(SCOPE)) return;
  const path = u.pathname.slice(SCOPE.length);

  if (path.startsWith('api/')) {
    // public data only: a card, home page cards, reviews, blog posts, a customer's own request status, app manifest
    if (/[?&]r=(card|showcase|testimonials|posts|track|manifest)\b/.test(u.search)) e.respondWith(networkFirst(e, DATA));
    return; // admin, login, forms: always live
  }
  if (/^(dist\/assets|uploads|dist\/brand)\//.test(path)) return e.respondWith(cacheFirst(e, MEDIA));
  if (/^(admin|login|fill)\b/.test(path)) return; // private pages are never stored
  if (req.mode === 'navigate' || /^(sitemap\.xml|robots\.txt)$/.test(path)) return e.respondWith(networkFirst(e, PAGES, req.mode === 'navigate' ? OFFLINE : null));
});
