import "server-only";
import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { and, asc, eq, inArray, isNull, lt, sql } from "drizzle-orm";
import { createElement } from "react";
import { getDb, type Database } from "@/db";
import {
  coupons,
  orderEvents,
  orderItems,
  orders,
  paymentEvents,
  productVariants,
  shippingRates,
  type OrderAddress,
} from "@/db/schema";
import OrderUpdateEmail, { type OrderEmailKind } from "@/emails/order-update";
import type { AddressData } from "@/lib/account/address-schema";
import type { OrderStatusKey } from "@/lib/account/format";
import { listAddresses, saveAddress } from "@/lib/account/server";
import type { SessionUser } from "@/lib/auth/session";
import { quoteCart } from "@/lib/cart/server";
import type { CartInput, CartNotice, PricedCart } from "@/lib/cart/types";
import { sendEmail } from "@/lib/email/send";
import { findDepartment, findMunicipality } from "@/lib/geo/colombia";
import { formatCOP } from "@/lib/money";
import { getPaymentProvider, activeProviderId } from "@/lib/payments/config";
import type { ParsedWebhook, ProviderId } from "@/lib/payments/types";
import {
  deliveryWindow,
  quoteShipping,
  type ShippingQuote,
  type ShippingRate,
} from "@/lib/shipping/zones";
import { SITE } from "@/lib/site";
import { getStoreSettings } from "@/lib/store/settings";
import { clampRedemption, earnPoints, maxRedeemablePoints } from "@/lib/loyalty/rules";
import {
  memberContext,
  onOrderPaid,
  onOrderReversed,
  RedemptionError,
  reserveRedemption,
  returnRedemption,
} from "@/lib/loyalty/server";
import { checkoutSchema, TERMS_VERSION, type CheckoutInput } from "./checkout-schema";
import { canMoveManually, releasesStock, statusAfterPayment } from "./status";

/** Minutos que se aparta el stock mientras llega el pago. */
export const RESERVATION_MINUTES = 30;

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Filas de un execute() crudo (postgres-js devuelve un arreglo; PGlite, { rows }). */
function rowsOf<T>(result: unknown): T[] {
  return (Array.isArray(result) ? result : (result as { rows: T[] }).rows) as T[];
}

/* ───────────── Envío ───────────── */

export async function loadShippingRates(): Promise<ShippingRate[]> {
  const db = await getDb();
  const rows = await db.select().from(shippingRates).orderBy(asc(shippingRates.sortOrder));
  return rows.map((r) => ({
    zone: r.zone,
    label: r.label,
    priceCop: r.priceCop,
    daysMin: r.daysMin,
    daysMax: r.daysMax,
    municipalities: r.municipalities,
  }));
}

export type CheckoutQuote = {
  priced: PricedCart;
  shipping: ShippingQuote | null;
  /** Total a pagar: productos con descuento − puntos + envío (si ya hay municipio). */
  totalCop: number;
  /** Outspace Club: canje (máximo 30 % de los productos) y puntos que ganará. */
  points: {
    available: number;
    max: number;
    used: number;
    discountCop: number;
    earn: number;
    pointValueCop: number;
    tier: { key: string; name: string };
  };
};

/** Cotización completa del checkout. Todo en el servidor, con precios, stock y puntos frescos. */
export async function quoteCheckout(
  cart: CartInput,
  municipalityCode?: string | null,
  opts: { userId?: string | null; pointsToUse?: number } = {},
): Promise<CheckoutQuote> {
  const ctx = await memberContext(opts.userId ?? null);
  const priced = await quoteCart(cart, {
    multiplier: ctx.multiplier,
    earlyAccessHours: ctx.tier.earlyAccess ? ctx.settings.earlyAccessHours : 0,
  });
  const productsCop = priced.totalCop;
  let shipping = municipalityCode
    ? quoteShipping(
        municipalityCode,
        productsCop,
        await loadShippingRates(),
        (await getStoreSettings()).freeShippingFromCop,
      )
    : null;
  // Niveles Órbita y Galaxia: envío gratis siempre.
  if (shipping && ctx.tier.freeShipping && !shipping.free) {
    shipping = { ...shipping, costCop: 0, free: true };
  }
  const redemption = opts.userId
    ? clampRedemption(opts.pointsToUse ?? 0, productsCop, ctx.available, ctx.settings)
    : { points: 0, discountCop: 0 };
  const earn = earnPoints({
    productsCop,
    pointsDiscountCop: redemption.discountCop,
    tier: ctx.tier,
    birthdayMonth: ctx.birthdayMonth,
    settings: ctx.settings,
  });
  return {
    priced,
    shipping,
    totalCop: productsCop - redemption.discountCop + (shipping?.costCop ?? 0),
    points: {
      available: ctx.available,
      max: opts.userId ? maxRedeemablePoints(productsCop, ctx.available, ctx.settings) : 0,
      used: redemption.points,
      discountCop: redemption.discountCop,
      earn,
      pointValueCop: ctx.settings.pointValueCop,
      tier: { key: ctx.tier.key, name: ctx.tier.name },
    },
  };
}

