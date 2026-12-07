'use strict';

/* ================= Config ================= */

const STORE_HUES = {
  epic: '#3d4350', steam: '#1a66c2', gog: '#7b3fc4', prime: '#0e8fa3', itch: '#d0457f',
  indiegala: '#d96a12', ubisoft: '#2a8c4a', ea: '#5b6b7a', stove: '#8c5a3c', mobile: '#4f7a1f',
  console: '#2b4c7e', vr: '#5b5bd6', otras: '#7a7f87',
};
const SOON_MS = 48 * 3600e3;
const NEW_MS = 36 * 3600e3;
const REFRESH_MS = 30 * 60e3;
const F2P_PAGE = 48;

/* ================= Estado ================= */

const store = {
  get(k, d) { try { const v = localStorage.getItem('jg.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) {
    try { localStorage.setItem('jg.' + k, JSON.stringify(v)); } catch {}
    if (k === 'claimed' || k === 'stores') syncWorker();
  },
};

const state = {
  data: null,
  error: null,
  loading: true,
  stores: [],
  selStores: new Set(store.get('stores', [])),
  kind: store.get('kind', 'all'),
  sort: store.get('sort', 'ending'),
  q: '',
  claimed: store.get('claimed', {}),
  seen: store.get('seen', {}),
  notified: store.get('notified', {}),
  notify: store.get('notify', false),
  f2p: null, f2pError: null, f2pQ: '', f2pGenre: '', f2pPlat: '', f2pShown: F2P_PAGE,
  view: 'hoy',
};

/* ================= Utilidades ================= */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'USD' });
const fmtDate = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const fmtDay = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function remaining(ms) {
  if (ms <= 0) return 'terminado';
  const m = Math.floor(ms / 60e3), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (d >= 1) return `${d} d ${h % 24} h`;
  if (h >= 1) return `${h} h ${m % 60} min`;
  return `${Math.max(1, m)} min`;
}
function ago(iso) {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60e3);
  if (m < 1) return 'ahora mismo';
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`;
}
const storeName = (id) => (state.stores.find((s) => s.id === id) || { name: id }).name;
const hue = (id) => STORE_HUES[id] || STORE_HUES.otras;
const msLeft = (g) => (g.endsAt ? Date.parse(g.endsAt) - Date.now() : Infinity);
const isSoon = (g) => msLeft(g) < SOON_MS;
const isNew = (g) => g.startsAt && Date.now() - Date.parse(g.startsAt) < NEW_MS;
const icon = (id) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;

// "Epic Games · PC" sin repetir la tienda dentro de las plataformas ("VR · VR").
function storeLine(g) {
  const name = storeName(g.store);
  const plat = g.platforms.split(/,\s*/)
    .filter((p) => !/epic games store|^steam$|^gog|itch\.io/i.test(p))
    .map((p) => p.replace(/DRM-Free/i, 'Sin DRM'))
    .filter((p) => p.toLowerCase() !== name.toLowerCase());
  return plat.length ? `${name} · ${plat.join(', ')}` : name;
}

/* ================= Datos ================= */

// Con `node server.js` hay API propia (Epic con fecha exacta). En GitHub Pages no:
// entonces se consulta GamerPower y FreeToGame directamente desde el navegador.
let mode = location.hostname.endsWith('github.io') ? 'static' : 'auto'; // 'auto' | 'server' | 'static'
const S = window.JGShared;

async function getJSON(url, ms = 20000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
  const isJSON = (res.headers.get('content-type') || '').includes('json');
  if (!isJSON) { const e = new Error('Sin API'); e.noApi = true; throw e; }
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || `Error ${res.status}`);
  return body;
}

async function viaServerOr(path, direct) {
  if (mode !== 'static') {
    try {
      const body = await getJSON(path);
      mode = 'server';
      return body;
    } catch (err) {
      if (mode === 'server' && !err.noApi) throw err;
      mode = 'static';
    }
  }
  return direct();
}

const fetchFree = (force) => viaServerOr('api/free' + (force ? '?refresh=1' : ''), async () => {
  const [snap, live] = await Promise.all([
    getJSON('data/free.json?t=' + Math.floor(Date.now() / 600e3)).catch(() => null),
    getJSON(S.GP_URL).then(S.normalizeGP).catch(() => null),
  ]);
  if (!snap && !live) throw new Error('No se pudo contactar con las fuentes.');
  const now = Date.now();
  return {
    updatedAt: live ? new Date().toISOString() : snap.updatedAt,
    sources: {
      gamerpower: live ? 'ok' : 'snapshot',
      epic: snap ? snap.sources.epic : 'static',
      steam: snap ? snap.sources.steam : 'static',
    },
    snapshotAt: snap ? snap.updatedAt : null,
    stores: S.STORE_LIST,
    games: S.mergeSnapshot(live, snap),
    upcoming: ((snap && snap.upcoming) || []).filter((g) => Date.parse(g.startsAt) > now),
  };
});

const fetchF2P = () => viaServerOr('api/f2p', async () => ({
  updatedAt: new Date().toISOString(),
  games: S.normalizeF2P(await getJSON(S.F2P_URL, 25000)),
}));

async function loadFree(force) {
  state.loading = true;
  $('#refresh').classList.add('spinning');
  try {
    const body = await fetchFree(force);
    state.data = body;
    state.stores = body.stores;
    state.error = null;
    trackSeen(body.games);
  } catch (err) {
    state.error = navigator.onLine === false ? 'Sin conexión a internet.' : (err.name === 'TimeoutError' ? 'Las fuentes tardan demasiado en responder.' : err.message || 'No se pudieron cargar los juegos.');
  } finally {
    state.loading = false;
    $('#refresh').classList.remove('spinning');
    renderAll();
  }
}

async function loadF2P() {
  if (state.f2p) return;
  $('#catalog').innerHTML = skeletonRows(8);
  try {
    const body = await fetchF2P();
    state.f2p = body.games;
    const genres = [...new Set(body.games.map((g) => g.genre).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
    $('#f2p-genre').insertAdjacentHTML('beforeend', genres.map((g) => `<option>${esc(g)}</option>`).join(''));
  } catch (err) {
    state.f2pError = err.message || 'No se pudo cargar el catálogo.';
  }
  renderF2P();
}

// Historial local: qué juegos hemos visto, para avisar de nuevos y saber cuáles se te escaparon.
function trackSeen(games) {
  const firstRun = Object.keys(state.seen).length === 0;
  const fresh = [];
  const now = Date.now();
  for (const g of games) {
    if (!state.seen[g.id]) {
      state.seen[g.id] = { title: g.title, store: g.store, worth: g.worth, image: g.image, url: g.url, endsAt: g.endsAt, firstSeen: now };
      if (!firstRun) fresh.push(g);
    } else {
      state.seen[g.id].endsAt = g.endsAt;
      state.seen[g.id].lastSeen = now;
    }
  }
  for (const [id, s] of Object.entries(state.seen)) {
    if (now - s.firstSeen > 120 * 864e5) delete state.seen[id];
  }
  store.set('seen', state.seen);
  notifyFor(fresh, games);
  syncWorker();
}

/* ================= App instalable (service worker) ================= */

let swReg = null;
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').then((reg) => { swReg = reg; syncWorker(); }).catch(() => {});
}

// El service worker no puede leer localStorage: le dejamos lo que necesita para
// avisar en segundo plano sin repetir avisos (visto, reclamado, tiendas, avisos).
function syncWorker() {
  if (!('caches' in window)) return;
  const snapshot = {
    notify: state.notify,
    stores: [...state.selStores],
    seen: Object.keys(state.seen),
    claimed: Object.keys(state.claimed),
    notified: state.notified,
  };
  caches.open('jg-state').then((c) => c.put('state.json', new Response(JSON.stringify(snapshot), { headers: { 'Content-Type': 'application/json' } }))).catch(() => {});
}

// Comprobación periódica con la app cerrada (Chrome en Android, app instalada).
async function registerPeriodicCheck() {
  try {
    const reg = swReg || (await navigator.serviceWorker?.ready);
    if (!reg || !('periodicSync' in reg)) return false;
    const perm = await navigator.permissions.query({ name: 'periodic-background-sync' });
    if (perm.state !== 'granted') return false;
    await reg.periodicSync.register('jg-check', { minInterval: 4 * 3600e3 });
    return true;
  } catch { return false; }
}

/* ================= Avisos ================= */

function sendNote(title, body, g, tag) {
  const opts = { body, tag, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', data: { url: g.url } };
  // En Android sólo se puede notificar a través del service worker.
  if (swReg && swReg.showNotification) return swReg.showNotification(title, opts).catch(() => {});
  try {
    const n = new Notification(title, opts);
    n.onclick = () => { window.focus(); window.open(g.url, '_blank', 'noopener'); };
  } catch {}
}

function notifyFor(fresh, games) {
  if (!state.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  for (const g of fresh) {
    if (state.claimed[g.id] || !passesStore(g)) continue;
    sendNote(g.kind === 'temp' ? 'Gratis por tiempo limitado' : 'Nuevo juego gratis', `${g.title} · ${storeName(g.store)}${g.kind === 'temp' && g.endsAt ? ' · hasta ' + fmtDate.format(new Date(g.endsAt)) : ''}`, g, 'new-' + g.id);
    mark(g.id, 'new');
  }
  for (const g of games) {
    const left = msLeft(g);
    if (state.claimed[g.id] || !passesStore(g) || left > 24 * 3600e3 || wasNotified(g.id, 'soon')) continue;
    sendNote('Termina pronto', `${g.title} deja de estar gratis en ${remaining(left)}`, g, 'soon-' + g.id);
    mark(g.id, 'soon');
  }
  store.set('notified', state.notified);
}
const wasNotified = (id, what) => (state.notified[id] || []).includes(what);
const mark = (id, what) => { (state.notified[id] = state.notified[id] || []).push(what); };

async function toggleNotify() {
  if (!('Notification' in window)) {
    return toast(/iphone|ipad/i.test(navigator.userAgent)
      ? 'En iPhone, primero añade la app a la pantalla de inicio (Compartir → Añadir a inicio) y ábrela desde ahí.'
      : 'Este navegador no permite notificaciones.');
  }
  if (state.notify) {
    state.notify = false;
  } else {
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm !== 'granted') {
      toast('Permiso denegado. Actívalo en los ajustes del sitio (candado de la barra de direcciones).');
      state.notify = false;
    } else {
      state.notify = true;
      // No avisar de lo que ya está en pantalla como «nuevo»; sí de lo que termina en <24 h.
      for (const g of state.data?.games || []) mark(g.id, 'new');
      notifyFor([], state.data?.games || []);
      const bg = await registerPeriodicCheck();
      toast(bg
        ? 'Avisos activados, también con la app cerrada (el sistema decide cada cuánto revisa, normalmente varias veces al día).'
        : 'Avisos activados mientras la app esté abierta. Instálala en el móvil para recibirlos también en segundo plano.');
    }
  }
  store.set('notify', state.notify);
  syncWorker();
  renderNotifyBtn();
}

function renderNotifyBtn() {
  const b = $('#notify-btn');
  b.setAttribute('aria-pressed', String(state.notify));
  b.querySelector('span').textContent = state.notify ? 'Avisos activados' : 'Activar avisos';
  b.title = state.notify ? 'Desactivar avisos' : 'Avisarme de juegos nuevos y de los que terminan pronto';
}

/* ================= Filtros ================= */

const passesStore = (g) => state.selStores.size === 0 || state.selStores.has(g.store);

function visibleGames({ includeClaimed = false } = {}) {
  if (!state.data) return [];
  const q = state.q.trim().toLowerCase();
  let list = state.data.games.filter((g) =>
    passesStore(g) &&
    (state.kind === 'all' || g.kind === state.kind) &&
    (!q || g.title.toLowerCase().includes(q)) &&
    (includeClaimed || !state.claimed[g.id])
  );
  const by = {
    ending: (a, b) => msLeft(a) - msLeft(b) || (b.worth || 0) - (a.worth || 0),
    worth: (a, b) => (b.worth || 0) - (a.worth || 0),
    new: (a, b) => Date.parse(b.startsAt || 0) - Date.parse(a.startsAt || 0),
    popular: (a, b) => b.claims - a.claims,
  }[state.sort];
  return list.sort(by);
}

/* ================= Render: raíl ================= */

function renderStores() {
  const games = state.data?.games || [];
  const counts = {};
  for (const g of games) if (!state.claimed[g.id]) counts[g.store] = (counts[g.store] || 0) + 1;
  // Mostrar tiendas con ofertas, más las seleccionadas aunque hoy estén vacías.
  const ids = state.stores.map((s) => s.id).filter((id) => counts[id] || state.selStores.has(id));
  ids.sort((a, b) => (counts[b] || 0) - (counts[a] || 0));
  const list = $('#store-list');
  list.classList.toggle('filtering', state.selStores.size > 0);
  list.innerHTML = ids.length
    ? ids.map((id) => `
      <button type="button" class="store-btn" data-store="${id}" aria-pressed="${state.selStores.has(id)}" style="--store:${hue(id)}">
        <i class="sw" aria-hidden="true"></i><span class="nm">${esc(storeName(id))}</span>
        <span class="ct">${counts[id] || 0}</span>${icon('check').replace('<svg', '<svg class="tick"')}
      </button>`).join('')
    : `<p class="updated" style="text-align:left;padding:0 10px">${state.loading ? 'Cargando…' : 'Sin tiendas'}</p>`;
  $('#stores-all').hidden = state.selStores.size === 0;
}

function renderCounts() {
  const open = (state.data?.games || []).filter((g) => !state.claimed[g.id] && passesStore(g)).length;
  $('[data-count="hoy"]').textContent = state.data ? open : '';
  const mine = Object.keys(state.claimed).length;
  $('[data-count="mine"]').textContent = mine || '';
  document.title = open ? `(${open}) Juegos gratis hoy` : 'Juegos gratis hoy';
}

function renderUpdated() {
  const d = state.data;
  const txt = d ? `Actualizado ${ago(d.updatedAt)}${d.stale ? ' (sin conexión a las fuentes)' : ''}` : '';
  $('#updated').textContent = txt;
  $('#updated-inline').textContent = txt;
}

/* ================= Render: Hoy ================= */

function renderHeadline() {
  const h = $('#hoy-h'), sub = $('#hoy-sub');
  if (!state.data) {
    h.textContent = state.error ? 'No pudimos cargar los juegos' : 'Buscando juegos gratis…';
    sub.textContent = '';
    return;
  }
  const open = state.data.games.filter((g) => !state.claimed[g.id] && passesStore(g));
  const soon = open.filter(isSoon).length;
  const worth = open.filter((g) => g.kind === 'keep').reduce((t, g) => t + (g.worth || 0), 0);
  const claimedToday = state.data.games.filter((g) => state.claimed[g.id] && passesStore(g)).length;
  if (!open.length) {
    h.innerHTML = claimedToday ? 'Lo tienes todo: no queda nada por reclamar' : 'Hoy no hay juegos gratis en estas tiendas';
  } else {
    h.innerHTML = `Tienes <span class="n">${open.length}</span> ${open.length === 1 ? 'juego gratis' : 'juegos gratis'} por reclamar`;
  }
  const keep = open.filter((g) => g.kind === 'keep').length;
  const temp = open.length - keep;
  const bits = [];
  if (keep) bits.push(`${keep} para siempre`);
  if (temp) bits.push(`${plural(temp, 'temporal', 'temporales')}`);
  if (soon) bits.push(`<span class="soon-mark">${plural(soon, 'termina', 'terminan')} en menos de 48 h</span>`);
  if (worth) bits.push(`los que te quedas valen ${money.format(worth)}`);
  if (claimedToday) bits.push(`${plural(claimedToday, 'ya reclamado', 'ya reclamados')}`);
  if (state.selStores.size) bits.push(`filtrando ${plural(state.selStores.size, 'tienda', 'tiendas')}`);
  sub.innerHTML = bits.join(' · ');
}

function renderNotice() {
  const d = state.data, n = $('#notice');
  const msgs = [];
  if (state.error && d) msgs.push(`<b>No se pudo actualizar.</b> ${esc(state.error)} Mostrando los últimos datos cargados.`);
  if (d?.stale) msgs.push('<b>Las fuentes no responden.</b> Estos datos pueden estar desactualizados.');
  if (d && !['ok', 'static'].includes(d.sources.epic)) msgs.push('<b>Epic Games no respondió.</b> Puede faltar la fecha exacta de su juego gratis; el resto está al día.');
  if (d && d.sources.steam && !['ok', 'static'].includes(d.sources.steam)) msgs.push('<b>Steam no respondió.</b> Puede faltar algún fin de semana gratis.');
  if (d && d.sources.gamerpower === 'snapshot') msgs.push(`<b>GamerPower no respondió.</b> Mostrando la copia de ${ago(d.snapshotAt)}.`);
  else if (d && d.sources.gamerpower !== 'ok') msgs.push('<b>GamerPower no respondió.</b> Sólo se muestran las ofertas de Epic Games y Steam.');
  n.innerHTML = msgs.map((m) => `<p class="notice">${icon('alert')}<span>${m}</span></p>`).join('');
}

function couponHTML(g) {
  const left = msLeft(g);
  const soon = isSoon(g);
  const kind = g.kind === 'keep'
    ? `<span class="tag tag-keep" title="Lo reclamas una vez y queda en tu biblioteca para siempre">${icon('forever')}Tuyo para siempre</span>`
    : `<span class="tag tag-temp" title="Se puede jugar gratis durante un tiempo, pero no te lo quedas">${icon('clock')}Temporal</span>`;
  const temp = g.kind === 'temp';
  const label = (soon ? 'Termina pronto · ' : '') + (temp ? 'gratis para jugar hasta' : 'válido hasta');
  const valid = g.endsAt
    ? `<span class="valid-label">${label}</span><time datetime="${g.endsAt}">${esc(fmtDate.format(new Date(g.endsAt)))}${g.endsExact ? '' : ' aprox.'}</time><span class="count" data-ends="${g.endsAt}">${remaining(left)}</span>`
    : `<span class="valid-label">Válido hasta</span><span class="when">Sin fecha de fin</span><span class="count" title="La tienda no indica fecha: suele acabar cuando se agotan las claves">Hasta agotar</span>`;
  const steps = (g.instructions || '').split('\n').map((s) => s.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);
  const claims = g.claims ? `${g.claims >= 1000 ? (g.claims / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' mil' : g.claims} lo tienen` : '';
  return `
  <article class="coupon${soon ? ' is-soon' : ''}" data-id="${esc(g.id)}" style="--store:${hue(g.store)};view-transition-name:c${esc(g.id.replace(/[^a-z0-9]/gi, ''))}">
    <div class="coupon-body">
      <a class="coupon-art" href="${esc(g.url)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">
        <span class="fallback">${esc(g.title)}</span>
        ${g.image ? `<img src="${esc(g.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
      </a>
      <h3 class="coupon-title"><a href="${esc(g.url)}" target="_blank" rel="noopener">${esc(g.title)}</a></h3>
      <div class="price">
        ${g.worth >= 0.01 ? `<s aria-label="Precio normal ${money.format(g.worth)}">${money.format(g.worth)}</s>` : ''}
        <strong>Gratis</strong>
        ${kind}
      </div>
    </div>
    <div class="perf" aria-hidden="true">${icon('scissors').replace('<svg', '<svg class="cut"')}</div>
    <div class="stub">
      <p class="issuer"><i class="sw" aria-hidden="true"></i><span>${esc(storeLine(g))}</span>${isNew(g) ? '<span class="tag tag-new">Nuevo</span>' : ''}${claims ? `<span class="claims" title="Personas que lo han reclamado vía GamerPower">${claims}</span>` : ''}</p>
      <div class="valid">${valid}</div>
      <div class="actions">
        <a class="btn btn-primary" href="${esc(g.url)}" target="_blank" rel="noopener">${temp ? 'Jugar gratis' : 'Reclamar'} ${icon('external')}</a>
        <button type="button" class="btn btn-ghost" data-claim="${esc(g.id)}" title="${temp ? 'Marcar como jugado' : 'Marcar como reclamado'}">${icon('check')}${temp ? 'Ya lo jugué' : 'Ya lo tengo'}</button>
      </div>
    </div>
    ${g.description || steps.length ? `
    <details class="howto">
      <summary>${temp ? 'Cómo jugarlo' : 'Cómo reclamarlo'}<svg aria-hidden="true"><use href="#i-chevron"/></svg></summary>
      <div class="howto-body">
        ${g.description ? `<p>${esc(g.description)}</p>` : ''}
        ${steps.length ? `<ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
        <p class="src">Fuente: ${esc(g.source)}${g.kindInferred ? ' · tipo de oferta deducido de la descripción' : ''}</p>
      </div>
    </details>` : ''}
  </article>`;
}

function skeletonCoupons(n) {
  return Array.from({ length: n }, () => `
    <div class="coupon skel" aria-hidden="true"><div class="coupon-art"></div>
      <div class="coupon-body"><div class="bar" style="width:45%"></div><div class="bar" style="width:80%;height:20px"></div><div class="bar" style="width:35%;height:28px"></div></div>
      <div class="perf"></div><div class="stub"><div class="bar" style="width:60%"></div><div class="bar" style="height:40px"></div></div></div>`).join('');
}

function renderCoupons() {
  const el = $('#coupons');
  el.setAttribute('aria-busy', String(state.loading && !state.data));
  if (!state.data) {
    el.innerHTML = state.error
      ? `<div class="empty"><h3>No pudimos cargar los juegos</h3><p>${esc(state.error)} Comprueba tu conexión y vuelve a intentarlo.</p><button type="button" class="btn btn-primary" data-action="retry">${icon('refresh')}Reintentar</button></div>`
      : skeletonCoupons(6);
    return;
  }
  const list = visibleGames();
  if (!list.length) {
    const anyFilter = state.selStores.size || state.kind !== 'all' || state.q;
    el.innerHTML = anyFilter
      ? `<div class="empty"><h3>Nada coincide con estos filtros</h3><p>${state.kind === 'temp' ? 'Ahora mismo no hay ofertas temporales (fines de semana gratis). ' : ''}Prueba con otras tiendas o quita los filtros.</p><button type="button" class="btn btn-ghost" data-action="clear">${icon('x')}Quitar filtros</button></div>`
      : `<div class="empty"><h3>No queda nada por reclamar</h3><p>Has marcado todos los juegos gratis de hoy. Vuelve mañana o activa los avisos para enterarte cuando salga uno nuevo.</p><a class="btn btn-ghost" href="#cuponera">${icon('wallet')}Ver mi cuponera</a></div>`;
    return;
  }
  el.innerHTML = list.map(couponHTML).join('');
}

function renderUpcoming() {
  const up = (state.data?.upcoming || []).filter(passesStore);
  $('#upcoming').hidden = !up.length;
  $('#upcoming-list').innerHTML = up.map((g) => {
    const starts = Date.parse(g.startsAt);
    return `
    <article class="next-card" style="--store:${hue(g.store)}">
      <a class="coupon-art" href="${esc(g.url)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">
        <span class="fallback">${esc(g.title)}</span>
        ${g.image ? `<img src="${esc(g.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
      </a>
      <div class="next-body">
        <h3 class="coupon-title">${esc(g.title)}</h3>
        <div class="price">${g.worth >= 0.01 ? `<s>${money.format(g.worth)}</s>` : ''}<strong>Gratis</strong><span class="tag tag-keep">${icon('forever')}Tuyo para siempre</span></div>
        <p class="issuer"><i class="sw" aria-hidden="true"></i><span>${esc(storeName(g.store))}</span></p>
        <div class="valid">
          <span class="valid-label">Gratis desde</span>
          <time datetime="${g.startsAt}">${esc(fmtDate.format(new Date(starts)))}</time>
          <span class="count" data-ends="${g.startsAt}" data-prefix="en ">en ${remaining(starts - Date.now())}</span>
        </div>
        <p class="muted">Hasta ${esc(fmtDate.format(new Date(g.endsAt)))}.${g.mystery ? ' Epic revela el juego el mismo día.' : ''}</p>
      </div>
    </article>`;
  }).join('');
}

