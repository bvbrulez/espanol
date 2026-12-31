// Service Worker: App-Dateien und die Supabase-Bibliothek fürs Offline-Lernen im Gerät halten.
// Immer zuerst das Netz (neue Versionen kommen sofort an), ohne Netz der gespeicherte Stand.
// Anfragen an Supabase selbst laufen nicht hier durch; offline übernimmt das db.js.
const CACHE = "espanol";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || !(url.origin === location.origin || url.host === "cdn.jsdelivr.net")) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(e.request);
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    } catch (err) {
      const hit = await caches.match(e.request, { ignoreSearch: true })
        || (e.request.mode === "navigate" ? await caches.match(new URL("./", location).pathname) : null);
      if (hit) return hit;
      throw err;
    }
  })());
});
