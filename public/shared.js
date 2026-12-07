// Normalización de datos compartida entre el servidor (Node), la web y el service worker.
(function (root) {
  'use strict';

  const GP_URL = 'https://www.gamerpower.com/api/giveaways?type=game&sort-by=date';
  const F2P_URL = 'https://www.freetogame.com/api/games?sort-by=popularity';

  const STORES = [
    { id: 'epic', name: 'Epic Games', match: /epic games/i },
    { id: 'steam', name: 'Steam', match: /\bsteam\b/i },
    { id: 'gog', name: 'GOG', match: /\bgog\b/i },
    { id: 'prime', name: 'Prime Gaming', match: /prime gaming|amazon/i },
    { id: 'itch', name: 'itch.io', match: /itch\.io/i },
    { id: 'indiegala', name: 'IndieGala', match: /indiegala/i },
    { id: 'ubisoft', name: 'Ubisoft', match: /ubisoft|uplay/i },
    { id: 'ea', name: 'EA App', match: /\bea app\b|\borigin\b|electronic arts/i },
    { id: 'stove', name: 'Stove', match: /\bstove\b/i },
    { id: 'mobile', name: 'Móvil', match: /android|ios|\bmobile\b|google play|app store/i },
    { id: 'console', name: 'Consola', match: /playstation|xbox|nintendo|switch/i },
    { id: 'vr', name: 'VR', match: /\bvr\b|rift|quest|oculus/i },
  ];
  const STORE_LIST = STORES.map(({ id, name }) => ({ id, name })).concat({ id: 'otras', name: 'Otras' });

  function detectStore(gp) {
    // El paréntesis del título suele nombrar la tienda: "Juego (Epic Games) Giveaway"
    const paren = (gp.title.match(/\(([^)]+)\)[^()]*$/) || [])[1] || '';
    for (const text of [paren, gp.platforms || '', gp.description || '']) {
      for (const s of STORES) if (s.match.test(text)) return s.id;
    }
    if (/drm-free/i.test(gp.platforms || '')) return 'indiegala';
    return 'otras';
  }

  function cleanTitle(title) {
    return title
      .replace(/\s*(key\s+)?giveaway\s*$/i, '')
      .replace(/\s*\([^)]*\)\s*$/, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

  // "Free weekend", "play for free until..." => se juega gratis un tiempo, no te lo quedas.
  const TEMP_RX = /free\s*weekend|play\s+(it\s+)?(for\s+)?free\s+(this\s+weekend|until|for\s+a\s+limited)|free\s+trial|free\s+play\s+days|fin de semana gratis|try (it )?for free/i;

  function parseWorth(w) {
    if (!w || /n\/a/i.test(w)) return null;
    const n = parseFloat(String(w).replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) && n >= 0.01 ? n : null;
  }

  function parseGPDate(d) {
    if (!d || /n\/a/i.test(d)) return null;
    const t = Date.parse(d.replace(' ', 'T') + 'Z');
    return Number.isFinite(t) ? new Date(t).toISOString() : null;
  }

  function normalizeGP(list) {
    if (!Array.isArray(list)) return [];
    const now = Date.now();
    return list
      .filter((g) => !g.status || /active/i.test(g.status))
      .map((g) => ({
        id: `gp-${g.id}`,
        title: cleanTitle(g.title),
        store: detectStore(g),
        platforms: g.platforms || '',
        kind: TEMP_RX.test(`${g.title} ${g.description || ''}`) ? 'temp' : 'keep',
        kindInferred: true,
        worth: parseWorth(g.worth),
        image: g.image || g.thumbnail,
        description: g.description || '',
        instructions: (g.instructions || '').replace(/\r/g, ''),
        url: g.open_giveaway_url || g.open_giveaway || g.gamerpower_url,
        startsAt: parseGPDate(g.published_date),
        endsAt: parseGPDate(g.end_date),
        endsExact: false,
        claims: Number(g.users) || 0,
        source: 'GamerPower',
      }))
      .filter((g) => !g.endsAt || Date.parse(g.endsAt) > now);
  }

  function normalizeF2P(list) {
    if (!Array.isArray(list)) return [];
    return list.map((g) => ({
      id: `f2p-${g.id}`,
      title: g.title,
      image: g.thumbnail,
      genre: (g.genre || '').trim(),
      platform: /browser/i.test(g.platform) ? 'Navegador' : /,/.test(g.platform) ? 'PC y navegador' : 'PC',
      publisher: g.publisher,
      released: g.release_date,
      url: g.game_url,
    }));
  }

  // Versión publicada (sin servidor): combina la instantánea que GitHub Actions
  // genera cada 2 h (Epic exacto, próximos, fines de semana de Steam) con
  // GamerPower en vivo, que es lo único que el navegador puede leer directamente.
  function mergeSnapshot(live, snap) {
    const now = Date.now();
    const alive = (g) => !g.endsAt || Date.parse(g.endsAt) > now;
    const snapGames = (snap && snap.games) || [];
    if (!live) return snapGames.filter(alive);
    const byId = new Map(snapGames.map((g) => [g.id, g]));
    // La instantánea manda en los de GamerPower que Epic corrigió (hora exacta, enlace directo).
    const games = live.map((g) => (byId.get(g.id) && byId.get(g.id).endsExact ? byId.get(g.id) : g));
    for (const g of snapGames) if (!g.id.startsWith('gp-')) games.push(g);
    return games.filter(alive);
  }

  const api = { mergeSnapshot, GP_URL, F2P_URL, STORES, STORE_LIST, detectStore, cleanTitle, norm, TEMP_RX, parseWorth, parseGPDate, normalizeGP, normalizeF2P };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JGShared = api;
})(typeof self !== 'undefined' ? self : this);
