import { formatCOP } from "@/lib/money";
import type {
  CartInput,
  CartLineInput,
  CartNotice,
  CartSettings,
  CouponInfo,
  PricedCart,
  PricedLine,
  SampleOption,
  VariantInfo,
} from "./types";

/**
 * CÁLCULO DEL CARRITO. Se ejecuta SOLO en el servidor con datos frescos de la base de datos.
 * El cliente envía identificadores y cantidades; todo precio, descuento, punto y total sale de aquí.
 * Función pura: mismos datos de entrada → mismo resultado (por eso se puede probar a fondo).
 */
export function priceCart(
  input: CartInput,
  ctx: {
    variants: Map<string, VariantInfo>;
    /** Todas las variantes de los productos del carrito (para el selector de talla). */
    siblings: VariantInfo[];
    coupon: CouponInfo | null;
    sampleOptions: VariantInfo[];
    now: Date;
    settings: CartSettings;
  },
): PricedCart {
  const { settings } = ctx;
  const notices: CartNotice[] = [];

  // 1 · Fusionar líneas repetidas (misma variante) y limpiar entradas inválidas.
  const merged = new Map<string, CartLineInput>();
  for (const l of input.lines) {
    if (!l.variantId || !Number.isFinite(l.quantity) || l.quantity < 1) continue;
    const prev = merged.get(l.variantId);
    if (prev) {
      prev.quantity += Math.floor(l.quantity);
      prev.savedForLater = Boolean(prev.savedForLater && l.savedForLater);
    } else {
      merged.set(l.variantId, { ...l, quantity: Math.floor(l.quantity) });
    }
  }

  const lines: PricedLine[] = [];
  const saved: PricedLine[] = [];

  for (const l of merged.values()) {
    const v = ctx.variants.get(l.variantId);
    if (!v || !v.purchasable) {
      notices.push({
        kind: "no-disponible",
        variantId: l.variantId,
        message: v
          ? `${v.name} todavía no está a la venta. Lo quitamos de tu carrito.`
          : "Un producto de tu carrito ya no está disponible y lo quitamos.",
      });
      continue;
    }

    const maxQuantity = Math.min(v.stock, settings.maxPerLine);
    let quantity = l.quantity;
    let savedForLater = Boolean(l.savedForLater);

    if (!savedForLater) {
      if (v.stock === 0) {
        savedForLater = true;
        notices.push({
          kind: "agotado",
          variantId: v.variantId,
          message: `${v.name} (talla ${v.size}) se agotó. Lo pasamos a "Guardado para después".`,
        });
      } else if (quantity > maxQuantity) {
        notices.push({
          kind: "stock",
          variantId: v.variantId,
          message:
            v.stock < quantity && v.stock <= settings.maxPerLine
              ? `Solo quedan ${v.stock} de ${v.name} (talla ${v.size}). Ajustamos la cantidad.`
              : `Puedes llevar máximo ${settings.maxPerLine} unidades de ${v.name}.`,
        });
        quantity = maxQuantity;
      }
      if (l.seenPriceCop !== undefined && l.seenPriceCop !== v.priceCop) {
        notices.push({
          kind: "precio",
          variantId: v.variantId,
          message:
            v.priceCop < l.seenPriceCop
              ? `¡Bajó de precio! ${v.name} ahora cuesta ${formatCOP(v.priceCop)}.`
              : `${v.name} cambió de precio: ahora cuesta ${formatCOP(v.priceCop)}.`,
        });
      }
    }
    quantity = Math.max(1, Math.min(quantity, settings.maxPerLine));

    const priced: PricedLine = {
      variantId: v.variantId,
      productId: v.productId,
      slug: v.slug,
      name: v.name,
      brand: v.brand,
      kind: v.kind,
      image: v.image,
      imageAlt: v.imageAlt,
      size: v.size,
      colorName: v.colorName,
      colorHex: v.colorHex,
      unitPriceCop: v.priceCop,
      compareAtCop: v.compareAtCop,
      quantity,
      lineTotalCop: v.priceCop * quantity,
      stock: v.stock,
      maxQuantity,
      sizes: ctx.siblings
        .filter((s) => s.productId === v.productId && s.colorName === v.colorName)
        .map((s) => ({ variantId: s.variantId, size: s.size, stock: s.stock })),
    };
    (savedForLater ? saved : lines).push(priced);
  }

  // 2 · Subtotal (solo productos activos, en COP enteros).
  const subtotalCop = lines.reduce((acc, l) => acc + l.lineTotalCop, 0);

  // 3 · Cupón.
  const coupon = evaluateCoupon(input.couponCode, ctx.coupon, subtotalCop, ctx.now);
  if (coupon.error && input.couponCode) {
    notices.push({ kind: "cupon", message: coupon.error });
  }
  const discountCop = coupon.discountCop;
  const totalCop = subtotalCop - discountCop;

  // 4 · Envío gratis (sobre lo que se paga en productos).
  const missingShipping = Math.max(0, settings.freeShippingFromCop - totalCop);
  const shipping = {
    freeFromCop: settings.freeShippingFromCop,
    missingCop: missingShipping,
    progress: lines.length ? Math.min(1, totalCop / settings.freeShippingFromCop) : 0,
    free: lines.length > 0 && missingShipping === 0,
  };

  // 5 · Muestra de perfume gratis.
  const options: SampleOption[] = ctx.sampleOptions
    .filter((o) => o.stock > 0 && o.purchasable)
    .slice(0, 3)
    .map((o) => ({ variantId: o.variantId, name: o.name, brand: o.brand, image: o.image }));
  const eligible = lines.length > 0 && totalCop >= settings.sampleFromCop;
  let selected = options.find((o) => o.variantId === input.sampleVariantId) ?? null;
  if (input.sampleVariantId && !eligible) {
    selected = null;
    notices.push({
      kind: "muestra",
      message: `La muestra gratis es para compras desde ${formatCOP(settings.sampleFromCop)}. La quitamos por ahora.`,
    });
  } else if (input.sampleVariantId && !selected) {
    notices.push({ kind: "muestra", message: "La muestra que elegiste ya no está disponible." });
  }

  // 6 · Puntos (vista previa, regla Fase 5): 1 punto por cada $ 1.000 pagados en productos.
  const points = Math.floor(totalCop / settings.copPerPoint) * settings.tierMultiplier;

  const normalized: CartInput = {
    lines: [...lines, ...saved].map((l) => ({
      variantId: l.variantId,
      quantity: l.quantity,
      savedForLater: saved.includes(l),
      seenPriceCop: l.unitPriceCop,
    })),
    couponCode: coupon.applied ? coupon.applied.code : (input.couponCode ?? null),
    sampleVariantId: selected?.variantId ?? null,
  };

  return {
    lines,
    saved,
    notices,
    itemCount: lines.reduce((acc, l) => acc + l.quantity, 0),
    subtotalCop,
    discountCop,
    totalCop,
    coupon: coupon.applied,
    couponError: input.couponCode ? coupon.error : null,
    shipping,
    sample: {
      thresholdCop: settings.sampleFromCop,
      eligible,
      missingCop: Math.max(0, settings.sampleFromCop - totalCop),
      options,
      selected,
    },
    points: Math.max(0, Math.floor(points)),
    normalized,
  };
}

