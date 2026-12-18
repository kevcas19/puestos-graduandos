// Modo "sin internet" + actualización automática.
// Regla: con internet SIEMPRE se pide la versión más nueva a GitHub; si la señal es mala
// (tarda más de 3 segundos) o no hay internet, se usa la copia guardada.
// Cambiar este nombre solo hace falta si se agregan archivos nuevos a la lista.
const CACHE = 'pgu-v2';
const ARCHIVOS = ['./', 'index.html', 'escudo.png', 'manifest.webmanifest',
                  'icono-180.png', 'icono-192.png', 'icono-512.png'];
const ESPERA_MS = 3000;

// Al instalar: guarda una copia de todos los archivos y se activa de inmediato.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

// Al activar: borra copias de versiones viejas y toma el control de las pestañas abiertas.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('pgu-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Al pedir un archivo: primero la red (saltándose la memoria del navegador); la copia es el respaldo.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.search) return;  // lo demás pasa directo
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const red = fetch(url.href, {cache: 'no-cache'}).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    const copia = await cache.match(e.request, {ignoreSearch: true});
    if (!copia) return red;                                   // primera vez: no hay copia, se espera la red
    e.waitUntil(red.catch(() => {}));                         // la descarga sigue y deja la copia al día
    const tarda = new Promise(ok => setTimeout(() => ok(copia), ESPERA_MS));
    return Promise.race([red.catch(() => copia), tarda]);     // sin internet o muy lento: copia guardada
  })());
});
