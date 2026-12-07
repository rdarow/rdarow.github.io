/* Keeps a copy of the app so it opens without internet. Always tries the network first. Never stores your PFMEA data. */
var CACHE = "rpn-app-v1", FILES = ["./", "style.css", "theme.js", "core.js", "sample.js", "app.js", "icon.svg", "icon-512.png", "manifest.webmanifest"];
self.addEventListener("install", function (e) { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); })); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) { if (r.ok) { var c = r.clone(); e.waitUntil(caches.open(CACHE).then(function (x) { return x.put(e.request, c); })); } return r; })
    .catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || Response.error(); }); }));
});