export function normalizeCouponCode(code: string | null | undefined): string {
  return (code ?? "").trim().toUpperCase().replace(/\s+/g, "");
}

/** Valida un cupón y calcula el descuento (entero, nunca mayor que el subtotal). */
export function evaluateCoupon(
  code: string | null | undefined,
  coupon: CouponInfo | null,
  subtotalCop: number,
  now: Date,
): { applied: { code: string; label: string } | null; discountCop: number; error: string | null } {
  const none = { applied: null, discountCop: 0 };
  if (!normalizeCouponCode(code)) return { ...none, error: null };
  if (!coupon || !coupon.active)
    return { ...none, error: "Ese cupón no existe. Revisa que esté bien escrito." };
  if (coupon.startsAt && now < coupon.startsAt)
    return { ...none, error: "Ese cupón todavía no está activo." };
  if (coupon.endsAt && now > coupon.endsAt) return { ...none, error: "Ese cupón ya venció." };
  if (coupon.maxUses !== null && coupon.uses >= coupon.maxUses)
    return { ...none, error: "Ese cupón ya se agotó." };
  if (subtotalCop < coupon.minSubtotalCop)
    return {
      ...none,
      error: `El cupón ${coupon.code} aplica en compras desde ${formatCOP(coupon.minSubtotalCop)}. Te faltan ${formatCOP(coupon.minSubtotalCop - subtotalCop)}.`,
    };
  const discountCop =
    coupon.type === "porcentaje"
      ? Math.floor((subtotalCop * coupon.value) / 100)
      : Math.min(coupon.value, subtotalCop);
  const label =
    coupon.type === "porcentaje"
      ? `${coupon.value} % de descuento`
      : `${formatCOP(coupon.value)} de descuento`;
  return { applied: { code: coupon.code, label }, discountCop, error: null };
}

/**
 * Fusiona el carrito del invitado (localStorage) con el guardado en la cuenta, sin duplicar:
 * la misma variante suma cantidades (tope por línea). Si una está activa en cualquiera, queda activa.
 */
export function mergeCartLines(
  account: CartLineInput[],
  guest: CartLineInput[],
  maxPerLine = 10,
): CartLineInput[] {
  const map = new Map<string, CartLineInput>();
  for (const l of [...account, ...guest]) {
    const prev = map.get(l.variantId);
    if (!prev) {
      map.set(l.variantId, {
        variantId: l.variantId,
        quantity: l.quantity,
        savedForLater: !!l.savedForLater,
      });
      continue;
    }
    prev.quantity = Math.min(maxPerLine, prev.quantity + l.quantity);
    prev.savedForLater = Boolean(prev.savedForLater && l.savedForLater);
  }
  return [...map.values()];
}
