/* P MONEY: chạy offline. Đổi VERSION mỗi khi cập nhật app. */
const VERSION = 'pmoney-v2';
const FILES = [
  './', './index.html', './styles.css?v=1', './manifest.webmanifest',
  './js/util.js?v=1', './js/store.js?v=1', './js/parser.js?v=1', './js/charts.js?v=1',
  './js/views.js?v=1', './js/views2.js?v=1', './js/views3.js?v=1', './js/app.js?v=1',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Có mạng: lấy bản mới và lưu lại. Mất mạng: dùng bản đã lưu. */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const same = new URL(e.request.url).origin === location.origin;
  e.respondWith(
    fetch(same ? new Request(e.request, { cache: 'no-cache' }) : e.request).then(r => {
      if (r && r.ok && new URL(e.request.url).origin === location.origin) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: false }).then(r => r || caches.match('./index.html')))
  );
});
