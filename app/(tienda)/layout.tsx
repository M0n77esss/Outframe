import { AnalyticsScripts } from "@/components/analytics/analytics-scripts";
import { CookieBanner } from "@/components/analytics/cookie-banner";
import { Suspense } from "react";
import { CartProvider } from "@/components/cart/cart-provider";
import { WhatsAppFloat } from "@/components/layout/whatsapp-float";
import { CustomCursor } from "@/components/motion/custom-cursor";
import { SITE } from "@/lib/site";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function TiendaLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      {children}
      <SiteFooter />
      <CartProvider />
      <Suspense>
        <WhatsAppFloat number={SITE.whatsapp ?? null} />
      </Suspense>
      <CustomCursor />
      <CookieBanner />
      <AnalyticsScripts />
    </>
  );
}
