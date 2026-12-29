const CACHE_NAME = 'solaris-valley-v7';
const ASSETS = [
  './', './index.html', './style.css', './engine3d.js', './game_data.js', './app.js', './manifest.json',
  './icons/icon-192.png', './icons/icon-512.png',
  './textures/grass_town.png', './textures/grass_forest.png', './textures/stone_cave.png',
  './textures/stone_ruins.png', './textures/sand_beach.png'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then((res) => res || fetch(e.request).catch(() => caches.match('./index.html'))));
});
