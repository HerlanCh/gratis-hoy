// Fuentes de datos: GamerPower (regalos de todas las tiendas), Epic Games Store
// (gratis ahora y próximamente, con fechas exactas) y FreeToGame (free-to-play).

const UA = 'Mozilla/5.0 (compatible; JuegosGratisHoy/1.0)';

async function getJSON(url, timeoutMs = 15000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${new URL(url).host}`);
  return res.json();
}

const { GP_URL, F2P_URL, STORES, norm, normalizeGP, normalizeF2P } = require('../public/shared.js');

// ---------- GamerPower ----------

async function fetchGamerPower() {
  return normalizeGP(await getJSON(GP_URL));
}

// ---------- Epic Games Store ----------

function epicSlug(el) {
  const fromOffer = el.offerMappings && el.offerMappings.find((m) => m.pageSlug);
  const fromCatalog = el.catalogNs && el.catalogNs.mappings && el.catalogNs.mappings.find((m) => m.pageSlug);
  const slug = (fromOffer && fromOffer.pageSlug) || (fromCatalog && fromCatalog.pageSlug) || el.productSlug || el.urlSlug;
  return slug ? String(slug).replace(/\/home$/, '') : null;
}

function epicImage(el) {
  const prefer = ['OfferImageWide', 'DieselStoreFrontWide', 'featuredMedia', 'Thumbnail', 'OfferImageTall'];
  for (const type of prefer) {
    const img = (el.keyImages || []).find((k) => k.type === type && k.url);
    // El CDN de Epic acepta redimensionado: evita descargar imágenes de 2560 px.
    if (img) return /epicgames\.com/.test(img.url) && !img.url.includes('?') ? `${img.url}?w=720&h=405&resize=1&quality=medium` : img.url;
  }
  return null;
}

async function fetchEpic() {
  const data = await getJSON(
    'https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=es-ES&country=US&allowCountries=US'
  );
  const els = (data && data.data && data.data.Catalog && data.data.Catalog.searchStore.elements) || [];
  const now = [];
  const upcoming = [];
  for (const el of els) {
    const promos = el.promotions;
    if (!promos) continue;
    const original = el.price && el.price.totalPrice ? el.price.totalPrice.originalPrice / 100 : null;
    const slug = epicSlug(el);
    const mystery = /mystery game/i.test(el.title);
    const base = {
      title: mystery ? 'Juego misterioso' : el.title,
      mystery,
      store: 'epic',
      platforms: 'PC, Epic Games Store',
      kind: 'keep',
      kindInferred: false,
      worth: original && original > 0 ? original : null,
      image: epicImage(el),
      description: el.description && el.description !== el.title ? el.description : '',
      instructions: '1. Abre la página de la tienda.\n2. Inicia sesión en tu cuenta de Epic Games.\n3. Pulsa «Obtener» y confirma el pedido a 0 €.',
      url: slug ? `https://store.epicgames.com/es-ES/p/${slug}` : 'https://store.epicgames.com/es-ES/free-games',
      endsExact: true,
      claims: 0,
      source: 'Epic Games Store',
    };
    const cur = (promos.promotionalOffers || []).flatMap((p) => p.promotionalOffers || []);
    const next = (promos.upcomingPromotionalOffers || []).flatMap((p) => p.promotionalOffers || []);
    const freeNow = cur.find((o) => o.discountSetting && o.discountSetting.discountPercentage === 0);
    const freeNext = next.find((o) => o.discountSetting && o.discountSetting.discountPercentage === 0);
    if (freeNow && el.price.totalPrice.discountPrice === 0) {
      now.push({ ...base, id: `epic-${el.id}`, startsAt: freeNow.startDate, endsAt: freeNow.endDate });
    } else if (freeNext) {
      upcoming.push({ ...base, id: `epic-next-${el.id}`, startsAt: freeNext.startDate, endsAt: freeNext.endDate });
    }
  }
  return { now, upcoming };
}

// ---------- Steam: fines de semana gratis ----------
// Steam los anuncia en los destacados de su tienda («Free Weekend»). Se juegan
// gratis unos días pero no te los quedas: son ofertas temporales.

const STEAM = 'https://store.steampowered.com';

// Horario habitual de Steam si el juego no publica su evento: jueves → lunes, 17:00 UTC.
function usualWeekend(now = new Date()) {
  const at = (d, dow, back) => {
    const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 17));
    let diff = (dow - x.getUTCDay() + 7) % 7;
    if (back) diff = diff === 0 && x <= d ? 0 : diff - 7;
    else if (diff === 0 && x <= d) diff = 7;
    x.setUTCDate(x.getUTCDate() + diff);
    return x;
  };
  return { startsAt: at(now, 4, true).toISOString(), endsAt: at(now, 1, false).toISOString() };
}

