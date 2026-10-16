// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import {
  mapMercadoPagoStatus,
  signMercadoPago,
  signatureManifest,
  verifyMercadoPagoSignature,
} from "./mercadopago";
import {
  eventChecksum,
  integritySignature,
  verifyEvent,
  wompiProvider,
  type WompiEvent,
} from "./wompi";

// Ejemplo de la documentación de eventos de Wompi. OJO: el checksum impreso en la documentación
// (3476DDA5…) no corresponde a su propia cadena de ejemplo; este es el SHA-256 real de
// "1234-1610641025-49201APPROVED44900001530291411prod_events_OcHnIzeBl5socpwByQ4hA52Em3USQ93Z".
const DOC_EVENT: WompiEvent = {
  event: "transaction.updated",
  data: {
    transaction: {
      id: "1234-1610641025-49201",
      amount_in_cents: 4490000,
      reference: "MZQ3X2DE2SMX",
      currency: "COP",
      status: "APPROVED",
    },
  },
  environment: "prod",
  signature: {
    properties: ["transaction.id", "transaction.status", "transaction.amount_in_cents"],
    checksum: "5A18EC5E8FDB7DF463E9F94774CBA8F583BA21BD04A09CEFF2EA68A4BC0AEFBE",
  },
  timestamp: 1530291411,
};
const DOC_SECRET = "prod_events_OcHnIzeBl5socpwByQ4hA52Em3USQ93Z";

describe("Wompi", () => {
  it("calcula el checksum siguiendo los pasos de la documentación", () => {
    expect(eventChecksum(DOC_EVENT, DOC_SECRET)).toBe(DOC_EVENT.signature.checksum);
    expect(verifyEvent(DOC_EVENT, DOC_SECRET, DOC_EVENT.signature.checksum)).toBe(true);
  });

  it("rechaza eventos alterados o con otro secreto", () => {
    const tampered = structuredClone(DOC_EVENT);
    tampered.data.transaction!.amount_in_cents = 100;
    expect(verifyEvent(tampered, DOC_SECRET)).toBe(false);
    expect(verifyEvent(DOC_EVENT, "otro_secreto")).toBe(false);
    expect(verifyEvent(DOC_EVENT, DOC_SECRET, "ABC")).toBe(false);
  });

  it("firma de integridad: SHA-256 de referencia + centavos + moneda (+ vencimiento) + secreto", () => {
    const a = integritySignature("OUT-000001", 25990000, "COP", "secreto");
    const b = integritySignature(
      "OUT-000001",
      25990000,
      "COP",
      "secreto",
      "2026-10-15T12:00:00.000Z",
    );
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toBe(b);
  });

  it("el webhook normaliza el evento verificado y usa una clave única por estado", async () => {
    const provider = wompiProvider({
      publicKey: "pub_test_x",
      integritySecret: "i",
      eventsSecret: DOC_SECRET,
      apiUrl: "",
      checkoutUrl: "",
    });
    const res = await provider.parseWebhook({
      headers: new Headers(),
      url: "http://x/api/webhooks/wompi",
      body: JSON.stringify(DOC_EVENT),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.event).toMatchObject({
        reference: "MZQ3X2DE2SMX",
        status: "aprobado",
        amountCop: 44900,
      });
      expect(res.event.eventKey).toBe("1234-1610641025-49201:APPROVED:1530291411");
    }
  });

  it("la URL de pago lleva el monto en centavos y la firma calculada en el servidor", async () => {
    const provider = wompiProvider({
      publicKey: "pub_test_x",
      integritySecret: "secreto",
      eventsSecret: "e",
      apiUrl: "",
      checkoutUrl: "https://checkout.wompi.co/p/",
    });
    const expiresAt = new Date("2026-10-15T12:30:00.000Z");
    const { url } = await provider.createCheckout({
      number: "OUT-000007",
      totalCop: 259900,
      email: "a@b.co",
      customerName: "Laura",
      customerPhone: "3001234567",
      addressLine: "Calle 1",
      city: "Medellín",
      region: "Antioquia",
      returnUrl: "http://localhost/checkout/resultado",
      webhookUrl: "",
      expiresAt,
      items: [],
      shippingCop: 0,
      discountCop: 0,
    });
    const params = new URL(url).searchParams;
    expect(params.get("amount-in-cents")).toBe("25990000");
    expect(params.get("signature:integrity")).toBe(
      integritySignature("OUT-000007", 25990000, "COP", "secreto", expiresAt.toISOString()),
    );
  });
});

describe("Mercado Pago", () => {
  it("arma el manifiesto con el id en minúsculas si es alfanumérico", () => {
    expect(signatureManifest("ABC123", "req-1", "1700000000")).toBe(
      "id:abc123;request-id:req-1;ts:1700000000;",
    );
  });

  it("verifica x-signature (HMAC-SHA256) y rechaza firmas falsas", () => {
    const v1 = signMercadoPago("123456", "req-9", "1704908010", "secreto");
    const ok = {
      xSignature: `ts=1704908010,v1=${v1}`,
      xRequestId: "req-9",
      dataId: "123456",
      secret: "secreto",
    };
    expect(verifyMercadoPagoSignature(ok)).toBe(true);
    expect(verifyMercadoPagoSignature({ ...ok, dataId: "999" })).toBe(false);
    expect(verifyMercadoPagoSignature({ ...ok, secret: "otro" })).toBe(false);
    expect(verifyMercadoPagoSignature({ ...ok, xSignature: null })).toBe(false);
  });

  it("traduce los estados", () => {
    expect(mapMercadoPagoStatus("approved")).toBe("aprobado");
    expect(mapMercadoPagoStatus("in_process")).toBe("pendiente");
    expect(mapMercadoPagoStatus("refunded")).toBe("reembolsado");
  });
});
