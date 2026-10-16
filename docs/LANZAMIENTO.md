# Salida a producción (Fase 8)

Estado del código: listo para desplegar. Lo que sigue necesita **tus cuentas** (Vercel, GitHub,
Wompi, Mercado Pago, Resend, dominio). Las casillas `[ ]` son tuyas; las marcadas con 🤖 las
puedo hacer contigo en una sesión cuando tengas los accesos.

---

## 1. Entornos

|                                    | Local / E2E       | Staging (Vercel Preview)                          | Producción                                               |
| ---------------------------------- | ----------------- | ------------------------------------------------- | -------------------------------------------------------- |
| Rama de git                        | cualquiera        | `staging`                                         | `main`                                                   |
| URL                                | localhost         | `staging.outspace.co` (o la de Vercel)            | `outspace.co`                                            |
| Base de datos                      | PGlite en memoria | **Proyecto Supabase aparte** (`outspace-staging`) | Supabase `bvwaskuyghsxhhhsbxol`                          |
| Pagos                              | Simulador         | Wompi **sandbox** (llaves `pub_test_`)            | Wompi **producción** + `PAYMENTS_LIVE=true`              |
| `DEMO_AUTH` / `PAYMENTS_SIMULATOR` | `true`            | `false`                                           | `false` (si están en `true`, **el servidor no arranca**) |
| Correos                            | consola           | Resend (dominio verificado)                       | Resend                                                   |

Cada entorno tiene sus propias variables en **Vercel → Settings → Environment Variables**
(marca "Preview" para staging y "Production" para producción). Lista completa en `.env.example`.
Al arrancar, `lib/security/env-check.ts` revisa la configuración: en producción, si falta algo
importante, el despliegue falla con un mensaje claro (mejor eso que vender mal configurado).

## 2. Primer despliegue (paso a paso)

- [ ] Crear un repositorio **privado** en GitHub y subir el código (🤖 te ayudo con los comandos).
      `.env.local`, `backups/` y `.uploads/` están en `.gitignore`: verifica que no se suban.
- [ ] Vercel → **Add New Project** → importar el repositorio. Framework: Next.js (se detecta solo).
      Región de funciones: Montreal `yul1` (ya está en `vercel.json`, junto a la base en Canadá).
- [ ] Variables de **Production** (de `.env.example`), como mínimo: `NEXT_PUBLIC_SITE_URL=https://outspace.co`,
      `DATABASE_URL` (la del **pooler**, puerto 6543), `NEXT_PUBLIC_SUPABASE_URL`,
      `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET` (32+ caracteres),
      `CRON_SECRET` (24+), `RATE_LIMIT_SALT`, `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAILS` (tu correo),
      llaves de Wompi, `NEXT_PUBLIC_WHATSAPP_NUMBER` y los IDs de analítica si los tienes.
      Genera secretos con: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
- [ ] Desplegar y abrir `https://<tu-proyecto>.vercel.app/api/health` → `"ok": true, "db": "ok"`.
- [ ] **Dominio**: Vercel → Settings → Domains → `outspace.co` y `www.outspace.co`; copia los
      registros DNS que te da Vercel en tu proveedor de dominio. HTTPS se activa solo.
- [ ] **Supabase → Authentication**: activar Google, pegar `supabase/plantillas/acceso.html` (código
      de 6 dígitos) y en _URL Configuration_ poner `https://outspace.co` y las Redirect URLs
      `https://outspace.co/auth/callback` (y la de staging). _(Pendiente desde la Fase 3.)_
- [ ] **Staging**: crear el proyecto Supabase `outspace-staging`, aplicar migraciones
      (`DATABASE_URL=<staging> npm run db:migrate && npm run db:seed`), crear la rama `staging` y
      poner sus variables en "Preview".
- [ ] **Crons**: Vercel los lee de `vercel.json` (club diario y reservas). Comprueba en Vercel → Cron
      Jobs que aparecen después del primer despliegue.

## 3. Pagos (solo tú)

- [ ] **Wompi**: crear la cuenta de producción con los datos de la empresa (RUT, cámara de comercio,
      cuenta bancaria). En el panel: llaves de producción (`pub_prod_`, `prv_prod_`, integridad y
      eventos) → variables de Production, y `PAYMENTS_LIVE=true`.
- [ ] Wompi → Desarrolladores → **URL de eventos**: `https://outspace.co/api/webhooks/wompi`
      (y la de staging en la cuenta sandbox). _(El sandbox real quedó pendiente desde la Fase 4.)_
