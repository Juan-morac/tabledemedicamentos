const CACHE = 'medicamentos-ev-shell-2026-12-13-2';
const SHELL = ['./', './index.html', './app.css', './app.js', './clinical.js', './infusion.js', './config.js', './manifest.json', './icon-192.png', './icon-512.png', './icon-180.png', './supabase.js'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => (key.startsWith('medicamentos-ev-shell-') && key !== CACHE) || key === 'herramienta-digital-ev-v12-branding-piloto-20260512').map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('message', event => { if (event.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  // No interceptar ni almacenar consultas, autenticación, datos personales o fichas.
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const base = new URL('./', self.location.href);
  const allowed = SHELL.map(path => new URL(path, base).pathname);
  if (event.request.mode !== 'navigate' && !allowed.includes(url.pathname)) return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok && response.type === 'basic') { const copy = response.clone(); event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy))); }
    return response;
  }).catch(() => caches.match(event.request).then(cached => cached || (event.request.mode === 'navigate' ? caches.match(new URL('./index.html', base)) : Response.error()))));
});
