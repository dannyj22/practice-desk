/* Keeps the app available without internet. Change VERSION after editing files. */
const VERSION = 'pd-3';
const FILES = ['./','index.html','styles.css','config.js','vendor/firebase.bundle.js','brain.js','client.js','curriculum.js','bank.js','reader.js','local.js','eco.js','home.js','study.js','app.js','vendor/pdf.min.js','vendor/pdf.worker.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch:true }).then(r => r || caches.match('index.html'))));
});
