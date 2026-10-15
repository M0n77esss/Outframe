import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PaymentSimulator } from "@/components/checkout/payment-simulator";
import { simulatorEnabled, wompiConfig } from "@/lib/payments/config";
import { integritySignature } from "@/lib/payments/wompi";

export const metadata: Metadata = {
  title: "Simulador de pagos",
  robots: { index: false, follow: false },
};

/**
 * Página de pago SIMULADA (solo PAYMENTS_SIMULATOR=true, nunca en producción). Recibe los mismos
 * parámetros que el Web Checkout de Wompi y, como Wompi, rechaza un link con la firma alterada.
 */
export default function SimuladorPage({ searchParams }: PageProps<"/checkout/simulador">) {
  return (
    <main id="contenido" className="pagina py-10 sm:py-14">
      <Suspense>
        <Simulador searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Simulador({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (!simulatorEnabled()) notFound();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const reference = get("reference");
  const cents = Number(get("amount-in-cents"));
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const expected = integritySignature(
    reference,
    cents,
    get("currency"),
    wompiConfig(origin).integritySecret,
    get("expiration-time") || undefined,
  );
  const valid = expected === get("signature:integrity");

  return (
    <PaymentSimulator
      valid={valid}
      reference={reference}
      amountInCents={cents}
      redirectUrl={get("redirect-url")}
      email={get("customer-data:email")}
    />
  );
}
