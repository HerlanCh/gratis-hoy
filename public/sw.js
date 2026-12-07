// Service worker de «Gratis hoy»: app instalable, funciona sin conexión con los
// últimos datos y, en Android con la app instalada, revisa en segundo plano.
importScripts('shared.js');

const VERSION = 'jg-v2';
const SHELL = [
  './', 'index.html', 'styles.css', 'app.js', 'shared.js', 'manifest.webmanifest',
  'fonts/archivo-latin.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/badge-96.png',
];
const DATA_HOSTS = ['www.gamerpower.com', 'www.freetogame.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('jg-v') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Red primero (datos siempre frescos), caché si no hay conexión.
async function networkFirst(req) {
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin || DATA_HOSTS.includes(url.hostname)) e.respondWith(networkFirst(req));
});

// ---------- Revisión en segundo plano ----------

async function readState() {
  const res = await (await caches.open('jg-state')).match('state.json');
  return res ? res.json() : null;
}
async function writeState(s) {
  const c = await caches.open('jg-state');
  await c.put('state.json', new Response(JSON.stringify(s), { headers: { 'Content-Type': 'application/json' } }));
}

function left(ms) {
  const h = Math.floor(ms / 3600e3);
  return h >= 1 ? `${h} h` : `${Math.max(1, Math.floor(ms / 60e3))} min`;
}

async function backgroundCheck() {
  const s = await readState();
  if (!s || !s.notify) return;
  const J = self.JGShared;
  const [snap, live] = await Promise.all([
    fetch('data/free.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch(J.GP_URL).then((r) => r.json()).then(J.normalizeGP).catch(() => null),
  ]);
  if (!snap && !live) return;
  const games = J.mergeSnapshot(live, snap);
  const seen = new Set(s.seen || []);
  const claimed = new Set(s.claimed || []);
  const stores = new Set(s.stores || []);
  const notified = s.notified || {};
  const ok = (g) => !claimed.has(g.id) && (stores.size === 0 || stores.has(g.store));
  const was = (id, what) => (notified[id] || []).includes(what);
  const mark = (id, what) => { (notified[id] = notified[id] || []).push(what); };
  const notes = [];

  for (const g of games) {
    if (!seen.has(g.id) && ok(g) && !was(g.id, 'new')) {
      notes.push([g.kind === 'temp' ? 'Gratis por tiempo limitado' : 'Nuevo juego gratis', g.title, g, 'new']);
      mark(g.id, 'new');
    }
    const ms = g.endsAt ? Date.parse(g.endsAt) - Date.now() : Infinity;
    if (ms < 24 * 3600e3 && ok(g) && !was(g.id, 'soon')) {
      notes.push(['Termina pronto', `${g.title} deja de estar gratis en ${left(ms)}`, g, 'soon']);
      mark(g.id, 'soon');
    }
  }
  for (const [title, body, g, what] of notes.slice(0, 5)) {
    await self.registration.showNotification(title, {
      body, tag: `${what}-${g.id}`, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', data: { url: g.url },
    });
  }
  games.forEach((g) => seen.add(g.id));
  await writeState({ ...s, seen: [...seen], notified });
}

self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'jg-check') e.waitUntil(backgroundCheck().catch(() => {}));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data && e.notification.data.url;
  e.waitUntil(self.clients.openWindow(url || './'));
});