/* ================= Render: Línea de tiempo ================= */

function renderTimeline() {
  const el = $('#timeline');
  if (!state.data) { el.innerHTML = `<div class="empty" style="margin:16px">${state.error ? esc(state.error) : 'Cargando…'}</div>`; return; }
  const DAY = 864e5;
  const now = Date.now();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const games = visibleGames({ includeClaimed: true });
  const up = (state.data.upcoming || []).filter(passesStore);
  const rows = [...games.map((g) => ({ g })), ...up.map((g) => ({ g, next: true }))];
  if (!rows.length) {
    el.innerHTML = `<div class="empty" style="margin:16px"><h3>Nada que mostrar</h3><p>No hay ofertas con estos filtros.</p><button type="button" class="btn btn-ghost" data-action="clear">${icon('x')}Quitar filtros</button></div>`;
    return;
  }
  const ends = rows.map(({ g }) => (g.endsAt ? Date.parse(g.endsAt) : 0));
  const startTs = today.getTime() - 7 * DAY;
  const endTs = Math.min(Math.max(today.getTime() + 15 * DAY, ...ends.map((e) => e + 2 * DAY)), today.getTime() + 45 * DAY);
  const span = endTs - startTs;
  const pct = (t) => ((Math.min(Math.max(t, startTs), endTs) - startTs) / span) * 100;

  const days = [];
  for (let t = startTs; t < endTs; t += DAY) {
    const d = new Date(t);
    const wk = d.getDay() === 0 || d.getDay() === 6;
    days.push({ t, d, wk, month: d.getDate() === 1 });
  }
  const dayW = 100 / days.length;
  const head = days.map(({ t, d, wk, month }) =>
    `<div class="tl-day${wk ? ' wk' : ''}${month ? ' month' : ''}" style="left:${pct(t)}%;width:${dayW}%">${month ? d.toLocaleDateString('es-ES', { month: 'short' }) : d.toLocaleDateString('es-ES', { weekday: 'narrow' })}<b>${d.getDate()}</b></div>`
  ).join('');
  const cols = days.map(({ t, wk }) => `<div class="tl-col${wk ? ' wk' : ''}" style="left:${pct(t)}%;width:${dayW}%"></div>`).join('');

  rows.sort((a, b) => (a.next - b.next) || msLeft(a.g) - msLeft(b.g));
  const body = rows.map(({ g, next }) => {
    const s = g.startsAt ? Date.parse(g.startsAt) : now;
    const e = g.endsAt ? Date.parse(g.endsAt) : endTs;
    const l = pct(s), r = pct(e);
    const claimed = !!state.claimed[g.id];
    const cls = ['tl-bar', g.endsAt ? '' : 'open', next ? 'next' : '', claimed ? 'claimed' : ''].join(' ');
    let note;
    if (next) note = `empieza en ${remaining(s - now)}`;
    else if (claimed) note = g.kind === 'temp' ? 'jugado' : 'reclamado';
    else if (!g.endsAt) note = 'sin fecha de fin';
    else note = isSoon(g) ? `<span class="soon-mark">termina en ${remaining(e - now)}</span>` : `termina en ${remaining(e - now)}`;
    const nowPct = pct(now);
    const place = r <= 78 ? 'right' : l > 22 ? 'left' : 'on';
    const noteAt = place === 'right' ? r : place === 'left' ? l : Math.max(l, Math.min(nowPct, 70));
    const title = `${g.title} · ${storeName(g.store)} · ${g.startsAt ? 'desde ' + fmtDate.format(new Date(s)) : ''}${g.endsAt ? ' hasta ' + fmtDate.format(new Date(e)) : ''}`;
    return `
    <div class="tl-row${claimed ? ' is-claimed' : ''}" style="--store:${hue(g.store)}">
      <div class="tl-name"><a href="${esc(g.url)}" target="_blank" rel="noopener" title="${esc(title)}">${esc(g.title)}</a><span><i class="sw" aria-hidden="true"></i>${esc(storeName(g.store))}${g.kind === 'temp' ? ' · temporal' : ''}</span></div>
      <div class="tl-track">
        <div class="${cls}" style="left:${l}%;width:${Math.max(r - l, 0.6)}%" title="${esc(title)}"></div>
        <span class="tl-note${place === 'right' ? '' : ' ' + place}" style="left:${noteAt}%">${note}</span>
      </div>
    </div>`;
  }).join('');

  const legendStores = [...new Set(rows.map(({ g }) => g.store))];
  el.innerHTML = `
    <div class="tl-scroll"><div class="tl-grid" style="min-width:${innerWidth <= 860 ? 150 + days.length * 30 : 880}px">
      <div class="tl-head"><div class="lab">Juego</div><div class="tl-days">${head}</div></div>
      <div style="position:relative">
        <div style="position:absolute;inset:0 0 0 var(--tl-label, 240px);pointer-events:none" class="tl-colwrap">${cols}<div class="tl-now" style="left:${pct(now)}%"></div></div>
        ${body}
      </div>
    </div></div>
    <div class="tl-legend">
      ${legendStores.map((id) => `<span><i style="background:${hue(id)}"></i>${esc(storeName(id))}</span>`).join('')}
      <span><i class="next"></i>Próximamente</span><span><i class="open"></i>Sin fecha de fin</span>
    </div>`;
  // En pantallas estrechas, dejar «ahora» a la vista.
  const sc = el.querySelector('.tl-scroll');
  const nowEl = el.querySelector('.tl-now');
  if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = nowEl.getBoundingClientRect().left - sc.getBoundingClientRect().left - sc.clientWidth * 0.45;
}

