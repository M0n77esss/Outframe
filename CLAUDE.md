@AGENTS.md

# OUTSPACE · tienda online

Tienda multimarca colombiana (ropa urbana, sneakers, perfumes árabes y de diseñador; NO marca
propia). Solo online, envíos a toda Colombia, público 18–30 años en el móvil. Debe transmitir
"100 % originales" y tener mucha personalidad. Plan completo por fases: `PROMPT-WEB-OUTSPACE.md`
(se trabaja fase por fase y se espera aprobación del usuario al final de cada una).

**Antes de diseñar o tocar UI, lee la skill `.claude/skills/outspace-design/SKILL.md`.**
Referencia viva: `/design-system`.

## Estado

- Fase 0 (cimientos, sistema de diseño) — hecha, pendiente de aprobación.
- Siguiente: Fase 1 (catálogo, home y producto con Supabase + Drizzle).

## Stack

Next.js 16 (App Router, Turbopack, `cacheComponents` + `partialPrefetching`) · React 19.3 ·
TypeScript estricto (`noUncheckedIndexedAccess`) · Tailwind CSS v4 (tokens en `app/globals.css`,
sin tailwind.config) · Radix (`radix-ui`) restilizado · GSAP + ScrollTrigger + SplitText · Motion ·
Lenis · View Transitions (`<ViewTransition>` de React) · Zod. Próximas fases: Supabase (São Paulo) +
Drizzle, React Hook Form, Zustand, Resend + React Email, Wompi + Mercado Pago detrás de
`PaymentProvider`, React Three Fiber solo para el globo. Despliegue en Vercel.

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
node scripts/lighthouse.mjs http://localhost:3100/design-system design-system  # Lighthouse móvil
```

Husky ejecuta lint-staged + typecheck antes de cada commit. En Windows, Node está en
`C:\Program Files\nodejs` (añádelo al PATH de la shell si no aparece).

## Estructura

- `app/(tienda)` tienda pública · `app/(cuenta)` cuenta del cliente · `app/admin` panel ·
  `app/api` rutas API/webhooks · `app/design-system` página interna (noindex).
- `components/ui` primitivas con la marca (Button, Tag, Price, IndexCounter, ColorDots,
  AddToCartButton) · `components/motion` animaciones · `components/brand` logo ·
  `components/product` tarjetas de producto.
- `lib/` utilidades (`money.ts`, `countdown.ts`, `site.ts`, `motion/`) · `db/` esquema y
  migraciones · `emails/` plantillas · `tests/e2e` Playwright · `*.test.ts(x)` Vitest junto al código.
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
