---
name: Gratis Hoy
description: La cuponera personal de juegos gratis; cada oferta es un cupón que se recorta antes de que caduque.
colors:
  flyer-red: "#c42420"
  flyer-red-deep: "#a51c19"
  red-ink: "#b3201c"
  on-red: "#ffffff"
  on-red-soft: "#ffe1de"
  soon-yellow: "#ffd23f"
  ink: "#16181d"
  ink-2: "#464b55"
  ink-3: "#636975"
  counter-grey: "#e4e7eb"
  counter-grey-2: "#d6dae0"
  coupon-stock: "#ffffff"
  perforation: "#b4bac4"
  rule-line: "#d3d7dd"
  store-epic: "#3d4350"
  store-steam: "#1a66c2"
  store-gog: "#7b3fc4"
  store-prime: "#0e8fa3"
  store-itch: "#d0457f"
  store-indiegala: "#d96a12"
  store-ubisoft: "#2a8c4a"
  store-ea: "#5b6b7a"
  store-stove: "#8c5a3c"
  store-mobile: "#4f7a1f"
  store-console: "#2b4c7e"
  store-vr: "#5b5bd6"
  store-otras: "#7a7f87"
typography:
  display:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(27px, 2.9vw, 40px)"
    fontWeight: 780
    lineHeight: 1.08
    letterSpacing: "-0.012em"
    fontVariation: "'wdth' 78"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 780
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 82"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 780
    lineHeight: 1.12
    fontVariation: "'wdth' 84"
  gratis:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "38px"
    fontWeight: 900
    lineHeight: 0.9
    letterSpacing: "0.01em"
    fontVariation: "'wdth' 62"
  stamp:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 900
    letterSpacing: "0.06em"
    fontVariation: "'wdth' 66"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "'tnum' 1"
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "11.5px"
    fontWeight: 700
    letterSpacing: "0.08em"
rounded:
  coupon: "4px"
  tag: "5px"
  control: "9px"
  card: "10px"
  pill: "99px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "22px"
  xl: "34px"
components:
  button-primary:
    backgroundColor: "{colors.flyer-red}"
    textColor: "{colors.on-red}"
    rounded: "{rounded.control}"
    padding: "0 15px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.flyer-red-deep}"
  button-ghost:
    backgroundColor: "{colors.coupon-stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 15px"
    height: "40px"
  tag-keep:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-red}"
    typography: "{typography.label}"
    rounded: "{rounded.tag}"
    height: "23px"
  tag-temp:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.tag}"
    height: "23px"
  countdown-soon:
    backgroundColor: "{colors.soon-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.coupon}"
    padding: "1px 7px"
  search-input:
    backgroundColor: "{colors.coupon-stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "40px"
  rail-nav-active:
    backgroundColor: "{colors.coupon-stock}"
    textColor: "{colors.ink}"
    rounded: "8px"
---

# Design System: Gratis Hoy

## Overview

**Creative North Star: "La cuponera"**

Cada juego gratis es un cupón de folleto de supermercado: papel blanco con borde troquelado, precio tachado junto a un GRATIS rojo y condensado, un talón con la fecha de validez y una perforación por donde se recorta. La carcasa es un raíl rojo de folleto sobre un fondo gris de mostrador; el trabajo ocurre en la rejilla de cupones. Nada desaparece: lo reclamado se sella CANJEADO y pasa a Mi cuponera; lo perdido se sella CADUCADO.

La densidad es la de una hoja de cupones: rejilla apretada (22px entre cupones), mucha información en poco espacio, y una sola tipografía variable (Archivo) que se estrecha en los momentos de grito (GRATIS, sellos, marca) y se mantiene a anchura normal para leer. Los números son siempre tabulares: el tiempo restante es el dato más importante después del nombre del juego.

El mundo rechaza el patrón por defecto de la categoría: rejilla de tarjetas azul marino oscuro con acento azul y portadas flotando en mosaicos.

