import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  addresses,
  cartItems,
  carts,
  consents,
  loyaltyLedger,
  loyaltyMembers,
  loyaltyNotices,
  orderEvents,
  orderItems,
  orders,
  profiles,
  wishlistItems,
  type OrderAddress,
} from "@/db/schema";
import { getCatalog } from "@/lib/catalog/queries";
import { onOrderPaid } from "@/lib/loyalty/server";
import { findDepartment, findMunicipality } from "@/lib/geo/colombia";
import type { AddressData } from "./address-schema";
import { CONSENT_VERSIONS, type ProfileData } from "./schemas";

/**
 * Datos de la cuenta. TODAS las funciones reciben el userId de la sesión validada en el servidor
 * (getSessionUser) y filtran por él: nunca se confía en un id que mande el navegador.
 */

export type Profile = typeof profiles.$inferSelect;
export type Address = typeof addresses.$inferSelect;
export type ConsentKind = "datos" | "publicidad";
export type ConsentState = { granted: boolean; version: string; at: string } | null;

export async function getProfile(userId: string): Promise<Profile | null> {
  const db = await getDb();
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return row ?? null;
}

/** Estado vigente de cada consentimiento (la fila más reciente de cada tipo). */
export async function getConsents(userId: string): Promise<Record<ConsentKind, ConsentState>> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(consents)
    .where(eq(consents.userId, userId))
    .orderBy(desc(consents.createdAt));
  const latest = (kind: ConsentKind): ConsentState => {
    const r = rows.find((c) => c.kind === kind);
    return r ? { granted: r.granted, version: r.version, at: r.createdAt.toISOString() } : null;
  };
  return { datos: latest("datos"), publicidad: latest("publicidad") };
}

/** Le falta terminar el registro: no tiene perfil o no aceptó la versión vigente del tratamiento de datos. */
export async function needsOnboarding(userId: string): Promise<boolean> {
  const [profile, c] = await Promise.all([getProfile(userId), getConsents(userId)]);
  return !profile || !c.datos?.granted || c.datos.version !== CONSENT_VERSIONS.datos;
}

/**
 * Termina el registro: crea/actualiza el perfil y guarda los consentimientos con fecha y versión.
 * Devuelve true si es la primera vez (para mandar el correo de bienvenida una sola vez).
 */
export async function completeOnboarding(
  user: { id: string; email: string },
  data: {
    fullName: string;
    phone?: string | null;
    birthday?: string | null;
    acceptMarketing: boolean;
  },
  userAgent: string | null,
): Promise<{ firstTime: boolean }> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ welcomeSentAt: profiles.welcomeSentAt })
      .from(profiles)
      .where(eq(profiles.userId, user.id));
    await tx
      .insert(profiles)
      .values({
        userId: user.id,
        email: user.email,
        fullName: data.fullName,
        phone: data.phone ?? null,
        birthday: data.birthday ?? null,
      })
      .onConflictDoUpdate({
        target: profiles.userId,
        set: { fullName: data.fullName, updatedAt: new Date() },
      });
    await tx.insert(consents).values([
      { userId: user.id, kind: "datos", granted: true, version: CONSENT_VERSIONS.datos, userAgent },
      {
        userId: user.id,
        kind: "publicidad",
        granted: data.acceptMarketing,
        version: CONSENT_VERSIONS.publicidad,
        userAgent,
      },
    ]);
    return { firstTime: !existing?.welcomeSentAt };
  });
}

/**
 * Pedidos hechos como invitado con el mismo correo pasan a la cuenta (sus puntos también, Fase 5).
 * Seguro porque el correo de la sesión ya lo verificó Supabase Auth (código o enlace).
 */
export async function claimGuestOrders(userId: string, email: string): Promise<number> {
  if (!email) return 0;
  const db = await getDb();
  const claimed = await db
    .update(orders)
    .set({ userId, updatedAt: new Date() })
    .where(
      and(
        isNull(orders.userId),
        sql`lower(${orders.email}) = lower(${email})`,
        eq(orders.isTest, false),
      ),
    )
    .returning({
      id: orders.id,
      number: orders.number,
      status: orders.status,
      pointsPreview: orders.pointsPreview,
      pointsRedeemed: orders.pointsRedeemed,
    });
  // Los pedidos ya pagados suman sus puntos (pendientes hasta el fin del retracto).
  const paid = claimed.filter((o) =>
    ["pagado", "preparando", "enviado", "entregado"].includes(o.status),
  );
  for (const o of paid) {
    await db.transaction((tx) => onOrderPaid(tx, { ...o, userId, pointsRedeemed: 0 }));
  }
  return claimed.length;
}

