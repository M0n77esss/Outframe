# Outspace · Prompt de desarrollo de la tienda online (para Claude Code)

> **Cómo usar este archivo**
> 1. Crea una carpeta vacía para el proyecto (por ejemplo `outspace-web`) y abre Claude Code dentro de ella.
> 2. Copia dentro de esa carpeta, en `referencias/`, el logo `OUTSPACE.pdf` y las 4 imágenes de referencia de tu carpeta *Pictures/Outspace*.
> 3. Copia también este archivo en la raíz del proyecto.
> 4. Pega en Claude Code el **Prompt maestro** (sección 1). Después pega **una fase a la vez** (sección 3). Claude Code se detiene al final de cada fase, te enseña lo que hizo y espera tu OK antes de seguir.
>
> **Decisión de base:** web propia hecha a medida (no plantilla de Shopify), porque el diseño y las animaciones que quieres no caben en un tema estándar. Pagos con pasarelas que funcionan en Colombia (Wompi como principal y Mercado Pago como segunda opción).

---

## 1. Prompt maestro (pégalo una sola vez al empezar)

```text
Vas a construir conmigo la tienda online de OUTSPACE, fase por fase. Lee primero PROMPT-WEB-OUTSPACE.md completo y las imágenes de referencias/. No avances a la siguiente fase sin mi aprobación.

QUÉ ES OUTSPACE
- Tienda online multimarca en Colombia. NO es marca propia: revende ropa urbana (Nike, Jordan y otras), sneakers y perfumes (árabes y de diseñador). Hombre y mujer, público de 18 a 30 años, compra desde el móvil.
- Solo online, envíos a toda Colombia. Moneda: pesos colombianos (COP), sin decimales, formato "$ 459.900" (locale es-CO). Zona horaria America/Bogota.
- Lo que más frena al cliente: miedo a falsificaciones, envíos lentos y webs sin personalidad. La web tiene que transmitir "100 % originales" y tener muchísima personalidad.
- Tono: tutea, directo, cercano y con energía, colombiano sin forzar jerga. Frases cortas y verbos de movimiento (salir, saltar, girar, cruzar). Eslogan principal: "Sal de tu espacio." Otros: "El mundo cabe en un carrito." / "Vístete. Perfúmate. Sal."
- Todo el texto de la web va en español de Colombia.

IDENTIDAD VISUAL
- Logo (referencias/OUTSPACE.pdf, 15 páginas vectoriales): silueta humana arqueada hacia atrás en pleno salto sobre un globo terráqueo con retícula, y el nombre OUTSPACE en tipografía retro años 70 con remates abocinados. Hay versiones: completo, solo figura, solo globo, figura + nombre; sobre blanco, negro y degradado azul.
- Colores: negro #000000, blanco #FFFFFF, azul profundo #005B97, azul medio #057CC2, azul cielo #209DD7 (acento principal), celeste #7EC1E7, azul niebla #C2DCF2. Degradado de marca: #005B97 → #057CC2 → #209DD7 → #7EC1E7 → #C2DCF2.
- Tipografía: el nombre OUTSPACE siempre como SVG del logo (no lo reescribas con una fuente). Titulares: grotesca pesada y ancha (propuesta: Archivo, pesos 800–900, ancho expandido). Texto: Montserrat. Microetiquetas, precios y datos técnicos: Space Mono en mayúsculas pequeñas, a veces entre corchetes tipo "[ NUEVO DROP ]".
- Fotografía: gente en movimiento (saltos, giros, calle), cielos abiertos, ángulos bajos. Producto sobre fondo blanco o sobre el degradado azul.

REFERENCIAS (carpeta referencias/; míralas antes de diseñar)
1. Tienda "FRZN" (paleta monocroma azul hielo): titular gigante condensado sobre la foto, textura de grafiti en spray detrás del modelo, slider numerado "01 —— 07", botón de añadir al carrito con forma geométrica y flecha, tarjetas de producto sobre paneles azul pálido, etiquetas pequeñas en monoespaciada entre corchetes, bloque final con montaña y frase en tres líneas.
2. Tienda "STRETKAT" (negro y blanco con acento rojo): tipografía itálica enorme que ocupa todo el ancho, fotos superpuestas sobre las letras, botón tipo píldora de color, tarjetas con esquinas redondeadas.
3. Tienda "lucir" (crema y negro con fotos en azul): palabra gigante recortada sobre la foto del hero, buscador y navegación en píldora, sección "Bestseller Now" en monoespaciada con rejilla asimétrica (tarjetas de distintos tamaños y alturas), "BUY NOW →" subrayado, collage editorial con vídeo.
4. Tienda "VOID" (blanco y negro editorial con acento lima): titular apilado de 4 líneas con una palabra en color, cuenta atrás del próximo drop (días : horas : minutos : segundos), rejilla de productos con puntos de color, lookbook en mosaico con bloques de color, newsletter sobre un globo terráqueo, footer de 4 columnas.

SÍNTESIS DE DIRECCIÓN DE ARTE PARA OUTSPACE
- Base editorial en blanco y negro con contraste fuerte (como VOID y STRETKAT); el acento de color es SIEMPRE el azul de marca o su degradado (donde VOID usa lima y STRETKAT rojo, Outspace usa #209DD7 o el degradado).
- Tipografía gigante que interactúa con la foto: letras que pasan por delante y por detrás del modelo (como "lucir"), titulares apilados con una palabra en azul.
- Microdetalles en monoespaciada entre corchetes y contadores numerados "01 —— 07" (FRZN).
- Rejillas asimétricas para destacados (lucir) y rejillas limpias para catálogo (VOID).
- El globo con retícula del logo es un motivo recurrente: hero, sección de perfumes, newsletter, tarjeta de fidelidad.
- Cuenta atrás de drops (VOID) para lanzamientos y Black Friday.
- Nada de diseño genérico tipo plantilla: cada sección debe tener una idea visual propia.

STACK TÉCNICO (úsalo salvo que te diga lo contrario)
- Next.js (App Router, última versión estable) + TypeScript estricto + Tailwind CSS v4.
- Componentes accesibles: shadcn/ui (Radix) restilizados con la marca; nada debe verse "shadcn por defecto".
- Animación: GSAP + ScrollTrigger + SplitText (gratuitos), Motion (motion.dev) para microinteracciones y layout animations, Lenis para scroll suave, View Transitions API para transiciones entre páginas, React Three Fiber + drei SOLO para el globo 3D (con carga diferida y versión estática de respaldo).
- Base de datos y cuentas: Supabase (Postgres, Auth, Storage, Row Level Security), región São Paulo. ORM: Drizzle con migraciones versionadas.
- Validación: Zod. Formularios: React Hook Form. Estado del carrito en cliente: Zustand con persistencia.
- Correos transaccionales: Resend + React Email.
- Pagos: Wompi (principal: tarjetas, PSE, Nequi, Bancolombia) y Mercado Pago (secundario). Ambos detrás de una interfaz común PaymentProvider.
- Despliegue: Vercel. Pruebas: Vitest (unitarias) y Playwright (E2E y capturas visuales).

REGLAS DE TRABAJO
- Mobile first: diseña y prueba primero a 390 px de ancho; luego 768, 1280 y 1440.
- Rendimiento mínimo en móvil (Lighthouse): Performance ≥ 85, Accessibility ≥ 95, LCP < 2,5 s, CLS < 0,1, INP < 200 ms. Las animaciones no pueden romper estos números: carga GSAP/Three de forma diferida y anima solo transform y opacity.
- Respeta prefers-reduced-motion en TODAS las animaciones (versión sin movimiento o con fundido simple).
- Accesibilidad: contraste AA, foco visible, navegación completa con teclado, textos alternativos.
- Dinero siempre en enteros COP (nunca float). Precios y totales SIEMPRE se calculan en el servidor; el cliente nunca decide un precio, descuento o cantidad de puntos.
- Secretos solo en variables de entorno; crea .env.example documentado. Nunca subas claves al repositorio.
- Usa las claves de PRUEBA (sandbox) de las pasarelas hasta que yo diga lo contrario.
- Commits pequeños y descriptivos. Al final de cada fase: corre lint, typecheck y tests, toma capturas con Playwright (móvil y escritorio) de las pantallas nuevas, y dame un resumen corto de qué hiciste, qué falta y qué necesitas de mí. Luego DETENTE y espera mi aprobación.
- Si una decisión no está en este documento, elige la opción razonable, dímelo en el resumen y sigue.
- Mantén un CLAUDE.md en la raíz con lo esencial de este proyecto (marca, stack, comandos, convenciones) para que cualquier sesión nueva arranque con contexto.

Empieza por la FASE 0 tal como está en PROMPT-WEB-OUTSPACE.md.
```

