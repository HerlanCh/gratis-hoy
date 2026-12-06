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

module.exports = { fetchGamerPower, fetchEpic, fetchFreeToPlay, mergeEpic, STORES };
