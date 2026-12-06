// Juegos Gratis Hoy — servidor sin dependencias.
// Uso: node server.js  (puerto 3000 por defecto, o PORT=xxxx)

const http = require('http');
const fs = require('fs');
const path = require('path');
const { fetchGamerPower, fetchEpic, fetchFreeToPlay, mergeEpic, STORES } = require('./src/sources');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const FREE_TTL = 10 * 60 * 1000; // 10 min
const F2P_TTL = 6 * 60 * 60 * 1000; // 6 h

const cache = { free: null, freeAt: 0, f2p: null, f2pAt: 0 };
let inflight = null;

async function buildFree() {
  const [gp, epic] = await Promise.allSettled([fetchGamerPower(), fetchEpic()]);
  const sources = {
    gamerpower: gp.status === 'fulfilled' ? 'ok' : String(gp.reason && gp.reason.message),
    epic: epic.status === 'fulfilled' ? 'ok' : String(epic.reason && epic.reason.message),
  };
  if (gp.status === 'rejected' && epic.status === 'rejected') {
    throw new Error('No se pudo contactar con ninguna fuente');
  }
  const gpGames = gp.status === 'fulfilled' ? gp.value : [];
  const epicData = epic.status === 'fulfilled' ? epic.value : { now: [], upcoming: [] };
  const now = Date.now();
  const games = mergeEpic(gpGames, epicData).filter((g) => !g.endsAt || Date.parse(g.endsAt) > now);
  return {
    updatedAt: new Date().toISOString(),
    sources,
    stores: STORES.map(({ id, name }) => ({ id, name })).concat({ id: 'otras', name: 'Otras' }),
    games,
    upcoming: epicData.upcoming,
  };
}

async function getFree(force) {
  if (!force && cache.free && Date.now() - cache.freeAt < FREE_TTL) return cache.free;
  if (!inflight) {
    inflight = buildFree()
      .then((data) => {
        cache.free = data;
        cache.freeAt = Date.now();
        return data;
      })
      .finally(() => {
        inflight = null;
      });
  }
  try {
    return await inflight;
  } catch (err) {
    if (cache.free) return { ...cache.free, stale: true }; // mejor datos viejos que nada
    throw err;
  }
}

async function getF2P() {
  if (cache.f2p && Date.now() - cache.f2pAt < F2P_TTL) return cache.f2p;
  const games = await fetchFreeToPlay();
  cache.f2p = { updatedAt: new Date().toISOString(), games };
  cache.f2pAt = Date.now();
  return cache.f2p;
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

function sendJSON(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function serveStatic(req, res, pathname) {
  const rel = pathname === '/' ? '/index.html' : decodeURIComponent(pathname);
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) return sendJSON(res, 403, { error: 'Prohibido' });
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('No encontrado');
    }
    const ext = path.extname(file);
    res.writeHead(200, {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.woff2' ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (pathname === '/api/free') return sendJSON(res, 200, await getFree(searchParams.has('refresh')));
    if (pathname === '/api/f2p') return sendJSON(res, 200, await getF2P());
    if (req.method !== 'GET' && req.method !== 'HEAD') return sendJSON(res, 405, { error: 'Método no permitido' });
    serveStatic(req, res, pathname);
  } catch (err) {
    sendJSON(res, 502, { error: err.message || 'Error al obtener los datos' });
  }
});

server.listen(PORT, () => {
  console.log(`\n  Juegos Gratis Hoy → http://localhost:${PORT}\n`);
  getFree().catch(() => {}); // precalentar la caché
});
