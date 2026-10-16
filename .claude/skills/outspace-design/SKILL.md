---
name: outspace-design
description: Reglas de marca, tokens, composición y animación de OUTSPACE. Úsala SIEMPRE antes de diseñar o tocar cualquier pantalla, componente, animación o texto visible de la tienda (home, catálogo, producto, carrito, checkout, cuenta, club, admin, correos).
---

# OUTSPACE · Sistema de diseño

Tienda online multimarca en Colombia (ropa urbana, sneakers y perfumes árabes y de diseñador,
100 % originales). Público de 18 a 30 años que compra desde el móvil. La web tiene que gritar
**"100 % originales"** y tener **muchísima personalidad**. Página viva de referencia: `/design-system`.

## 1. Voz

- Tutea. Directo, cercano, con energía. Colombiano sin forzar jerga.
- Frases cortas. Verbos de movimiento: **sal, salta, gira, cruza, despega**.
- Eslogan: **"Sal de tu espacio."** Otros: "El mundo cabe en un carrito." · "Vístete. Perfúmate. Sal."
- Todo en español de Colombia. Dinero: `$ 459.900` (COP enteros, `formatCOP` de `lib/money.ts`).
- Fechas y horas en `America/Bogota` (`lib/countdown.ts` → `formatDropDate`).
- Microcopy de confianza siempre a mano: originales garantizados, envíos a toda Colombia,
  PSE / Nequi / tarjeta.

## 2. Tokens (fuente de verdad: `app/globals.css`)

| Token              | Valor                                      | Uso                                                                                                |
| ------------------ | ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `negro`            | #000000                                    | Base editorial, texto, bloques oscuros (`.tema-oscuro`)                                            |
| `blanco`           | #FFFFFF                                    | Fondo, producto                                                                                    |
| `azul-cielo`       | #209DD7                                    | **Acento principal**. CTA con texto NEGRO (6,9:1). Blanco encima solo en titulares ≥ 24 px (3,1:1) |
| `azul-medio`       | #057CC2                                    | Anillo de foco sobre claro, enlaces (4,5:1 con blanco)                                             |
| `azul-profundo`    | #005B97                                    | Texto azul pequeño sobre blanco (`text-acento-texto`, 7,1:1)                                       |
| `celeste`          | #7EC1E7                                    | Detalles, degradado                                                                                |
| `niebla`           | #C2DCF2                                    | Paneles de producto (FRZN)                                                                         |
| `tinta-*`          | neutros fríos                              | Nunca grises planos; `tinta-500` = texto suave sobre blanco                                        |
| `--gradient-marca` | 005B97 → 057CC2 → 209DD7 → 7EC1E7 → C2DCF2 | Siempre con `grano` encima                                                                         |

Semánticos (cambian dentro de `.tema-oscuro`): `fondo`, `texto`, `texto-suave`, `linea`,
`linea-suave`, `panel`, `acento`, `acento-texto`.

**Tipografía**

- Titulares: `font-titular` = Archivo 900, ancho 125 %, MAYÚSCULAS. Escala: `text-mega`,
  `text-giga`, `text-display`, `text-titulo`, `text-subtitulo` (fluida con clamp, 390 → 1440 px).
- Texto: Montserrat (`font-sans`). Microetiquetas, precios, datos: `font-etiqueta` / `font-mono`
  (Space Mono). Etiquetas entre corchetes: `<Tag>Nuevo drop</Tag>` → `[ NUEVO DROP ]`.
- **El nombre OUTSPACE es SIEMPRE el logo** (`<Logo>`), nunca texto en una fuente.
  (Excepción: texto corrido y metadatos, donde se escribe OUTSPACE en mayúsculas.)

**Formas**: esquinas vivas (`radius-vivo`). Píldora (`rounded-pildora`) solo para navegación,
filtros, chips y buscador. Firma geométrica: `esquina-cortada` (paneles) y `octagono` (añadir al
carrito). Sombras duras desplazadas (`shadow-dura`, `shadow-dura-azul`) o brillo azul; jamás sombra
gris difusa.

**Espaciado**: `py-seccion` entre secciones, `pagina` = contenedor con márgenes `margen`.

## 3. Logo (`components/brand/logo.tsx`)

- `<Logo variant tone title />` — vectorial. Formas: `logo-completo`, `figura-globo`,
  `figura-nombre` (cabeceras), `figura`, `globo`. Tonos: `negro`, `blanco`, `azul`, `degradado`,
  `actual` (currentColor). El ancho lo da la clase (`w-28`); la altura sale sola.
- `<LogoTexture name />` — versión con el grano/difuminado original, para piezas editoriales grandes.
  `spray-azul` = grafiti desenfocado para fondos de hero.
- Archivos en `public/brand/` (SVG) y `public/brand/textura/` (WebP). Se regeneran con
  `npm run brand:logos` y `npm run brand:icons` desde `referencias/OUTSPACE.pdf`
  (el PDF es raster con máscaras; el script vectoriza con potrace).
- El globo con retícula es motivo recurrente: hero, perfumes, newsletter, tarjeta del club.

## 4. Composición (sacada de las referencias en `referencias/`)

- **Base editorial blanco/negro con contraste fuerte** (VOID, STRETKAT). El color de acento es
  SIEMPRE el azul o su degradado (donde VOID usa lima y STRETKAT rojo).
