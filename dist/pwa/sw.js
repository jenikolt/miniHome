const VERSION = '7c87a17c588c9956';
const ASSETS = ["./","manifest.webmanifest","install.css","install.js","icon-180.png","icon-192.png","icon-512.png"];
// Версию и список ресурсов добавляет сборщик. Кэши разных подпапок независимы.
const scope = self.registration.scope;
const prefix = `teply-ugol:${scope}:`;
const current = prefix + VERSION;
const urls = new Set(ASSETS.map(name => new URL(name, scope).href));

self.addEventListener('install', event => {
  // Не активируем неполную сборку и не прерываем открытую игру при обновлении.
  event.waitUntil(caches.open(current).then(cache =>
    cache.addAll(Array.from(urls, url => new Request(url, { cache: 'reload' })))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== current).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  const key = url.href === scope + 'index.html' ? scope : url.href;
  if (!urls.has(key)) return;
  event.respondWith(caches.match(key, { cacheName: current }).then(hit => hit || fetch(request)));
});
