import { LogoTexture } from "@/components/brand/logo";
import { Marquee } from "@/components/motion/marquee";
import { Parallax } from "@/components/motion/parallax";
import { StackedHeadline } from "@/components/motion/stacked-headline";
import { Button } from "@/components/ui/button";
import { IndexCounter } from "@/components/ui/index-counter";
import { Tag } from "@/components/ui/tag";
import { BRANDS } from "@/lib/site";

export function Hero() {
  return (
    <section
      aria-labelledby="titulo-hero"
      className="tema-oscuro relative isolate overflow-hidden pt-8 pb-14 sm:pt-12 sm:pb-20"
    >
      {/* Grafiti en spray: la figura + nombre en azul, desenfocada (FRZN). */}
      <div className="pointer-events-none absolute top-[4%] -left-[30%] -z-10 w-[160%] -rotate-6 opacity-45 md:-left-[8%] md:w-[100%]">
        <LogoTexture name="spray-gris" alt="" preload unoptimized className="w-full" />
      </div>
      {/* Globo con retícula detrás, más lento que el scroll. */}
      <Parallax
        speed={0.22}
        className="pointer-events-none absolute top-[18%] -right-[45%] -z-10 w-[120%] opacity-30 md:top-[4%] md:-right-[8%] md:w-[58%] md:opacity-45"
      >
        {/* Textura granulada a baja opacidad: media resolución basta y acelera el LCP. */}
        <LogoTexture
          name="globo-linea-blanco"
          alt=""
          preload
          sizes="(min-width: 768px) 40vw, 60vw"
        />
      </Parallax>

      <div className="relative pagina">
        <div className="flex items-center justify-between gap-4">
          <Tag dot>Fase 0 · Cimientos</Tag>
          <IndexCounter current={1} total={7} label="sección" className="hidden sm:flex" />
        </div>

        <div className="relative mt-10 sm:mt-16">
          <StackedHeadline
            id="titulo-hero"
            lines={[
              "Sal de",
              "tu",
              <span key="e" className="text-azul-cielo">
                espacio.
              </span>,
            ]}
            className="font-titular text-[clamp(3rem,14.2vw,15rem)] leading-[0.8] tracking-[-0.035em]"
            lineClassNames={["relative z-0", "relative z-0", "relative z-20"]}
          />
          {/* La figura salta entre las líneas: "SAL DE TU" queda detrás, "ESPACIO." pasa por delante. */}
          <div className="pointer-events-none absolute top-[14%] right-[-6%] z-10 w-[64%] sm:right-[2%] md:top-[2%] md:w-[46%] motion-ok:animate-[flota_7s_ease-in-out_infinite]">
            <LogoTexture
              name="figura-blanco-gris"
              alt=""
              preload
              sizes="(min-width: 768px) 46vw, 64vw"
              className="w-full"
            />
          </div>
        </div>

        <div className="mt-10 grid gap-8 sm:mt-14 md:grid-cols-12 md:items-end">
          <p className="max-w-md text-base leading-relaxed text-texto-suave md:col-span-5">
            El sistema visual de OUTSPACE: colores, tipografías, componentes y animaciones. Todo lo
            que ves aquí es lo que usaremos para construir la tienda.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4 md:col-span-7 md:justify-end">
            <Button asChild size="lg">
              <a href="#logo">Ver el sistema</a>
            </Button>
            <Button asChild variant="enlace" size="lg" arrow>
              <a href="#movimiento">Saltar a las animaciones</a>
            </Button>
          </div>
        </div>

        <p className="mt-12 font-etiqueta text-texto-suave">[ Vístete. Perfúmate. Sal. ]</p>
      </div>
    </section>
  );
}

const PROMESAS = [
  "Revisado uno por uno",
  "Envíos a toda Colombia",
  "Paga con PSE, Nequi o tarjeta",
  "Sal de tu espacio",
];

/** Dos cintas cruzadas: marcas en azul y promesas en negro. */
export function Tapes() {
  return (
    <section aria-label="Marcas y promesas" className="relative overflow-hidden py-16 sm:py-24">
      <div className="-mx-[5%] -rotate-3 bg-azul-cielo py-3 text-negro sm:py-4">
        <Marquee
          label="Marcas que vendemos"
          items={[...BRANDS]}
          duration={38}
          itemClassName="font-titular text-[clamp(2rem,7vw,5rem)] leading-none"
          separator={
            <span aria-hidden="true" className="font-titular text-[clamp(1rem,3vw,2rem)]">
              ✦
            </span>
          }
        />
      </div>
      <div className="-mx-[5%] -mt-4 rotate-2 bg-negro py-3 text-blanco sm:-mt-6">
        <Marquee
          label="Lo que te prometemos"
          items={PROMESAS}
          duration={30}
          reverse
          itemClassName="font-etiqueta text-sm"
          separator={
            <span aria-hidden="true" className="text-azul-cielo">
              ●
            </span>
          }
        />
      </div>
    </section>
  );
}