---

## 2. Skills y herramientas de diseño y animación para Claude Code

Instálalas antes de la Fase 0 (o pídele a Claude Code que lo haga en la Fase 0). Los nombres exactos de los plugins pueden cambiar; si alguno no aparece, búscalo con `/plugin`.

| Herramienta | Para qué sirve aquí | Cómo se activa |
|---|---|---|
| **frontend-design** (skill oficial de Anthropic) | Evita diseños genéricos; empuja tipografía, composición y detalle con criterio | `/plugin marketplace add anthropics/claude-code` y luego instalar el plugin `frontend-design` |
| **Skills de ejemplo de Anthropic** (`theme-factory`, `brand-guidelines`, `webapp-testing`) | Sistema de temas, aplicar la guía de marca y probar la web con Playwright | `/plugin marketplace add anthropics/skills` y luego instalar `example-skills` |
| **Skill propia `outspace-design`** (se crea en la Fase 0) | Reglas de marca, tokens y recetas de animación de Outspace, para que todas las fases sean coherentes | La crea Claude Code en `.claude/skills/outspace-design/SKILL.md` |
| **Playwright MCP** | Que Claude Code vea la web en un navegador real, haga capturas y compare con las referencias | `claude mcp add playwright -- npx @playwright/mcp@latest` |
| **Context7 MCP** | Documentación actualizada de Next.js, GSAP, Motion, Supabase, Wompi | `claude mcp add context7 -- npx -y @upstash/context7-mcp` |
| **Figma MCP** (opcional) | Si quieres maquetar o retocar pantallas en Figma antes de programarlas | Conector de Figma |