**Key Characteristics:**
- Raíl rojo de folleto + fondo gris de mostrador + cupones de papel blanco.
- Borde discontinuo de troquel como firma material (cupones, recibos, estado vacío, marca).
- Un tono fijo por tienda, idéntico en todo el sistema.
- Amarillo reservado exclusivamente para «termina pronto».
- Archivo variable: anchura 62–90% para gritar, 100% para leer; cifras tabulares en todo el cuerpo.
- Estados como sellos de goma entintados, no como etiquetas.

## Colors

Rojo de folleto, tinta casi negra y grises fríos de mostrador; el color de marca grita, y el resto del color lo pone cada tienda.

### Primary
- **Rojo Folleto** (flyer-red): el raíl lateral completo, el botón primario «Reclamar», la línea «Ahora» de la línea de tiempo y la selección de texto. Al pasar el ratón el botón baja a **Rojo Folleto Profundo** (flyer-red-deep).
- **Tinta Roja** (red-ink): rojo para texto sobre papel blanco: el GRATIS, el número del titular, el sello CANJEADO, la etiqueta «Nuevo», el día de cambio de mes en la línea de tiempo y la pestaña activa en móvil. Es un punto más oscuro que el rojo de folleto para mantener contraste en texto.
- **Blanco sobre rojo / Rosa pálido sobre rojo** (on-red, on-red-soft): texto activo y texto en reposo dentro del raíl.

### Secondary
- **Amarillo Termina Pronto** (soon-yellow): sólo tres usos, todos el mismo significado: el chip de cuenta atrás de un cupón que termina en menos de 48 h, la marca «N termina(n) en menos de 48 h» del resumen y la nota «termina en…» de la línea de tiempo. Siempre con texto en tinta y siempre acompañado de palabras («Termina pronto · válido hasta»), nunca color solo.

### Tertiary
- **Tonos de tienda** (store-*): trece tonos fijos, uno por tienda (Epic, Steam, GOG, Prime, itch.io, IndieGala, Ubisoft, EA, Stove, Móvil, Consola, VR, Otras). Se inyectan como variable `--store` por elemento y se usan siempre con las mismas mezclas: muestra sólida en filtros y emisor; talón y «Cómo reclamarlo» al 9% sobre papel; fondo de arte de reserva al 18% sobre gris; texto del emisor al 62% mezclado con tinta; barra sólida en la línea de tiempo.

### Neutral
- **Tinta** (ink): texto principal, etiqueta «Tuyo para siempre», foco, toast.
- **Tinta 2 / Tinta 3** (ink-2, ink-3): texto secundario y metadatos; sello CADUCADO en tinta gris.
- **Gris Mostrador** (counter-grey): fondo de la aplicación y color de las muescas de la perforación (la muesca «muestra» el mostrador a través del papel).
- **Gris Mostrador 2** (counter-grey-2): fondo del control segmentado y de los esqueletos de carga.
- **Papel de cupón** (coupon-stock): cupones, tarjetas, campos, línea de tiempo.
- **Perforación** (perforation): todos los bordes discontinuos y la línea de corte.
- **Línea** (rule-line): bordes de campos y divisorias.

### Named Rules
**The Reserved Yellow Rule.** El amarillo significa «termina pronto» y nada más. Ningún otro estado, aviso, realce o decoración puede usarlo.

**The One Hue Per Store Rule.** Cada tienda tiene un único tono fijo, definido en un solo sitio, y aparece idéntico en el filtro del raíl, la muestra y el texto del emisor, el tinte del talón y la barra de la línea de tiempo. No se crean variantes por vista.

**The Red Has Two Jobs Rule.** El rojo de folleto es superficie y acción (raíl, botón primario, marca «Ahora»); la tinta roja es texto sobre papel. No se usa rojo para bordes decorativos ni fondos de tarjeta.

## Typography

**Display Font:** Archivo variable (anchura 62–125%, peso 100–900), autoalojada, con system-ui de respaldo
**Body Font:** Archivo a anchura 100%
**Label/Mono Font:** Archivo; no hay monoespaciada, las cifras usan `tnum`

**Character:** Una sola familia de cartel comercial que se comprime como un titular de folleto cuando grita y se relaja para leer. El eje de anchura es la herramienta jerárquica principal, por delante del tamaño.

