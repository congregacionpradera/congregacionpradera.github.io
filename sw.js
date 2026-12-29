// Guarda la página y las 31 tarjetas en el celular para usarlas sin internet.
// Si cambias una tarjeta, sube el número de VERSION para que todos la reciban.
const VERSION = "pradera-v52";
const ARCHIVOS = [
  "./", "index.html", "manifest.webmanifest", "icono-192.png", "icono-512.png", "fondo.webp", "cabecera.webp", "programa.webp", "servicio.webp", "letra-titulo.woff2",
  "tarjetas/tarjeta-01.jpg",
  "tarjetas/tarjeta-02.jpg",
  "tarjetas/tarjeta-03.jpg",
  "tarjetas/tarjeta-04.jpg",
  "tarjetas/tarjeta-05.jpg",
  "tarjetas/tarjeta-06.jpg",
  "tarjetas/tarjeta-07.jpg",
  "tarjetas/tarjeta-08.jpg",
  "tarjetas/tarjeta-09.jpg",
  "tarjetas/tarjeta-10.jpg",
  "tarjetas/tarjeta-11.jpg",
  "tarjetas/tarjeta-12.jpg",
  "tarjetas/tarjeta-13.jpg",
  "tarjetas/tarjeta-14.jpg",
  "tarjetas/tarjeta-15.jpg",
  "tarjetas/tarjeta-16.jpg",
  "tarjetas/tarjeta-17.jpg",
  "tarjetas/tarjeta-18.jpg",
  "tarjetas/tarjeta-19.jpg",
  "tarjetas/tarjeta-20.jpg",
  "tarjetas/tarjeta-21.jpg",
  "tarjetas/tarjeta-22.jpg",
  "tarjetas/tarjeta-23.jpg",
  "tarjetas/tarjeta-24.jpg",
  "tarjetas/tarjeta-25.jpg",
  "tarjetas/tarjeta-26.jpg",
  "tarjetas/tarjeta-27.jpg",
  "tarjetas/tarjeta-28.jpg",
  "tarjetas/tarjeta-29.jpg",
  "tarjetas/tarjeta-30.jpg",
  "tarjetas/tarjeta-31.jpg",
  "tarjetas/tarjeta-32.jpg",
  "tarjetas/tarjeta-33.jpg",
  "tarjetas/tarjeta-34.jpg",
  "tarjetas/tarjeta-35.jpg",
  "tarjetas/tarjeta-36.jpg",
];
// Instala rápido con lo básico (la página) y guarda las tarjetas después, sin hacer esperar.
const BASICOS = ARCHIVOS.slice(0, 6);
self.addEventListener("install", e => {
  self.skipWaiting();
  // cache:"reload" = pedirlos a GitHub, no a la copia temporal del navegador
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASICOS.map(f => new Request(f, { cache: "reload" })))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => caches.open(VERSION))
    .then(c => Promise.all(ARCHIVOS.slice(6).map(f => c.add(new Request(f, { cache: "reload" })).catch(() => {}))))
  );
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // La escuela teocrática vive en su propia carpeta con su propio guardado: no tocarla aquí.
  if (new URL(e.request.url).pathname.startsWith("/escuela-teocratica/")) return;
  // La página: primero internet (para ver siempre lo último); sin señal, la copia guardada.
  if (e.request.mode === "navigate") {
    e.respondWith(
      // GitHub deja guardar la página 10 minutos; "no-cache" obliga a preguntar si hay versión nueva
      fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" }).then(r => {
        const copia = r.clone();
        caches.open(VERSION).then(c => c.put("index.html", copia));
        return r;
      }).catch(() => caches.match("index.html"))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(r => r ||
      fetch(e.request).catch(() => caches.match("index.html")))
  );
});
