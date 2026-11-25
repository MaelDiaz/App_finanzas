const CACHE_NAME = "mi-panel-v1";
const APP_SHELL = ["./","./index.html","./css/styles.css","./js/app.js","./js/database.js","./js/transactions.js","./js/categories.js","./js/debts.js","./js/dashboard.js","./js/charts.js","./manifest.json","./assets/icon.svg"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(req).then(cached => cached || fetch(req).then(res => {
    const copy = res.clone(); caches.open(CACHE_NAME).then(cache => cache.put(req, copy)); return res;
  }).catch(() => caches.match("./index.html"))));
});