### Hierarchy
- **Display** (780, clamp(27px→40px), 1.08, anchura 78%): el titular resumen «Tienes N juegos gratis por reclamar»; el número va en tinta roja a 880.
- **Headline** (780, 22px, anchura 82%): encabezados de sección («Próximamente»); los de Mi cuponera a 20px.
- **Title** (780, 20px, 1.12, anchura 84%): título del cupón y del estado vacío. Títulos de tarjetas secundarias a 15.5–16px, anchura 88–90%.
- **Gratis** (900, 38px, 0.9, anchura 62%, mayúsculas): la palabra GRATIS del cupón; es el punto más estrecho y pesado del sistema.
- **Stamp** (900, 30px, anchura 66%, tracking 0.06em, mayúsculas): los sellos CANJEADO / CADUCADO.
- **Body** (400, 15px, 1.45): texto corriente; subtítulo a 16px con máximo 72ch.
- **Label** (700, 11.5–12px, tracking 0.08em, mayúsculas): rótulos de campo y de grupo: «Válido hasta», «Tiendas», cabecera de la línea de tiempo; las etiquetas de cupón usan 760 y 0.05em.

### Named Rules
**The Width Is Volume Rule.** Para gritar se estrecha, no se agranda: GRATIS 62%, sellos 66%, marca 72%, titular 78%, títulos 82–90%, lectura 100%.

**The Tabular Clock Rule.** Todo el cuerpo lleva `font-variant-numeric: tabular-nums`; las cuentas atrás («1 d 2 h») van a 800, anchura 80%, en un chip.

## Layout

Aplicación de dos columnas: raíl fijo de 252px a la izquierda (pegajoso, a toda altura) y zona de trabajo con relleno 34px arriba y clamp(18px, 3.2vw, 48px) a los lados. La cabecera de trabajo y los avisos se limitan a 980px.

- Rejilla de cupones: `auto-fill, minmax(290px, 1fr)`, separación 22px, alineados arriba (cada cupón tiene su altura).
- Próximamente: `minmax(420px, 1fr)`, separación 18px. Free-to-play: `minmax(380px, 1fr)`; Mi cuponera: `minmax(330px, 1fr)`, ambos con separación 12px.
- Barra de herramientas: búsqueda flexible (máx. 340px), control segmentado, selector de orden, hora de actualización empujada a la derecha y botón de refresco; todos a 40px de alto.
- Ritmo: 6 / 10 / 14 / 22 / 34px; secciones separadas 44px.

**Por debajo de 860px:** el raíl se convierte en cabecera roja pegajosa (marca + avisos a la derecha, filtros de tienda como píldoras con desplazamiento horizontal); las vistas pasan a una barra de pestañas inferior fija de cuatro columnas sobre papel; todas las rejillas a una columna; la búsqueda ocupa la fila completa; la línea de tiempo se desplaza en horizontal con la columna de nombres fija (150px).

## Elevation & Depth

Sistema plano de papel sobre mostrador. Los cupones apenas se separan del fondo (una sombra de contacto de 1px); su profundidad viene del borde troquelado y de las muescas, que dejan ver el gris del mostrador a través del papel. Las superficies contenedoras (línea de tiempo, tarjetas de Próximamente) usan una sombra ambiental suave; la elevación aparece como respuesta al pasar el ratón en el catálogo free-to-play y en el toast flotante.

### Shadow Vocabulary
- **Contacto** (`box-shadow: 0 1px 2px rgb(22 24 29 / .06)`): cupones y filas free-to-play en reposo.
- **Ambiental** (`box-shadow: 0 1px 2px rgb(22 24 29 / .08), 0 6px 18px -8px rgb(22 24 29 / .18)`): línea de tiempo y tarjetas de Próximamente.
- **Elevada** (`box-shadow: 0 2px 4px rgb(22 24 29 / .08), 0 16px 32px -14px rgb(22 24 29 / .32)`): hover del catálogo free-to-play.
- **Toast** (`box-shadow: 0 12px 30px -10px rgb(0 0 0 / .45)`): sólo el aviso flotante.

