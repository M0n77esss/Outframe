import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { copToCents } from "@/lib/money";
import type { CheckoutOrder, PaymentProvider, PaymentStatus, VerifiedPaymentEvent } from "./types";

/**
 * Wompi (docs.wompi.co, revisado en octubre de 2026):
 * - Web Checkout: GET https://checkout.wompi.co/p/ con public-key, currency, amount-in-cents,
 *   reference y signature:integrity = SHA256(referencia + monto en centavos + moneda
 *   [+ expiration-time] + secreto de integridad), calculada SIEMPRE en el servidor.
 * - Eventos: checksum = SHA256(valores de signature.properties en orden + timestamp + secreto de
 *   eventos). También viene en la cabecera X-Event-Checksum. Hay que responder 200.
 * - Consultar una transacción por id ahora exige la llave privada (prv_…).
 */

export type WompiConfig = {
  publicKey: string;
  privateKey?: string;
  integritySecret: string;
  eventsSecret: string;
  apiUrl: string;
  /** Página de pago: la real de Wompi o el simulador local (solo pruebas sin llaves). */
  checkoutUrl: string;
};

export function integritySignature(
  reference: string,
  amountInCents: number,
  currency: string,
  secret: string,
  expirationTime?: string,
): string {
  return createHash("sha256")
    .update(`${reference}${amountInCents}${currency}${expirationTime ?? ""}${secret}`)
    .digest("hex");
}

/** Lee un valor anidado del data del evento: "transaction.amount_in_cents". */
function pick(data: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (acc, key) =>
        acc && typeof acc === "object" ? (acc as Record<string, unknown>)[key] : undefined,
      data,
    );
}

export type WompiEvent = {
  event: string;
  data: { transaction?: Record<string, unknown> };
  environment?: string;
  signature: { properties: string[]; checksum: string };
  timestamp: number;
  sent_at?: string;
};

export function eventChecksum(event: WompiEvent, eventsSecret: string): string {
  const values = event.signature.properties.map((p) => String(pick(event.data, p) ?? "")).join("");
  return createHash("sha256")
    .update(`${values}${event.timestamp}${eventsSecret}`)
    .digest("hex")
    .toUpperCase();
}

export function verifyEvent(
  event: WompiEvent,
  eventsSecret: string,
  headerChecksum?: string | null,
): boolean {
  if (
    !event?.signature?.properties ||
    !event.signature.checksum ||
    typeof event.timestamp !== "number"
  ) {
    return false;
  }
  const expected = Buffer.from(eventChecksum(event, eventsSecret));
  const same = (value: string) => {
    const given = Buffer.from(value.toUpperCase());
    return expected.length === given.length && timingSafeEqual(expected, given);
  };
  // El checksum viene en el cuerpo y en X-Event-Checksum: los dos deben coincidir.
  return same(String(event.signature.checksum)) && (!headerChecksum || same(headerChecksum));
}

export function mapWompiStatus(status: string): PaymentStatus {
  switch (status) {
    case "APPROVED":
      return "aprobado";
    case "DECLINED":
      return "rechazado";
    case "VOIDED":
      return "anulado";
    case "PENDING":
      return "pendiente";
    default:
      return "error";
  }
}

export function wompiProvider(config: WompiConfig): PaymentProvider {
  return {
    id: "wompi",
    async createCheckout(order: CheckoutOrder) {
      const cents = copToCents(order.totalCop);
      const expiration = order.expiresAt.toISOString();
      const params = new URLSearchParams({
        "public-key": config.publicKey,
        currency: "COP",
        "amount-in-cents": String(cents),
        reference: order.number,
        "signature:integrity": integritySignature(
          order.number,
          cents,
          "COP",
          config.integritySecret,
          expiration,
        ),
        "redirect-url": order.returnUrl,
        "expiration-time": expiration,
        "customer-data:email": order.email,
        "customer-data:full-name": order.customerName,
        "customer-data:phone-number": order.customerPhone,
        "customer-data:phone-number-prefix": "+57",
        "shipping-address:address-line-1": order.addressLine,
        "shipping-address:country": "CO",
        "shipping-address:phone-number": order.customerPhone,
        "shipping-address:city": order.city,
        "shipping-address:region": order.region,
      });
      if (order.customerDocument) {
        params.set("customer-data:legal-id", order.customerDocument);
        params.set("customer-data:legal-id-type", "CC");
      }
      return { url: `${config.checkoutUrl}?${params.toString()}` };
    },

    async parseWebhook({ headers, body }) {
      let event: WompiEvent;
      try {
        event = JSON.parse(body) as WompiEvent;
      } catch {
        return { ok: false, reason: "JSON inválido", payload: body };
      }
      if (!verifyEvent(event, config.eventsSecret, headers.get("x-event-checksum"))) {
        return { ok: false, reason: "checksum inválido", payload: event };
      }
      const tx = event.data.transaction;
      if (event.event !== "transaction.updated" || !tx) {
        return { ok: false, reason: `evento no manejado: ${event.event}`, payload: event };
      }
      const cents = Number(tx.amount_in_cents);
      const verified: VerifiedPaymentEvent = {
        provider: "wompi",
        // Una transacción puede pasar por varios estados: la clave incluye estado y momento.
        eventKey: `${String(tx.id)}:${String(tx.status)}:${event.timestamp}`,
        reference: String(tx.reference ?? ""),
        paymentId: String(tx.id ?? ""),
        status: mapWompiStatus(String(tx.status)),
        amountCop: Number.isInteger(cents) && cents % 100 === 0 ? cents / 100 : NaN,
        currency: String(tx.currency ?? ""),
        payload: event,
      };
      return { ok: true, event: verified };
    },
  };
}

/** Consulta la transacción en Wompi (llave privada). Solo para MOSTRAR; nunca cambia el pedido. */
export async function fetchWompiTransaction(config: WompiConfig, id: string) {
  if (!config.privateKey) return null;
  const res = await fetch(`${config.apiUrl}/transactions/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${config.privateKey}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const { data } = (await res.json()) as { data: { status: string; reference: string } };
  return { status: mapWompiStatus(data.status), reference: data.reference };
}
