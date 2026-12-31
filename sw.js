// 離線快取。只用自己的 kit- 快取，不碰同網域白板的 wb- 快取
importScripts('version.js', 'catalog.js');
const CACHE = 'kit-' + self.APP_VERSION;
const SHELL = ['./', 'index.html', 'app.js', 'agent.js', 'catalog.js', 'version.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  ...new Set(self.CATALOG.map(t => 'tools/' + t.file)), ...self.CATALOG.map(t => `thumbs/${t.id}.png`)];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kit-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true })).then(r => r || fetch(req)));
});