export async function markWelcomeSent(userId: string): Promise<void> {
  const db = await getDb();
  await db.update(profiles).set({ welcomeSentAt: new Date() }).where(eq(profiles.userId, userId));
}

export async function updateProfile(userId: string, data: ProfileData): Promise<void> {
  const db = await getDb();
  await db
    .update(profiles)
    .set({
      fullName: data.fullName,
      phone: data.phone ?? null,
      documentId: data.documentId ?? null,
      birthday: data.birthday ?? null,
      usualSizeClothing: data.usualSizeClothing ?? null,
      usualSizeShoes: data.usualSizeShoes ?? null,
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, userId));
}

/** Añade una fila nueva al registro (nunca edita las anteriores). */
export async function setMarketingConsent(
  userId: string,
  granted: boolean,
  userAgent: string | null,
) {
  const db = await getDb();
  await db.insert(consents).values({
    userId,
    kind: "publicidad",
    granted,
    version: CONSENT_VERSIONS.publicidad,
    userAgent,
  });
}

/* ───────────── Direcciones ───────────── */

export async function listAddresses(userId: string): Promise<Address[]> {
  const db = await getDb();
  return db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(desc(addresses.isDefault), asc(addresses.createdAt));
}

const MAX_ADDRESSES = 10;

/** Crea o edita. La primera dirección queda como principal; solo puede haber una principal. */
export async function saveAddress(userId: string, data: AddressData, id?: string): Promise<string> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const own = await tx
      .select({ id: addresses.id, isDefault: addresses.isDefault })
      .from(addresses)
      .where(eq(addresses.userId, userId));
    if (id && !own.some((a) => a.id === id)) throw new Error("Dirección no encontrada.");
    if (!id && own.length >= MAX_ADDRESSES) {
      throw new Error(`Puedes guardar hasta ${MAX_ADDRESSES} direcciones.`);
    }
    const isDefault =
      data.isDefault || own.length === 0 || (id ? own.find((a) => a.id === id)?.isDefault : false);
    if (isDefault) {
      await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
    }
    const values = {
      label: data.label,
      recipient: data.recipient,
      phone: data.phone,
      departmentCode: data.departmentCode,
      municipalityCode: data.municipalityCode,
      neighborhood: data.neighborhood,
      addressLine: data.addressLine,
      notes: data.notes ?? null,
      isDefault: !!isDefault,
    };
    if (id) {
      await tx
        .update(addresses)
        .set({ ...values, updatedAt: new Date() })
        .where(and(eq(addresses.id, id), eq(addresses.userId, userId)));
      return id;
    }
    const [row] = await tx
      .insert(addresses)
      .values({ ...values, userId })
      .returning({ id: addresses.id });
    return row!.id;
  });
}

export async function deleteAddress(userId: string, id: string): Promise<void> {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [removed] = await tx
      .delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
      .returning({ isDefault: addresses.isDefault });
    if (removed?.isDefault) {
      // La más antigua que quede pasa a ser la principal.
      const [next] = await tx
        .select({ id: addresses.id })
        .from(addresses)
        .where(eq(addresses.userId, userId))
        .orderBy(asc(addresses.createdAt))
        .limit(1);
      if (next)
        await tx.update(addresses).set({ isDefault: true }).where(eq(addresses.id, next.id));
    }
  });
}

export async function setDefaultAddress(userId: string, id: string): Promise<void> {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [own] = await tx
      .select({ id: addresses.id })
      .from(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, userId)));
    if (!own) return;
    await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
    await tx.update(addresses).set({ isDefault: true }).where(eq(addresses.id, id));
  });
}

/* ───────────── Pedidos ───────────── */

export type OrderStatus = (typeof orders.$inferSelect)["status"];

export type OrderSummary = {
  number: string;
  status: OrderStatus;
  totalCop: number;
  createdAt: string;
  itemCount: number;
  isTest: boolean;
  images: string[];
};

