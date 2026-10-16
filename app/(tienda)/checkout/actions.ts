"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { guardCoupon } from "@/lib/security/coupon-guard";
import { clientIp, hit, limitKey, LIMITS, tooManyMessage } from "@/lib/security/rate-limit";
import type { CheckoutInput } from "@/lib/orders/checkout-schema";
import { createOrder, type CreateOrderResult } from "@/lib/orders/server";
import { simulatorEnabled, simulatorEventsSecret } from "@/lib/payments/config";
import { eventChecksum, type WompiEvent } from "@/lib/payments/wompi";
import { SITE } from "@/lib/site";

async function origin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : SITE.url;
}

/** Crea el pedido (re-cotiza todo en el servidor y aparta el stock) y devuelve el link de pago. */
export async function createOrderAction(input: CheckoutInput): Promise<CreateOrderResult> {
  try {
    const h = await headers();
    const limit = await hit(limitKey("pedido", clientIp(h)), LIMITS.orderIp);
    if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfterSec) };
    // Quien ya agotó los intentos de cupón no puede usar el pedido para seguir adivinando.
    const { cart, blockedMessage } = await guardCoupon(h, input.cart);
    if (blockedMessage) return { ok: false, error: blockedMessage };
    return await createOrder({ ...input, cart }, await getSessionUser(), await origin());
  } catch (e) {
    console.error("[checkout]", e);
    return { ok: false, error: "No pudimos crear tu pedido. Intenta de nuevo." };
  }
}

export type SimulatedResult = "APPROVED" | "DECLINED" | "PENDING";

/**
 * SOLO PRUEBAS (PAYMENTS_SIMULATOR=true, nunca en producción): actúa como Wompi. Arma un evento
 * transaction.updated, lo firma con el secreto de eventos y lo manda al webhook real. El pedido
 * cambia de estado igual que con Wompi: únicamente si el webhook verifica la firma.
 */
const simulationSchema = z.object({
  reference: z.string().regex(/^OUT-\d{6}$/),
  amountInCents: z.number().int().positive(),
  status: z.enum(["APPROVED", "DECLINED", "PENDING"]),
  method: z.enum(["CARD", "PSE", "NEQUI", "BANCOLOMBIA_TRANSFER"]),
});

export async function simulatePayment(
  reference: string,
  amountInCents: number,
  status: SimulatedResult,
  method: string,
): Promise<{ ok: boolean }> {
  if (!simulatorEnabled()) return { ok: false };
  if (!simulationSchema.safeParse({ reference, amountInCents, status, method }).success)
    return { ok: false };
  const base = await origin();
  const id = `sim-${createHash("sha1").update(`${reference}${Date.now()}`).digest("hex").slice(0, 12)}`;
  const event: WompiEvent = {
    event: "transaction.updated",
    data: {
      transaction: {
        id,
        amount_in_cents: amountInCents,
        reference,
        currency: "COP",
        status,
        payment_method_type: method,
      },
    },
    environment: "test",
    signature: {
      properties: ["transaction.id", "transaction.status", "transaction.amount_in_cents"],
      checksum: "",
    },
    timestamp: Math.floor(Date.now() / 1000),
    sent_at: new Date().toISOString(),
  };
  event.signature.checksum = eventChecksum(event, simulatorEventsSecret(base));
  if (status === "PENDING") return { ok: true }; // Pendiente: Wompi no manda nada todavía.
  const res = await fetch(`${base}/api/webhooks/wompi`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Event-Checksum": event.signature.checksum },
    body: JSON.stringify(event),
  });
  return { ok: res.ok };
}
