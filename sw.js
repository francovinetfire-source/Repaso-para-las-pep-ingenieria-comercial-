/* Modo sin internet de "PEP 1 · Estudio".
   Siempre intenta bajar la versión más nueva; si no hay internet (o tarda más de 8 segundos), abre la copia guardada.
   Solo toca la carga de la página: las revisiones de versión, las salas y las canciones no pasan por aquí. */
const CACHE = "pep1-offline-v1";
const CLAVE = new Request(self.registration.scope);
const ARCHIVOS = ["manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled([
    c.add(new Request(self.registration.scope, { cache: "reload" })).then(() => 0),
    ...ARCHIVOS.map(a => c.add(a))
  ])));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.mode !== "navigate" || r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const red = await Promise.race([
        fetch(r.url, { cache: "no-cache" }),
        new Promise((_, no) => setTimeout(no, 8000))
      ]);
      if (red && red.ok && /html/.test(red.headers.get("content-type") || "")) {
        c.put(CLAVE, red.clone()).catch(() => {});
        return red;
      }
      if (red && red.ok) return red;
    } catch (_) {}
    const guardada = await c.match(CLAVE);
    return guardada || Response.error();
  })());
});