export async function listOrders(userId: string): Promise<OrderSummary[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(50);
  if (!rows.length) return [];
  const items = await db
    .select({
      orderId: orderItems.orderId,
      quantity: orderItems.quantity,
      imageUrl: orderItems.imageUrl,
    })
    .from(orderItems)
    .where(
      inArray(
        orderItems.orderId,
        rows.map((o) => o.id),
      ),
    );
  return rows.map((o) => {
    const own = items.filter((i) => i.orderId === o.id);
    return {
      number: o.number,
      status: o.status,
      totalCop: o.totalCop,
      createdAt: o.createdAt.toISOString(),
      itemCount: own.reduce((n, i) => n + i.quantity, 0),
      isTest: o.isTest,
      images: own
        .map((i) => i.imageUrl)
        .filter((u): u is string => !!u)
        .slice(0, 3),
    };
  });
}

export async function getOrder(userId: string, number: string) {
  const db = await getDb();
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.number, number), eq(orders.userId, userId)))
    .limit(1);
  if (!order) return null;
  const [items, events] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    db
      .select()
      .from(orderEvents)
      .where(eq(orderEvents.orderId, order.id))
      .orderBy(asc(orderEvents.createdAt)),
  ]);
  return { order, items, events };
}

const TEST_FLOW: { status: OrderStatus; note: string; hoursAgo: number }[] = [
  { status: "pendiente_pago", note: "Recibimos tu pedido.", hoursAgo: 74 },
  { status: "pagado", note: "Pago aprobado (prueba).", hoursAgo: 73 },
  { status: "preparando", note: "Revisamos que todo sea original y lo empacamos.", hoursAgo: 50 },
  { status: "enviado", note: "Salió con la transportadora.", hoursAgo: 26 },
  { status: "entregado", note: "Entregado. ¡Que lo disfrutes!", hoursAgo: 2 },
];

/**
 * Crea un pedido de PRUEBA con productos reales del catálogo, para ver el historial y el
 * seguimiento antes de la Fase 4 (checkout). Solo disponible con las herramientas de prueba.
 * `stage` = hasta qué estado avanzó (0 = recibido … 4 = entregado).
 */
export async function createTestOrder(
  user: { id: string; email: string },
  stage: number,
): Promise<string> {
  const db = await getDb();
  const catalog = (await getCatalog()).filter((p) => p.variants.some((v) => v.stock > 0));
  const picks = [...catalog]
    .sort(() => Math.random() - 0.5)
    .slice(0, 1 + Math.floor(Math.random() * 3));
  const lines = picks.map((p) => {
    const variant = p.variants.find((v) => v.stock > 0)!;
    return {
      variantId: variant.id,
      productSlug: p.slug,
      productName: p.name,
      brandName: p.brand.name,
      variantLabel: [variant.size, variant.colorName].filter(Boolean).join(" · "),
      imageUrl: p.images[0]?.url ?? null,
      unitPriceCop: p.priceCop,
      quantity: 1,
    };
  });
  const subtotal = lines.reduce((n, l) => n + l.unitPriceCop * l.quantity, 0);
  const shipping = subtotal >= 250000 ? 0 : 14900;
  const [address] = await listAddresses(user.id);
  const shippingAddress: OrderAddress = address
    ? {
        recipient: address.recipient,
        phone: address.phone,
        department: findDepartment(address.departmentCode)?.name ?? "",
        municipality:
          findMunicipality(address.departmentCode, address.municipalityCode)?.name ?? "",
        neighborhood: address.neighborhood,
        addressLine: address.addressLine,
        notes: address.notes,
      }
    : {
        recipient: "Cliente de prueba",
        phone: "3000000000",
        department: "Bogotá, D. C.",
        municipality: "Bogotá, D. C.",
        neighborhood: "Chapinero",
        addressLine: "Calle 60 # 9-83",
      };
  const flow = TEST_FLOW.slice(0, Math.min(Math.max(stage, 0), TEST_FLOW.length - 1) + 1);
  const now = Date.now();
  const status = flow.at(-1)!.status;
  const shipped = flow.some((f) => f.status === "enviado");

  return db.transaction(async (tx) => {
    // Los pedidos reales (Fase 4) usarán una secuencia; los de prueba llevan el prefijo PRUEBA.
    const number = `PRUEBA-${randomBytes(3).toString("hex").toUpperCase()}`;
    const [order] = await tx
      .insert(orders)
      .values({
        number,
        userId: user.id,
        email: user.email,
        status,
        subtotalCop: subtotal,
        shippingCop: shipping,
        totalCop: subtotal + shipping,
        shippingAddress,
        carrier: shipped ? "Servientrega (prueba)" : null,
        trackingCode: shipped ? String(2000000000 + Math.floor(Math.random() * 99999999)) : null,
        isTest: true,
        createdAt: new Date(now - flow[0]!.hoursAgo * 3_600_000),
      })
      .returning({ id: orders.id });
    await tx.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: order!.id })));
    await tx.insert(orderEvents).values(
      flow.map((f) => ({
        orderId: order!.id,
        status: f.status,
        note: f.note,
        createdAt: new Date(now - f.hoursAgo * 3_600_000),
      })),
    );
    return number;
  });
}