/* ================= Render: Free-to-play ================= */

function skeletonRows(n) {
  return Array.from({ length: n }, () => `<div class="f2p skel" aria-hidden="true"><div class="bar" style="width:132px;height:74px"></div><div><div class="bar" style="width:60%;margin-bottom:8px"></div><div class="bar" style="width:90%"></div></div></div>`).join('');
}

function renderF2P() {
  const el = $('#catalog');
  if (state.f2pError) {
    el.innerHTML = `<div class="empty"><h3>No se pudo cargar el catálogo</h3><p>${esc(state.f2pError)}</p><button type="button" class="btn btn-primary" data-action="retry-f2p">${icon('refresh')}Reintentar</button></div>`;
    $('#f2p-more').hidden = true;
    return;
  }
  if (!state.f2p) return;
  const q = state.f2pQ.trim().toLowerCase();
  const list = state.f2p.filter((g) =>
    (!q || g.title.toLowerCase().includes(q)) &&
    (!state.f2pGenre || g.genre === state.f2pGenre) &&
    (!state.f2pPlat || g.platform.includes(state.f2pPlat))
  );
  if (!list.length) {
    el.innerHTML = `<div class="empty"><h3>Ningún free-to-play coincide</h3><p>Prueba con otro nombre o género.</p></div>`;
    $('#f2p-more').hidden = true;
    return;
  }
  el.innerHTML = list.slice(0, state.f2pShown).map((g) => `
    <a class="f2p" href="${esc(g.url)}" target="_blank" rel="noopener">
      <img src="${esc(g.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">
      <div>
        <h3>${esc(g.title)}</h3>
        <p class="meta">${esc(g.genre)} · ${esc(g.platform)}${g.publisher ? ' · ' + esc(g.publisher) : ''}</p>
      </div>
    </a>`).join('');
  const more = $('#f2p-more');
  more.hidden = list.length <= state.f2pShown;
  more.textContent = `Mostrar más (${list.length - state.f2pShown} restantes)`;
}

