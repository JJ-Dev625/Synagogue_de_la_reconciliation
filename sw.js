/* =========================================================
   LA SYNAGOGUE DE LA RÉCONCILIATION — Service Worker (sw.js)
   À placer à la racine du projet (même niveau que index.html)
========================================================= */
const CACHE_NAME = 'synagogue-pwa-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './css/multimedia.css',
  './css/bot2.css',
  './js/main.js',
  './js/bot.js',
  './images/logo.jpg',
  './images/aylo.jpg'
];

// Installation : mise en cache des ressources de base
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

// Activation : suppression des anciens caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Interception réseau : réseau d'abord, repli sur le cache si hors ligne
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);

  // Ne pas mettre en cache les appels externes (API, Supabase, Firebase, polices, CDN)
  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;

        // Repli sur l'accueil si une page HTML est demandée hors ligne
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('Contenu indisponible hors ligne.', {
          status: 503,
          statusText: 'Service Unavailable'
        });
      })
  );
});