- **Tipografía gigante que interactúa con la foto** (lucir): líneas que pasan por detrás y por
  delante del modelo con `z-index` por línea (`StackedHeadline` → `lineClassNames`).
- **Titulares apilados con una palabra en azul** ("SAL DE / TU / ESPACIO.").
- **Microdetalles mono entre corchetes** y **contadores "01 —— 07"** (`<IndexCounter>`, FRZN).
- **Rejillas asimétricas para destacados** (lucir: tarjetas de distintos tamaños) y **rejillas
  limpias para catálogo** (VOID: 2 col móvil, 3–4 escritorio, puntos de color).
- **Cuenta atrás de drops** (`<Countdown>`, VOID) para lanzamientos y Black Friday.
- Bloque final tipo FRZN: fondo con montaña/globo y frase en tres líneas.
- Cintas cruzadas (`<Marquee>`) para marcas y promesas.
- Cada sección necesita UNA idea visual propia. Si parece plantilla, no sirve.

## 5. Movimiento (`components/motion/`)

| Primitiva                                                                   | Cuándo                                                                             |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `StackedHeadline`                                                           | Titular del PRIMER pantallazo. CSS puro: no espera JS, no retrasa el LCP           |
| `RevealText by="lines\|words\|chars"`                                       | Titulares y frases bajo el primer pantallazo (GSAP SplitText)                      |
| `Reveal`                                                                    | Bloques y tarjetas que entran (IntersectionObserver + CSS)                         |
| `Parallax speed`                                                            | Capas de fondo (globo, figura). GSAP con el primer scroll                          |
| `Marquee`                                                                   | Cintas de marcas/promesas. CSS puro, se pausa al pasar el ratón                    |
| `MagneticButton`                                                            | CTA principales en escritorio (Motion, solo ratón)                                 |
| `Counter`                                                                   | Puntos, precios, cifras al entrar en pantalla                                      |
| `Countdown`                                                                 | Drops y Black Friday (`target` ISO con `-05:00`)                                   |
| `PageTransition` + `<Link transitionTypes={["nav-adelante"\|"nav-atras"]}>` | Cambio de página (View Transitions); cabecera con `viewTransitionName: "cabecera"` |
| `SmoothScroll`                                                              | Ya está en el layout raíz (Lenis con la primera rueda del ratón)                   |
| `CustomCursor`                                                              | Anillo azul que sigue al ratón y crece sobre lo pulsable (layout de la tienda)     |
| `.esqueleto`                                                                | Esqueletos de carga: bloque niebla con brillo azul que cruza (CSS, solo transform) |

Reglas:

- Entradas con `ease-out-expo` (`EASE.entrada`), transiciones con `ease-in-out-quart`.
  Duraciones de entrada 0,4–0,8 s (`lib/motion/tokens.ts`).
- **Solo `transform` y `opacity`.** Nada de animar width/height/top/left ni `filter: blur` en vivo.
- GSAP/Lenis/Three se cargan diferidos (`loadGsap()`, `whenNear()`, `onFirstScroll()`).
- **`prefers-reduced-motion`**: todas las primitivas ya lo respetan (sin `.motion-ok` en `<html>`
  no se oculta nada). Si creas una animación nueva, usa la variante `motion-ok:` o
  `prefersReducedMotion()`.
- Las máscaras de línea dejan aire arriba para las tildes (`.rt-linea-mask`). Prueba siempre
  con Á, É, Í, Ó, Ú, Ñ.

## 6. Piezas fijas de la tienda

- Banner de cookies (`components/analytics/cookie-banner.tsx`): "Aceptar todas" y "Solo necesarias"
  con el mismo peso; nada de analítica sin permiso. Eventos con `track()` de `lib/analytics/events.ts`.
- WhatsApp flotante (`components/layout/whatsapp-float.tsx`): mensaje según la página.
- Páginas legales: `legal` en `lib/content/pages.ts` muestra el aviso de plantilla.

## 7. Accesibilidad y rendimiento (mínimos)

- Contraste AA: revisa la tabla de color. Azul cielo + blanco solo en titulares grandes.
- Foco visible (ya global), navegación completa con teclado, `alt` en imágenes de contenido
  (`alt=""` en decorativas), "Saltar al contenido" en el layout.
- Precios: `<Price>` incluye texto para lectores de pantalla ("antes").
- Lighthouse móvil: Performance ≥ 85 (≥ 90 en /design-system), Accessibility ≥ 95, CLS < 0,1.
- axe sin problemas serios ni críticos (`tests/e2e/accesibilidad.spec.ts`). Tablas con scroll: región enfocable.
  Imágenes decorativas del hero: `preload` y la menor resolución posible (suelen ser el LCP).

## 8. Prohibido

- Sombras grises genéricas y difusas.
- Botones redondeados por defecto (la píldora es solo para filtros/navegación).
- Gradientes morados o cualquier acento que no sea el azul de marca.
- Iconos de stock sin estilo (los iconos son de trazo cuadrado, 2–2,25 px, como las flechas).
- Escribir OUTSPACE con una fuente.
- Componentes con aspecto "shadcn por defecto".
- Animar propiedades de layout; animaciones de más de 1,2 s en entradas.
- Texto en inglés en la interfaz ("Add to cart", "Buy now"…).
