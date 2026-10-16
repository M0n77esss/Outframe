import "server-only";
import { randomInt } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { createElement } from "react";
import { getDb, type Database } from "@/db";
import {
  loyaltyLedger,
  loyaltyMembers,
  loyaltyNotices,
  loyaltySettings,
  orderItems,
  orders,
  profiles,
} from "@/db/schema";
import ExpiringPointsEmail from "@/emails/expiring-points";
import { sendEmail } from "@/lib/email/send";
import { formatCOP } from "@/lib/money";
import { SITE } from "@/lib/site";
import { addBusinessDays, bogotaDate } from "./business-days";
import {
  addMonths,
  computeBalance,
  DEFAULT_LOYALTY_SETTINGS,
  expiringSoon,
  formatMemberNumber,
  isBirthdayMonth,
  nextTierProgress,
  tierFor,
  type Balance,
  type LedgerEntry,
  type LoyaltySettings,
  type TierKey,
  type TierRule,
} from "./rules";

/**
 * Outspace Club en el servidor. TODO cálculo de puntos pasa por aquí, dentro de transacciones, y
 * el libro (loyalty_ledger) solo recibe inserciones. Las reglas puras están en rules.ts.
 */

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Conn = Database | Tx;

/** Estados en los que el pedido cuenta como comprado (para niveles y puntos). */
const PAID_STATES = ["pagado", "preparando", "enviado", "entregado"] as const;

export async function getLoyaltySettings(conn?: Conn): Promise<LoyaltySettings> {
  const db = conn ?? (await getDb());
  const [row] = await db
    .select()
    .from(loyaltySettings)
    .where(eq(loyaltySettings.key, "default"))
    .limit(1);
  return row ? { ...DEFAULT_LOYALTY_SETTINGS, ...row.settings } : DEFAULT_LOYALTY_SETTINGS;
}

/* ───────────── Socios ───────────── */

/** Crea la tarjeta del socio si no existe (número OUT-XXXX-XXXX único). */
export async function ensureMember(userId: string, conn?: Conn) {
  const db = conn ?? (await getDb());
  const [existing] = await db
    .select()
    .from(loyaltyMembers)
    .where(eq(loyaltyMembers.userId, userId));
  if (existing) return existing;
  for (let attempt = 0; attempt < 5; attempt++) {
    const digits = String(randomInt(0, 100_000_000)).padStart(8, "0");
    const [created] = await db
      .insert(loyaltyMembers)
      .values({ userId, memberNumber: formatMemberNumber(digits) })
      .onConflictDoNothing()
      .returning();
    if (created) return created;
    const [raced] = await db.select().from(loyaltyMembers).where(eq(loyaltyMembers.userId, userId));
    if (raced) return raced;
  }
  throw new Error("No se pudo crear el número de socio.");
}

