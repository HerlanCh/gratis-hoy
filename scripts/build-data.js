// Genera public/data/free.json: una instantánea con todas las fuentes (GamerPower,
// Epic con hora exacta y próximos, fines de semana gratis de Steam).
// La ejecuta GitHub Actions cada 2 horas para que la versión publicada en
// GitHub Pages tenga los datos que un navegador no puede leer por su cuenta (CORS).
// Uso local: node scripts/build-data.js

const fs = require('fs');
const path = require('path');
const { buildFree } = require('../src/sources');

(async () => {
  const data = await buildFree();
  const out = path.join(__dirname, '..', 'public', 'data', 'free.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(data));
  const temp = data.games.filter((g) => g.kind === 'temp').length;
  console.log(`free.json: ${data.games.length} juegos (${temp} temporales), ${data.upcoming.length} próximos`, data.sources);
  // Si todas las fuentes fallan, buildFree lanza error y el workflow no publica datos vacíos.
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
