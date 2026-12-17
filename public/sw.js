const CACHE = '__BUILD_CACHE__';
const CACHE_PREFIXES = ['paper-pencil-games-', 'dots-paper-'];
const FILES = __BUILD_FILES__;
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => CACHE_PREFIXES.some((prefix) => k.startsWith(prefix)) && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // The precache contains same-origin build files shared by regular and crossorigin requests.
      const cached = await cache.match(e.request, { ignoreVary: true });
      if (!cached) return fetch(e.request);
      const range = e.request.headers.get('range');
      if (!range) return cached;
      const bytes = await cached.arrayBuffer(),
        size = bytes.byteLength,
        m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!m || (!m[1] && !m[2]))
        return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])),
        end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      if (start >= size || start > end)
        return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      return new Response(bytes.slice(start, end + 1), {
        status: 206,
        headers: {
          'Content-Type': cached.headers.get('Content-Type') || 'audio/mpeg',
          'Content-Range': `bytes ${start}-${end}/${size}`,
          'Content-Length': String(end - start + 1),
          'Accept-Ranges': 'bytes',
        },
      });
    })(),
  );
});
