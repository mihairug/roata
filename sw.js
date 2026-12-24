// Aplicația merge fără internet. La orice schimbare de fișiere, mărește VERSION.
const VERSION = 'roata-5', FONTS = 'roata-fonturi';
const G = ['templu', 'bonsho', 'bolmare', 'bolmic', 'tingsha', 'clopotel', 'lemn'], F = ['ploaie', 'parau', 'noapte', 'tanpura', 'boluri'];
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'js/app.js', 'js/audio.js', 'js/draw.js', 'js/store.js', 'js/themes.js', 'js/zi.js', 'icons/icon-192.png', 'icons/icon-512.png',
  ...G.map(x => `sounds/gong-${x}.ogg`), ...F.map(x => `sounds/fundal-${x}.ogg`)];

self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('roata-') && k !== VERSION && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(caches.open(FONTS).then(async c => await c.match(e.request) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
});
