// Guarda o app para abrir mesmo com sinal ruim e mostra os avisos.
const VERSAO = '20261231134648';
const CAIXA = `pelada-${VERSAO}`;
const BASE = new URL('./', self.location).pathname;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CAIXA).then((c) => c.addAll([BASE, `${BASE}icone-192.png`])).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('pelada-') && k !== CAIXA).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  // Página: sempre a mais nova; a guardada só entra sem internet.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(CAIXA).then((c) => c.put(BASE, k)); } return r; }).catch(() => caches.match(BASE)));
    return;
  }
  // Arquivos do app têm nome único por versão: podem vir direto do que está guardado.
  if (u.pathname.startsWith(`${BASE}_expo/`) || u.pathname.startsWith(`${BASE}assets/`)) {
    e.respondWith(caches.match(e.request).then((g) => g || fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(CAIXA).then((c) => c.put(e.request, k)); } return r; })));
  }
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { d = { titulo: 'Tinder da Pelada', corpo: 'Você tem um aviso novo.' }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Tinder da Pelada', { body: d.corpo || '', icon: `${BASE}icone-192.png`, badge: `${BASE}icone-192.png`, lang: 'pt-BR', tag: d.id ? `aviso-${d.id}` : undefined, data: { link: d.link || '/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const link = e.notification.data?.link || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (cs) => {
    const c = cs.find((x) => new URL(x.url).pathname.startsWith(BASE));
    if (c) { await c.focus(); c.postMessage({ tipo: 'abrir', link }); return; }
    await self.clients.openWindow(BASE + link.replace(/^\//, ''));
  }));
});
