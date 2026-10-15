import type { Metadata } from "next";
import { DemoLogin } from "@/components/cart/demo-login";
import { PageTransition } from "@/components/motion/page-transition";
import { StackedHeadline } from "@/components/motion/stacked-headline";
import { Tag } from "@/components/ui/tag";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false, follow: false },
};

/** Entrar (sesión de PRUEBA hasta la Fase 3, cuando llega Supabase Auth con enlace mágico y Google). */
export default function EntrarPage() {
  return (
    <PageTransition>
      <main id="contenido" className="pagina grid gap-8 py-14 sm:py-20">
        <Tag tone="azul">Tu cuenta</Tag>
        <StackedHeadline
          lines={[
            "Entra y",
            <span key="b" className="text-acento-texto">
              guarda todo.
            </span>,
          ]}
          className="font-titular text-[clamp(2.5rem,9vw,6rem)] leading-[0.86] tracking-[-0.03em]"
        />
        <DemoLogin />
      </main>
    </PageTransition>
  );
}