---

## 3. Fases (pega una a la vez)

### FASE 0 · Cimientos, sistema de diseño y skills

```text
FASE 0 — Cimientos y sistema de diseño.

1. Crea el proyecto Next.js + TypeScript + Tailwind v4 con la estructura: app/(tienda), app/(cuenta), app/admin, app/api, components/ui, components/motion, lib/, db/, emails/, tests/.
2. Configura ESLint, Prettier, Vitest, Playwright, Husky (lint + typecheck antes de cada commit) y .env.example.
3. Logo: convierte cada página de referencias/OUTSPACE.pdf a SVG optimizado (pdftocairo -svg o Inkscape + SVGO) y guárdalas en public/brand/ con nombres claros (logo-completo-negro.svg, figura-blanco.svg, globo-azul.svg…). Crea un componente <Logo variant="..." /> y genera favicon, apple-touch-icon e imagen Open Graph.
4. Tokens de diseño en CSS (variables + tema Tailwind): colores de marca y degradado, escala tipográfica fluida (clamp) con titulares gigantes, espaciados, radios, sombras, duraciones y curvas de animación (ease "out-expo" para entradas, "in-out-quart" para transiciones). Modo oscuro = negro de marca.
5. Fuentes con next/font: Archivo (titulares), Montserrat (texto), Space Mono (etiquetas y precios).
6. Primitivas de animación reutilizables en components/motion/:
   - <RevealText> (titulares que entran por líneas o letras con SplitText)
   - <Reveal> (fundido + subida al entrar en pantalla)
   - <Parallax> (capas a distinta velocidad)
   - <Marquee> (cinta infinita de marcas: Nike, Jordan, Lattafa, Armaf…)
   - <MagneticButton> (botón que sigue levemente al cursor en escritorio)
   - <Counter> (números que cuentan, para puntos y precios)
   - <Countdown> (cuenta atrás de drops estilo VOID)
   - <SmoothScroll> (Lenis sincronizado con ScrollTrigger)
   - transición entre páginas con View Transitions
   Todas respetan prefers-reduced-motion.
7. Crea la skill del proyecto en .claude/skills/outspace-design/SKILL.md con: resumen de marca y tono, tokens, reglas de composición sacadas de las referencias, catálogo de primitivas de animación y cuándo usar cada una, y una lista de "prohibido" (sombras grises genéricas, botones redondeados por defecto, gradientes morados, iconos de stock sin estilo).
8. Crea una página interna /design-system que muestre logo, colores, tipografías, botones, tarjetas de producto de ejemplo, etiquetas y cada animación funcionando.
9. Crea CLAUDE.md con lo esencial.

Criterio de aceptación: /design-system se ve con personalidad Outspace en móvil y escritorio, Lighthouse móvil ≥ 90 en esa página, y las animaciones se desactivan con reduced motion. Muéstrame capturas y espera mi OK.
```

