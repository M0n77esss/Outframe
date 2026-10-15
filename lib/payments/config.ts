import "server-only";
import { mercadoPagoProvider, type MercadoPagoConfig } from "./mercadopago";
import type { PaymentProvider, ProviderId } from "./types";
import { wompiProvider, type WompiConfig } from "./wompi";

/**
 * Configuración de pagos desde variables de entorno (.env.example).
 * - PAYMENT_PROVIDER=wompi | mercadopago.
 * - Solo llaves de PRUEBA (pub_test_, prv_test_, TEST-) hasta que se active PAYMENTS_LIVE=true.
 * - PAYMENTS_SIMULATOR=true (solo local/E2E, nunca en producción): sin llaves de Wompi, la "página de
 *   pago" es /checkout/simulador, que manda eventos firmados al MISMO webhook /api/webhooks/wompi.
 */

const LOCAL_TEST_SECRETS = {
  integrity: "test_integrity_simulador_local",
  events: "test_events_simulador_local",
};

export function simulatorEnabled(): boolean {
  const isProd = process.env.VERCEL_ENV === "production";
  return process.env.PAYMENTS_SIMULATOR === "true" && !isProd;
}

function liveAllowed(): boolean {
  return process.env.PAYMENTS_LIVE === "true";
}

export class PaymentConfigError extends Error {}

export function activeProviderId(): ProviderId {
  return process.env.PAYMENT_PROVIDER === "mercadopago" ? "mercadopago" : "wompi";
}

export function wompiConfig(origin: string): WompiConfig {
  const env = process.env;
  const publicKey = env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY ?? "";
  const hasKeys = /^pub_(test|prod)_.+/.test(publicKey) && !!env.WOMPI_INTEGRITY_SECRET;
  if (!hasKeys) {
    if (!simulatorEnabled()) {
      throw new PaymentConfigError("Faltan las llaves de Wompi (NEXT_PUBLIC_WOMPI_PUBLIC_KEY…).");
    }
    return {
      publicKey: "pub_test_simulador",
      integritySecret: LOCAL_TEST_SECRETS.integrity,
      eventsSecret: env.WOMPI_EVENTS_SECRET || LOCAL_TEST_SECRETS.events,
      apiUrl: "",
      checkoutUrl: `${origin}/checkout/simulador`,
    };
  }
  if (publicKey.startsWith("pub_prod_") && !liveAllowed()) {
    throw new PaymentConfigError("Llaves de producción de Wompi bloqueadas: usa las de prueba.");
  }
  return {
    publicKey,
    privateKey: env.WOMPI_PRIVATE_KEY || undefined,
    integritySecret: env.WOMPI_INTEGRITY_SECRET!,
    eventsSecret: env.WOMPI_EVENTS_SECRET ?? "",
    apiUrl: env.WOMPI_API_URL || "https://sandbox.wompi.co/v1",
    checkoutUrl: "https://checkout.wompi.co/p/",
  };
}

export function mercadoPagoConfig(): MercadoPagoConfig {
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN ?? "";
  if (!accessToken || accessToken === "TEST-") {
    throw new PaymentConfigError("Falta MERCADOPAGO_ACCESS_TOKEN.");
  }
  if (!accessToken.startsWith("TEST-") && !liveAllowed()) {
    throw new PaymentConfigError("Credenciales de producción de Mercado Pago bloqueadas.");
  }
  return {
    accessToken,
    webhookSecret: process.env.MERCADOPAGO_WEBHOOK_SECRET ?? "",
    apiUrl: "https://api.mercadopago.com",
  };
}

export function getPaymentProvider(id: ProviderId, origin: string): PaymentProvider {
  return id === "mercadopago"
    ? mercadoPagoProvider(mercadoPagoConfig())
    : wompiProvider(wompiConfig(origin));
}

/** Secreto de eventos que usa el simulador para firmar (el mismo que verifica el webhook). */
export function simulatorEventsSecret(origin: string): string {
  return wompiConfig(origin).eventsSecret;
}