/* ================= Render: Mi cuponera ================= */

function renderMine() {
  const claimed = Object.entries(state.claimed).sort((a, b) => b[1].claimedAt - a[1].claimedAt);
  const saved = claimed.reduce((t, [, c]) => t + (c.worth || 0), 0);
  const activeIds = new Set((state.data?.games || []).map((g) => g.id));
  const now = Date.now();
  const missed = Object.entries(state.seen)
    .filter(([id, s]) => !state.claimed[id] && state.data && !activeIds.has(id) && (s.endsAt ? Date.parse(s.endsAt) < now : true) && !id.startsWith('epic-next'))
    .sort((a, b) => Date.parse(b[1].endsAt || 0) - Date.parse(a[1].endsAt || 0))
    .slice(0, 24);

  const kept = claimed.filter(([, c]) => !c.temp).length;
  const played = claimed.length - kept;
  const parts = [];
  if (kept) parts.push(`Has reclamado <b>${plural(kept, 'juego', 'juegos')}</b>${saved ? ` y te has ahorrado <b>${money.format(saved)}</b>` : ''}`);
  if (played) parts.push(`${kept ? 'has jugado' : 'Has jugado'} <b>${plural(played, 'oferta temporal', 'ofertas temporales')}</b>`);
  $('#mine-sub').innerHTML = claimed.length
    ? `${parts.join('; ')}. Se guarda sólo en este navegador.`
    : 'Cuando pulses «Ya lo tengo» en un cupón, aparecerá aquí con lo que te has ahorrado.';

  const slip = (id, c, missedSlip) => `
    <div class="slip${missedSlip ? ' missed' : ''}" style="--store:${hue(c.store)}">
      ${c.image ? `<img src="${esc(c.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'ph'}))">` : '<div class="ph"></div>'}
      <div>
        <h3>${esc(c.title)}</h3>
        <p>${esc(storeName(c.store))}${c.worth ? ' · ' + money.format(c.worth) : ''}${missedSlip ? ' · ' : ''}${missedSlip ? (c.endsAt ? 'terminó el ' + fmtDay.format(new Date(c.endsAt)) : 'ya no está disponible') : `<span class="nw">${fmtDay.format(new Date(c.claimedAt))}</span>`}</p>
        <span class="mini-stamp">${missedSlip ? 'Caducado' : c.temp ? 'Jugado' : 'Canjeado'}</span>
      </div>
      ${missedSlip ? '' : `<button type="button" class="btn btn-quiet" data-unclaim="${esc(id)}" title="Quitar de mi cuponera">${icon('undo')}<span class="sr-only">Quitar ${esc(c.title)}</span></button>`}
    </div>`;

  $('#mine').innerHTML = `
    ${claimed.length ? `<div class="ledger">${claimed.map(([id, c]) => slip(id, c, false)).join('')}</div>`
      : `<div class="empty"><h3>Tu cuponera está vacía</h3><p>Reclama un juego en su tienda y luego márcalo con «Ya lo tengo» para llevar la cuenta.</p><a class="btn btn-primary" href="#hoy">${icon('today')}Ver juegos de hoy</a></div>`}
    ${missed.length ? `<h2 class="ledger-h">Se te escaparon</h2><p>Ofertas que viste aquí y terminaron sin que las marcaras.</p><div class="ledger">${missed.map(([id, s]) => slip(id, s, true)).join('')}</div>` : ''}`;
}