### FASE 1 · Catálogo, home y páginas de producto

```text
FASE 1 — Catálogo y vitrina.

Base de datos (Drizzle + Supabase, con migraciones y RLS):
- brands, categories (Ropa, Sneakers, Accesorios, Perfumes árabes, Perfumes de diseñador), products (nombre, slug, marca, categoría, género hombre/mujer/unisex, descripción, precio_cop, precio_antes_cop, etiquetas, estado borrador/publicado, destacado, drop_at para lanzamientos), product_variants (talla, color, SKU, stock), product_images (orden, alt).
- Atributos de perfume: concentración (EDP, EDT, extrait, parfum), ml, familia olfativa, notas de salida/corazón/fondo, duración estimada, ocasión.
- Seed con unos 30 productos de ejemplo (ropa, sneakers y perfumes) con imágenes de prueba, para poder diseñar con datos reales.

Páginas:
- HOME: hero con el globo 3D girando y la figura del logo saltando delante (versión estática en móviles lentos), titular gigante "SAL DE TU ESPACIO" que entra letra a letra y pasa por detrás del modelo; cinta de marcas; "Lo más pedido" en rejilla asimétrica (estilo lucir); bloque de drop con cuenta atrás (estilo VOID); sección de perfumes con el globo de fondo; lookbook en mosaico; bloque "100 % originales" (garantía de autenticidad, envíos a toda Colombia, pagos seguros con PSE/Nequi/tarjeta); newsletter sobre el globo; footer de 4 columnas con WhatsApp e Instagram.
- CATÁLOGO (/tienda, /hombre, /mujer, /sneakers, /perfumes/arabes, /perfumes/disenador): filtros por marca, talla, color, precio, género y, en perfumes, familia olfativa y concentración; ordenar por novedad y precio; filtros en panel lateral en escritorio y hoja inferior en móvil; filtros reflejados en la URL; tarjetas con segunda foto al pasar el ratón, puntos de color y etiqueta "[ NUEVO ]" o "[ ÚLTIMAS TALLAS ]".
- PRODUCTO: galería con zoom y deslizamiento en móvil, contador "01 —— 05" (FRZN), selector de talla con stock por talla, guía de tallas, para perfumes una pirámide olfativa animada (salida, corazón, fondo), sello "Original garantizado", bloque "Completa el look" (ropa + sneaker + perfume), productos relacionados, botón de WhatsApp "¿Dudas con la talla?" con mensaje prellenado.
- Búsqueda instantánea con sugerencias.
- Páginas: Autenticidad, Envíos, Cambios y devoluciones, Contacto, Preguntas frecuentes (contenido de ejemplo para que yo lo edite).

SEO: metadatos por página, datos estructurados Product/Offer en COP, sitemap.xml, robots.txt, URLs en español.

Criterio de aceptación: puedo navegar home → catálogo → filtrar → producto en el móvil sin tirones; Lighthouse móvil ≥ 85 en home y producto. Capturas y espera mi OK.
```

### FASE 2 · Carrito de compras

