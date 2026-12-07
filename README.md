# Gratis hoy

Tablero personal con los **juegos gratis de hoy** en todas las tiendas: cuál es, en qué tienda, si es **tuyo para siempre** o **temporal**, cuánto tiempo queda y dónde reclamarlo.

## Arrancar

```bash
node server.js
```

Abre http://localhost:3000. No hace falta `npm install`: sólo usa Node (v18 o superior).
Para usar otro puerto: `PORT=8080 node server.js` (en PowerShell: `$env:PORT=8080; node server.js`).

## En el celular (sin servidor)

La web también funciona **sin `server.js`**: si no encuentra la API, consulta GamerPower y FreeToGame directamente desde el navegador. Por eso se puede publicar gratis en **GitHub Pages** (con HTTPS) y usarla desde el móvil con el PC apagado.

- Cada `push` a `main` publica la carpeta `public/` mediante [.github/workflows/pages.yml](.github/workflows/pages.yml).
- **Instalar en Android (Chrome):** abre la web → menú ⋮ → «Instalar app» / «Añadir a pantalla de inicio».
- **Instalar en iPhone (Safari):** botón Compartir → «Añadir a pantalla de inicio». Las notificaciones en iPhone solo funcionan con la app instalada así.
- **Sin conexión:** muestra los últimos datos cargados.
- **Avisos con la app cerrada:** en Android, con la app instalada, Chrome la revisa en segundo plano varias veces al día (el sistema decide la frecuencia). En iPhone solo avisa con la app abierta.

Steam y Epic no dejan que un navegador los consulte directamente (CORS). Por eso GitHub Actions genera cada 2 horas `public/data/free.json` con la hora exacta de Epic, sus próximos juegos gratis y los fines de semana gratis de Steam ([scripts/build-data.js](scripts/build-data.js)); el celular combina esa copia con GamerPower en vivo. GitHub pausa las tareas programadas de un repositorio tras 60 días sin actividad: si pasa, reactívala en la pestaña Actions.

## Qué muestra

| Vista | Para qué |
|---|---|
| **Hoy** | Cupones de los juegos gratis activos, ordenados por los que terminan antes. Debajo, **Próximamente gratis** (el siguiente juego de Epic, con cuenta atrás). |
| **Línea de tiempo** | Una barra por oferta, desde que empezó hasta que caduca, con la línea de «ahora». |
| **Free-to-play** | Más de 400 juegos que siempre son gratis, con búsqueda, género y plataforma. |
| **Mi cuponera** | Lo que marcaste como «Ya lo tengo», cuánto te has ahorrado y lo que **se te escapó**. |

- **Tuyo para siempre**: lo reclamas una vez y queda en tu biblioteca.
- **Temporal**: se juega gratis un tiempo pero no te lo quedas, como los **fines de semana gratis de Steam** (p. ej. Fallout 76). El botón es «Jugar gratis», se marca con «Ya lo jugué» y no suma a lo ahorrado.
- **Termina pronto** (amarillo): caduca en menos de 48 h.
- **Hasta agotar**: la tienda no da fecha de fin (suele acabar cuando se agotan las claves).

Los filtros de tienda, «reclamados» y avisos se guardan en tu navegador (localStorage).

## Avisos

El botón **Activar avisos** pide permiso de notificaciones. Mientras la página esté abierta (aunque sea en otra pestaña) te avisa de juegos nuevos y de los que caducan en menos de 24 h. Se actualiza sola cada 30 minutos.

## Fuentes de datos

- [GamerPower API](https://www.gamerpower.com/api-read): regalos de Epic, Steam, GOG, itch.io, IndieGala, Prime, móvil…
- Epic Games Store (`freeGamesPromotions`): fecha exacta del juego gratis de la semana y del siguiente.
- Steam (destacados «Free Weekend» de la tienda y sus eventos): fines de semana gratis. Si el juego no publica la fecha, se estima con el horario habitual de Steam (jueves → lunes, 17:00 UTC) y se marca «aprox.».
- [FreeToGame API](https://www.freetogame.com/api-doc): catálogo free-to-play.

El servidor guarda las respuestas en caché (10 min para ofertas, 6 h para free-to-play) y, si una fuente falla, muestra el resto con un aviso.

En GamerPower, la clasificación «temporal» se deduce del texto de la oferta («free weekend», «play for free until…»), así que en algún caso raro podría fallar; el cupón lo indica en «Cómo reclamarlo».

## Estructura

```
server.js          servidor HTTP + API /api/free y /api/f2p (opcional)
src/sources.js     lectura de las fuentes en el servidor (Epic incluido)
public/            la web: index.html, styles.css, app.js, fuente Archivo
public/shared.js   normalización de datos compartida (servidor, web y service worker)
public/sw.js       service worker: app instalable, modo sin conexión, avisos en segundo plano
public/manifest.webmanifest, public/icons/   datos e iconos de la app instalable
```
