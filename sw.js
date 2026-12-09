const CACHE_NAME = 'ember-hero-v9';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './favicon.ico',
  './apple-touch-icon.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/sprites/hero.webp',
  './assets/sprites/hero_portrait.webp',
  './assets/sprites/enemy_skeleton.webp',
  './assets/sprites/enemy_bat.webp',
  './assets/sprites/enemy_brute.webp',
  './assets/sprites/enemy_cultist.webp',
  './assets/sprites/boss_bone_warden.webp',
  './assets/sprites/boss_crimson_reaver.webp',
  './assets/sprites/boss_ember_overlord.webp',
  './assets/audio/sword.mp3',
  './assets/audio/sword2.mp3',
  './assets/audio/dagger.mp3',
  './assets/audio/bow.mp3',
  './assets/audio/magic.mp3',
  './assets/audio/hit.mp3',
  './assets/audio/crit.mp3',
  './assets/audio/death1.mp3',
  './assets/audio/death2.mp3',
  './assets/audio/boss_death.mp3',
  './assets/audio/boss_warn.mp3',
  './assets/audio/hurt.mp3',
  './assets/audio/dash.mp3',
  './assets/audio/gold.mp3',
  './assets/audio/gem.mp3',
  './assets/audio/chest.mp3',
  './assets/audio/click.mp3',
  './assets/audio/explosion.mp3',
  './assets/audio/lightning.mp3',
  './assets/audio/levelup.mp3',
  './src/data.js',
  './src/storage.js',
  './src/audio.js',
  './src/sprites.js',
  './src/pixelHero.js',
  './src/renderer.js',
  './src/engine.js',
  './src/ui.js',
  './src/main.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