```text
FASE 2 — Carrito.

- Carrito en panel lateral (drawer) que se abre con animación al añadir, más página /carrito completa.
- Animación de "volar al carrito": la miniatura del producto viaja hasta el icono y el contador rebota.
- Cambiar cantidad y talla, eliminar con opción de deshacer, guardar para después.
- Persistencia: invitados en localStorage; usuarios con sesión en base de datos; al iniciar sesión se fusionan ambos carritos sin duplicar.
- El servidor revalida precio y stock en cada cambio y al abrir el checkout; si algo cambió, avisa al cliente con un mensaje claro.
- Barra de progreso "Te faltan $ X para el envío gratis" (umbral configurable, por defecto $ 250.000).
- Línea "Con esta compra ganas X puntos Outspace" (de momento cálculo con la regla de la Fase 5 en modo vista previa).
- Campo de cupón de descuento (tabla coupons: porcentaje o valor fijo, mínimo de compra, fechas, usos máximos).
- Sugerencia "Completa el look" y muestra de perfume gratis como gancho.
- Carrito vacío con ilustración del logo saltando y botón a lo más vendido.
- Tests unitarios del cálculo de totales y tests E2E de añadir, cambiar y quitar.

Criterio de aceptación: el total que muestra el carrito siempre coincide con el que calcula el servidor; el carrito sobrevive a recargar la página y a iniciar sesión. Capturas y espera mi OK.
```

### FASE 3 · Cuentas de cliente

```text
FASE 3 — Cuentas.

- Registro e inicio de sesión con Supabase Auth: correo con enlace mágico o código, y Google. Compra como invitado permitida (con opción de crear cuenta al final para guardar puntos).
- Perfil: nombre, celular, cédula opcional (para facturación), fecha de cumpleaños (para el regalo de puntos), talla habitual.
- Libreta de direcciones con departamento y municipio de Colombia (lista oficial DANE en un JSON), barrio, dirección e indicaciones.
- Historial de pedidos con estado y seguimiento.
- Lista de deseos.
- Consentimiento de tratamiento de datos (Ley 1581 de 2012, habeas data) con casilla separada para recibir publicidad; guarda fecha y versión aceptada.
- Correo de bienvenida con React Email en el estilo de la marca.

Criterio de aceptación: puedo crear cuenta, guardar dirección, ver mis pedidos de prueba y borrar mi cuenta. RLS impide ver datos de otro usuario (añade un test que lo compruebe). Capturas y espera mi OK.
```

### FASE 4 · Checkout y pasarelas de pago

```text
FASE 4 — Checkout y pagos.

Checkout en una sola página con pasos plegables y animados: 1) Contacto, 2) Envío, 3) Pago, con el resumen fijo a un lado (abajo en móvil).

Envío:
- Tarifas por zona (Medellín/área metropolitana, ciudades principales, resto del país) editables desde el admin, con días estimados. Envío gratis por encima del umbral.
- Deja preparada una interfaz ShippingProvider para conectar más adelante una transportadora o agregador (Coordinadora, Servientrega, Envía, Mipaquete) y generar guías.

Pagos (interfaz PaymentProvider común, proveedor elegible por variable de entorno):
- WOMPI (principal): Web Checkout/Widget con firma de integridad (SHA-256 de referencia + monto en centavos + moneda + secreto de integridad, calculada en el servidor). Métodos: tarjeta, PSE, Nequi, Botón Bancolombia. Webhook /api/webhooks/wompi que verifica el checksum del evento con el secreto de eventos antes de tocar el pedido.
- MERCADO PAGO (secundario): Checkout Pro con preferencia creada en el servidor y webhook /api/webhooks/mercadopago verificado con la firma x-signature.
- Consulta la documentación actual de ambas pasarelas (Context7 o web) antes de programar; si algo de lo anterior cambió, sigue la documentación y dímelo.
- Los webhooks son idempotentes (si llega el mismo evento dos veces no pasa nada) y se guardan en una tabla payment_events.
- Página de retorno que consulta el estado real en el servidor; nunca marca un pedido como pagado por el redirect del navegador.

Pedidos:
- Estados: pendiente_pago → pagado → preparando → enviado → entregado; y cancelado, rechazado, reembolsado. Historial de cambios con fecha.
- Al crear el pedido se reserva stock 30 minutos; si el pago no llega, se libera.
- Número de pedido legible (OUT-000123).
- Correos: pedido recibido, pago confirmado, pedido enviado (con guía), pedido entregado.
- Página de confirmación con animación del logo saltando y confeti azul sutil, resumen y puntos que ganará.

Legal en el checkout: aceptación de términos, aviso del derecho de retracto (Estatuto del Consumidor, Ley 1480) y enlace a la política de datos.

Pruebas: E2E completo en sandbox de Wompi (pago aprobado, rechazado y pendiente por PSE) y test de webhook duplicado.

Criterio de aceptación: puedo comprar de punta a punta en sandbox con tarjeta, PSE y Nequi; el pedido cambia de estado solo por webhook verificado. Capturas y espera mi OK.
```

