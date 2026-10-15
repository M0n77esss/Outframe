@AGENTS.md

# OUTSPACE · tienda online

Tienda multimarca colombiana (ropa urbana, sneakers, perfumes árabes y de diseñador; NO marca
propia). Solo online, envíos a toda Colombia, público 18–30 años en el móvil. Debe transmitir
"100 % originales" y tener mucha personalidad. Plan completo por fases: `PROMPT-WEB-OUTSPACE.md`
(se trabaja fase por fase y se espera aprobación del usuario al final de cada una).

**Antes de diseñar o tocar UI, lee la skill `.claude/skills/outspace-design/SKILL.md`.**
Referencia viva: `/design-system`.

## Estado

- Fase 0 (cimientos, sistema de diseño) — aprobada.
- Fase 1 (catálogo y vitrina) — aprobada.
- Fase 2 (carrito) — hecha, pendiente de aprobación.
- Siguiente: Fase 3.

## Carrito (Fase 2)

- El navegador guarda solo variantes/cantidades/cupón/muestra (Zustand persist `outspace-carrito`,
  `lib/cart/store.ts`). Cada cambio hace POST `/api/carrito` → `quoteCart` (`lib/cart/server.ts`)
  lee precio y stock FRESCOS de la BD (sin caché) y `priceCart` (`lib/cart/pricing.ts`, pura y
  testeada) calcula totales, cupón, envío gratis, muestra y puntos. La UI solo pinta lo que
  devuelve el servidor.
- Tablas `coupons`, `carts`, `cart_items` (migraciones 0002 y 0003 con RLS). Cupones de prueba en
  `SEED_COUPONS` (BIENVENIDA10, SAL20MIL…). El seed usa ids deterministas (`stableId`).
- Sesión provisional hasta la fase de cuentas: cookie firmada `outspace_sesion` (`lib/auth/session.ts`),
  solo con `DEMO_AUTH=true` y `SESSION_SECRET`. La fusión invitado→cuenta ocurre solo al entrar
  (`/api/carrito/fusionar`); al recargar manda el carrito de la cuenta.
- `[data-cart-ready="true"]` en el botón del carrito indica que no hay cotizaciones pendientes (E2E).
- Envío gratis desde `FREE_SHIPPING_FROM_COP` (por defecto 250000).

## Stack

Next.js 16 (App Router, Turbopack, `cacheComponents` + `partialPrefetching`) · React 19.3 ·
TypeScript estricto (`noUncheckedIndexedAccess`) · Tailwind CSS v4 (tokens en `app/globals.css`,
sin tailwind.config) · Radix (`radix-ui`) restilizado · GSAP + ScrollTrigger + SplitText · Motion ·
Lenis · View Transitions (`<ViewTransition>` de React) · Zod · Drizzle ORM + Postgres (Supabase,
São Paulo) · React Three Fiber (solo el globo del hero, carga diferida). Próximas fases: React Hook
Form, Zustand, Resend + React Email, Wompi + Mercado Pago detrás de `PaymentProvider`. Vercel.

## Base de datos

- Esquema en `db/schema.ts`, migraciones versionadas en `db/migrations` (la `0001_rls.sql` es a
  mano: políticas RLS para `anon`/`authenticated`). Cambios: editar el esquema → `npm run db:generate`.
- `getDb()` (`db/index.ts`): con `DATABASE_URL` usa Supabase (postgres-js, `prepare: false`);
  **sin `DATABASE_URL` levanta PGlite en memoria** con las mismas migraciones + seed
  (`db/seed-data.ts`). `instrumentation.ts` lo precalienta al arrancar.
- Supabase conectado: proyecto `bvwaskuyghsxhhhsbxol`, región **ca-central-1** (no São Paulo).
  `DATABASE_URL` debe ser la del **pooler** (`aws-1-ca-central-1.pooler.supabase.com:6543`); la
  conexión directa `db.<ref>.supabase.co` es solo IPv6 y no resuelve en esta red. MCP de Supabase
  configurado en `.mcp.json` (requiere autorizar al abrir sesión).
- El servidor se conecta como propietario (salta RLS): las consultas filtran `status = 'publicado'`.
- Catálogo cacheado con `"use cache"` + `cacheTag("catalogo")` (`lib/catalog/queries.ts`); filtros,
  orden, facetas y búsqueda son funciones puras en `lib/catalog/filters.ts` y `search.ts`.
