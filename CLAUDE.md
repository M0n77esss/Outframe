@AGENTS.md

# OUTSPACE · tienda online

Tienda multimarca colombiana (ropa urbana, sneakers, perfumes árabes y de diseñador; NO marca
propia). Solo online, envíos a toda Colombia, público 18–30 años en el móvil. Debe transmitir
confianza (calidad revisada uno por uno, envíos, pagos seguros) y mucha personalidad, en blanco,
negro y grises. **No se dice "100 % originales" ni se promete autenticidad** (decisión de oct. 2026). Plan completo por fases: `PROMPT-WEB-OUTSPACE.md`
(se trabaja fase por fase y se espera aprobación del usuario al final de cada una).

**Antes de diseñar o tocar UI, lee la skill `.claude/skills/outspace-design/SKILL.md`.**
Referencia viva: `/design-system`.

## Estado

- Fase 0 (cimientos, sistema de diseño) — aprobada.
- Fase 1 (catálogo y vitrina) — aprobada.
- Fase 2 (carrito) — aprobada.
- Fase 3 (cuentas) — aprobada. Pendiente en el panel de Supabase (lo hace el usuario): activar
  Google, pegar `supabase/plantillas/acceso.html` (código de 6 dígitos) y las Redirect URLs.
- Fase 4 (checkout y pagos) — aprobada con el simulador. Pendiente: probar el sandbox real de Wompi
  (llaves de prueba + URL pública del webhook) al desplegar en Vercel (Fase 8).
- Fase 5 (Outspace Club) — aprobada.
- Fase 6 (admin) — aprobada.
- Fase 7 (pulido, analítica y legal) — aprobada.
- Fase 8 (lanzamiento) — código listo (seguridad, copias, guías). Falta lo que depende de las
  cuentas del usuario: GitHub + Vercel, dominio, llaves de producción y compra real
  (`docs/LANZAMIENTO.md`).

## Carrito (Fase 2)

- El navegador guarda solo variantes/cantidades/cupón/muestra (Zustand persist `outspace-carrito`,
  `lib/cart/store.ts`). Cada cambio hace POST `/api/carrito` → `quoteCart` (`lib/cart/server.ts`)
  lee precio y stock FRESCOS de la BD (sin caché) y `priceCart` (`lib/cart/pricing.ts`, pura y
  testeada) calcula totales, cupón, envío gratis, muestra y puntos. La UI solo pinta lo que
  devuelve el servidor.
- Tablas `coupons`, `carts`, `cart_items` (migraciones 0002 y 0003 con RLS). Cupones de prueba en
  `SEED_COUPONS` (BIENVENIDA10, SAL20MIL…). El seed usa ids deterministas (`stableId`).
- El carrito local guarda `owner` (null = invitado, o id de la cuenta): si una página carga ya con
  sesión y el carrito es de invitado, se JUNTA (`/api/carrito/fusionar`) una sola vez; si ya es de
  la cuenta, manda el de la cuenta. Los cambios esperan a la carga inicial y las respuestas viejas
  se descartan (`lib/cart/store.ts`).
- `[data-cart-ready="true"]` en el botón del carrito indica que no hay cotizaciones pendientes (E2E).
- Envío gratis desde `FREE_SHIPPING_FROM_COP` (por defecto 250000).

## Cuentas (Fase 3)

- Supabase Auth (`@supabase/ssr`): correo con código de 6 dígitos o enlace mágico, y Google.
  Acciones en `app/(tienda)/entrar/actions.ts`, vuelta en `app/auth/callback`, y todo termina en
  `/entrar/listo` (junta el carrito) → `/cuenta/bienvenida` si falta el registro.
  `proxy.ts` (antes "middleware") renueva la sesión solo si hay cookies `sb-`.
- `getSessionUser()` (`lib/auth/session.ts`): Supabase (valida con `getClaims`) o cliente de PRUEBA
  (`DEMO_AUTH=true`, cookie firmada; `POST /api/sesion?usuario=clave` crea uno distinto por clave
  para E2E en paralelo). Páginas de cuenta: `requireAccount()` (`lib/auth/guard.ts`, llama a
  `connection()`: datos privados nunca en la precarga).
- Datos en `lib/account/server.ts` (siempre filtrando por el userId de la sesión) y acciones en
  `app/(tienda)/cuenta/actions.ts` (Zod de nuevo en el servidor). Tablas: `profiles`, `consents`
  (solo inserciones: fecha + versión, Ley 1581), `addresses` (códigos DANE), `orders`,
  `order_items`, `order_events`, `wishlist_items`. RLS en `0005_cuentas_rls.sql` + tests.