/* ───────────── Crear pedido ───────────── */

export type CreateOrderResult =
  | { ok: true; number: string; paymentUrl: string }
  | { ok: false; error: string; notices?: CartNotice[]; fields?: Record<string, string> };

class StockError extends Error {}

const BLOCKING: CartNotice["kind"][] = ["precio", "stock", "agotado", "no-disponible"];

export async function createOrder(
  raw: CheckoutInput,
  user: SessionUser | null,
  origin: string,
): Promise<CreateOrderResult> {
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[issue.path.join(".")] ??= issue.message;
    return { ok: false, error: "Revisa los datos marcados.", fields };
  }
  const input = parsed.data;
  // De paso, devuelve al inventario lo apartado por pedidos vencidos (además del cron).
  await releaseExpiredReservations().catch((e) => console.error("[pedido] liberar reservas", e));

  // 1 · Dirección: una guardada (debe ser de este cliente) o una nueva.
  let address: AddressData;
  if ("addressId" in input.shipping) {
    if (!user) return { ok: false, error: "Entra a tu cuenta para usar tus direcciones." };
    const own = (await listAddresses(user.id)).find(
      (a) => a.id === (input.shipping as { addressId: string }).addressId,
    );
    if (!own) return { ok: false, error: "Esa dirección no está en tu cuenta." };
    address = { ...own, notes: own.notes ?? null };
  } else {
    address = input.shipping.address;
    if (user && input.shipping.saveToAccount)
      await saveAddress(user.id, address).catch(() => undefined);
  }

  // 2 · Cotiza de nuevo: si algo cambió (precio, stock), se avisa antes de cobrar.
  const quote = await quoteCheckout(input.cart, address.municipalityCode, {
    userId: user?.id ?? null,
    pointsToUse: input.pointsToUse ?? 0,
  });
  const { priced, shipping } = quote;
  const blocking = priced.notices.filter((n) => BLOCKING.includes(n.kind));
  if (blocking.length) {
    return { ok: false, error: "Tu carrito cambió. Revísalo antes de pagar.", notices: blocking };
  }
  if (!priced.lines.length || !shipping) return { ok: false, error: "Tu carrito está vacío." };

  const department = findDepartment(address.departmentCode)?.name ?? "";
  const municipality =
    findMunicipality(address.departmentCode, address.municipalityCode)?.name ?? "";
  const shippingAddress: OrderAddress = {
    recipient: address.recipient,
    phone: address.phone,
    department,
    municipality,
    neighborhood: address.neighborhood,
    addressLine: address.addressLine,
    notes: address.notes ?? null,
  };
  const providerId: ProviderId = input.provider ?? activeProviderId();
  const now = new Date();
  const reservedUntil = new Date(now.getTime() + RESERVATION_MINUTES * 60_000);
  const accessToken = randomBytes(18).toString("base64url");
  const sample = priced.sample.eligible ? priced.sample.selected : null;

  // 3 · Pedido + reserva de stock en una sola transacción (si falta stock, no se crea nada).
  const db = await getDb();
  let created: { id: string; number: string };
  try {
    created = await db.transaction(async (tx) => {
      const [seq] = rowsOf<{ n: number }>(
        await tx.execute(sql`select nextval('order_number_seq')::int as n`),
      );
      const number = `OUT-${String(seq!.n).padStart(6, "0")}`;
      const reserve = [
        ...priced.lines.map((l) => ({
          variantId: l.variantId,
          quantity: l.quantity,
          name: l.name,
        })),
        ...(sample ? [{ variantId: sample.variantId, quantity: 1, name: sample.name }] : []),
      ];
      for (const r of reserve) {
        const done = await tx
          .update(productVariants)
          .set({ stock: sql`${productVariants.stock} - ${r.quantity}` })
          .where(
            and(
              eq(productVariants.id, r.variantId),
              sql`${productVariants.stock} >= ${r.quantity}`,
            ),
          )
          .returning({ id: productVariants.id });
        if (!done.length) throw new StockError(`${r.name} se acaba de agotar.`);
      }
      const [order] = await tx
        .insert(orders)
        .values({
          number,
          userId: user?.id ?? null,
          email: input.contact.email,
          status: "pendiente_pago",
          subtotalCop: priced.subtotalCop,
          discountCop: priced.discountCop,
          shippingCop: shipping.costCop,
          totalCop: quote.totalCop,
          couponCode: priced.coupon?.code ?? null,
          shippingAddress,
          customerName: input.contact.fullName,
          customerPhone: input.contact.phone,
          customerDocument: input.contact.documentId ?? null,
          shippingZone: shipping.zone,
          shippingDaysMin: shipping.daysMin,
          shippingDaysMax: shipping.daysMax,
          pointsPreview: quote.points.earn,
          pointsRedeemed: quote.points.used,
          pointsDiscountCop: quote.points.discountCop,
          paymentProvider: providerId,
          reservedUntil,
          accessToken,
          termsVersion: TERMS_VERSION,
          termsAcceptedAt: now,
        })
        .returning({ id: orders.id, number: orders.number });
      await tx.insert(orderItems).values([
        ...priced.lines.map((l) => ({
          orderId: order!.id,
          variantId: l.variantId,
          productSlug: l.slug,
          productName: l.name,
          brandName: l.brand,
          variantLabel: [l.size, l.colorName].filter(Boolean).join(" · "),
          imageUrl: l.image,
          unitPriceCop: l.unitPriceCop,
          quantity: l.quantity,
        })),
        ...(sample
          ? [
              {
                orderId: order!.id,
                variantId: sample.variantId,
                productSlug: "",
                productName: `${sample.name} (muestra gratis)`,
                brandName: sample.brand,
                variantLabel: "Muestra",
                imageUrl: sample.image,
                unitPriceCop: 0,
                quantity: 1,
              },
            ]
          : []),
      ]);
      await tx.insert(orderEvents).values({
        orderId: order!.id,
        status: "pendiente_pago",
        note: `Recibimos tu pedido. Apartamos tus productos por ${RESERVATION_MINUTES} minutos.`,
      });
      // Canje de puntos: se valida otra vez contra el libro DENTRO de la transacción.
      if (user && quote.points.used > 0) {
        await reserveRedemption(tx, user.id, order!.id, quote.points.used, now);
      }
      // Galaxia: producto sorpresa en algunos pedidos (1 de cada 3), anotado para el equipo.
      if (user && quote.points.tier.key === "galaxia" && randomInt(3) === 0) {
        await tx.insert(orderEvents).values({
          orderId: order!.id,
          status: "pendiente_pago",
          note: "Galaxia: incluir un producto sorpresa en este pedido.",
        });
      }
      return order!;
    });
  } catch (e) {
    if (e instanceof StockError || e instanceof RedemptionError) {
      return { ok: false, error: e.message };
    }
    throw e;
  }

  // 4 · Link de pago firmado en el servidor. Si la pasarela falla, se libera todo.
  const returnUrl = `${origin}/checkout/resultado?pedido=${created.number}&t=${accessToken}`;
  try {
    const { url } = await getPaymentProvider(providerId, origin).createCheckout({
      number: created.number,
      totalCop: quote.totalCop,
      email: input.contact.email,
      customerName: input.contact.fullName,
      customerPhone: input.contact.phone,
      customerDocument: input.contact.documentId ?? null,
      addressLine: `${address.addressLine}, ${address.neighborhood}`,
      city: municipality,
      region: department,
      returnUrl,
      webhookUrl: `${origin}/api/webhooks/${providerId}`,
      expiresAt: reservedUntil,
      items: priced.lines.map((l) => ({
        title: `${l.brand} ${l.name} (${l.size})`,
        quantity: l.quantity,
        unitPriceCop: l.unitPriceCop,
      })),
      shippingCop: shipping.costCop,
      discountCop: priced.discountCop + quote.points.discountCop,
    });
    await notifyOrder(created.id, "recibido", origin);
    return { ok: true, number: created.number, paymentUrl: url };
  } catch (e) {
    console.error("[pedido] no se pudo crear el pago", e);
    await db.transaction(async (tx) => {
      await releaseStock(tx, created.id);
      await returnRedemption(tx, {
        id: created.id,
        userId: user?.id ?? null,
        number: created.number,
      });
      await tx
        .update(orders)
        .set({ status: "cancelado", updatedAt: new Date() })
        .where(eq(orders.id, created.id));
      await tx.insert(orderEvents).values({
        orderId: created.id,
        status: "cancelado",
        note: "No se pudo abrir la pasarela de pago.",
      });
    });
    return {
      ok: false,
      error: "No pudimos conectar con la pasarela de pago. Intenta de nuevo en un momento.",
    };
  }
}

