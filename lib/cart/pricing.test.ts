import { describe, expect, it } from "vitest";
import { evaluateCoupon, mergeCartLines, priceCart } from "./pricing";
import { DEFAULT_CART_SETTINGS, type CouponInfo, type VariantInfo } from "./types";

const NOW = new Date("2026-10-15T12:00:00-05:00");

function variant(over: Partial<VariantInfo> & Pick<VariantInfo, "variantId">): VariantInfo {
  return {
    productId: "p-" + over.variantId,
    slug: "producto-" + over.variantId,
    name: "Producto " + over.variantId,
    brand: "Nike",
    kind: "sneakers",
    size: "42",
    colorName: "Negro",
    colorHex: "#000",
    priceCop: 100000,
    compareAtCop: null,
    stock: 5,
    image: "/x.webp",
    imageAlt: "x",
    purchasable: true,
    ...over,
  };
}

const AJ1 = variant({
  variantId: "aj1-42",
  productId: "aj1",
  name: "Air Jordan 1",
  priceCop: 689900,
  stock: 3,
});
const AJ1_43 = variant({
  variantId: "aj1-43",
  productId: "aj1",
  name: "Air Jordan 1",
  size: "43",
  priceCop: 689900,
  stock: 0,
});
const TEE = variant({
  variantId: "tee-m",
  productId: "tee",
  name: "Camiseta",
  kind: "ropa",
  size: "M",
  priceCop: 159900,
  stock: 20,
});
const KHAMRAH = variant({
  variantId: "kh",
  productId: "kh",
  name: "Khamrah",
  kind: "perfume",
  size: "100 ml",
  priceCop: 239900,
  stock: 4,
});
const DROP = variant({ variantId: "aj4", productId: "aj4", name: "AJ4", purchasable: false });

const ALL = [AJ1, AJ1_43, TEE, KHAMRAH, DROP];
const ctx = (coupon: CouponInfo | null = null) => ({
  variants: new Map(ALL.map((v) => [v.variantId, v])),
  siblings: ALL,
  coupon,
  sampleOptions: [KHAMRAH],
  now: NOW,
  settings: DEFAULT_CART_SETTINGS,
});

const coupon = (over: Partial<CouponInfo> = {}): CouponInfo => ({
  code: "BIENVENIDA10",
  type: "porcentaje",
  value: 10,
  minSubtotalCop: 100000,
  startsAt: null,
  endsAt: null,
  maxUses: null,
  uses: 0,
  active: true,
  ...over,
});

describe("priceCart · totales", () => {
  it("suma en COP enteros a partir de los precios del servidor", () => {
    const r = priceCart(
      {
        lines: [
          { variantId: "aj1-42", quantity: 2 },
          { variantId: "tee-m", quantity: 1 },
        ],
      },
      ctx(),
    );
    expect(r.subtotalCop).toBe(689900 * 2 + 159900);
    expect(r.totalCop).toBe(r.subtotalCop);
    expect(r.itemCount).toBe(3);
    expect(Number.isInteger(r.totalCop)).toBe(true);
  });

  it("ignora cualquier precio que mande el cliente", () => {
    const r = priceCart({ lines: [{ variantId: "tee-m", quantity: 1, seenPriceCop: 1 }] }, ctx());
    expect(r.subtotalCop).toBe(159900);
    expect(r.notices.some((n) => n.kind === "precio")).toBe(true);
  });

  it("fusiona líneas repetidas de la misma variante", () => {
    const r = priceCart(
      {
        lines: [
          { variantId: "tee-m", quantity: 1 },
          { variantId: "tee-m", quantity: 2 },
        ],
      },
      ctx(),
    );
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0]?.quantity).toBe(3);
  });

  it("los guardados para después no suman", () => {
    const r = priceCart(
      { lines: [{ variantId: "tee-m", quantity: 1, savedForLater: true }] },
      ctx(),
    );
    expect(r.subtotalCop).toBe(0);
    expect(r.saved).toHaveLength(1);
  });
});

describe("priceCart · stock y disponibilidad", () => {
  it("ajusta la cantidad al stock y avisa", () => {
    const r = priceCart({ lines: [{ variantId: "aj1-42", quantity: 5 }] }, ctx());
    expect(r.lines[0]?.quantity).toBe(3);
    expect(r.notices[0]?.message).toMatch(/Solo quedan 3/);
    expect(r.normalized.lines[0]?.quantity).toBe(3);
  });

  it("si se agota, lo pasa a guardado para después", () => {
    const r = priceCart({ lines: [{ variantId: "aj1-43", quantity: 1 }] }, ctx());
    expect(r.lines).toHaveLength(0);
    expect(r.saved[0]?.variantId).toBe("aj1-43");
    expect(r.notices[0]?.kind).toBe("agotado");
  });

  it("quita productos inexistentes o que aún no salen (drops)", () => {
    const r = priceCart(
      {
        lines: [
          { variantId: "nope", quantity: 1 },
          { variantId: "aj4", quantity: 1 },
        ],
      },
      ctx(),
    );
    expect(r.lines).toHaveLength(0);
    expect(r.notices.filter((n) => n.kind === "no-disponible")).toHaveLength(2);
  });

  it("ofrece las otras tallas del mismo producto para cambiar", () => {
    const r = priceCart({ lines: [{ variantId: "aj1-42", quantity: 1 }] }, ctx());
    expect(r.lines[0]?.sizes.map((s) => s.size)).toEqual(["42", "43"]);
  });
});