- Departamentos y municipios: `lib/geo/colombia.json` (DIVIPOLA del DANE, datos.gov.co gdxc-w37w).
- Versiones de los textos legales: `CONSENT_VERSIONS` en `lib/account/schemas.ts`; la política
  está en `lib/content/pages.ts` → `/tratamiento-de-datos`.
- Correos: React Email en `emails/`, envío con Resend (`lib/email/send.ts`; sin clave, a consola).
  El correo del código lo manda Supabase: plantilla en `supabase/plantillas/acceso.html`.
- Pedidos de prueba: botón en `/cuenta/pedidos` solo con `DEMO_AUTH=true` (prefijo `PRUEBA-`).

## Checkout y pagos (Fase 4)

- `/checkout` (`components/checkout/checkout-form.tsx`): 3 pasos plegables y resumen fijo. El navegador
  no calcula montos: `/api/checkout/cotizar` (carrito + envío) y, al pagar, `createOrder`
  (`lib/orders/server.ts`) re-cotiza, aparta stock 30 min (`reservedUntil`), crea el pedido
  `OUT-000123` (secuencia `order_number_seq`) y devuelve el link firmado de la pasarela.
- Pagos detrás de `PaymentProvider` (`lib/payments/`): `wompi.ts` (Web Checkout + firma de integridad;
  eventos con checksum SHA-256) y `mercadopago.ts` (Checkout Pro + x-signature). `PAYMENT_PROVIDER`
  elige; solo llaves de prueba salvo `PAYMENTS_LIVE=true`.
- REGLA: el pedido cambia de estado SOLO por webhook verificado (`/api/webhooks/wompi|mercadopago` →
  `applyWebhook`): idempotente por `payment_events(provider, event_key)`, valida monto y moneda.
  `/checkout/resultado` solo lee el estado de la BD (y pregunta cada 3 s).
- Estados y transiciones: `lib/orders/status.ts` (puro, testeado). Rechazado/cancelado liberan stock;
  un pago tardío vuelve a apartarlo. Reservas vencidas: `releaseExpiredReservations` (al crear cada
  pedido y en `/api/cron/liberar-reservas` con `CRON_SECRET`).
- Envío por zonas (`shipping_rates`, códigos DANE; `lib/shipping/zones.ts`) e interfaz
  `ShippingProvider` para transportadoras (`lib/shipping/provider.ts`).
- `PAYMENTS_SIMULATOR=true` (solo local/E2E, nunca en producción): sin llaves de Wompi, la página de
  pago es `/checkout/simulador`, que firma eventos como Wompi y los manda al webhook real.
- Correos del pedido: `emails/order-update.tsx` (recibido, pagado, enviado con guía, entregado).
- Los pedidos de invitado con el mismo correo pasan a la cuenta al registrarse (`claimGuestOrders`).

## Outspace Club (Fase 5)

- Reglas PURAS en `lib/loyalty/rules.ts` (ganar, niveles, canje máx. 30 %, libro con lotes FIFO y
  caducidad) y días hábiles con festivos de Colombia en `business-days.ts`; todo testeado.
  Valores por defecto en `DEFAULT_LOYALTY_SETTINGS`; los vigentes en la tabla `loyalty_settings`
  (fila "default", la edita el admin en la Fase 6; la página /club los cachea con tag "club").
- `loyalty_ledger` es INALTERABLE (trigger en 0009): solo inserciones; el saldo se calcula con
  `computeBalance`. Únicamente al borrar una cuenta se activa `outspace.permitir_borrado` en esa
  transacción. `dedupe_key` hace idempotente cada movimiento (`pendiente:<pedido>`, `bono:registro`…).
- Flujo (`lib/loyalty/server.ts`): canje se descuenta al crear el pedido (`reserveRedemption`, con
  bloqueo del socio) y se revalida al pagar (`onOrderPaid`, que anota los puntos PENDIENTES);
  rechazo/vencimiento devuelven el canje; reembolso/devolución anulan (`onOrderReversed`).
  Tarea diaria `/api/cron/club` (vercel.json): libera pendientes 5 días hábiles después de
  `orders.delivered_at`, caduca lotes, recalcula niveles y avisa 30 días antes.
- Niveles: Órbita/Galaxia = envío gratis siempre (`quoteCheckout`) y acceso anticipado a drops
  (`quoteCart` con `earlyAccessHours`, `EarlyAccess` en la ficha). Galaxia: nota de sorpresa.
- Tarjeta: `components/club/loyalty-card.tsx` (inclinación con ratón/giroscopio, brillo, reverso,
  subida de nivel), QR en el servidor (`lib/loyalty/qr.ts`), PNG en `/api/club/tarjeta`. Wallet
  preparado y desactivado (`lib/loyalty/wallet.ts`). Página pública `/club` con `TierScroller`.