/* ───────────── Stock ───────────── */

/** Devuelve al inventario lo apartado por el pedido (una sola vez). */
async function releaseStock(tx: Tx, orderId: string): Promise<void> {
  const [order] = await tx
    .select({ released: orders.stockReleasedAt })
    .from(orders)
    .where(eq(orders.id, orderId))
    .for("update");
  if (!order || order.released) return;
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  for (const item of items) {
    if (!item.variantId) continue;
    await tx
      .update(productVariants)
      .set({ stock: sql`${productVariants.stock} + ${item.quantity}` })
      .where(eq(productVariants.id, item.variantId));
  }
  await tx.update(orders).set({ stockReleasedAt: new Date() }).where(eq(orders.id, orderId));
}

/** Si el pago llega después de liberar el stock, se vuelve a apartar (lo que haya). */
async function reserveAgain(tx: Tx, orderId: string): Promise<string | null> {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  const short: string[] = [];
  for (const item of items) {
    if (!item.variantId) continue;
    const done = await tx
      .update(productVariants)
      .set({ stock: sql`${productVariants.stock} - ${item.quantity}` })
      .where(
        and(
          eq(productVariants.id, item.variantId),
          sql`${productVariants.stock} >= ${item.quantity}`,
        ),
      )
      .returning({ id: productVariants.id });
    if (!done.length) short.push(item.productName);
  }
  await tx.update(orders).set({ stockReleasedAt: null }).where(eq(orders.id, orderId));
  return short.length ? `Pago tardío: revisar stock de ${short.join(", ")}.` : null;
}

