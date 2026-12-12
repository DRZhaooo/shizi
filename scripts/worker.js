const staticFiles = __ASSET_LIST__;
const shell = __SHELL_VERSION__;
const packs = 'shizi-packs-v1';
const gallery = 'shizi-art-v1';
const scope = self.registration.scope;
const at = (path) => new URL(path, scope).href;
const known = new Set(staticFiles.map(at));
const data = new Set(Array.from({ length: 64 }, (_, i) => at('writing-data/' + i + '.json')));
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(shell)
      .then((cache) => cache.addAll(staticFiles.map((file) => new Request(at(file), { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const id of await caches.keys())
        if (id.startsWith('shizi-shell-') && id !== shell) await caches.delete(id);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope) || req.cache === 'no-store') return;
  const url = new URL(req.url);
  url.search = '';
  const key = url.href === scope ? at('index.html') : url.href;
  const isData = data.has(key);
  const isArt = /^art\/(?:thumb\/)?[a-z0-9.-]+\.webp$/i.test(key.slice(scope.length));
  if (!known.has(key) && !isData && !isArt) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(isData ? packs : isArt ? gallery : shell);
      const result = await cache.match(key);
      if (result) return result;
      const r = await fetch(req);
      const type = isData ? 'json' : isArt ? 'image/webp' : null;
      if (r.ok && (!type || r.headers.get('content-type')?.includes(type))) {
        try {
          await cache.put(key, r.clone());
        } catch {
          /* still usable online */
        }
      }
      return r;
    })(),
  );
});
