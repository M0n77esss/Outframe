import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  adminAudit,
  addresses,
  coupons,
  loyaltyMembers,
  orderEvents,
  orderItems,
  orders,
  products,
  productVariants,
  profiles,
  shippingRates,
} from "@/db/schema";
import type { OrderStatusKey } from "@/lib/account/format";
import { bogotaDate } from "@/lib/loyalty/business-days";
import { getBalance } from "@/lib/loyalty/server";

/** Consultas del admin (el usuario ya fue verificado como admin por quien llama). */

const PAID = ["pagado", "preparando", "enviado", "entregado"] as const;

/* ───────────── Resumen ───────────── */

/** Inicio del día, la semana (lunes) y el mes en hora de Colombia, como instantes UTC. */
function bogotaRanges(now: Date) {
  const today = bogotaDate(now);
  const day = new Date(`${today}T05:00:00Z`);
  const dow = (day.getUTCDay() + 6) % 7; // lunes = 0
  const week = new Date(day.getTime() - dow * 86_400_000);
  const month = new Date(`${today.slice(0, 7)}-01T05:00:00Z`);
  return { day, week, month };
}

export async function getDashboard(now = new Date()) {
  const db = await getDb();
  const { day, week, month } = bogotaRanges(now);
  const sales = async (from: Date) => {
    const [r] = await db
      .select({ total: sql<number>`coalesce(sum(${orders.totalCop}), 0)::int`, n: count() })
      .from(orders)
      .where(
        and(inArray(orders.status, [...PAID]), gte(orders.paidAt, from), eq(orders.isTest, false)),
      );
    return { totalCop: r?.total ?? 0, orders: r?.n ?? 0 };
  };
  const [today, thisWeek, thisMonth, byStatus, lowStock] = await Promise.all([
    sales(day),
    sales(week),
    sales(month),
    db
      .select({ status: orders.status, n: count() })
      .from(orders)
      .where(eq(orders.isTest, false))
      .groupBy(orders.status),
    db
      .select({
        productId: products.id,
        product: products.name,
        size: productVariants.size,
        color: productVariants.colorName,
        sku: productVariants.sku,
        stock: productVariants.stock,
      })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(eq(products.status, "publicado"), lte(productVariants.stock, 2)))
      .orderBy(asc(productVariants.stock), asc(products.name))
      .limit(30),
  ]);
  return { today, thisWeek, thisMonth, byStatus, lowStock };
}

/* ───────────── Pedidos ───────────── */

export type OrderFilters = { status?: string; q?: string; from?: string; to?: string };

export async function listAdminOrders(filters: OrderFilters, limit = 200) {
  const db = await getDb();
  const q = filters.q?.trim();
  return db
    .select({
      id: orders.id,
      number: orders.number,
      status: orders.status,
      email: orders.email,
      customerName: orders.customerName,
      totalCop: orders.totalCop,
      createdAt: orders.createdAt,
      paidAt: orders.paidAt,
      isTest: orders.isTest,
      provider: orders.paymentProvider,
      city: sql<string>`${orders.shippingAddress}->>'municipality'`,
      items: sql<number>`(select coalesce(sum(${orderItems.quantity}), 0) from ${orderItems} where ${orderItems.orderId} = ${orders.id})::int`,
    })
    .from(orders)
    .where(
      and(
        filters.status ? eq(orders.status, filters.status as OrderStatusKey) : undefined,
        q
          ? or(
              ilike(orders.number, `%${q}%`),
              ilike(orders.email, `%${q}%`),
              ilike(orders.customerName, `%${q}%`),
            )
          : undefined,
        filters.from
          ? gte(orders.createdAt, new Date(`${filters.from}T00:00:00-05:00`))
          : undefined,
        filters.to ? lte(orders.createdAt, new Date(`${filters.to}T23:59:59-05:00`)) : undefined,
      ),
    )
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

export async function getAdminOrder(number: string) {
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.number, number));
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

/* ───────────── Clientes ───────────── */

export async function listCustomers(q?: string) {
  const db = await getDb();
  const term = q?.trim();
  const rows = await db
    .select({
      userId: profiles.userId,
      name: profiles.fullName,
      email: profiles.email,
      phone: profiles.phone,
      createdAt: profiles.createdAt,
      tier: loyaltyMembers.tier,
      memberNumber: loyaltyMembers.memberNumber,
      orders: sql<number>`(select count(*) from ${orders} where ${orders.userId} = ${profiles.userId} and ${orders.isTest} = false)::int`,
      spentCop: sql<number>`coalesce((select sum(${orders.totalCop}) from ${orders} where ${orders.userId} = ${profiles.userId} and ${orders.status} in ('pagado','preparando','enviado','entregado') and ${orders.isTest} = false), 0)::int`,
    })
    .from(profiles)
    .leftJoin(loyaltyMembers, eq(loyaltyMembers.userId, profiles.userId))
    .where(
      term
        ? or(
            ilike(profiles.fullName, `%${term}%`),
            ilike(profiles.email, `%${term}%`),
            ilike(profiles.phone, `%${term}%`),
          )
        : undefined,
    )
    .orderBy(desc(profiles.createdAt))
    .limit(200);
  return rows;
}

export async function getCustomer(userId: string) {
  const db = await getDb();
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  if (!profile) return null;
  const [member] = await db.select().from(loyaltyMembers).where(eq(loyaltyMembers.userId, userId));
  const [orderRows, addressRows, balance, adjustments] = await Promise.all([
    db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt))
      .limit(50),
    db.select().from(addresses).where(eq(addresses.userId, userId)),
    getBalance(userId),
    db
      .select()
      .from(adminAudit)
      .where(and(eq(adminAudit.entity, "cliente"), eq(adminAudit.entityId, userId)))
      .orderBy(desc(adminAudit.createdAt))
      .limit(20),
  ]);
  return {
    profile,
    member: member ?? null,
    orders: orderRows,
    addresses: addressRows,
    balance,
    adjustments,
  };
}

/* ───────────── Cupones y envíos ───────────── */

export async function listCoupons(now = new Date()) {
  const db = await getDb();
  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  return rows.map((c) => ({
    ...c,
    state: !c.active
      ? "Inactivo"
      : c.endsAt && c.endsAt < now
        ? "Vencido"
        : c.maxUses !== null && c.uses >= c.maxUses
          ? "Agotado"
          : c.startsAt && c.startsAt > now
            ? "Programado"
            : "Activo",
  }));
}

export async function listShippingRates() {
  const db = await getDb();
  return db.select().from(shippingRates).orderBy(asc(shippingRates.sortOrder));
}

/* ───────────── CSV ───────────── */

/** CSV para Excel en español: separador ";", BOM UTF-8 y comillas cuando hace falta. */
export function toCsv(header: string[], rows: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
}