/**
 * Libera las reservas vencidas (30 min sin pago). Se llama desde el cron y, por si acaso, al abrir
 * el checkout. El pedido pasa a "cancelado"; si después llega el pago aprobado, se recupera.
 */
export async function releaseExpiredReservations(now = new Date()): Promise<number> {
  const db = await getDb();
  const expired = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.status, "pendiente_pago"),
        lt(orders.reservedUntil, now),
        isNull(orders.stockReleasedAt),
      ),
    )
    .limit(100);
  for (const { id } of expired) {
    await db.transaction(async (tx) => {
      const [o] = await tx
        .select({ status: orders.status, userId: orders.userId, number: orders.number })
        .from(orders)
        .where(eq(orders.id, id))
        .for("update");
      if (o?.status !== "pendiente_pago") return;
      await releaseStock(tx, id);
      await returnRedemption(tx, { id, userId: o.userId, number: o.number });
      await tx
        .update(orders)
        .set({ status: "cancelado", updatedAt: new Date() })
        .where(eq(orders.id, id));
      await tx.insert(orderEvents).values({
        orderId: id,
        status: "cancelado",
        note: "Se venció el tiempo para pagar y liberamos los productos.",
      });
    });
  }
  return expired.length;
}

/* ───────────── Webhooks ───────────── */

