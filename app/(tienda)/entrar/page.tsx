import type { Metadata } from "next";
import { LoginForm } from "@/components/account/login-form";
import { demoAuthEnabled } from "@/lib/auth/session";
import { LogoTexture } from "@/components/brand/logo";
import { PageTransition } from "@/components/motion/page-transition";
import { StackedHeadline } from "@/components/motion/stacked-headline";
import { Tag } from "@/components/ui/tag";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entra o crea tu cuenta OUTSPACE con tu correo o con Google.",
  robots: { index: false, follow: false },
};

/** Entrar / crear cuenta: correo con código o enlace mágico, y Google (Supabase Auth). */
export default function EntrarPage() {
  return (
    <PageTransition>
      <main
        id="contenido"
        className="pagina grid grid-cols-[minmax(0,1fr)] gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:items-start"
      >
        <div className="relative grid gap-6">
          <Tag tone="azul">Tu cuenta</Tag>
          <StackedHeadline
            lines={[
              "Entra y",
              <span key="b" className="text-acento-texto">
                despega.
              </span>,
            ]}
            className="font-titular text-[clamp(2.75rem,10vw,7rem)] leading-[0.86] tracking-[-0.03em]"
          />
          <ul className="grid max-w-md gap-2 font-etiqueta text-texto-suave">
            <li>→ Tu carrito te sigue a cualquier dispositivo</li>
            <li>→ Sigue tus pedidos hasta tu puerta</li>
            <li>→ Guarda direcciones y tu lista de deseos</li>
            <li>→ Suma puntos Outspace en cada compra</li>
          </ul>
          <div
            className="pointer-events-none absolute -right-10 -bottom-24 -z-10 hidden w-72 opacity-15 lg:block"
            aria-hidden="true"
          >
            <LogoTexture name="globo-negro" alt="" sizes="18rem" />
          </div>
        </div>
        {/* El botón de prueba solo existe si el servidor se compiló con DEMO_AUTH=true. */}
        <LoginForm demoAuth={demoAuthEnabled()} />
      </main>
    </PageTransition>
  );
}
