import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { CheckoutOrder, PaymentProvider, PaymentStatus } from "./types";

/**
 * Mercado Pago · Checkout Pro:
 * - Preferencia creada en el servidor: POST https://api.mercadopago.com/checkout/preferences
 *   (Authorization: Bearer ACCESS_TOKEN). Con credenciales de prueba se usa sandbox_init_point.
 * - Webhook: cabecera x-signature "ts=…,v1=…" y x-request-id. v1 = HMAC-SHA256(secreto,
 *   "id:<data.id>;request-id:<x-request-id>;ts:<ts>;"), con data.id de la URL (en minúsculas si es
 *   alfanumérico). El aviso solo trae el id del pago: el estado se consulta a la API.
 */
export type MercadoPagoConfig = { accessToken: string; webhookSecret: string; apiUrl: string };

export function signatureManifest(dataId: string, requestId: string, ts: string): string {
  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  return `id:${id};request-id:${requestId};ts:${ts};`;
}

export function signMercadoPago(dataId: string, requestId: string, ts: string, secret: string) {
  return createHmac("sha256", secret)
    .update(signatureManifest(dataId, requestId, ts))
    .digest("hex");
}

export function verifyMercadoPagoSignature(input: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  secret: string;
}): boolean {
  if (!input.xSignature || !input.xRequestId || !input.dataId || !input.secret) return false;
  const parts = new Map(
    input.xSignature.split(",").map((p) => {
      const [k = "", v = ""] = p.split("=");
      return [k.trim(), v.trim()] as const;
    }),
  );
  const ts = parts.get("ts");
  const v1 = parts.get("v1");
  if (!ts || !v1) return false;
  const a = Buffer.from(signMercadoPago(input.dataId, input.xRequestId, ts, input.secret));
  const b = Buffer.from(v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function mapMercadoPagoStatus(status: string): PaymentStatus {
  switch (status) {
    case "approved":
      return "aprobado";
    case "rejected":
      return "rechazado";
    case "cancelled":
      return "anulado";
    case "refunded":
    case "charged_back":
      return "reembolsado";
    case "pending":
    case "in_process":
    case "authorized":
      return "pendiente";
    default:
      return "error";
  }
}

export function mercadoPagoProvider(config: MercadoPagoConfig): PaymentProvider {
  const sandbox = config.accessToken.startsWith("TEST-");
  return {
    id: "mercadopago",
    async createCheckout(order: CheckoutOrder) {
      const items = order.items.map((i) => ({
        title: i.title,
        quantity: i.quantity,
        unit_price: i.unitPriceCop,
        currency_id: "COP",
      }));
      if (order.discountCop > 0) {
        items.push({
          title: "Descuento",
          quantity: 1,
          unit_price: -order.discountCop,
          currency_id: "COP",
        });
      }
      const res = await fetch(`${config.apiUrl}/checkout/preferences`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items,
          shipments: { cost: order.shippingCop, mode: "not_specified" },
          payer: { email: order.email, name: order.customerName },
          external_reference: order.number,
          back_urls: {
            success: order.returnUrl,
            failure: order.returnUrl,
            pending: order.returnUrl,
          },
          auto_return: "approved",
          notification_url: order.webhookUrl,
          expires: true,
          expiration_date_to: order.expiresAt.toISOString(),
          statement_descriptor: "OUTSPACE",
        }),
      });
      if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status}`);
      const pref = (await res.json()) as { init_point: string; sandbox_init_point?: string };
      return {
        url: sandbox && pref.sandbox_init_point ? pref.sandbox_init_point : pref.init_point,
      };
    },

    async parseWebhook({ headers, url, body }) {
      const params = new URL(url).searchParams;
      let payload: { type?: string; action?: string; data?: { id?: string } } = {};
      try {
        payload = JSON.parse(body || "{}");
      } catch {
        // El id también viene en la URL.
      }
      const dataId = params.get("data.id") ?? payload.data?.id ?? null;
      const type = params.get("type") ?? payload.type;
      const ok = verifyMercadoPagoSignature({
        xSignature: headers.get("x-signature"),
        xRequestId: headers.get("x-request-id"),
        dataId,
        secret: config.webhookSecret,
      });
      if (!ok) return { ok: false, reason: "firma x-signature inválida", payload };
      if (type !== "payment" || !dataId) {
        return { ok: false, reason: `aviso no manejado: ${type}`, payload };
      }
      // El aviso es auténtico; el estado real se lee de la API (fuente de verdad).
      const res = await fetch(`${config.apiUrl}/v1/payments/${encodeURIComponent(dataId)}`, {
        headers: { Authorization: `Bearer ${config.accessToken}` },
        cache: "no-store",
      });
      if (!res.ok) return { ok: false, reason: `no se pudo leer el pago (${res.status})`, payload };
      const payment = (await res.json()) as {
        id: number;
        status: string;
        external_reference: string;
        transaction_amount: number;
        currency_id: string;
        date_last_updated?: string;
      };
      return {
        ok: true,
        event: {
          provider: "mercadopago",
          eventKey: `${payment.id}:${payment.status}:${payment.date_last_updated ?? headers.get("x-request-id")}`,
          reference: payment.external_reference,
          paymentId: String(payment.id),
          status: mapMercadoPagoStatus(payment.status),
          amountCop: Math.round(payment.transaction_amount),
          currency: payment.currency_id,
          payload: { aviso: payload, pago: payment },
        },
      };
    },
  };
}