export type WebhookOutcome =
  "aplicado" | "repetido" | "sin_cambio" | "sin_pedido" | "monto_no_coincide" | "rechazado";

/**
 * Aplica un webhook. Idempotente: (proveedor, clave del evento) es único en payment_events y se
 * inserta en la MISMA transacción que el cambio del pedido. Un evento sin firma válida se guarda
 * como rechazado y no toca nada.
 */
export async function applyWebhook(
  provider: ProviderId,
  parsed: ParsedWebhook,
  origin: string,
): Promise<WebhookOutcome> {
  const db = await getDb();
  if (!parsed.ok) {
    await db
      .insert(paymentEvents)
      .values({
        provider,
        eventKey: `rechazado:${randomBytes(9).toString("hex")}`,
        verified: false,
        outcome: `rechazado: ${parsed.reason}`,
        payload: parsed.payload ?? {},
      })
      .onConflictDoNothing();
    return "rechazado";
  }
  const event = parsed.event;
  let notify: { orderId: string; kind: OrderEmailKind } | null = null;

  const outcome = await db.transaction(async (tx): Promise<WebhookOutcome> => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.number, event.reference))
      .for("update");
    const base = {
      provider,
      eventKey: event.eventKey,
      orderId: order?.id ?? null,
      reference: event.reference,
      paymentId: event.paymentId,
      status: event.status,
      amountCop: Number.isFinite(event.amountCop) ? event.amountCop : null,
      verified: true,
      payload: event.payload as object,
    };
    const record = async (outcome: WebhookOutcome) => {
      const inserted = await tx
        .insert(paymentEvents)
        .values({ ...base, outcome })
        .onConflictDoNothing()
        .returning({ id: paymentEvents.id });
      return inserted.length > 0;
    };
    if (!order) return (await record("sin_pedido")) ? "sin_pedido" : "repetido";
    if (event.amountCop !== order.totalCop || event.currency !== "COP") {
      return (await record("monto_no_coincide")) ? "monto_no_coincide" : "repetido";
    }
    const next = statusAfterPayment(order.status, event.status);
    if (!(await record(next ? "aplicado" : "sin_cambio"))) return "repetido";
    if (!next) return "sin_cambio";

    let note: string | null =
      next === "pagado"
        ? "Pago aprobado."
        : next === "rechazado"
          ? "El pago no se aprobó."
          : next === "reembolsado"
            ? "Pago reembolsado."
            : "Pago anulado.";
    if (next === "pagado" && order.stockReleasedAt)
      note = (await reserveAgain(tx, order.id)) ?? note;
    if (releasesStock(next)) await releaseStock(tx, order.id);
    await tx
      .update(orders)
      .set({
        status: next,
        paymentProvider: provider,
        paymentId: event.paymentId,
        paidAt: next === "pagado" ? new Date() : order.paidAt,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));
    await tx.insert(orderEvents).values({ orderId: order.id, status: next, note });
    // Outspace Club: puntos pendientes al pagar (y revalidación del canje); devoluciones si no.
    if (next === "pagado") {
      const warning = await onOrderPaid(tx, order);
      if (warning)
        await tx.insert(orderEvents).values({ orderId: order.id, status: next, note: warning });
    } else if (next === "rechazado" || next === "cancelado") {
      await returnRedemption(tx, order);
    } else if (next === "reembolsado") {
      await onOrderReversed(tx, order);
    }
    if (next === "pagado" && order.couponCode) {
      await tx
        .update(coupons)
        .set({ uses: sql`${coupons.uses} + 1` })
        .where(eq(coupons.code, order.couponCode));
    }
    if (next === "pagado") {
      // "Lo más pedido": suma las unidades vendidas a cada producto.
      await tx.execute(sql`
        update products p set sales_count = p.sales_count + s.qty
        from (
          select v.product_id, sum(i.quantity)::int as qty
          from order_items i join product_variants v on v.id = i.variant_id
          where i.order_id = ${order.id} and i.unit_price_cop > 0
          group by v.product_id
        ) s where p.id = s.product_id`);
      notify = { orderId: order.id, kind: "pagado" };
    }
    return "aplicado";
  });

  if (notify) {
    const { orderId, kind } = notify;
    await notifyOrder(orderId, kind, origin);
  }
  return outcome;
}