/** Compras en productos de los últimos 12 meses (lo que define el nivel). */
export async function spentLast12m(userId: string, now: Date, conn?: Conn): Promise<number> {
  const db = conn ?? (await getDb());
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${orders.subtotalCop} - ${orders.discountCop} - ${orders.pointsDiscountCop}), 0)::int`,
    })
    .from(orders)
    .where(
      and(
        eq(orders.userId, userId),
        inArray(orders.status, [...PAID_STATES]),
        gte(orders.paidAt, addMonths(now, -12)),
      ),
    );
  return row?.total ?? 0;
}

/** Recalcula y guarda el nivel. Devuelve el nivel nuevo. */
export async function refreshTier(userId: string, now = new Date(), conn?: Conn): Promise<TierKey> {
  const db = conn ?? (await getDb());
  const settings = await getLoyaltySettings(db);
  await ensureMember(userId, db);
  const spent = await spentLast12m(userId, now, db);
  const tier = tierFor(spent, settings).key;
  await db
    .update(loyaltyMembers)
    .set({ tier, spentLast12mCop: spent, updatedAt: now })
    .where(eq(loyaltyMembers.userId, userId));
  return tier;
}

/* ───────────── Libro y saldo ───────────── */

async function entriesOf(
  userId: string,
  conn: Conn,
): Promise<(LedgerEntry & { dedupeKey: string | null })[]> {
  const rows = await conn
    .select()
    .from(loyaltyLedger)
    .where(eq(loyaltyLedger.userId, userId))
    .orderBy(asc(loyaltyLedger.createdAt));
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    points: r.points,
    createdAt: r.createdAt,
    expiresAt: r.expiresAt,
    relatedId: r.relatedId,
    orderId: r.orderId,
    reason: r.reason,
    dedupeKey: r.dedupeKey,
  }));
}

export async function getBalance(userId: string, now = new Date(), conn?: Conn): Promise<Balance> {
  const db = conn ?? (await getDb());
  return computeBalance(await entriesOf(userId, db), now);
}

/** Inserta un movimiento. Con dedupeKey, si ya existe no hace nada (idempotente). */
async function record(
  conn: Conn,
  entry: {
    userId: string;
    type: LedgerEntry["type"];
    points: number;
    reason: string;
    orderId?: string | null;
    relatedId?: string | null;
    expiresAt?: Date | null;
    createdBy?: string | null;
    dedupeKey?: string;
    now?: Date;
  },
): Promise<boolean> {
  if (entry.points === 0) return false;
  const inserted = await conn
    .insert(loyaltyLedger)
    .values({
      userId: entry.userId,
      type: entry.type,
      points: entry.points,
      reason: entry.reason,
      orderId: entry.orderId ?? null,
      relatedId: entry.relatedId ?? null,
      expiresAt: entry.expiresAt ?? null,
      createdBy: entry.createdBy ?? null,
      dedupeKey: entry.dedupeKey ?? null,
      createdAt: entry.now ?? new Date(),
    })
    .onConflictDoNothing()
    .returning({ id: loyaltyLedger.id });
  return inserted.length > 0;
}

/** Bloquea la tarjeta del socio dentro de la transacción (serializa canjes del mismo cliente). */
async function lockMember(tx: Tx, userId: string) {
  await ensureMember(userId, tx);
  await tx
    .select({ id: loyaltyMembers.userId })
    .from(loyaltyMembers)
    .where(eq(loyaltyMembers.userId, userId))
    .for("update");
}

/* ───────────── Contexto para el checkout ───────────── */

export type MemberContext = {
  settings: LoyaltySettings;
  tier: TierRule;
  birthdayMonth: boolean;
  available: number;
  /** Multiplicador total que se aplica al ganar (nivel x cumpleaños). */
  multiplier: number;
};

export async function memberContext(
  userId: string | null,
  now = new Date(),
): Promise<MemberContext> {
  const db = await getDb();
  const settings = await getLoyaltySettings(db);
  if (!userId) {
    const tier = tierFor(0, settings);
    return { settings, tier, birthdayMonth: false, available: 0, multiplier: tier.multiplier };
  }
  const [member, [profile], balance] = await Promise.all([
    ensureMember(userId, db),
    db.select({ birthday: profiles.birthday }).from(profiles).where(eq(profiles.userId, userId)),
    getBalance(userId, now, db),
  ]);
  const tier = settings.tiers.find((t) => t.key === member.tier) ?? tierFor(0, settings);
  const birthdayMonth = isBirthdayMonth(profile?.birthday, bogotaDate(now));
  return {
    settings,
    tier,
    birthdayMonth,
    available: Math.max(0, balance.available),
    multiplier: birthdayMonth ? tier.multiplier * tier.birthdayMultiplier : tier.multiplier,
  };
}

/** Opciones del carrito según el socio: multiplicador de puntos y acceso anticipado a drops. */
export async function cartOptionsFor(userId: string | null | undefined) {
  if (!userId) return {};
  const ctx = await memberContext(userId);
  return {
    multiplier: ctx.multiplier,
    earlyAccessHours: ctx.tier.earlyAccess ? ctx.settings.earlyAccessHours : 0,
  };
}

/* ───────────── Movimientos por eventos del pedido ───────────── */

/** Canje al crear el pedido: se valida contra el saldo DENTRO de la transacción y se descuenta. */
export async function reserveRedemption(
  tx: Tx,
  userId: string,
  orderId: string,
  points: number,
  now = new Date(),
) {
  if (points <= 0) return;
  await lockMember(tx, userId);
  const balance = computeBalance(await entriesOf(userId, tx), now);
  if (balance.available < points)
    throw new RedemptionError("Ya no tienes esos puntos disponibles.");
  await record(tx, {
    userId,
    type: "canjeado",
    points: -points,
    orderId,
    reason: "Canje en un pedido",
    dedupeKey: `canje:${orderId}`,
    now,
  });
}

export class RedemptionError extends Error {}

/** Pago confirmado (webhook verificado): valida otra vez el canje y anota los puntos como pendientes. */
export async function onOrderPaid(
  tx: Tx,
  order: {
    id: string;
    userId: string | null;
    number: string;
    pointsPreview: number;
    pointsRedeemed: number;
  },
  now = new Date(),
): Promise<string | null> {
  if (!order.userId) return null;
  await lockMember(tx, order.userId);
  let warning: string | null = null;
  if (order.pointsRedeemed > 0) {
    // Re-validación del canje al confirmar el pago: debe existir y no haberse devuelto.
    const entries = await entriesOf(order.userId, tx);
    const redemption = entries.find((e) => e.dedupeKey === `canje:${order.id}`);
    const returned = entries.some((e) => e.dedupeKey === `devolucion-canje:${order.id}`);
    if (!redemption || -redemption.points !== order.pointsRedeemed || returned) {
      // El canje se había devuelto (p. ej. el pedido venció y luego llegó el pago): se vuelve a descontar.
      await record(tx, {
        userId: order.userId,
        type: "canjeado",
        points: -order.pointsRedeemed,
        orderId: order.id,
        reason: "Canje confirmado con el pago",
        dedupeKey: `canje-confirmado:${order.id}`,
        now,
      });
      warning = "Canje revalidado al confirmar el pago.";
    }
  }
  await record(tx, {
    userId: order.userId,
    type: "pendiente",
    points: order.pointsPreview,
    orderId: order.id,
    reason: `Compra ${order.number}`,
    dedupeKey: `pendiente:${order.id}`,
    now,
  });
  await refreshTier(order.userId, now, tx);
  return warning;
}

/** Pedido rechazado o vencido SIN pagar: devuelve los puntos canjeados. */
export async function returnRedemption(
  tx: Tx,
  order: { id: string; userId: string | null; number: string },
  now = new Date(),
) {
  if (!order.userId) return;
  const entries = await entriesOf(order.userId, tx);
  const used = entries
    .filter(
      (e) => e.dedupeKey === `canje:${order.id}` || e.dedupeKey === `canje-confirmado:${order.id}`,
    )
    .reduce((n, e) => n - e.points, 0);
  const already = entries
    .filter((e) => e.dedupeKey?.startsWith(`devolucion-canje:${order.id}`))
    .reduce((n, e) => n + e.points, 0);
  const settings = await getLoyaltySettings(tx);
  await record(tx, {
    userId: order.userId,
    type: "anulado",
    points: used - already,
    orderId: order.id,
    reason: `Devolución de puntos del pedido ${order.number}`,
    expiresAt: addMonths(now, settings.expiryMonths),
    dedupeKey: `devolucion-canje:${order.id}:${entries.length}`,
    now,
  });
}

/** Pedido cancelado, reembolsado o devuelto DESPUÉS de pagar: se anulan sus puntos y vuelve el canje. */
export async function onOrderReversed(
  tx: Tx,
  order: { id: string; userId: string | null; number: string },
  now = new Date(),
) {
  if (!order.userId) return;
  const entries = await entriesOf(order.userId, tx);
  const pending = entries.find((e) => e.dedupeKey === `pendiente:${order.id}`);
  if (pending) {
    const released = entries.find((e) => e.type === "ganado" && e.relatedId === pending.id);
    const voided = entries.some((e) => e.dedupeKey === `anulado:${order.id}`);
    if (!voided) {
      await record(tx, {
        userId: order.userId,
        type: "anulado",
        points: -pending.points,
        orderId: order.id,
        relatedId: released ? released.id : pending.id,
        reason: `Pedido ${order.number} devuelto o cancelado`,
        dedupeKey: `anulado:${order.id}`,
        now,
      });
    }
  }
  await returnRedemption(tx, order, now);
  await refreshTier(order.userId, now, tx);
}

/* ───────────── Bonos y ajustes ───────────── */

export async function awardSignupBonus(userId: string, now = new Date()) {
  const db = await getDb();
  const settings = await getLoyaltySettings(db);
  await ensureMember(userId, db);
  await record(db, {
    userId,
    type: "ganado",
    points: settings.bonuses.signup,
    reason: "Bono de bienvenida al Outspace Club",
    expiresAt: addMonths(now, settings.expiryMonths),
    dedupeKey: "bono:registro",
    now,
  });
}

/**
 * Bono por reseña con foto de un producto COMPRADO (y entregado). Una vez por producto.
 * Lo llamará el módulo de reseñas cuando exista (no está en las fases del plan; ver resumen).
 */
export async function awardReviewPhotoBonus(
  userId: string,
  productSlug: string,
  now = new Date(),
): Promise<boolean> {
  const db = await getDb();
  const [bought] = await db
    .select({ id: orderItems.id })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(
      and(
        eq(orders.userId, userId),
        eq(orders.status, "entregado"),
        eq(orderItems.productSlug, productSlug),
      ),
    )
    .limit(1);
  if (!bought) return false;
  const settings = await getLoyaltySettings(db);
  return record(db, {
    userId,
    type: "ganado",
    points: settings.bonuses.reviewWithPhoto,
    reason: "Reseña con foto",
    expiresAt: addMonths(now, settings.expiryMonths),
    dedupeKey: `resena:${productSlug}`,
    now,
  });
}

/** Ajuste manual (admin, Fase 6): queda registrado quién y por qué. */
export async function adjustPoints(
  userId: string,
  points: number,
  reason: string,
  adminId: string,
  now = new Date(),
) {
  if (!reason.trim()) throw new Error("El ajuste necesita un motivo.");
  const db = await getDb();
  const settings = await getLoyaltySettings(db);
  await db.transaction(async (tx) => {
    await lockMember(tx, userId);
    await record(tx, {
      userId,
      type: "ajuste",
      points,
      reason: reason.trim(),
      createdBy: adminId,
      expiresAt: points > 0 ? addMonths(now, settings.expiryMonths) : null,
      now,
    });
  });
}

/* ───────────── Tarea diaria (cron) ───────────── */

export type DailyResult = { released: number; expired: number; tiers: number; notices: number };

/**
 * 1) Libera los pendientes de pedidos entregados hace ≥ 5 días hábiles (fin del retracto).
 * 2) Caduca los lotes con más de 12 meses. 3) Recalcula niveles. 4) Avisa 30 días antes de caducar.
 * Idempotente: se puede correr varias veces el mismo día.
 */
export async function runDailyLoyaltyJob(
  now = new Date(),
  origin = SITE.url,
  onlyUserId?: string,
): Promise<DailyResult> {
  const db = await getDb();
  const settings = await getLoyaltySettings(db);
  const result: DailyResult = { released: 0, expired: 0, tiers: 0, notices: 0 };

  // 1 · Pendientes listos para liberar.
  const candidates = await db
    .select({
      entryId: loyaltyLedger.id,
      userId: loyaltyLedger.userId,
      points: loyaltyLedger.points,
      orderId: loyaltyLedger.orderId,
      deliveredAt: orders.deliveredAt,
      status: orders.status,
      number: orders.number,
    })
    .from(loyaltyLedger)
    .innerJoin(orders, eq(orders.id, loyaltyLedger.orderId))
    .where(
      and(
        eq(loyaltyLedger.type, "pendiente"),
        isNotNull(orders.deliveredAt),
        eq(orders.status, "entregado"),
        onlyUserId ? eq(loyaltyLedger.userId, onlyUserId) : undefined,
      ),
    );
  for (const c of candidates) {
    if (addBusinessDays(c.deliveredAt!, settings.pendingBusinessDays).getTime() > now.getTime())
      continue;
    const done = await db.transaction(async (tx) => {
      await lockMember(tx, c.userId);
      const entries = await entriesOf(c.userId, tx);
      if (entries.some((e) => e.relatedId === c.entryId)) return false; // ya liberado o anulado
      return record(tx, {
        userId: c.userId,
        type: "ganado",
        points: c.points,
        orderId: c.orderId,
        relatedId: c.entryId,
        reason: `Compra ${c.number}: terminó el plazo de retracto`,
        expiresAt: addMonths(now, settings.expiryMonths),
        dedupeKey: `liberado:${c.entryId}`,
        now,
      });
    });
    if (done) result.released++;
  }

  // 2, 3 y 4 · Por socio.
  const members = await db
    .select({ userId: loyaltyMembers.userId })
    .from(loyaltyMembers)
    .where(onlyUserId ? eq(loyaltyMembers.userId, onlyUserId) : undefined);
  for (const { userId } of members) {
    await db.transaction(async (tx) => {
      await lockMember(tx, userId);
      const balance = computeBalance(await entriesOf(userId, tx), now);
      for (const lot of balance.expired) {
        const ok = await record(tx, {
          userId,
          type: "caducado",
          points: -lot.points,
          relatedId: lot.lotId,
          reason: "Puntos vencidos (12 meses)",
          dedupeKey: `caducado:${lot.lotId}`,
          now,
        });
        if (ok) result.expired += lot.points;
      }
    });
    const before = await db
      .select({ tier: loyaltyMembers.tier })
      .from(loyaltyMembers)
      .where(eq(loyaltyMembers.userId, userId));
    const tier = await refreshTier(userId, now, db);
    if (before[0]?.tier !== tier) result.tiers++;
    result.notices += await noticeExpiring(userId, settings, now, origin);
  }
  return result;
}

async function noticeExpiring(
  userId: string,
  settings: LoyaltySettings,
  now: Date,
  origin: string,
): Promise<number> {
  const db = await getDb();
  const soon = expiringSoon(await getBalance(userId, now, db), now, settings.expiryNoticeDays);
  if (!soon.length) return 0;
  const key = `caduca:${soon
    .map((l) => l.id)
    .sort()
    .join(",")}`;
  const inserted = await db
    .insert(loyaltyNotices)
    .values({ userId, key })
    .onConflictDoNothing()
    .returning();
  if (!inserted.length) return 0;
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  if (!profile?.email) return 0;
  const points = soon.reduce((n, l) => n + l.remaining, 0);
  const first = soon.reduce((a, b) => (a.expiresAt < b.expiresAt ? a : b));
  await sendEmail(
    profile.email,
    `Tus ${points} puntos Outspace vencen pronto`,
    createElement(ExpiringPointsEmail, {
      siteUrl: SITE.url || origin,
      name: profile.fullName,
      points,
      valueCop: formatCOP(points * settings.pointValueCop),
      date: new Intl.DateTimeFormat("es-CO", {
        timeZone: "America/Bogota",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(first.expiresAt),
    }),
  );
  return 1;
}

/* ───────────── Datos de la tarjeta ───────────── */

export type ClubCard = {
  name: string;
  memberNumber: string;
  tier: TierRule;
  levelUp: boolean;
  balance: { available: number; pending: number; valueCop: number };
  progress: ReturnType<typeof nextTierProgress>;
  spentLast12mCop: number;
  expiring: { points: number; date: string } | null;
  movements: {
    id: string;
    type: LedgerEntry["type"];
    points: number;
    reason: string;
    date: string;
    orderNumber: string | null;
  }[];
  settings: LoyaltySettings;
};

export async function getClubCard(
  userId: string,
  name: string,
  now = new Date(),
): Promise<ClubCard> {
  const db = await getDb();
  const settings = await getLoyaltySettings(db);
  await refreshTier(userId, now, db);
  const [member] = await db.select().from(loyaltyMembers).where(eq(loyaltyMembers.userId, userId));
  const rows = await db
    .select({
      id: loyaltyLedger.id,
      type: loyaltyLedger.type,
      points: loyaltyLedger.points,
      reason: loyaltyLedger.reason,
      createdAt: loyaltyLedger.createdAt,
      orderNumber: orders.number,
    })
    .from(loyaltyLedger)
    .leftJoin(orders, eq(orders.id, loyaltyLedger.orderId))
    .where(eq(loyaltyLedger.userId, userId))
    .orderBy(desc(loyaltyLedger.createdAt))
    .limit(50);
  const balance = await getBalance(userId, now, db);
  const soon = expiringSoon(balance, now, settings.expiryNoticeDays);
  const tier = settings.tiers.find((t) => t.key === member!.tier)!;
  const order = (k: TierKey) => settings.tiers.findIndex((t) => t.key === k);
  return {
    name,
    memberNumber: member!.memberNumber,
    tier,
    levelUp: order(member!.tier) > order(member!.seenTier),
    balance: {
      available: Math.max(0, balance.available),
      pending: balance.pending,
      valueCop: Math.max(0, balance.available) * settings.pointValueCop,
    },
    progress: nextTierProgress(member!.spentLast12mCop, settings),
    spentLast12mCop: member!.spentLast12mCop,
    expiring: soon.length
      ? {
          points: soon.reduce((n, l) => n + l.remaining, 0),
          date: soon.reduce((a, b) => (a.expiresAt < b.expiresAt ? a : b)).expiresAt.toISOString(),
        }
      : null,
    movements: rows.map((r) => ({
      id: r.id,
      type: r.type,
      points: r.points,
      reason: r.reason,
      date: r.createdAt.toISOString(),
      orderNumber: r.orderNumber,
    })),
    settings,
  };
}

/** El cliente ya vio la animación de su nivel actual. */
export async function markTierSeen(userId: string) {
  const db = await getDb();
  await db
    .update(loyaltyMembers)
    .set({ seenTier: sql`${loyaltyMembers.tier}` })
    .where(eq(loyaltyMembers.userId, userId));
}

/**
 * SOLO PRUEBAS: corre la tarea diaria de UN socio como si ya hubieran pasado los días hábiles del
 * retracto desde su última entrega. Así se ve el paso de pendientes a disponibles sin esperar.
 */
export async function simulateRetractoEnd(userId: string): Promise<DailyResult> {
  const db = await getDb();
  const settings = await getLoyaltySettings(db);
  const [last] = await db
    .select({ deliveredAt: orders.deliveredAt })
    .from(orders)
    .where(and(eq(orders.userId, userId), isNotNull(orders.deliveredAt)))
    .orderBy(desc(orders.deliveredAt))
    .limit(1);
  const base = last?.deliveredAt ?? new Date();
  const when = new Date(addBusinessDays(base, settings.pendingBusinessDays).getTime() + 60_000);
  return runDailyLoyaltyJob(when > new Date() ? when : new Date(), SITE.url, userId);
}