- Imágenes de prueba: ilustraciones generadas (`npm run seed:images` → `public/productos`).

Next 16 cambia APIs respecto a versiones anteriores: consulta `node_modules/next/dist/docs/`
antes de usar algo que no conozcas (p. ej. `next/image` usa `preload`, no `priority`).

## Comandos

```bash
npm run dev            # desarrollo (http://localhost:3000)
npm run build && npm run start -- --port 3100   # producción local
npm run lint           # ESLint (0 warnings)
npm run typecheck      # next typegen + tsc
npm test               # Vitest
npm run test:e2e       # Playwright (compila y arranca producción en :3100)
npm run check          # lint + typecheck + test
npm run brand:logos    # regenera public/brand desde referencias/OUTSPACE.pdf
npm run brand:icons    # regenera favicon, icon.svg y apple-icon
npm run db:generate    # nueva migración desde db/schema.ts
npm run db:migrate     # aplica migraciones a DATABASE_URL (lee .env.local)
npm run db:seed        # carga el catálogo de ejemplo en DATABASE_URL
npm run seed:images    # regenera las imágenes de prueba de productos
node scripts/lighthouse.mjs http://localhost:3100/ home   # Lighthouse móvil (con :3100 corriendo)
```

Husky ejecuta lint-staged + typecheck antes de cada commit. En Windows, Node está en
`C:\Program Files\nodejs` (añádelo al PATH de la shell si no aparece). En Windows PowerShell 5,
NO leas archivos con `Get-Content -Raw` para reescribirlos: corrompe las tildes; usa
`[IO.File]::ReadAllText(ruta, UTF8)`.

## Estructura

- `app/(tienda)` tienda pública · `app/(cuenta)` cuenta del cliente · `app/admin` panel ·
  `app/api` rutas API/webhooks · `app/design-system` página interna (noindex).
- Rutas de la tienda (en español): `/`, `/tienda`, `/hombre`, `/mujer`, `/sneakers`,
  `/perfumes/arabes`, `/perfumes/disenador`, `/buscar`, `/producto/[slug]`, `/autenticidad`,
  `/envios`, `/cambios-y-devoluciones`, `/contacto`, `/preguntas-frecuentes`. API: `/api/buscar`.
- `components/ui` primitivas con la marca (Button, Tag, Price, IndexCounter, ColorDots, icons) ·
  `components/motion` animaciones · `components/brand` logo · `components/product` tarjeta,
  galería, compra, pirámide olfativa · `components/catalog` filtros y colecciones ·
  `components/home` secciones y globo 3D · `components/layout` cabecera, footer, búsqueda.
- `lib/` utilidades (`money.ts`, `countdown.ts`, `site.ts`, `nav.ts`, `catalog/`, `content/`,
  `motion/`) · `db/` esquema, migraciones y seed · `emails/` plantillas · `tests/e2e` Playwright ·
  `*.test.ts(x)` Vitest junto al código.
- Textos editables de las páginas informativas: `lib/content/pages.ts`.
- Componentes cliente: no importes `lib/site.ts` (trae Zod al navegador); usa `lib/nav.ts`.
- `referencias/` logo en PDF e imágenes de referencia (FRZN, STRETKAT, lucir, VOID).

## Convenciones

- Todo el texto visible en español de Colombia, tuteando. Código y nombres de componentes en
  inglés; tokens y textos de marca en español.
- **Dinero**: enteros COP, nunca float. Precios, descuentos, totales y puntos se calculan SIEMPRE
  en el servidor. `formatCOP()` para mostrar. Wompi usa centavos (`copToCents`).
- Zona horaria `America/Bogota`. Locale `es-CO`.
- Secretos solo en variables de entorno (`.env.local`, documentadas en `.env.example`).
  Pasarelas en modo PRUEBA (sandbox) hasta que el usuario diga lo contrario.
- Mobile first: 390 px primero, luego 768, 1280 y 1440.
- Animaciones: solo transform/opacity, carga diferida, `prefers-reduced-motion` siempre.
- Accesibilidad: AA, foco visible, teclado, `alt`. Mínimos Lighthouse móvil: Performance ≥ 85,
  Accessibility ≥ 95.
- Commits pequeños en español, en imperativo ("Añade…", "Corrige…").
- Al final de cada fase: lint, typecheck, tests, capturas Playwright (móvil y escritorio) en
  `tests/screenshots/`, resumen corto y esperar aprobación.
