// Archivo que permite abrir la app SIN INTERNET después de la primera visita.
// Si cambias la app, sube el número de versión (pgu-v1 -> pgu-v2).
const CACHE = 'pgu-v1';
const ARCHIVOS = ['./', 'index.html', 'escudo.png', 'manifest.webmanifest',
                  'icono-180.png', 'icono-192.png', 'icono-512.png'];

// Al instalar: guarda una copia de todos los archivos.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

// Al activar: borra copias de versiones viejas.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('pgu-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Al pedir un archivo: responde YA con la copia (rápido aunque la señal sea mala)
// y, por detrás, la actualiza para la próxima vez.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const copia = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (copia) { e.waitUntil(red.catch(() => {})); return copia; }
    return red;
  }));
});
