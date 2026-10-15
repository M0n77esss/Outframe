import type { Metadata } from "next";
import { AccountNav } from "@/components/account/account-nav";
import { PageTransition } from "@/components/motion/page-transition";

export const metadata: Metadata = {
  title: { default: "Tu cuenta", template: "%s · Tu cuenta · OUTSPACE" },
  robots: { index: false, follow: false },
};

/** Área de la cuenta. Cada página exige sesión en el servidor (lib/auth/guard.ts). */
export default function CuentaLayout({ children }: LayoutProps<"/cuenta">) {
  return (
    <PageTransition>
      <main
        id="contenido"
        className="pagina grid grid-cols-[minmax(0,1fr)] gap-8 py-10 sm:py-14 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-14"
      >
        <AccountNav />
        <div className="min-w-0 lg:col-start-2">{children}</div>
      </main>
    </PageTransition>
  );
}