describe("cupones", () => {
  it("porcentaje: redondea hacia abajo, en enteros", () => {
    const r = priceCart(
      { lines: [{ variantId: "tee-m", quantity: 1 }], couponCode: "BIENVENIDA10" },
      ctx(coupon()),
    );
    expect(r.discountCop).toBe(15990);
    expect(r.totalCop).toBe(159900 - 15990);
    expect(r.coupon?.code).toBe("BIENVENIDA10");
  });

  it("valor fijo: nunca descuenta más que el subtotal", () => {
    const c = coupon({ code: "X", type: "valor", value: 500000, minSubtotalCop: 0 });
    expect(evaluateCoupon("X", c, 159900, NOW).discountCop).toBe(159900);
  });

  it("explica por qué no aplica: mínimo, vencido, agotado, inexistente", () => {
    expect(evaluateCoupon("B", coupon({ minSubtotalCop: 200000 }), 159900, NOW).error).toMatch(
      /desde \$\s200\.000/,
    );
    expect(
      evaluateCoupon("B", coupon({ endsAt: new Date("2025-01-01") }), 159900, NOW).error,
    ).toMatch(/venció/);
    expect(evaluateCoupon("B", coupon({ maxUses: 10, uses: 10 }), 159900, NOW).error).toMatch(
      /agotó/,
    );
    expect(evaluateCoupon("B", null, 159900, NOW).error).toMatch(/no existe/);
    expect(
      evaluateCoupon("B", coupon({ startsAt: new Date("2027-01-01") }), 159900, NOW).error,
    ).toMatch(/todavía/);
  });
});

describe("envío gratis, muestra y puntos", () => {
  it("calcula cuánto falta para el envío gratis", () => {
    const r = priceCart({ lines: [{ variantId: "tee-m", quantity: 1 }] }, ctx());
    expect(r.shipping.missingCop).toBe(250000 - 159900);
    expect(r.shipping.free).toBe(false);
    const r2 = priceCart({ lines: [{ variantId: "aj1-42", quantity: 1 }] }, ctx());
    expect(r2.shipping.free).toBe(true);
  });

  it("el envío gratis se mide después del descuento", () => {
    const tee2 = priceCart({ lines: [{ variantId: "tee-m", quantity: 2 }] }, ctx());
    expect(tee2.shipping.free).toBe(true); // 319.800
    const conCupon = priceCart(
      { lines: [{ variantId: "tee-m", quantity: 2 }], couponCode: "X" },
      ctx(coupon({ code: "X", type: "valor", value: 80000, minSubtotalCop: 0 })),
    );
    expect(conCupon.shipping.free).toBe(false); // 239.800
  });

  it("la muestra gratis solo se puede elegir desde el umbral", () => {
    const debajo = priceCart(
      { lines: [{ variantId: "tee-m", quantity: 1 }], sampleVariantId: "kh" },
      ctx(),
    );
    expect(debajo.sample.eligible).toBe(true); // 159.900 ≥ 150.000
    expect(debajo.sample.selected?.variantId).toBe("kh");
    const poco = priceCart(
      { lines: [{ variantId: "tee-m", quantity: 1 }], sampleVariantId: "kh", couponCode: "X" },
      ctx(coupon({ code: "X", type: "valor", value: 20000, minSubtotalCop: 0 })),
    );
    expect(poco.sample.eligible).toBe(false);
    expect(poco.sample.selected).toBeNull();
    expect(poco.notices.some((n) => n.kind === "muestra")).toBe(true);
  });

  it("puntos: 1 por cada $ 1.000 pagados en productos (después del descuento)", () => {
    const r = priceCart(
      { lines: [{ variantId: "tee-m", quantity: 1 }], couponCode: "BIENVENIDA10" },
      ctx(coupon()),
    );
    expect(r.points).toBe(Math.floor((159900 - 15990) / 1000));
  });
});

describe("mergeCartLines (al iniciar sesión)", () => {
  it("no duplica: suma cantidades de la misma variante, con tope", () => {
    const merged = mergeCartLines(
      [
        { variantId: "a", quantity: 2 },
        { variantId: "b", quantity: 1, savedForLater: true },
      ],
      [
        { variantId: "a", quantity: 9 },
        { variantId: "c", quantity: 1 },
        { variantId: "b", quantity: 1 },
      ],
    );
    expect(merged).toEqual([
      { variantId: "a", quantity: 10, savedForLater: false },
      { variantId: "b", quantity: 2, savedForLater: false },
      { variantId: "c", quantity: 1, savedForLater: false },
    ]);
  });
});
