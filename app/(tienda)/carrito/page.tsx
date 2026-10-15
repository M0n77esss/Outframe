import type { Metadata } from "next";
import { CartPageView } from "@/components/cart/cart-page-view";
import { PageTransition } from "@/components/motion/page-transition";
import { StackedHeadline } from "@/components/motion/stacked-headline";

export const metadata: Metadata = {
  title: "Tu carrito",
  robots: { index: false, follow: false },
};

export default function CarritoPage() {
  return (
    <PageTransition>
      <main id="contenido" className="pagina py-10 sm:py-14">
        <StackedHeadline
          lines={[
            "Tu",
            <span key="c" className="text-acento-texto">
              carrito.
            </span>,
          ]}
          className="font-titular text-[clamp(2.75rem,10vw,7rem)] leading-[0.86] tracking-[-0.03em]"
        />
        <div className="mt-10">
          <CartPageView />
        </div>
      </main>
    </PageTransition>
  );
}
