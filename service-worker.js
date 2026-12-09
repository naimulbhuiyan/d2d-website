const CACHE_NAME = 'd2d-pwa-v13';
const CORE_ASSETS = [
  './',
  './index.html',
  './research.html',
  './development.html',
  './student-lab.html',
  './training.html',
  './styles.css',
  './app.js',
  './pwa.js',
  './manifest.webmanifest',
  './assets/favicon-v2.png',
  './assets/logo.png',
  './assets/icon-192-v2.png',
  './assets/icon-512-v2.png',
  './assets/apple-touch-icon-v2.png'
];
const PRIVATE_PATHS = ['/login.html', '/dashboard.html', '/admin/', '/api/'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((asset) => cache.add(asset))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function isPrivatePath(pathname) {
  return PRIVATE_PATHS.some((path) => pathname.includes(path));
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const home = await cache.match('./index.html');
      if (home) return home;
    }
    throw error;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const network = fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => cached);
  return cached || network;
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || isPrivatePath(url.pathname)) {
    return;
  }

  if (event.request.mode === 'navigate' || url.pathname.includes('/data/')) {
    event.respondWith(networkFirst(event.request));
    return;
  }

  event.respondWith(staleWhileRevalidate(event.request));
});