### FASE 5 · Puntos y tarjeta de fidelidad "Outspace Club"

```text
FASE 5 — Programa de fidelidad Outspace Club.

Reglas (todas configurables desde el admin; estos son los valores por defecto):
- Ganas 1 punto por cada $ 1.000 pagados en productos (sin contar envío ni lo pagado con puntos).
- 1 punto = $ 10 de descuento (equivale a un 1 % de vuelta).
- Niveles según lo comprado en los últimos 12 meses, con nombres de la marca:
  · DESPEGUE (desde $ 0): multiplicador x1.
  · ÓRBITA (desde $ 800.000): x1,25, envío gratis siempre, acceso anticipado a drops.
  · GALAXIA (desde $ 2.000.000): x1,5, regalo de cumpleaños mejorado, acceso anticipado y producto sorpresa en algunos pedidos.
- Bonos: 100 puntos por crear cuenta, puntos dobles en el mes de cumpleaños, 50 puntos por reseña con foto de un producto comprado.
- Los puntos de una compra quedan "pendientes" al pagar y pasan a "disponibles" 5 días hábiles después de la entrega (fin del plazo de retracto). Si el pedido se cancela o devuelve, se anulan.
- Caducan a los 12 meses de haberse ganado.
- Canje en el checkout: hasta el 30 % del valor de los productos, con un deslizador animado "Usar X puntos = -$ Y".

Implementación:
- Libro contable de puntos inalterable (tabla loyalty_ledger: tipo ganado/pendiente/canjeado/caducado/anulado/ajuste, puntos, pedido, motivo, fecha). El saldo se calcula desde el libro, nunca se edita a mano. Los ajustes manuales del admin quedan registrados con quién y por qué.
- Todo cálculo de puntos ocurre en el servidor, dentro de transacciones, y el canje se valida otra vez al confirmar el pago.
- Tarea programada diaria (cron de Vercel) que libera pendientes, caduca puntos vencidos, recalcula niveles y avisa por correo 30 días antes de que caduquen puntos.

Tarjeta de fidelidad digital:
- En /cuenta/club una tarjeta con el degradado azul de marca, el globo con retícula de fondo, la figura del logo, nombre del cliente, número de socio (OUT-XXXX-XXXX), nivel, saldo de puntos con contador animado y un código QR con el número de socio.
- Efectos: inclinación 3D con el ratón o el giroscopio del móvil, brillo holográfico que se mueve con la inclinación, giro para ver el reverso (beneficios del nivel), animación especial al subir de nivel.
- Barra de progreso hacia el siguiente nivel y lista de movimientos de puntos.
- Botón "Descargar tarjeta" (imagen) y deja preparada la opción de añadirla a Google Wallet / Apple Wallet para una fase posterior (no la actives aún).
- Página pública /club que explica el programa con una animación por scroll de los tres niveles.

Pruebas: unitarias de todas las reglas (ganar, multiplicadores, canje máximo, anulación por devolución, caducidad) y E2E de compra con canje.

Criterio de aceptación: tras una compra de prueba veo los puntos pendientes, al simular la entrega + 5 días hábiles pasan a disponibles, y puedo canjearlos en otra compra sin pasar del 30 %. Capturas de la tarjeta (anverso, reverso, móvil) y espera mi OK.
```

### FASE 6 · Panel de administración

