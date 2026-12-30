/* The app opens offline: serve the cached copy, fetch updates in the background. */
/* The same number is shown in restSheet() of index.html. */
var CACHE = "gym-v19";
var SHELL = ["./", "index.html", "lang.js", "exercises.js", "news.js", "store.js", "manifest.webmanifest", "icon-180.png", "icon-512.png", "guide-ru.jpg", "guide-en.jpg"];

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
  /* GitHub requests are neither cached nor intercepted. */
  /* Safari asks for video in ranges, a cached copy would break it. */
  if (/\.mp4$/.test(url.pathname)) return;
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
/* End of the rest: the notification must be shown every time, or the phone cancels the permission. */
self.addEventListener("push", function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) {}
  var say = function (text) {
    return self.registration.pushManager.getSubscription().then(function (sub) {
      return sub && fetch("https://gym-push.artemsakaly17.workers.dev/got", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ sub: { endpoint: sub.endpoint }, n: 1, text: text }) });
    }).catch(function () {});
  };
  e.waitUntil(self.registration.showNotification(d.title || "Gym", { body: d.body || "", tag: "rest", renotify: true, icon: "icon-180.png" })
    .then(function () { return say("shown"); }, function (x) { return say("error " + x); }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    return list.length ? list[0].focus() : self.clients.openWindow("./");
  }));
});
