import { getSessionUser } from "@/lib/auth/session";
import { guardCoupon, recordCouponMiss } from "@/lib/security/coupon-guard";
import { cartOptionsFor } from "@/lib/loyalty/server";
import { cartInputSchema, getAccountCart, quoteCart, saveAccountCart } from "@/lib/cart/server";

/**
 * GET  /api/carrito → carrito guardado en la cuenta (si hay sesión).
 * POST /api/carrito → cotiza el carrito con precios y stock frescos. Si hay sesión, además lo
 *                     guarda en la cuenta. Es la única fuente de totales que muestra la tienda.
 */
export async function GET() {
  const user = await getSessionUser();
  const cart = user ? await getAccountCart(user.id) : null;
  return Response.json({ user, cart }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const parsed = cartInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Carrito inválido." }, { status: 400 });
  }
  const user = await getSessionUser();
  const { cart, blockedMessage, ip } = await guardCoupon(request.headers, parsed.data);
  const priced = await quoteCart(cart, await cartOptionsFor(user?.id));
  await recordCouponMiss(ip, cart.couponCode, priced.couponError);
  if (blockedMessage) priced.couponError = blockedMessage;
  if (user) await saveAccountCart(user.id, priced.normalized);
  return Response.json(priced, { headers: { "Cache-Control": "no-store" } });
}
