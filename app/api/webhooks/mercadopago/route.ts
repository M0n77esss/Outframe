import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { applyWebhook } from "@/lib/orders/server";
import { clientIp, hit, limitKey, LIMITS } from "@/lib/security/rate-limit";
import { getPaymentProvider } from "@/lib/payments/config";

/**
 * Webhook de Mercado Pago (firma x-signature, HMAC-SHA256). Verifica la firma ANTES de tocar el pedido (lib/payments/mercadopago.ts) y es
 * idempotente: si el mismo evento llega dos veces, la segunda no cambia nada (tabla payment_events).
 * Responde 200 a todo evento auténtico (aunque sea repetido) para que la pasarela no reintente.
 */
export async function POST(request: Request) {
  // La firma protege el pedido; el límite protege la base de datos de una inundación.
  const limit = await hit(
    limitKey("webhook-mercadopago", clientIp(request.headers)),
    LIMITS.webhookIp,
  );
  if (!limit.ok)
    return Response.json(
      { error: "Demasiadas peticiones." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  const origin = new URL(request.url).origin;
  const body = await request.text();
  let provider;
  try {
    provider = getPaymentProvider("mercadopago", origin);
  } catch (e) {
    console.error("[webhook mercadopago] sin configuración", e);
    return Response.json({ error: "Pasarela sin configurar." }, { status: 503 });
  }
  const parsed = await provider.parseWebhook({ headers: request.headers, url: request.url, body });
  const outcome = await applyWebhook("mercadopago", parsed, origin);
  if (outcome === "rechazado") {
    console.warn("[webhook mercadopago] rechazado:", parsed.ok ? "" : parsed.reason);
    return Response.json({ ok: false }, { status: 401 });
  }
  // Cambió stock y "lo más pedido": el catálogo se refresca en segundo plano.
  if (outcome === "aplicado") revalidateTag(CATALOG_TAG, "max");
  return Response.json({ ok: true, outcome });
}