/* ───────────── Cambios del equipo (admin, Fase 6) ───────────── */

export async function markShipped(
  orderId: string,
  carrier: string,
  trackingCode: string,
  origin: string,
) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({ status: "enviado", carrier, trackingCode, updatedAt: new Date() })
      .where(eq(orders.id, orderId));
    await tx
      .insert(orderEvents)
      .values({ orderId, status: "enviado", note: `Salió con ${carrier}.` });
  });
  await notifyOrder(orderId, "enviado", origin);
}

/** deliveredAt: fecha real de la entrega (desde ahí cuentan los 5 días hábiles del retracto). */
export async function markDelivered(orderId: string, origin: string, deliveredAt = new Date()) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({ status: "entregado", deliveredAt, updatedAt: new Date() })
      .where(eq(orders.id, orderId));
    await tx
      .insert(orderEvents)
      .values({ orderId, status: "entregado", note: "Entregado.", createdAt: deliveredAt });
  });
  await notifyOrder(orderId, "entregado", origin);
}

/* ───────────── Consulta (página de resultado) ───────────── */

export type OrderResult = {
  number: string;
  status: OrderStatusKey;
  totalCop: number;
  subtotalCop: number;
  discountCop: number;
  shippingCop: number;
  pointsPreview: number;
  couponCode: string | null;
  email: string;
  provider: ProviderId | null;
  reservedUntil: string | null;
  delivery: string | null;
  address: OrderAddress;
  items: {
    slug: string;
    name: string;
    brand: string;
    label: string;
    image: string | null;
    quantity: number;
    unitPriceCop: number;
    totalCop: number;
  }[];
};

/** El pedido solo se ve con su llave (invitados) o si es de la cuenta con sesión. */
export async function getOrderResult(
  number: string,
  token: string | null,
  user: SessionUser | null,
): Promise<OrderResult | null> {
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.number, number)).limit(1);
  if (!order) return null;
  const tokenOk =
    !!token &&
    !!order.accessToken &&
    token.length === order.accessToken.length &&
    timingSafeEqual(Buffer.from(token), Buffer.from(order.accessToken));
  const owner = !!user && order.userId === user.id;
  if (!tokenOk && !owner) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  return {
    number: order.number,
    status: order.status,
    totalCop: order.totalCop,
    subtotalCop: order.subtotalCop,
    discountCop: order.discountCop,
    shippingCop: order.shippingCop,
    pointsPreview: order.pointsPreview,
    couponCode: order.couponCode,
    email: order.email,
    provider: order.paymentProvider,
    reservedUntil: order.reservedUntil?.toISOString() ?? null,
    delivery:
      order.shippingDaysMin && order.shippingDaysMax
        ? deliveryWindow(order.shippingDaysMin, order.shippingDaysMax)
        : null,
    address: order.shippingAddress,
    items: items.map((i) => ({
      slug: i.productSlug,
      name: i.productName,
      brand: i.brandName,
      label: i.variantLabel,
      image: i.imageUrl,
      quantity: i.quantity,
      unitPriceCop: i.unitPriceCop,
      totalCop: i.unitPriceCop * i.quantity,
    })),
  };
}

/** Líneas para volver a intentar la compra (pedido rechazado o vencido). */
export async function cartFromOrder(
  number: string,
  token: string | null,
  user: SessionUser | null,
): Promise<CartInput | null> {
  const result = await getOrderResult(number, token, user);
  if (!result) return null;
  const db = await getDb();
  const [order] = await db
    .select({ id: orders.id, coupon: orders.couponCode })
    .from(orders)
    .where(eq(orders.number, number));
  const items = await db
    .select({
      variantId: orderItems.variantId,
      quantity: orderItems.quantity,
      price: orderItems.unitPriceCop,
    })
    .from(orderItems)
    .where(and(eq(orderItems.orderId, order!.id), sql`${orderItems.unitPriceCop} > 0`));
  return {
    lines: items
      .filter((i) => i.variantId)
      .map((i) => ({ variantId: i.variantId!, quantity: i.quantity })),
    couponCode: order!.coupon,
  };
}

