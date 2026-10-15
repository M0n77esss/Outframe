import Link from "next/link";
import { LogoTexture } from "@/components/brand/logo";
import { Countdown } from "@/components/motion/countdown";
import { Counter } from "@/components/motion/counter";
import { MagneticButton } from "@/components/motion/magnetic-button";
import { Marquee } from "@/components/motion/marquee";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { RevealText } from "@/components/motion/reveal-text";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import { BRANDS } from "@/lib/site";
import { SectionHeading } from "./section-heading";

function Demo({
  name,
  use,
  children,
  className = "",
}: {
  name: string;
  use: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-6 p-6 ring-1 ring-linea-suave sm:p-8 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <code className="font-etiqueta text-acento-texto">{name}</code>
        <span className="font-etiqueta text-texto-suave">{use}</span>
      </div>
      {children}
    </div>
  );
}

const CURVES = [
  { name: "out-expo", value: "var(--ease-out-expo)", use: "Entradas" },
  { name: "in-out-quart", value: "var(--ease-in-out-quart)", use: "Transiciones" },
  { name: "salto", value: "var(--ease-salto)", use: "Rebotes cortos" },
];

/** Fecha de ejemplo: Black Friday 2026, medianoche en Bogotá. */
const BLACK_FRIDAY = "2026-11-27T00:00:00-05:00";

export function MotionSection() {
  return (
    <section aria-labelledby="movimiento" className="pagina py-seccion">
      <SectionHeading
        id="movimiento"
        index="07"
        kicker="Movimiento"
        title="Todo se mueve. Con intención."
      >
        Solo se animan transform y opacity. GSAP y Lenis se cargan después de pintar. Con «reducir
        movimiento» activado en tu sistema, todo aparece quieto o con un fundido.
      </SectionHeading>

      <div className="mt-12 grid gap-3 md:grid-cols-2">
        <Demo name="<RevealText by='chars'>" use="Titulares de sección">
          <RevealText by="chars" className="font-titular text-display">
            Nuevo drop
          </RevealText>
        </Demo>
        <Demo name="<RevealText by='lines'>" use="Frases y bajadas">
          <RevealText as="p" by="lines" className="font-titular text-subtitulo">
            El mundo cabe en un carrito. Vístete, perfúmate y sal: llegamos a toda Colombia.
          </RevealText>
        </Demo>

        <Demo name="<Reveal>" use="Bloques y tarjetas" className="md:col-span-2">
          <div className="grid grid-cols-3 gap-3">
            {["Ropa", "Sneakers", "Perfumes"].map((label, i) => (
              <Reveal
                key={label}
                delay={i * 80}
                className="grid aspect-square place-items-center bg-niebla text-negro"
              >
                <span className="font-titular text-sm sm:text-xl">{label}</span>
              </Reveal>
            ))}
          </div>
        </Demo>

        <Demo name="<Parallax>" use="Capas a distinta velocidad" className="md:col-span-2">
          <div className="grano relative isolate h-80 overflow-hidden bg-degradado sm:h-[28rem]">
            <Parallax
              speed={0.35}
              className="absolute inset-x-0 top-[8%] -z-10 mx-auto w-[85%] opacity-60 sm:w-[48%]"
            >
              <LogoTexture name="globo-linea-blanco" alt="" sizes="(min-width: 640px) 48vw, 85vw" />
            </Parallax>
            <Parallax
              speed={-0.15}
              className="absolute inset-x-0 top-[30%] mx-auto w-[60%] sm:w-[34%]"
            >
              <LogoTexture name="figura-blanco" alt="" sizes="(min-width: 640px) 34vw, 60vw" />
            </Parallax>
            <p className="absolute bottom-4 left-4 font-titular text-titulo text-negro">Cruza.</p>
          </div>
        </Demo>

        <Demo name="<Marquee>" use="Cinta de marcas" className="md:col-span-2">
          <Marquee
            label="Marcas"
            items={[...BRANDS]}
            duration={24}
            itemClassName="font-titular text-titulo"
            separator={
              <span aria-hidden="true" className="text-acento">
                ✦
              </span>
            }
          />
        </Demo>

        <Demo name="<Counter>" use="Puntos y precios">
          <div className="grid gap-2">
            <p className="font-titular text-display text-acento-texto">
              <Counter value={12480} suffix=" pts" />
            </p>
            <p className="font-mono text-xl">
              <Counter value={459900} format="cop" />
            </p>
          </div>
        </Demo>

        <Demo name="<MagneticButton>" use="CTA en escritorio">
          <div className="grid flex-1 place-items-center py-4">
            <MagneticButton strength={0.4}>
              <Button variant="solido" size="lg" arrow>
                Atrápame
              </Button>
            </MagneticButton>
          </div>
        </Demo>
      </div>

      {/* Cuenta atrás estilo VOID */}
      <Reveal className="tema-oscuro mt-3 grid gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-3">
          <code className="font-etiqueta text-acento-texto">{"<Countdown>"}</code>
          <p className="mt-4 font-etiqueta text-texto-suave">Próximo drop</p>
          <p className="mt-2 font-titular text-titulo">Black Friday</p>
        </div>
        <Countdown
          target={BLACK_FRIDAY}
          className="min-w-0 lg:col-span-7"
          digitClassName="text-[clamp(2.25rem,9.2vw,4.75rem)] text-azul-cielo"
          done={
            <p className="font-titular text-display text-azul-cielo lg:col-span-7">¡Ya salió!</p>
          }
        />
        <div className="lg:col-span-2 lg:justify-self-end">
          <Button variant="contorno">Avísame</Button>
        </div>
      </Reveal>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Demo name="Curvas" use="Pasa el ratón o enfoca">
          <ul className="grid gap-4">
            {CURVES.map((c) => (
              <li key={c.name} className="group/curva" tabIndex={0}>
                <div className="flex justify-between font-etiqueta">
                  <span>{c.name}</span>
                  <span className="text-texto-suave">{c.use}</span>
                </div>
                <div className="mt-2 h-2 bg-linea-suave">
                  <div
                    className="h-full w-full origin-left scale-x-[0.08] bg-azul-cielo transition-transform duration-[800ms] group-hover/curva:scale-x-100 group-focus-visible/curva:scale-x-100 motion-reduce:transition-none"
                    style={{ transitionTimingFunction: c.value }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Demo>
        <Demo name="View Transitions" use="Cambio de página">
          <p className="text-sm leading-relaxed text-texto-suave">
            La cabecera queda fija y el contenido se desliza según la dirección. Pruébalo:
          </p>
          <Button asChild variant="enlace" size="lg">
            <Link href="/" transitionTypes={["nav-atras"]}>
              Ir al inicio ←
            </Link>
          </Button>
          <Tag>Chrome, Edge y Safari recientes</Tag>
        </Demo>
      </div>
    </section>
  );
}