### Named Rules
**The Paper On Counter Rule.** Los cupones no flotan: su profundidad la dan el troquel y las muescas, no la sombra.

## Shapes

Esquinas casi rectas en el papel (cupón 4px, arte interior 2px) y suaves en los controles (9px) y contenedores (10px). El borde discontinuo de 2px en gris de perforación es la silueta recurrente: cupón, recibo de Mi cuponera, tarjeta de Próximamente, estado vacío y la marca (discontinuo blanco sobre rojo). La etiqueta «Temporal» usa borde discontinuo de tinta, frente al bloque sólido de «Tuyo para siempre»: lo sólido es permanente, lo discontinuo es provisional. Las muescas de perforación son círculos de 22px en gris de mostrador. Los sellos son rectángulos con doble filete (borde 3px + contorno 1.5px desplazado 3px) girados −9°. Píldoras (99px) sólo para contadores y filtros de tienda en móvil.

## Components

### Buttons
- **Shape:** esquinas suaves (9px), 40px de alto, borde 1.5px, peso 680, icono de 17px.
- **Primary («Reclamar»):** rojo de folleto con texto blanco e icono de enlace externo; ocupa el ancho sobrante en las acciones del cupón. Hover: rojo profundo.
- **Ghost («Ya lo tengo»):** papel con borde de línea y texto en tinta; hover: borde en tinta.
- **Quiet:** sin fondo, texto tinta 2; hover con fondo gris de mostrador.
- **Active:** todos bajan 1px.
- **Raíl («Activar avisos»):** contorno blanco translúcido sobre rojo; activado se vuelve papel con texto en tinta.

### Chips
- **Etiqueta de oferta:** 23px, 5px de radio, mayúsculas 760 con tracking 0.05em e icono. «Tuyo para siempre»: bloque de tinta con texto blanco e icono infinito. «Temporal»: borde discontinuo de tinta con reloj. «Nuevo»: contorno en tinta roja, más pequeño (20px).
- **Cuenta atrás:** chip de 4px de radio, 800 a anchura 80%, fondo blanco al 75%; amarillo cuando termina pronto; gris de mostrador en Próximamente.
- **Control segmentado:** pista gris de mostrador 2, opción activa en papel con sombra de 1px.

### Cards / Containers
- **Corner Style:** 10px (tarjetas, línea de tiempo, recibos), 4px (cupón).
- **Background:** papel de cupón sobre gris de mostrador.
- **Shadow Strategy:** ver Elevation & Depth.
- **Border:** discontinuo de perforación en todo lo que es un cupón o un recibo de cupón; sin borde en la línea de tiempo y en las filas free-to-play.
- **Internal Padding:** 12–18px.

### Inputs / Fields
- **Style:** papel, borde de línea de 1.5px, 9px de radio, 40px de alto; la búsqueda lleva lupa a la izquierda.
- **Hover:** borde gris de perforación. **Focus:** borde en tinta (búsqueda) o contorno de 2px en tinta (selector).
- En móvil, 16px de cuerpo para evitar el zoom.

### Navigation
- **Raíl:** vistas con icono, 560 en rosa pálido; hover oscurece el rojo un 12%; la vista activa es una pastilla de papel con texto en tinta, icono en rojo y contador gris. Filtros de tienda con muestra del tono de la tienda (14px, filete blanco), nombre y contador; seleccionado oscurece el rojo un 22% con marca de verificación; mientras se filtra, los no seleccionados bajan a 62% de opacidad.
- **Foco en el raíl:** contorno blanco; fuera del raíl, contorno de 2px en tinta con 2px de separación.
- **Móvil:** barra de pestañas inferior en papel, etiquetas de 11.5px; la activa en tinta roja.

