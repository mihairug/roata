// Aplicația merge fără internet. La orice schimbare de fișiere, mărește VERSION.
const VERSION = 'roata-6';
const G = ['templu', 'bonsho', 'bolmare', 'bolmic', 'tingsha', 'clopotel', 'lemn'], F = ['ploaie', 'parau', 'noapte', 'tanpura', 'boluri'];
const T = ['alegreya-sans-400', 'alegreya-sans-400i', 'alegreya-sans-500', 'alegreya-sans-700', 'baloo-2', 'philosopher-400', 'philosopher-700'];
const FILES = ['./', 'style.css', 'fonts/fonts.css', 'manifest.webmanifest', 'js/app.js', 'js/audio.js', 'js/draw.js', 'js/store.js', 'js/themes.js', 'js/zi.js', 'icons/icon-192.png', 'icons/icon-512.png',
  ...G.map(x => `sounds/gong-${x}.ogg`), ...F.map(x => `sounds/fundal-${x}.ogg`), ...T.flatMap(x => [`fonts/${x}-latin.woff2`, `fonts/${x}-latin-ext.woff2`])];

self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('roata-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
