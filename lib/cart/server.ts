import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  brands,
  cartItems,
  carts,
  categories,
  coupons,
  productImages,
  products,
  productVariants,
} from "@/db/schema";
import { SITE } from "@/lib/site";
import { cartOptionsFor } from "@/lib/loyalty/server";
import { getStoreSettings } from "@/lib/store/settings";
import { mergeCartLines, normalizeCouponCode, priceCart } from "./pricing";
import {
  DEFAULT_CART_SETTINGS,
  type CartInput,
  type CouponInfo,
  type PricedCart,
  type VariantInfo,
} from "./types";

/** Validación de lo que manda el navegador. Nunca acepta precios ni totales. */
export const cartInputSchema = z.object({
  lines: z
    .array(
      z.object({
        variantId: z.uuid(),
        quantity: z.number().int().min(1).max(99),
        savedForLater: z.boolean().optional(),
        seenPriceCop: z.number().int().nonnegative().optional(),
      }),
    )
    .max(60),
  couponCode: z.string().max(40).nullish(),
  sampleVariantId: z.uuid().nullish(),
});

export function cartSettings() {
  return { ...DEFAULT_CART_SETTINGS, freeShippingFromCop: SITE.freeShippingFromCop };
}

/** Lee variantes FRESCAS (sin caché): precio y stock tal como están ahora en la base de datos. */
async function loadVariants(
  where: { variantIds?: string[]; productIds?: string[] },
  earlyAccessHours = 0,
): Promise<VariantInfo[]> {
  const db = await getDb();
  const cond = where.variantIds
    ? inArray(productVariants.id, where.variantIds)
    : inArray(productVariants.productId, where.productIds ?? []);
  const rows = await db
    .select({
      variantId: productVariants.id,
      productId: products.id,
      slug: products.slug,
      name: products.name,
      brand: brands.name,
      kind: categories.kind,
      size: productVariants.size,
      colorName: productVariants.colorName,
      colorHex: productVariants.colorHex,
      priceCop: products.priceCop,
      compareAtCop: products.compareAtCop,
      stock: productVariants.stock,
      status: products.status,
      dropAt: products.dropAt,
      image: sql<string>`(select ${productImages.url} from ${productImages} where ${productImages.productId} = ${products.id} order by ${productImages.position} limit 1)`,
      imageAlt: sql<string>`(select ${productImages.alt} from ${productImages} where ${productImages.productId} = ${products.id} order by ${productImages.position} limit 1)`,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .innerJoin(brands, eq(products.brandId, brands.id))
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(cond, eq(products.status, "publicado")))
    .orderBy(asc(productVariants.position));
  // Acceso anticipado (Outspace Club, niveles Órbita y Galaxia): el drop se puede comprar antes.
  const now = Date.now() + earlyAccessHours * 3_600_000;
  return rows.map(({ status, dropAt, ...r }) => ({
    ...r,
    image: r.image ?? "",
    imageAlt: r.imageAlt ?? r.name,
    purchasable: status === "publicado" && (!dropAt || dropAt.getTime() <= now),
  }));
}

/** Tres perfumes más pedidos con stock: opciones de la muestra gratis. */
async function loadSampleOptions(): Promise<VariantInfo[]> {
  const db = await getDb();
  const ids = await db
    .select({ id: productVariants.id })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        eq(categories.kind, "perfume"),
        eq(products.status, "publicado"),
        sql`${productVariants.stock} > 0`,
      ),
    )
    .orderBy(desc(products.salesCount))
    .limit(3);
  return ids.length ? loadVariants({ variantIds: ids.map((i) => i.id) }) : [];
}

async function loadCoupon(code: string | null | undefined): Promise<CouponInfo | null> {
  const normalized = normalizeCouponCode(code);
  if (!normalized) return null;
  const db = await getDb();
  const [row] = await db.select().from(coupons).where(eq(coupons.code, normalized)).limit(1);
  return row
    ? {
        code: row.code,
        type: row.type,
        value: row.value,
        minSubtotalCop: row.minSubtotalCop,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        maxUses: row.maxUses,
        uses: row.uses,
        active: row.active,
      }
    : null;
}