### Cupón (signature)
Anatomía fija, de arriba abajo:
1. **Silueta:** papel blanco, borde discontinuo de perforación de 2px, radio 4px.
2. **Arte interior:** imagen 460:190 encajada dentro del papel (no a sangre), sobre fondo del tono de la tienda al 18%; si falla la imagen, el título en mayúsculas condensadas al 70% en el tono de la tienda.
3. **Título** (title).
4. **Precio:** precio original tachado (filete en tinta roja al 70%) + GRATIS condensado en tinta roja + etiqueta «Tuyo para siempre» o «Temporal».
5. **Perforación:** línea discontinua con muescas circulares en ambos lados y unas tijeras en el extremo izquierdo.
6. **Talón** teñido con el tono de la tienda al 9%: emisor (muestra + tienda · plataformas en el tono de la tienda al 62% con tinta, «Nuevo» opcional, «N mil lo tienen» a la derecha); rótulo «Válido hasta» (o «Termina pronto · válido hasta») + fecha + chip de cuenta atrás tabular; acciones «Reclamar» y «Ya lo tengo».
7. **«Cómo reclamarlo»:** desplegable con el mismo tinte del talón, divisoria teñida, chevron que gira 180°; dentro, descripción, pasos numerados y fuente (indicando si el tipo de oferta es deducido).

Sin fecha de fin: «Sin fecha de fin» + chip «Hasta agotar».

### Sellos CANJEADO / CADUCADO
Tinta de sello de goma, no etiqueta: mayúsculas stamp, doble filete del color del texto, `mix-blend-mode: multiply`, opacidad 0.92, girado −9°. CANJEADO en tinta roja; CADUCADO en tinta gris. En los recibos de Mi cuponera, el mini-sello (11px, 850, girado −3°) cumple el mismo papel, y los recibos caducados pasan su imagen a escala de grises al 70%.

### Gesto de reclamar (signature motion)
Al pulsar «Ya lo tengo»: unas tijeras recorren la perforación de izquierda a derecha (0.45s, cubic-bezier(.5, 0, .3, 1)); el talón se suelta, cae 10px y gira 1.5° hasta opacidad 0.35 (0.55s con 0.42s de retraso, ease-out (.16, 1, .3, 1)); el sello CANJEADO cae desde escala 1.7 y −16° a su sitio (0.28s con 0.5s de retraso). A los 1.15s la vista se recompone con una View Transition y el cupón pasa a Mi cuponera; un toast ofrece «Deshacer» durante 6s. Con movimiento reducido, se omite el gesto y la transición.

### Línea de tiempo
Contenedor de papel con sombra ambiental; columna de nombres fija (240px, 150px en móvil) con muestra de tienda; días con cifra grande y día de cambio de mes en tinta roja; fines de semana con velo de 2.5%. Barras de 14px en el tono sólido de la tienda: abiertas sin fin se desvanecen a la derecha, próximas con rayado diagonal del tono, reclamadas al 35%. Línea «Ahora» de 2px en rojo con rótulo «Ahora».

## Do's and Don'ts

### Do:
- **Do** pinta de amarillo (soon-yellow) sólo lo que termina en menos de 48 h, y acompáñalo siempre de las palabras «Termina pronto».
- **Do** toma el color de cada tienda de su único tono fijo y aplícalo con las mezclas establecidas (9% talón, 18% arte, 62% texto, sólido en muestras y barras).
- **Do** construye cualquier oferta nueva con la anatomía completa del cupón: troquel, arte interior, título, precio tachado + GRATIS + tipo, perforación con muescas, talón teñido, validez con cuenta atrás tabular, acciones.
- **Do** expresa los estados finales como sellos de tinta (CANJEADO en tinta roja, CADUCADO en tinta gris), nunca haciendo desaparecer el elemento.
- **Do** usa el eje de anchura de Archivo para la jerarquía y mantén las cifras tabulares.
- **Do** marca lo permanente con bloque sólido y lo provisional con borde discontinuo.

### Don't:
- **Don't** uses el amarillo para avisos, novedades, realces ni hover.
- **Don't** inventes un segundo color para una tienda ni la identifiques con logotipos oficiales; sólo nombre y tono.
- **Don't** vuelvas a la rejilla de tarjetas azul marino oscuro con acento azul y portadas flotando.
- **Don't** hagas flotar los cupones con sombras grandes; el papel descansa sobre el mostrador.
- **Don't** comuniques «tuyo para siempre», «temporal» o «termina pronto» sólo con color.
- **Don't** añadas una segunda familia tipográfica.
