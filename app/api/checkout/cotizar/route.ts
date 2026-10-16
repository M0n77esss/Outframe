import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { cartInputSchema } from "@/lib/cart/server";
import { quoteCheckout } from "@/lib/orders/server";
import { guardCoupon, recordCouponMiss } from "@/lib/security/coupon-guard";

/** Cotización del checkout: carrito con precios frescos + envío según el municipio (código DANE). */
const body = z.object({
  cart: cartInputSchema,
  municipalityCode: z
    .string()
    .regex(/^\d{5}$/)
    .nullish(),
  pointsToUse: z.number().int().min(0).max(10_000_000).optional(),
});

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Datos inválidos." }, { status: 400 });
  const user = await getSessionUser();
  const { cart, blockedMessage, ip } = await guardCoupon(request.headers, parsed.data.cart);
  const quote = await quoteCheckout(cart, parsed.data.municipalityCode, {
    userId: user?.id ?? null,
    pointsToUse: parsed.data.pointsToUse ?? 0,
  });
  await recordCouponMiss(ip, cart.couponCode, quote.priced.couponError);
  if (blockedMessage) quote.priced.couponError = blockedMessage;
  return Response.json(quote, { headers: { "Cache-Control": "no-store" } });
}