/* ================= Acciones ================= */

function claim(id, el) {
  const g = state.data.games.find((x) => x.id === id);
  if (!g || state.claimed[id]) return;
  state.claimed[id] = { title: g.title, store: g.store, temp: g.kind === 'temp', worth: g.kind === 'temp' ? null : g.worth, image: g.image, url: g.url, endsAt: g.endsAt, claimedAt: Date.now() };
  store.set('claimed', state.claimed);

  const finish = () => withTransition(() => { renderAll(); });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (el && !reduce) {
    // Gesto firma: la tijera recorre la perforación, el talón se suelta y cae el sello.
    const perf = el.querySelector('.perf');
    el.style.setProperty('--w', el.offsetWidth + 'px');
    const sc = document.createElement('span');
    sc.className = 'scissor-run';
    sc.style.top = perf.offsetTop + 'px';
    sc.innerHTML = icon('scissors');
    const st = document.createElement('span');
    st.className = 'stamp';
    st.textContent = g.kind === 'temp' ? 'Jugado' : 'Canjeado';
    st.style.top = perf.offsetTop + 26 + 'px';
    el.append(sc, st);
    el.classList.add('clipping');
    setTimeout(finish, 1150);
  } else {
    finish();
  }
  toast(g.kind === 'temp' ? `«${g.title}» marcado como jugado.` : `«${g.title}» está en tu cuponera.`, { label: 'Deshacer', icon: 'undo', run: () => unclaim(id) });
}

