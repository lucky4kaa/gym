/* Приложение открывается без интернета: отдаём сохранённое, обновление подтягиваем фоном. */
var CACHE = "gym-v2";
var SHELL = ["./", "index.html", "store.js", "manifest.webmanifest", "icon-180.png", "icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: "reload" }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  var font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  /* Запросы к GitHub не кешируем и не перехватываем. */
  if (e.request.method !== "GET" || (url.origin !== location.origin && !font)) return;
  e.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(e.request, { ignoreSearch: !font }).then(function (hit) {
      var fresh = fetch(e.request, font ? undefined : { cache: "no-cache" }).then(function (res) {
        if (res.ok || res.type === "opaque") cache.put(e.request, res.clone());
        return res;
      });
      if (hit) { e.waitUntil(fresh.catch(function () {})); return hit; }
      return fresh;
    });
  }));
});
