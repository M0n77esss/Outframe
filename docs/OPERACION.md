# Operación diaria de Outspace

Guía corta para quien maneja la tienda. Todo se hace desde **outspace.co/admin** (entra con tu
correo; tu cuenta debe estar en `ADMIN_EMAILS` o la debe haber agregado otro admin).

Todo lo que haces en el admin queda registrado (quién, qué y cuándo).

---

## 1. Subir un producto

1. **Admin → Productos → + Nuevo producto.**
2. Nombre, marca, categoría, para quién (hombre/mujer/unisex) y descripción. El enlace (slug) se
   arma solo; cámbialo solo si hace falta (cambiarlo después rompe los enlaces que ya compartiste).
3. **Fotos**: arrástralas o usa "Subir fotos" (JPG, PNG, WebP o AVIF, máximo 8 MB). Se optimizan
   solas. La **primera es la portada**: arrastra para ordenar. Escribe en cada una qué se ve
   (lo leen los lectores de pantalla y Google).
4. **Tallas y stock**: en "Agregar varias tallas de un color" escribe `38, 39, 40, 41`, el color y
   el stock de cada una → "Agregar tallas". El SKU se sugiere solo. Perfumes: una "talla" con los ml.
5. **Precio** en pesos, sin puntos (`459900`). "Precio anterior" solo si está en descuento (debe ser
   mayor).
6. **Publicación**: "Borrador" no se ve en la tienda. "Publicado" sí (pide al menos una foto).
   **Drop**: pon fecha y hora (hora de Colombia): antes de esa hora se ve con cuenta atrás y no se
   puede comprar; los socios Órbita y Galaxia la ven antes.
7. **Guardar producto.** Se ve en la tienda en segundos ("Ver en la tienda ↗").

¿Producto parecido a otro? Ábrelo y usa **Duplicar**: queda como borrador con "-copia".

## 2. Pedidos

**Admin → Pedidos.** Filtra por estado, fechas o busca por número (`OUT-000123`), correo o nombre.

| Estado                       | Qué significa                           | Quién lo cambia                           |
| ---------------------------- | --------------------------------------- | ----------------------------------------- |
| Esperando pago               | Se creó y el stock está apartado 30 min | Nadie: se paga o vence solo               |
| Pagado                       | La pasarela confirmó el pago            | **Solo la pasarela** (nunca a mano)       |
| Preparando                   | Lo estás empacando                      | Tú                                        |
| En camino                    | Salió con guía                          | Tú (pide transportadora y número de guía) |
| Entregado                    | Lo recibió                              | Tú                                        |
| Cancelado / Devuelto         | Se anuló o volvió                       | Tú: libera el stock y anula los puntos    |
| Pago rechazado / Reembolsado | Lo dijo la pasarela                     | Nadie                                     |

Cada cambio le manda un correo al cliente (pagado, en camino con guía, entregado).

**Para despachar:** abre el pedido → "Imprimir orden de despacho" (dirección, celular, productos y
tallas) → empaca → cambia a **En camino** con la guía.

**Exportar:** botón CSV en Pedidos y en Clientes (abre en Excel; separador `;`).

## 3. Clientes y puntos (Outspace Club)

**Admin → Clientes →** ficha con pedidos, nivel, puntos disponibles y pendientes.

- Los puntos de una compra quedan **pendientes** y pasan a **disponibles** 5 días hábiles después
  de la entrega (por eso es importante marcar **Entregado**).
- **Ajustar puntos**: escribe la cantidad (negativa para quitar) y el motivo (obligatorio, queda
  registrado). No se pueden editar ni borrar movimientos: si te equivocas, haz otro ajuste.
- **Reglas del club** (puntos por cada $, valor del punto, niveles, % máximo de canje):
  **Admin → Club**. Aplican desde ese momento, no cambian puntos ya ganados.

## 4. Cupones y envíos

- **Admin → Cupones**: porcentaje o valor fijo, compra mínima, fechas y usos máximos. Desactívalo en
  vez de borrarlo (así queda el historial).
- **Admin → Envíos**: precio y días de cada zona y el umbral de envío gratis (se actualiza en el
  banner de la tienda, el carrito y el checkout).

## 5. Si algo falla con un pago

| Lo que pasa                                            | Qué hacer                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| El cliente pagó y el pedido sigue "Esperando pago"     | Espera 5 minutos (el aviso de la pasarela puede tardar). Revisa la transacción en el panel de **Wompi** (o Mercado Pago) con el número de pedido. Si está **aprobada** allá y no aquí, revisa en Vercel → Logs `/api/webhooks/wompi` y escribe a soporte técnico. **No lo marques pagado a mano.** |
| El pedido venció (30 min) pero el cliente sí pagó      | Pasa a "Pagado" solo cuando llegue el aviso; si no hay stock, la tienda avisa y se reembolsa desde la pasarela.                                                                                                                                                                                    |
| Pago rechazado                                         | El cliente ve "No pasó" con botón para reintentar (el carrito se rearma solo).                                                                                                                                                                                                                     |
| El cliente pide reversión del pago (Ley 1480, art. 51) | Se gestiona en la pasarela; cuando llegue, el pedido pasa a Reembolsado y los puntos se anulan solos.                                                                                                                                                                                              |
| La tienda no carga                                     | Mira `outspace.co/api/health` (debe decir `"ok": true`) y el estado de Vercel y Supabase.                                                                                                                                                                                                          |

## 6. Copias de seguridad

- Supabase (plan Pro) guarda una copia diaria de 7 días: **Supabase → Database → Backups**.
- Además, **cada semana** (y antes de cambios grandes): `npm run db:backup` → archivo en
  `backups/` (contiene datos personales: guárdalo en una carpeta privada de Drive/OneDrive, nunca
  en el repositorio ni por chat).
- Para restaurar en una base nueva: ver `docs/LANZAMIENTO.md` → "Plan de restauración".
- Las fotos de productos viven en Supabase Storage (bucket `productos`): guarda también los
  originales en tu computador.

## 7. Datos personales (Ley 1581)

- Si un cliente pide sus datos o borrar su cuenta, puede hacerlo él mismo en **Mi cuenta →
  Privacidad**. Si te escribe, respóndele en máximo 10 días hábiles (consultas) o 15 (reclamos).
- No envíes bases de clientes por WhatsApp ni correo. El CSV es solo para uso interno.
