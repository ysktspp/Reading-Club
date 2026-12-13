// Service worker «Читацький клуб»: працює офлайн і завжди підтягує свіжу версію сторінок, коли є інтернет.
const CACHE = 'reading-club-v1';
const CORE = [
  './', './index.html', './game.html', './manifest.webmanifest',
  './favicon.svg', './favicon-32.png', './apple-touch-icon.png',
  './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  // Аудіо віддаємо напряму: браузер робить range-запити, кеш тут лише заважає.
  if (req.headers.has('range')) return;

  // Сторінки: спершу мережа (щоб бачити нові розділи), без мережі — з кешу.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  // Решта (картинки, шрифти, іконки): з кешу одразу, а у фоні оновлюємо.
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