/* ───────────── Lista de deseos ───────────── */

export async function listWishlistIds(userId: string): Promise<string[]> {
  const db = await getDb();
  const rows = await db
    .select({ productId: wishlistItems.productId })
    .from(wishlistItems)
    .where(eq(wishlistItems.userId, userId))
    .orderBy(desc(wishlistItems.createdAt));
  return rows.map((r) => r.productId);
}

export async function setWishlisted(userId: string, productId: string, on: boolean): Promise<void> {
  const db = await getDb();
  if (on) {
    await db.insert(wishlistItems).values({ userId, productId }).onConflictDoNothing();
  } else {
    await db
      .delete(wishlistItems)
      .where(and(eq(wishlistItems.userId, userId), eq(wishlistItems.productId, productId)));
  }
}

/* ───────────── Borrar cuenta y exportar datos ───────────── */

/**
 * Borra los datos personales de la cuenta. Los pedidos se conservan (obligación contable) pero
 * sin vínculo al cliente. El usuario de Supabase Auth lo borra quien llama (supabaseAdmin).
 */
export async function deleteAccountData(userId: string): Promise<void> {
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.delete(wishlistItems).where(eq(wishlistItems.userId, userId));
    await tx.delete(addresses).where(eq(addresses.userId, userId));
    await tx.delete(consents).where(eq(consents.userId, userId));
    await tx.delete(profiles).where(eq(profiles.userId, userId));
    // Outspace Club: el libro es inalterable salvo al borrar la cuenta (permiso solo en esta transacción).
    await tx.execute(sql`select set_config('outspace.permitir_borrado', 'si', true)`);
    await tx.delete(loyaltyLedger).where(eq(loyaltyLedger.userId, userId));
    await tx.delete(loyaltyMembers).where(eq(loyaltyMembers.userId, userId));
    await tx.delete(loyaltyNotices).where(eq(loyaltyNotices.userId, userId));
    const own = await tx.select({ id: carts.id }).from(carts).where(eq(carts.userId, userId));
    if (own.length) {
      await tx.delete(cartItems).where(
        inArray(
          cartItems.cartId,
          own.map((c) => c.id),
        ),
      );
      await tx.delete(carts).where(eq(carts.userId, userId));
    }
    // Pedidos de prueba: se borran. Reales: se desvinculan.
    await tx.delete(orders).where(and(eq(orders.userId, userId), eq(orders.isTest, true)));
    await tx.update(orders).set({ userId: null }).where(eq(orders.userId, userId));
  });
}

/** Todo lo que guardamos del cliente, para descargar (derecho a conocer sus datos). */
export async function exportAccountData(userId: string) {
  const db = await getDb();
  const [profile, consentRows, addressRows, orderRows, wishlist] = await Promise.all([
    getProfile(userId),
    db.select().from(consents).where(eq(consents.userId, userId)).orderBy(asc(consents.createdAt)),
    listAddresses(userId),
    listOrders(userId),
    listWishlistIds(userId),
  ]);
  return {
    generadoEl: new Date().toISOString(),
    perfil: profile,
    consentimientos: consentRows.map((c) => ({
      tipo: c.kind,
      aceptado: c.granted,
      version: c.version,
      fecha: c.createdAt,
    })),
    direcciones: addressRows,
    pedidos: orderRows,
    listaDeDeseos: wishlist,
  };
}