- Pruebas: con `DEMO_AUTH=true`, `/cuenta/club` tiene "Simular entrega + 5 días hábiles" y "Sumar
  10.000 puntos de prueba" (ajuste registrado). El bono de reseña con foto existe en el servidor
  (`awardReviewPhotoBonus`) pero aún no hay módulo de reseñas.

## Admin (Fase 6)

- `/admin` (layout noindex, barra lateral negra). Acceso: `requireAdmin()` / `assertAdmin()`
  (`lib/admin/guard.ts`): fila en `staff`, o correo en `ADMIN_EMAILS` (se crea la fila al entrar), o
  con `DEMO_AUTH=true` un cliente de prueba cuya clave empieza por "admin" (`/api/sesion?usuario=admin-…`).
  Sin sesión → `/entrar`; cliente normal → 404. En la BD, `es_admin()` (SECURITY DEFINER) y
  políticas `<tabla>_admin` en `0011_admin_rls.sql`.
- Acciones en `app/admin/actions.ts`: TODAS verifican admin, validan con Zod, anotan en
  `admin_audit` (`lib/admin/audit.ts`) y refrescan la tienda con `refreshStore`: `updateTag("catalogo")`,
  `revalidatePath` SOLO de la ficha editada (las creadas desde el admin no se generan al compilar) y dos
  barridos con `after()` a los 3 y 10 s (una lectura que empezó antes de guardar puede dejar en caché la
  versión vieja). NUNCA `revalidatePath("/", "layout")`. Lecturas en `lib/admin/data.ts` y `products.ts`.
- Errores: `app/error.tsx` y `app/global-error.tsx` (`components/layout/error-screen.tsx`) recargan la
  página UNA vez (sessionStorage, 15 s) si una navegación se corta (React 412 mientras una página se
  regenera tras invalidar la caché); si vuelve a fallar, muestran "Reintentar".
- Productos: esquema `lib/admin/product-schema.ts` (publicar exige foto; SKU únicos). Fotos con
  `lib/storage`: sharp → WebP 1600 px; Supabase Storage (bucket público "productos", se crea solo;
  requiere `SUPABASE_SERVICE_ROLE_KEY`) o local en `.uploads/` servido por `/api/archivos`
  (`STORAGE_DRIVER`). Un producto recién creado se encuentra aunque la caché del catálogo aún no lo
  tenga (`getProduct` vuelve a leer la BD).
- Pedidos: `adminChangeStatus` (`lib/orders/server.ts`) solo con `canMoveManually` (nunca "pagado" a
  mano); "enviado" exige transportadora y guía; cancelar/devolver libera stock y ajusta puntos. Orden
  de despacho imprimible en `/admin/pedidos/[numero]/despacho`. CSV (`;`, BOM) en `/admin/exportar/*`.
- Ajustes de la tienda en `store_settings` (`lib/store/settings.ts`, tag "tienda"): umbral de envío
  gratis que usan carrito, checkout, cinta de avisos, ficha y `/envios` (`{envioGratis}` en `pages.ts`).

## Pulido, analítica y legal (Fase 7)

- Cookies: `lib/analytics/consent.ts` (cookie `outspace-cookies` con versión `COOKIE_POLICY_VERSION` y
  fecha) y `components/analytics/cookie-banner.tsx` (se reabre con "Preferencias de cookies" del footer).
  `AnalyticsScripts` carga GA4 / Meta Pixel / TikTok Pixel SOLO con permiso y si hay ID
  (`NEXT_PUBLIC_GA4_ID`, `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_TIKTOK_PIXEL_ID`).
- Eventos (`lib/analytics/events.ts`, `track`): view_item (ficha), add_to_cart (`ProductPurchase`),
  begin_checkout (checkout cotizado), purchase (resultado, solo con pago confirmado, una vez por
  pedido). Sin datos personales. Quedan en `window.outspaceEvents` (E2E: `analitica.spec.ts`).
- Playwright arranca cada contexto con la cookie de "solo necesarias" (`playwright.config.ts`) para
  que el banner no tape botones; quien prueba el banner usa `storageState` vacío.
- Legales: `legal` en `lib/content/pages.ts` (términos, datos, cambios/retracto/reversión, envíos,
  cookies) muestra "Plantilla para revisar" hasta poner `reviewed: true`. Datos entre corchetes
  ([RAZÓN SOCIAL], [NIT]…) para completar.
- WhatsApp flotante (`components/layout/whatsapp-float.tsx`, mensaje según la página), cursor de marca
  (`components/motion/custom-cursor.tsx`, solo ratón y sin reduced motion), esqueletos `.esqueleto`.
- Accesibilidad: `tests/e2e/accesibilidad.spec.ts` (axe, WCAG 2.2 AA) en todas las pantallas.
- Lighthouse móvil (mediana de 3): home 90, catálogo 86, producto 94, checkout 91; A11y/BP 100.
  El checkout tiene SEO 63 a propósito: es `noindex` (no debe salir en Google).

