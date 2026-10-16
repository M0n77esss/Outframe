// @vitest-environment node
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

/**
 * Outspace Club de punta a punta sobre Postgres embebido (mismas migraciones y seed):
 * compra → puntos pendientes → entrega + 5 días hábiles → disponibles → canje (máx. 30 %)
 * → rechazo devuelve el canje → devolución anula → caducidad a los 12 meses.
 */
process.env.PAYMENTS_SIMULATOR = "true";
process.env.PAYMENT_PROVIDER = "wompi";
delete process.env.DATABASE_URL;

const { getDb } = await import("@/db");
const { orders, productVariants, products } = await import("@/db/schema");
const orderServer = await import("@/lib/orders/server");
const club = await import("./server");

const USER = {
  id: "33333333-3333-4333-8333-333333333333",
  name: "Laura Gómez",
  email: "laura@club.test",
  demo: true,
};
const ORIGIN = "http://localhost";
let variantId = "";
let event = 0;

async function pay(number: string, status: "aprobado" | "rechazado" | "reembolsado") {
  const db = await getDb();
  const [o] = await db
    .select({ total: orders.totalCop })
    .from(orders)
    .where(eq(orders.number, number));
  return orderServer.applyWebhook(
    "wompi",
    {
      ok: true,
      event: {
        provider: "wompi",
        eventKey: `club-${++event}`,
        reference: number,
        paymentId: `tx-${event}`,
        status,
        amountCop: o!.total,
        currency: "COP",
        payload: {},
      },
    },
    ORIGIN,
  );
}

async function buy(pointsToUse = 0) {
  const res = await orderServer.createOrder(
    {
      contact: { email: USER.email, fullName: USER.name, phone: "3001234567" },
      shipping: {
        address: {
          label: "Casa",
          recipient: USER.name,
          phone: "3001234567",
          departmentCode: "05",
          municipalityCode: "05001",
          neighborhood: "El Poblado",
          addressLine: "Carrera 43A # 1-50",
        },
      },
      acceptTerms: true,
      pointsToUse,
      cart: { lines: [{ variantId, quantity: 1 }] },
    },
    USER,
    ORIGIN,
  );
  if (!res.ok) throw new Error(res.error);
  const db = await getDb();
  const [o] = await db.select().from(orders).where(eq(orders.number, res.number));
  return o!;
}

const balance = (now = new Date()) => club.getBalance(USER.id, now);

beforeAll(async () => {
  const db = await getDb();
  const [row] = await db
    .select({ id: productVariants.id })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(eq(products.slug, "lattafa-khamrah-edp-100"));
  variantId = row!.id;
}, 120_000);

describe("Outspace Club de punta a punta", () => {
  it("al crear la cuenta: número de socio y 100 puntos de bienvenida (una sola vez)", async () => {
    await club.awardSignupBonus(USER.id);
    await club.awardSignupBonus(USER.id);
    const member = await club.ensureMember(USER.id);
    expect(member.memberNumber).toMatch(/^OUT-\d{4}-\d{4}$/);
    expect(await balance()).toMatchObject({ available: 100, pending: 0 });
  });

  it("una compra pagada deja los puntos PENDIENTES; tras la entrega + 5 días hábiles pasan a DISPONIBLES", async () => {
    const order = await buy();
    expect(order.pointsPreview).toBe(239); // $ 239.900 → 239 puntos (Despegue x1)
    expect(await balance()).toMatchObject({ available: 100, pending: 0 }); // aún sin pagar
    expect(await pay(order.number, "aprobado")).toBe("aplicado");
    expect(await balance()).toMatchObject({ available: 100, pending: 239 });

    // Entregado el viernes 9 de octubre de 2026 (el lunes 12 es festivo).
    await orderServer.markDelivered(order.id, ORIGIN, new Date("2026-10-09T20:00:00Z"));
    // Jueves 15: van 3 días hábiles → siguen pendientes.
    await club.runDailyLoyaltyJob(new Date("2026-10-15T15:00:00Z"), ORIGIN);
    expect(await balance(new Date("2026-10-15T15:00:00Z"))).toMatchObject({
      available: 100,
      pending: 239,
    });
    // Martes 20: ya pasaron 5 días hábiles (13, 14, 15, 16 y 19).
    await club.runDailyLoyaltyJob(new Date("2026-10-20T15:00:00Z"), ORIGIN);
    await club.runDailyLoyaltyJob(new Date("2026-10-20T16:00:00Z"), ORIGIN); // idempotente
    expect(await balance(new Date("2026-10-20T15:00:00Z"))).toMatchObject({
      available: 339,
      pending: 0,
    });
  });

  it("el canje en otra compra nunca pasa del 30 % del valor de los productos", async () => {
    await club.adjustPoints(USER.id, 10_000, "Puntos de prueba", USER.id);
    const quote = await orderServer.quoteCheckout(
      { lines: [{ variantId, quantity: 1 }] },
      "05001",
      {
        userId: USER.id,
        pointsToUse: 99_999,
      },
    );
    // 30 % de 239.900 = 71.970 → máximo 7.197 puntos.
    expect(quote.points.max).toBe(7_197);
    expect(quote.points.used).toBe(7_197);
    expect(quote.points.discountCop).toBe(71_970);
    // Gana puntos solo por lo pagado en dinero: 239.900 − 71.970 = 167.930 → 167.
    expect(quote.points.earn).toBe(167);

    const before = (await balance()).available;
    const order = await buy(99_999);
    expect(order.pointsRedeemed).toBe(7_197);
    expect(order.totalCop).toBe(239_900 - 71_970 + 9_900);
    expect((await balance()).available).toBe(before - 7_197);

    // El pago se rechaza: los puntos canjeados vuelven.
    expect(await pay(order.number, "rechazado")).toBe("aplicado");
    expect((await balance()).available).toBe(before);
  });

  it("si un pedido pagado se reembolsa, se anulan sus puntos y vuelve el canje", async () => {
    const before = await balance();
    const order = await buy(1_000);
    expect(await pay(order.number, "aprobado")).toBe("aplicado");
    const paid = await balance();
    expect(paid.available).toBe(before.available - 1_000);
    expect(paid.pending).toBe(before.pending + order.pointsPreview);
    expect(await pay(order.number, "reembolsado")).toBe("aplicado");
    expect(await balance()).toMatchObject({ available: before.available, pending: before.pending });
  });

  it("los puntos caducan a los 12 meses de haberse ganado", async () => {
    const now = new Date();
    const later = new Date(now.getTime() + 400 * 86_400_000);
    await club.runDailyLoyaltyJob(later, ORIGIN);
    expect((await balance(later)).available).toBe(0);
  });

  it("el nivel sube según lo comprado en 12 meses (Órbita desde $ 800.000)", async () => {
    for (let i = 0; i < 3; i++) {
      const order = await buy();
      await pay(order.number, "aprobado");
    }
    // 4 compras de $ 239.900 pagadas = $ 959.600 → Órbita.
    expect(await club.refreshTier(USER.id)).toBe("orbita");
    const quote = await orderServer.quoteCheckout(
      { lines: [{ variantId, quantity: 1 }] },
      "05001",
      { userId: USER.id },
    );
    expect(quote.points.tier.key).toBe("orbita");
    expect(quote.points.earn).toBe(Math.floor(239 * 1.25)); // x1,25
    expect(quote.shipping?.costCop).toBe(0); // envío gratis siempre
  });
});