/* ───────────── Correos ───────────── */

const SUBJECTS: Record<OrderEmailKind, (n: string) => string> = {
  recibido: (n) => `Recibimos tu pedido ${n}`,
  pagado: (n) => `Pago confirmado · ${n}`,
  enviado: (n) => `Tu pedido ${n} va en camino`,
  entregado: (n) => `Tu pedido ${n} llegó`,
};

export async function notifyOrder(
  orderId: string,
  kind: OrderEmailKind,
  origin: string,
): Promise<void> {
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!order || order.isTest) return;
  const items = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, [orderId]));
  const site = SITE.url || origin;
  const a = order.shippingAddress;
  await sendEmail(
    order.email,
    SUBJECTS[kind](order.number),
    createElement(OrderUpdateEmail, {
      kind,
      siteUrl: site,
      name: order.customerName ?? a.recipient,
      number: order.number,
      orderUrl: order.userId
        ? `${site}/cuenta/pedidos/${order.number}`
        : `${site}/checkout/resultado?pedido=${order.number}&t=${order.accessToken}`,
      items: items.map((i) => ({
        name: i.productName,
        detail: `${i.variantLabel} · ${i.quantity} × ${formatCOP(i.unitPriceCop)}`,
        total: i.unitPriceCop ? formatCOP(i.unitPriceCop * i.quantity) : "Gratis",
        image: i.imageUrl ? new URL(i.imageUrl, site).toString() : null,
      })),
      subtotal: formatCOP(order.subtotalCop),
      discount: order.discountCop ? formatCOP(order.discountCop) : null,
      shipping: order.shippingCop ? formatCOP(order.shippingCop) : "Gratis",
      total: formatCOP(order.totalCop),
      points: order.pointsPreview,
      address: `${a.addressLine}, ${a.neighborhood}, ${a.municipality}`,
      delivery:
        order.shippingDaysMin && order.shippingDaysMax
          ? deliveryWindow(order.shippingDaysMin, order.shippingDaysMax)
          : "Te avisamos",
      carrier: order.carrier,
      trackingCode: order.trackingCode,
    }),
  );
}

/* ───────────── Cambio de estado desde el admin ───────────── */

export class OrderTransitionError extends Error {}

/**
 * Cambios que hace el equipo (admin). NUNCA marca un pedido como pagado: eso solo lo hace el
 * webhook verificado. Cancelar o devolver libera el stock y anula los puntos del Club.
 */
export async function adminChangeStatus(
  orderId: string,
  to: OrderStatusKey,
  origin: string,
  opts: { carrier?: string; trackingCode?: string; note?: string } = {},
) {
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!order) throw new OrderTransitionError("Ese pedido no existe.");
  if (!canMoveManually(order.status, to)) {
    throw new OrderTransitionError(`No se puede pasar de "${order.status}" a "${to}".`);
  }
  if (to === "enviado") {
    if (!opts.carrier?.trim() || !opts.trackingCode?.trim()) {
      throw new OrderTransitionError(
        "Para marcarlo como enviado, escribe la transportadora y la guía.",
      );
    }
    return markShipped(orderId, opts.carrier.trim(), opts.trackingCode.trim(), origin);
  }
  if (to === "entregado") return markDelivered(orderId, origin);

  await db.transaction(async (tx) => {
    const wasPaid = ["pagado", "preparando", "enviado", "entregado"].includes(order.status);
    if (to === "cancelado" || to === "devuelto") {
      await releaseStock(tx, orderId);
      if (wasPaid) await onOrderReversed(tx, order);
      else await returnRedemption(tx, order);
    }
    await tx
      .update(orders)
      .set({ status: to, updatedAt: new Date() })
      .where(eq(orders.id, orderId));
    const defaultNote =
      to === "preparando"
        ? "Estamos revisando que todo sea original y empacando tu pedido."
        : to === "cancelado"
          ? wasPaid
            ? "Pedido cancelado. El reembolso se hace desde la pasarela de pago."
            : "Pedido cancelado."
          : "Recibimos la devolución del pedido.";
    await tx
      .insert(orderEvents)
      .values({ orderId, status: to, note: opts.note?.trim() || defaultNote });
  });
}
