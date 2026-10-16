import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/admin-nav";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · OUTSPACE" },
  robots: { index: false, follow: false },
};

/**
 * Panel de administración. Sobrio y rápido (sin animaciones de la tienda), con la marca.
 * Cada página exige rol admin en el servidor (lib/admin/guard.ts → requireAdmin).
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-svh bg-tinta-50 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] print:block print:bg-blanco">
      <aside className="tema-oscuro sticky top-0 z-30 grid gap-3 bg-negro px-4 py-3 lg:h-svh lg:content-start lg:gap-8 lg:py-6 print:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link href="/admin" className="flex items-center gap-2" aria-label="Panel de OUTSPACE">
            <Logo variant="figura-nombre" tone="blanco" title="" className="w-20" />
            <span className="font-etiqueta text-azul-cielo">[ admin ]</span>
          </Link>
          <Link
            href="/"
            className="font-etiqueta text-tinta-300 underline underline-offset-4 hover:text-blanco lg:hidden"
          >
            Ver tienda
          </Link>
        </div>
        <AdminNav />
        <Link
          href="/"
          className="hidden font-etiqueta text-tinta-300 underline underline-offset-4 hover:text-blanco lg:block"
        >
          Ver la tienda ↗
        </Link>
      </aside>
      <main id="contenido" className="min-w-0 px-4 py-6 sm:px-8 sm:py-8">
        {children}
      </main>
    </div>
  );
}
