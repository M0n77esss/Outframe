// @vitest-environment node
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

/**
 * Integración con Postgres embebido (PGlite, mismas migraciones y seed): reserva de stock de 30
 * minutos, liberación al vencer y pago que llega tarde. Sin llaves: pasarela = simulador.
 */
process.env.PAYMENTS_SIMULATOR = "true";
process.env.PAYMENT_PROVIDER = "wompi";
delete process.env.DATABASE_URL;

const { getDb } = await import("@/db");
const { orders, productVariants, products } = await import("@/db/schema");
const { applyWebhook, createOrder, releaseExpiredReservations } = await import("./server");

let variantId = "";
const stockOf = async () => {
  const db = await getDb();
  const [v] = await db
    .select({ stock: productVariants.stock })
    .from(productVariants)
    .where(eq(productVariants.id, variantId));
  return v!.stock;
};
const statusOf = async (number: string) => {
  const db = await getDb();
  const [o] = await db
    .select({ status: orders.status, total: orders.totalCop })
    .from(orders)
    .where(eq(orders.number, number));
  return o!;
};

const input = () => ({
  contact: { email: "laura@outspace.test", fullName: "Laura Gómez", phone: "3001234567" },
  shipping: {
    address: {
      label: "Envío",
      recipient: "Laura Gómez",
      phone: "3001234567",
      departmentCode: "05",
      municipalityCode: "05001",
      neighborhood: "El Poblado",
      addressLine: "Carrera 43A # 1-50",
    },
  },
  acceptTerms: true as const,
  cart: { lines: [{ variantId, quantity: 2 }] },
});

beforeAll(async () => {
  const db = await getDb();
  const [row] = await db
    .select({ id: productVariants.id })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(eq(products.slug, "lattafa-khamrah-edp-100"));
  variantId = row!.id;
}, 120_000);

describe("pedido y reserva de stock", () => {
  it("crear el pedido aparta el stock y calcula el total en el servidor", async () => {
    const before = await stockOf();
    const res = await createOrder(input(), null, "http://localhost");
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.number).toMatch(/^OUT-\d{6}$/);
    expect(new URL(res.paymentUrl).pathname).toBe("/checkout/simulador");
    expect(await stockOf()).toBe(before - 2);
    // 2 × 239.900 = 479.800 → envío gratis (umbral 250.000).
    expect(await statusOf(res.number)).toEqual({ status: "pendiente_pago", total: 479_800 });
  });

  it("si pasan 30 minutos sin pago, se cancela y el stock vuelve; un pago tardío lo recupera", async () => {
    // Primero vencen los pedidos pendientes de la prueba anterior, para medir solo este.
    await releaseExpiredReservations(new Date(Date.now() + 31 * 60_000));
    const before = await stockOf();
    const res = await createOrder(input(), null, "http://localhost");
    if (!res.ok) throw new Error(res.error);
    expect(await stockOf()).toBe(before - 2);

    // Aún dentro de los 30 minutos: no se libera nada.
    await releaseExpiredReservations(new Date(Date.now() + 29 * 60_000));
    expect((await statusOf(res.number)).status).toBe("pendiente_pago");

    await releaseExpiredReservations(new Date(Date.now() + 31 * 60_000));
    expect((await statusOf(res.number)).status).toBe("cancelado");
    expect(await stockOf()).toBe(before);

    // El pago aprobado llega tarde (webhook verificado): el pedido se paga y se vuelve a apartar.
    const event = {
      provider: "wompi" as const,
      eventKey: `tx-tarde:APPROVED:${Date.now()}`,
      reference: res.number,
      paymentId: "tx-tarde",
      status: "aprobado" as const,
      amountCop: 479_800,
      currency: "COP",
      payload: {},
    };
    expect(await applyWebhook("wompi", { ok: true, event }, "http://localhost")).toBe("aplicado");
    expect((await statusOf(res.number)).status).toBe("pagado");
    expect(await stockOf()).toBe(before - 2);
    // El mismo evento otra vez no hace nada.
    expect(await applyWebhook("wompi", { ok: true, event }, "http://localhost")).toBe("repetido");
    expect(await stockOf()).toBe(before - 2);
  });

  it("un pago rechazado libera el stock al instante", async () => {
    const before = await stockOf();
    const res = await createOrder(input(), null, "http://localhost");
    if (!res.ok) throw new Error(res.error);
    const outcome = await applyWebhook(
      "wompi",
      {
        ok: true,
        event: {
          provider: "wompi",
          eventKey: `tx-no:DECLINED:${Date.now()}`,
          reference: res.number,
          paymentId: "tx-no",
          status: "rechazado",
          amountCop: 479_800,
          currency: "COP",
          payload: {},
        },
      },
      "http://localhost",
    );
    expect(outcome).toBe("aplicado");
    expect((await statusOf(res.number)).status).toBe("rechazado");
    expect(await stockOf()).toBe(before);
  });

  it("no crea el pedido si no hay stock suficiente", async () => {
    const res = await createOrder(
      { ...input(), cart: { lines: [{ variantId, quantity: 99 }] } },
      null,
      "http://localhost",
    );
    // El carrito se ajusta al stock disponible y el servidor avisa antes de cobrar.
    expect(res.ok).toBe(false);
  });
});