/** Cotiza un carrito con datos frescos. Es el ÚNICO lugar donde se calculan totales. */
/**
 * opts.multiplier: multiplicador de puntos del socio (nivel x cumpleaños) para la vista previa.
 * opts.earlyAccessHours: horas de acceso anticipado a los drops según su nivel.
 */
export async function quoteCart(
  input: CartInput,
  opts: { multiplier?: number; earlyAccessHours?: number } = {},
): Promise<PricedCart> {
  const ids = [...new Set(input.lines.map((l) => l.variantId))];
  const requested = ids.length
    ? await loadVariants({ variantIds: ids }, opts.earlyAccessHours)
    : [];
  const productIds = [...new Set(requested.map((v) => v.productId))];
  const [siblings, coupon, sampleOptions] = await Promise.all([
    productIds.length ? loadVariants({ productIds }, opts.earlyAccessHours) : Promise.resolve([]),
    loadCoupon(input.couponCode),
    loadSampleOptions(),
  ]);
  return priceCart(
    { ...input, couponCode: normalizeCouponCode(input.couponCode) || null },
    {
      variants: new Map(requested.map((v) => [v.variantId, v])),
      siblings,
      coupon,
      sampleOptions,
      now: new Date(),
      settings: {
        ...cartSettings(),
        freeShippingFromCop: (await getStoreSettings()).freeShippingFromCop,
        tierMultiplier: opts.multiplier ?? 1,
      },
    },
  );
}

/* ───────────── Carrito guardado en la cuenta (usuarios con sesión) ───────────── */

export async function getAccountCart(userId: string): Promise<CartInput | null> {
  const db = await getDb();
  const [cart] = await db.select().from(carts).where(eq(carts.userId, userId)).limit(1);
  if (!cart) return null;
  const items = await db
    .select()
    .from(cartItems)
    .where(eq(cartItems.cartId, cart.id))
    .orderBy(asc(cartItems.addedAt));
  return {
    lines: items.map((i) => ({
      variantId: i.variantId,
      quantity: i.quantity,
      savedForLater: i.savedForLater,
    })),
    couponCode: cart.couponCode,
    sampleVariantId: cart.sampleVariantId,
  };
}

/** Reemplaza el carrito guardado de la cuenta (ya normalizado por quoteCart). */
export async function saveAccountCart(userId: string, input: CartInput): Promise<void> {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [cart] = await tx
      .insert(carts)
      .values({
        userId,
        couponCode: input.couponCode ?? null,
        sampleVariantId: input.sampleVariantId ?? null,
      })
      .onConflictDoUpdate({
        target: carts.userId,
        set: {
          couponCode: input.couponCode ?? null,
          sampleVariantId: input.sampleVariantId ?? null,
          updatedAt: new Date(),
        },
      })
      .returning({ id: carts.id });
    await tx.delete(cartItems).where(eq(cartItems.cartId, cart!.id));
    if (input.lines.length) {
      await tx.insert(cartItems).values(
        input.lines.map((l, i) => ({
          cartId: cart!.id,
          variantId: l.variantId,
          quantity: l.quantity,
          savedForLater: Boolean(l.savedForLater),
          addedAt: new Date(Date.now() + i), // conserva el orden
        })),
      );
    }
  });
}

/** Al iniciar sesión: junta el carrito del invitado con el de la cuenta, sin duplicar. */
export async function mergeIntoAccount(userId: string, guest: CartInput): Promise<PricedCart> {
  const account = await getAccountCart(userId);
  const merged: CartInput = {
    lines: mergeCartLines(account?.lines ?? [], guest.lines),
    couponCode: guest.couponCode || account?.couponCode || null,
    sampleVariantId: guest.sampleVariantId || account?.sampleVariantId || null,
  };
  const priced = await quoteCart(merged, await cartOptionsFor(userId));
  await saveAccountCart(userId, priced.normalized);
  return priced;
}
