import type { Metadata } from "next";
import { CheckoutReview } from "@/components/cart/checkout-review";
import { PageTransition } from "@/components/motion/page-transition";
import { StackedHeadline } from "@/components/motion/stacked-headline";

export const metadata: Metadata = {
  title: "Pagar",
  robots: { index: false, follow: false },
};

/** Inicio del checkout: revalida precios y stock en el servidor. El pago llega en la Fase 4. */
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
          <CheckoutReview />
        </div>
      </main>
    </PageTransition>
  );
}
