import "server-only";
import type { CartInput } from "@/lib/cart/types";
import { clientIp, hit, isLimited, limitKey, LIMITS, tooManyMessage } from "./rate-limit";

/**
 * Freno a adivinar cupones. Cuenta solo códigos NUEVOS que fallan (un cupón inválido que se queda
 * en el carrito se vuelve a cotizar en cada cambio y no debe sumar). Pasado el límite, el cupón se
 * ignora y se explica por qué.
 */
export async function guardCoupon<T extends Pick<CartInput, "couponCode">>(
  headers: Headers,
  cart: T,
): Promise<{ cart: T; blockedMessage: string | null; ip: string }> {
  const ip = clientIp(headers);
  if (!cart.couponCode) return { cart, blockedMessage: null, ip };
  if (await isLimited(limitKey("cupon", ip), LIMITS.couponMiss)) {
    return {
      cart: { ...cart, couponCode: null },
      blockedMessage: tooManyMessage(LIMITS.couponMiss.windowSec),
      ip,
    };
  }
  return { cart, blockedMessage: null, ip };
}

export async function recordCouponMiss(
  ip: string,
  code: string | null | undefined,
  error: string | null,
) {
  if (!code || !error) return;
  const firstTime = await hit(limitKey("cupon-codigo", `${ip}|${code.toUpperCase()}`), {
    limit: 1,
    windowSec: LIMITS.couponMiss.windowSec,
  });
  if (firstTime.count === 1) await hit(limitKey("cupon", ip), LIMITS.couponMiss);
}
