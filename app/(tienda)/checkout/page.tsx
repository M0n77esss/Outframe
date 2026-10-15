import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { PageTransition } from "@/components/motion/page-transition";
import { StackedHeadline } from "@/components/motion/stacked-headline";
import { getProfile, listAddresses } from "@/lib/account/server";
import { getSessionUser } from "@/lib/auth/session";
import { activeProviderId } from "@/lib/payments/config";

export const metadata: Metadata = {
  title: "Pagar",
  robots: { index: false, follow: false },
};

/** Checkout: contacto, envío y pago en una sola página. Todo monto lo calcula el servidor. */
export default function CheckoutPage() {
  return (
    <PageTransition>
      <main id="contenido" className="pagina py-10 sm:py-14">
        <StackedHeadline
          lines={[
            "Casi",
            <span key="c" className="text-acento-texto">
              sales.
            </span>,
          ]}
          className="font-titular text-[clamp(2.75rem,10vw,7rem)] leading-[0.86] tracking-[-0.03em]"
        />
        <div className="mt-10">
          <Suspense
            fallback={
              <p role="status" className="font-etiqueta text-texto-suave">
                [ Revisando precios y disponibilidad… ]
              </p>
            }
          >
            <Checkout />
          </Suspense>
        </div>
      </main>
    </PageTransition>
  );
}

async function Checkout() {
  await connection();
  const user = await getSessionUser();
  const [profile, addresses] = user
    ? await Promise.all([getProfile(user.id), listAddresses(user.id)])
    : [null, []];
  return (
    <CheckoutForm
      signedIn={!!user}
      provider={activeProviderId()}
      contact={{
        email: user?.email ?? "",
        fullName: profile?.fullName ?? "",
        phone: profile?.phone ?? "",
        documentId: profile?.documentId ?? "",
      }}
      addresses={addresses.map((a) => ({
        id: a.id,
        label: a.label,
        recipient: a.recipient,
        phone: a.phone,
        departmentCode: a.departmentCode,
        municipalityCode: a.municipalityCode,
        neighborhood: a.neighborhood,
        addressLine: a.addressLine,
        isDefault: a.isDefault,
      }))}
    />
  );
}