function unclaim(id) {
  delete state.claimed[id];
  store.set('claimed', state.claimed);
  withTransition(renderAll);
}

function withTransition(fn) {
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(fn);
  else fn();
}

let toastTimer;
function toast(msg, action) {
  const t = $('#toast');
  clearTimeout(toastTimer);
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${icon(action.icon)}${esc(action.label)}</button>` : ''}`;
  t.hidden = false;
  if (action) t.querySelector('button').onclick = () => { action.run(); t.hidden = true; };
  toastTimer = setTimeout(() => { t.hidden = true; }, action ? 6000 : 4500);
}

function clearFilters() {
  state.selStores.clear(); state.kind = 'all'; state.q = '';
  $('#q').value = '';
  store.set('stores', []); store.set('kind', 'all');
  syncControls(); renderAll();
}

/* ================= Vistas ================= */

function setView() {
  const v = (location.hash || '#hoy').slice(1);
  state.view = ['hoy', 'linea', 'f2p', 'cuponera'].includes(v) ? v : 'hoy';
  $$('.view').forEach((s) => { s.hidden = s.dataset.view !== state.view; });
  $$('a[data-view]').forEach((a) => { if (a.dataset.view === state.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (state.view === 'f2p') loadF2P();
  renderView();
  window.scrollTo({ top: 0 });
}

function renderView() {
  if (state.view === 'hoy') { renderHeadline(); renderNotice(); renderCoupons(); renderUpcoming(); }
  if (state.view === 'linea') renderTimeline();
  if (state.view === 'f2p') renderF2P();
  if (state.view === 'cuponera') renderMine();
}

function renderAll() {
  renderStores(); renderCounts(); renderUpdated(); renderView();
}

function syncControls() {
  $$('#kind-seg button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.kind === state.kind)));
  $$('#f2p-plat button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.plat === state.f2pPlat)));
  $('#sort').value = state.sort;
}

// Teclado para grupos de radio (flechas).
function radioKeys(group, onPick) {
  group.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const btns = $$('button', group);
    const i = btns.indexOf(document.activeElement);
    const next = btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length];
    next.focus(); onPick(next);
  });
}

/* ================= Eventos ================= */

document.addEventListener('click', (e) => {
  const t = e.target.closest('button, a');
  if (!t) return;
  if (t.dataset.store) {
    const id = t.dataset.store;
    state.selStores.has(id) ? state.selStores.delete(id) : state.selStores.add(id);
    store.set('stores', [...state.selStores]);
    withTransition(renderAll);
  } else if (t.dataset.claim) {
    claim(t.dataset.claim, t.closest('.coupon'));
  } else if (t.dataset.unclaim) {
    unclaim(t.dataset.unclaim);
  } else if (t.dataset.action === 'retry') {
    loadFree(true);
  } else if (t.dataset.action === 'retry-f2p') {
    state.f2pError = null; loadF2P();
  } else if (t.dataset.action === 'clear') {
    clearFilters();
  }
});

$('#stores-all').addEventListener('click', () => { state.selStores.clear(); store.set('stores', []); withTransition(renderAll); });
$('#notify-btn').addEventListener('click', toggleNotify);
$('#refresh').addEventListener('click', () => loadFree(true));

const pickKind = (b) => { state.kind = b.dataset.kind; store.set('kind', state.kind); syncControls(); renderAll(); };
$('#kind-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pickKind(b); });
radioKeys($('#kind-seg'), pickKind);
$('#sort').addEventListener('change', (e) => { state.sort = e.target.value; store.set('sort', state.sort); withTransition(renderView); });
let qTimer;
$('#q').addEventListener('input', (e) => { clearTimeout(qTimer); qTimer = setTimeout(() => { state.q = e.target.value; renderView(); }, 120); });

const pickPlat = (b) => { state.f2pPlat = b.dataset.plat; state.f2pShown = F2P_PAGE; syncControls(); renderF2P(); };
$('#f2p-plat').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pickPlat(b); });
radioKeys($('#f2p-plat'), pickPlat);
$('#f2p-genre').addEventListener('change', (e) => { state.f2pGenre = e.target.value; state.f2pShown = F2P_PAGE; renderF2P(); });
$('#f2p-q').addEventListener('input', (e) => { clearTimeout(qTimer); qTimer = setTimeout(() => { state.f2pQ = e.target.value; state.f2pShown = F2P_PAGE; renderF2P(); }, 120); });
$('#f2p-more').addEventListener('click', () => { state.f2pShown += F2P_PAGE; renderF2P(); });

window.addEventListener('hashchange', setView);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.data && Date.now() - Date.parse(state.data.updatedAt) > 10 * 60e3) loadFree();
});

// Cuentas atrás en vivo.
setInterval(() => {
  $$('[data-ends]').forEach((el) => { el.textContent = (el.dataset.prefix || '') + remaining(Date.parse(el.dataset.ends) - Date.now()); });
  renderUpdated();
}, 30e3);
setInterval(() => loadFree(), REFRESH_MS);

/* ================= Inicio ================= */

syncControls();
renderNotifyBtn();
setView();
loadFree();
