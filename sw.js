// Immer zuerst aus dem Netz laden, ohne Netz die gespeicherte Seite zeigen
const NAME = "btc-helfer-v1";
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(antwort => {
      if (antwort.ok) {
        const kopie = antwort.clone();
        e.waitUntil(caches.open(NAME).then(c => c.put(e.request, kopie)));
      }
      return antwort;
    }).catch(() => caches.match(e.request))
  );
});