## Seguridad y lanzamiento (Fase 8)

- Cabeceras (CSP sin nonces a propósito por PPR, HSTS, DENY, nosniff…): `lib/security/headers.ts`.
- Límites de intentos en Postgres (`rate_limits`, migraciones 0012/0013): `lib/security/rate-limit.ts`
  (acceso por correo/IP, código, cupones inválidos vía `coupon-guard.ts`, pedidos, webhooks).
  `RATE_LIMIT_FACTOR=100` en E2E (un solo IP). Limpieza en el cron de reservas.
- Parámetros de URL con Zod: `lib/security/params.ts` (400 si no cuadran).
- `checkRuntimeConfig` (`lib/security/env-check.ts`, desde `instrumentation.ts`): en producción
  el servidor NO arranca con `DEMO_AUTH`/`PAYMENTS_SIMULATOR` o sin secretos; `demoAuthEnabled()`
  también se apaga en producción.
- RLS: test que falla si una tabla pública queda sin RLS o si anon puede escribir (`db/rls.test.ts`).
- Copias: `db/backup.ts` + `npm run db:backup` / `db:restore` (JSON.gz en `backups/`, ignorado).
- `/api/health` consulta la base. Vercel: región `yul1` (junto a Supabase ca-central-1).
- Guías: `docs/OPERACION.md` (día a día) y `docs/LANZAMIENTO.md` (despliegue, entornos, checklist).

## Stack

Next.js 16 (App Router, Turbopack, `cacheComponents` + `partialPrefetching`) · React 19.3 ·
TypeScript estricto (`noUncheckedIndexedAccess`) · Tailwind CSS v4 (tokens en `app/globals.css`,
sin tailwind.config) · Radix (`radix-ui`) restilizado · GSAP + ScrollTrigger + SplitText · Motion ·
Lenis · View Transitions (`<ViewTransition>` de React) · Zod · Drizzle ORM + Postgres (Supabase,
São Paulo). El globo del hero es la textura del logo girando con CSS (sin 3D). Próximas fases: React Hook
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
npm run dev            # desarrollo (http://localhost:3000), con Supabase
npm run dev:local      # desarrollo SIN Supabase: base en memoria, cliente/admin y pagos de prueba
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
npm run db:backup      # copia de seguridad de DATABASE_URL → backups/
npm run db:restore -- <archivo>   # restaura en una base NUEVA con migraciones
npm run check:secrets  # tras compilar: ningún secreto en el código del navegador
node scripts/lighthouse.mjs http://localhost:3100/ home   # Lighthouse móvil (con :3100 corriendo)
```

En el móvil, un elemento más ancho que la pantalla hace que el navegador aleje el zoom (y el panel
del carrito queda cortado). Los E2E comparan `scrollWidth` con `page.viewportSize().width`.

Husky ejecuta lint-staged + typecheck antes de cada commit. En Windows, Node está en
`C:\Program Files\nodejs` (añádelo al PATH de la shell si no aparece). En Windows PowerShell 5,
NO leas archivos con `Get-Content -Raw` para reescribirlos: corrompe las tildes; usa
`[IO.File]::ReadAllText(ruta, UTF8)`.

## Estructura

- `app/(tienda)` tienda pública (incluye `/entrar` y `/cuenta/*`) · `app/auth` vuelta de Supabase ·
  `app/admin` panel (resumen, productos, pedidos, clientes, club, cupones, envíos, exportar) ·
  `app/api` rutas API/webhooks · `app/design-system` página interna (noindex).
- Rutas de la tienda (en español): `/`, `/tienda`, `/hombre`, `/mujer`, `/sneakers`,
  `/perfumes/arabes`, `/perfumes/disenador`, `/buscar`, `/producto/[slug]`, `/calidad` (antes `/autenticidad`, redirige),
  `/envios`, `/cambios-y-devoluciones`, `/contacto`, `/preguntas-frecuentes`, `/tratamiento-de-datos`, `/politica-de-cookies`,
  `/carrito`, `/checkout`, `/entrar`, `/cuenta` (pedidos, deseos, direcciones, perfil, privacidad).
  API: `/api/buscar`, `/api/carrito`, `/api/sesion`, `/api/deseos`, `/api/cuenta/datos`.
- `components/ui` primitivas con la marca (Button, Tag, Price, IndexCounter, ColorDots, icons) ·
  `components/motion` animaciones · `components/brand` logo · `components/product` tarjeta,
  galería, compra, pirámide olfativa · `components/catalog` filtros y colecciones ·
  `components/home` secciones y globo 3D · `components/layout` cabecera, footer, búsqueda ·
  `components/cart` carrito · `components/account` entrar, formularios y cuenta.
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