- [ ] **Mercado Pago** (si lo vas a usar): credenciales de producción y webhook
      `https://outspace.co/api/webhooks/mercadopago` con su clave secreta (`MERCADOPAGO_WEBHOOK_SECRET`).
- [ ] **Resend**: verificar el dominio `outspace.co` (registros DNS SPF/DKIM) y usar
      `EMAIL_FROM="Outspace <pedidos@outspace.co>"`.

## 4. Prueba real antes de abrir

- [ ] En **staging** (sandbox): comprar con tarjeta aprobada, rechazada, PSE y Nequi; ver que el
      pedido cambia solo por el webhook, que llegan los correos y que el admin lo ve.
- [ ] En **producción**: una compra real pequeña con **cada método** (tarjeta, PSE, Nequi,
      Bancolombia), revisar estado, correo y puntos pendientes, y **reembolsarla** desde Wompi.
      Comprueba que el pedido pasa a Reembolsado y los puntos se anulan.
- [ ] `npm run check:secrets` después de compilar con las variables de producción: debe decir
      "Ningún secreto en el código del navegador".
- [ ] Revisar las **páginas legales** con abogado/contador, completar `[RAZÓN SOCIAL]`, `[NIT]`…
      y poner `reviewed: true` en `lib/content/pages.ts` para quitar el aviso de plantilla.

## 5. Seguridad (hecho en el código)

- Cabeceras: CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`
  (`lib/security/headers.ts`). La CSP no usa nonces a propósito: romperían el prerenderizado que
  hace rápida la tienda; todo lo demás queda cerrado a una lista de dominios.
- Límites de intentos en Postgres (`lib/security/rate-limit.ts`): código de acceso (5 por correo /
  20 por IP cada 15 min), verificación del código (10 / 15 min), cupones inválidos (10 / 15 min),
  pedidos (15 / 10 min por IP) y webhooks (300 / min). Los IPs y correos se guardan como hash.
- Zod en todas las rutas y acciones; RLS en las 28 tablas (prueba automática que falla si una tabla
  nueva queda sin RLS o si un visitante anónimo puede escribir).
- `DEMO_AUTH` y el simulador de pagos se ignoran en producción aunque queden encendidos.

## 6. Copias y plan de restauración

**Copias:**

1. Supabase **Pro** (USD 25/mes): copia diaria con 7 días de historia (el plan gratis no permite
   descargarlas). Recomendado activar _Point in Time Recovery_ cuando haya ventas diarias.
2. Copia lógica semanal: `npm run db:backup` → `backups/outspace-AAAA-MM-DD-HH-mm.json.gz`
   (probada: se restauró la copia real de Supabase y coincidió tabla por tabla).
3. Fotos: bucket `productos` de Supabase Storage + originales guardados por ti.

**Restaurar (si se pierde o daña la base):**

1. Crear un proyecto Supabase nuevo (o usar la copia diaria de Supabase: Database → Backups → Restore).
2. `DATABASE_URL=<nueva> npm run db:migrate`
3. `DATABASE_URL=<nueva> npm run db:restore -- backups/outspace-....json.gz` (se niega a escribir
   encima de una tienda con datos).
4. Cambiar `DATABASE_URL` en Vercel y volver a desplegar. Verificar `/api/health`.
5. Las cuentas (auth.users) viven en Supabase: con la copia lógica sola, los clientes vuelven a
   entrar con su correo (el código de 6 dígitos) y sus datos se reconectan por el mismo id solo si
   se restaura también Auth; por eso la copia diaria de Supabase es la primera opción.

Ensaya la restauración en staging una vez al trimestre.

## 7. Facturación electrónica DIAN (propuesta para después)

Recomendación: **Alegra** (API sencilla, planes para pymes, proveedor tecnológico autorizado por la
DIAN). Siigo sirve igual si tu contador ya lo usa.

Cómo se conectaría:

1. Cuando el webhook confirme el pago (`applyWebhook` → `pagado`), crear la factura por la API de
   Alegra con los productos, el envío y los descuentos (montos ya calculados por el servidor).
2. Cliente: cédula si la dio en su perfil o en el checkout; si no, "consumidor final".
3. Guardar en `orders` el número de factura y el CUFE, y adjuntar el PDF/enlace en el correo de
   "pago confirmado". Notas crédito automáticas en reembolsos y devoluciones.
4. Reintentos con cola si la API de Alegra no responde (el pedido no se bloquea por eso).

Necesito de ti: cuenta de Alegra con la habilitación de facturación electrónica ante la DIAN
(resolución de numeración) y su token de API.