```text
FASE 6 — Admin.

Panel en /admin, solo para usuarios con rol admin (comprobado en el servidor y con RLS):
- Resumen: ventas del día, semana y mes, pedidos por estado, productos con poco stock.
- Productos: crear, editar, duplicar, subir y ordenar fotos (arrastrar), variantes y stock, programar un drop con fecha (alimenta la cuenta atrás de la home).
- Pedidos: lista con filtros, detalle, cambiar estado (dispara los correos), añadir número de guía, imprimir orden de despacho.
- Clientes: ficha con pedidos, nivel y puntos; ajuste manual de puntos con motivo.
- Club: editar reglas (puntos por cada $ X, valor del punto, umbrales y multiplicadores de nivel, % máximo de canje).
- Cupones, tarifas de envío y umbral de envío gratis.
- Exportar pedidos y clientes a CSV.
Diseño sobrio y rápido (aquí prima la claridad, no la animación), pero con la marca.

Criterio de aceptación: puedo subir un producto nuevo con fotos y tallas y verlo publicado en la tienda sin tocar código. Capturas y espera mi OK.
```

### FASE 7 · Pulido, rendimiento, analítica y legal

```text
FASE 7 — Pulido final.

- Revisión visual completa contra las referencias y la skill outspace-design: ritmo, espaciados, jerarquía, coherencia de animaciones (ni demasiadas ni lentas: entradas de 0,4–0,8 s).
- Cursor personalizado sutil en escritorio, estados de carga con esqueletos de marca, página 404 con el astronauta/figura flotando "Te saliste del mapa".
- Rendimiento: imágenes AVIF/WebP con next/image y tamaños correctos, fuentes con subset, lazy loading de GSAP y Three, caché de páginas de catálogo (ISR) e invalidación cuando cambie un producto.
- Accesibilidad: auditoría con axe en todas las páginas, corrige todo lo crítico.
- Analítica con consentimiento: GA4 con eventos de ecommerce (view_item, add_to_cart, begin_checkout, purchase), Meta Pixel y TikTok Pixel; banner de cookies.
- Páginas legales con plantilla para que yo las revise: Términos y condiciones, Política de tratamiento de datos (Ley 1581), Cambios, devoluciones y derecho de retracto (Ley 1480), Política de envíos. Marca claramente que deben revisarlas un abogado o contador.
- Botón flotante de WhatsApp con mensaje prellenado según la página.

Criterio de aceptación: Lighthouse móvil ≥ 85 en performance y ≥ 95 en accesibilidad, SEO y buenas prácticas en home, catálogo, producto y checkout. Informe de Lighthouse y capturas; espera mi OK.
```

### FASE 8 · Pruebas finales y salida a producción

```text
FASE 8 — Lanzamiento.

- Suite E2E completa en Playwright: navegación, búsqueda, carrito, registro, compra con cada método de pago en sandbox, canje de puntos, admin.
- Revisión de seguridad: cabeceras (CSP, HSTS), rate limiting en login, cupones y webhooks, validación Zod en todas las rutas, RLS revisado tabla por tabla, ningún secreto en el cliente.
- Copias de seguridad de la base de datos y plan para restaurar.
- Despliegue en Vercel con dominio propio y HTTPS; entorno de staging separado de producción.
- Checklist para mí (no lo hagas tú): crear cuentas de producción en Wompi y Mercado Pago, pasarles los datos de la empresa, cambiar a claves de producción, configurar las URL de webhook de producción, verificar el dominio en Resend, facturación electrónica DIAN (propón cómo conectarla más adelante con Alegra o Siigo).
- Hacer una compra real pequeña con cada método de pago y reembolsarla.
- Guía corta en docs/OPERACION.md: cómo subir productos, gestionar pedidos, ajustar puntos y qué hacer si falla un pago.

Criterio de aceptación: la web está en producción, una compra real se completa de punta a punta y los puntos se registran. Resumen final y lista de mejoras para después.
```

---

## 4. Para después del lanzamiento (no entra en estas fases)

- Tarjeta de fidelidad en Google Wallet y Apple Wallet.
- Compra a cuotas con Addi u otra opción "compra ahora, paga después".
- Pago contra entrega en ciudades principales.
- Guías de envío automáticas con transportadora.
- Facturación electrónica DIAN conectada.
- Referidos: puntos por traer amigos.