async function steamFreeWindow(appid) {
  try {
    const j = await getJSON(`${STEAM}/events/ajaxgetadjacentpartnerevents/?appid=${appid}&count_before=0&count_after=15&lang_list=0`);
    const now = Date.now() / 1000;
    const ev = (j.events || []).find((e) =>
      /free\s*(weekend|to play|play)|play for free/i.test(e.event_name) &&
      e.rtime32_start_time <= now && e.rtime32_end_time > now);
    if (ev) return { startsAt: new Date(ev.rtime32_start_time * 1000).toISOString(), endsAt: new Date(ev.rtime32_end_time * 1000).toISOString(), exact: true };
  } catch {}
  return { ...usualWeekend(), exact: false };
}

async function fetchSteamFreeWeekends() {
  const feat = await getJSON(`${STEAM}/api/featuredcategories?cc=us&l=english`);
  const ids = new Set();
  for (const [key, cat] of Object.entries(feat)) {
    if (!/^\d+$/.test(key) || !cat || !cat.items) continue;
    for (const it of cat.items) {
      const m = /free weekend/i.test(it.name) && /\/app\/(\d+)/.exec(it.url || '');
      if (m) ids.add(m[1]);
    }
  }
  const out = [];
  for (const appid of ids) {
    const det = await getJSON(`${STEAM}/api/appdetails?appids=${appid}&cc=us&l=spanish`).catch(() => null);
    const d = det && det[appid] && det[appid].success ? det[appid].data : null;
    if (!d) continue;
    const win = await steamFreeWindow(appid);
    const p = d.price_overview;
    const sale = p && p.discount_percent > 0 ? ` Además está rebajado un ${p.discount_percent} % (${p.final_formatted}) por si quieres quedártelo.` : '';
    out.push({
      id: `steam-fw-${appid}`,
      title: d.name,
      store: 'steam',
      platforms: 'PC, Steam',
      kind: 'temp',
      kindInferred: false,
      worth: p ? p.initial / 100 : null,
      image: d.header_image,
      description: `Fin de semana gratis en Steam: puedes jugarlo gratis hasta que termine la promoción, pero no se queda en tu biblioteca.${sale}`,
      instructions: '1. Abre la página del juego en Steam.\n2. Pulsa «Jugar» o «Instalar» mientras dure la promoción.\n3. Al terminar ya no podrás jugarlo salvo que lo compres; tu progreso se conserva.',
      url: `${STEAM}/app/${appid}/`,
      startsAt: win.startsAt,
      endsAt: win.endsAt,
      endsExact: win.exact,
      claims: 0,
      source: 'Steam (Free Weekend)',
    });
  }
  return out;
}

// ---------- FreeToGame ----------

async function fetchFreeToPlay() {
  return normalizeF2P(await getJSON(F2P_URL, 20000));
}

// ---------- Agregado ----------

function mergeEpic(gpGames, epic) {
  const byTitle = new Map(gpGames.map((g) => [norm(g.title), g]));
  const out = [...gpGames];
  for (const e of epic.now) {
    const match = byTitle.get(norm(e.title));
    if (match) {
      // Epic da la fecha exacta y el enlace directo a su tienda.
      Object.assign(match, {
        startsAt: e.startsAt,
        endsAt: e.endsAt,
        endsExact: true,
        url: e.url,
        worth: match.worth || e.worth,
        kind: 'keep',
        kindInferred: false,
        source: 'Epic Games Store + GamerPower',
      });
    } else {
      out.push(e);
    }
  }
  return out;
}

// Todo junto: lo que usan el servidor local y la instantánea de GitHub Actions.
async function buildFree() {
  const [gp, epic, steam] = await Promise.allSettled([fetchGamerPower(), fetchEpic(), fetchSteamFreeWeekends()]);
  const status = (r) => (r.status === 'fulfilled' ? 'ok' : String(r.reason && r.reason.message));
  if (gp.status === 'rejected' && epic.status === 'rejected' && steam.status === 'rejected') {
    throw new Error('No se pudo contactar con ninguna fuente');
  }
  const epicData = epic.status === 'fulfilled' ? epic.value : { now: [], upcoming: [] };
  const games = mergeEpic(gp.status === 'fulfilled' ? gp.value : [], epicData)
    .concat(steam.status === 'fulfilled' ? steam.value : [])
    .filter((g) => !g.endsAt || Date.parse(g.endsAt) > Date.now());
  return {
    updatedAt: new Date().toISOString(),
    sources: { gamerpower: status(gp), epic: status(epic), steam: status(steam) },
    stores: require('../public/shared.js').STORE_LIST,
    games,
    upcoming: epicData.upcoming,
  };
}

module.exports = { fetchGamerPower, fetchEpic, fetchSteamFreeWeekends, fetchFreeToPlay, mergeEpic, buildFree, STORES };
