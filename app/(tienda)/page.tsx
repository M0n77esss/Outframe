import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { PageTransition } from "@/components/motion/page-transition";
import { StackedHeadline } from "@/components/motion/stacked-headline";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";

/** Portada provisional hasta la Fase 1 (home completa). */
export default function HomePage() {
  return (
    <PageTransition>
      <main
        id="contenido"
        className="tema-oscuro relative isolate grid min-h-[100svh] overflow-hidden"
      >
        <div className="pagina grid content-between gap-12 py-8 sm:py-12">
          <header
            className="flex items-center justify-between gap-4"
            style={{ viewTransitionName: "cabecera" }}
          >
            <Logo variant="figura-nombre" tone="blanco" className="w-28 sm:w-36" />
            <Tag dot>Próximamente</Tag>
          </header>

          <StackedHeadline
            lines={[
              "Sal de",
              "tu",
              <span key="e" className="text-azul-cielo">
                espacio.
              </span>,
            ]}
            className="font-titular text-[clamp(3rem,14.2vw,15rem)] leading-[0.8] tracking-[-0.035em]"
          />

          <div className="flex flex-wrap items-end justify-between gap-6">
            <p className="max-w-sm text-base leading-relaxed text-texto-suave">
              Ropa urbana, sneakers y perfumes 100 % originales, con envíos a toda Colombia. Estamos
              preparando el despegue.
            </p>
            <Button asChild size="lg" arrow>
              <Link href="/design-system" transitionTypes={["nav-adelante"]}>
                Ver el sistema de diseño
              </Link>
            </Button>
          </div>
        </div>
        <Logo
          variant="globo"
          tone="azul"
          title=""
          className="pointer-events-none absolute -right-[30%] -bottom-[20%] -z-10 w-[110%] opacity-25 sm:-right-[10%] sm:w-[60%]"
        />
      </main>
    </PageTransition>
  );
}
