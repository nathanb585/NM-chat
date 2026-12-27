self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open('nm-chat-v1').then(c => c.addAll(['./','./index.html','./manifest.json'])));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.map(k => k !== 'nm-chat-v1' ? caches.delete(k) : null))));
});
self.addEventListener('fetch', e => {
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});