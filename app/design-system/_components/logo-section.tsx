import { Logo, LogoTexture, type LogoTone } from "@/components/brand/logo";
import { LOGO_SHAPES, type LogoShape } from "@/components/brand/logo-data";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

const VECTORES: { shape: LogoShape; tone: LogoTone; bg: string; span: string }[] = [
  {
    shape: "logo-completo",
    tone: "negro",
    bg: "bg-blanco border border-linea-suave",
    span: "md:col-span-4 md:row-span-2",
  },
  { shape: "figura-nombre", tone: "blanco", bg: "bg-negro", span: "md:col-span-5" },
  { shape: "figura", tone: "negro", bg: "bg-niebla", span: "md:col-span-3" },
  {
    shape: "globo",
    tone: "degradado",
    bg: "bg-blanco border border-linea-suave",
    span: "md:col-span-3",
  },
  { shape: "figura-globo", tone: "blanco", bg: "bg-degradado", span: "md:col-span-5" },
];

export function LogoSection() {
  return (
    <section aria-labelledby="logo" className="pagina py-seccion">
      <SectionHeading id="logo" index="01" kicker="Logo" title="Un salto sobre el mundo.">
        El nombre OUTSPACE siempre es el dibujo del logo, nunca una fuente. Cinco formas
        vectoriales, cada una en negro, blanco, azul y degradado, en <code>public/brand/</code>.
      </SectionHeading>

      <div className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-12 md:gap-4">
        {VECTORES.map(({ shape, tone, bg, span }, i) => (
          <Reveal
            key={shape}
            delay={i * 60}
            className={cn(
              "relative col-span-2 flex min-h-56 flex-col justify-between p-5 sm:col-span-1",
              i === 0 && "col-span-2 sm:col-span-2",
              bg,
              span,
            )}
          >
            <span
              className={cn(
                "font-etiqueta",
                tone === "blanco" ? "text-blanco/80" : "text-negro/70",
              )}
            >
              {shape} · {tone}
            </span>
            <div className="grid flex-1 place-items-center py-6">
              <Logo
                variant={shape}
                tone={tone}
                title={LOGO_SHAPES[shape].label}
                className={cn(
                  shape === "logo-completo" || shape === "figura-globo"
                    ? "w-[46%] md:w-[58%]"
                    : "w-[62%]",
                  shape === "figura-globo" && "md:w-[34%]",
                  shape === "globo" && "w-[52%]",
                )}
              />
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-16 grid gap-6 md:grid-cols-12">
        <div className="md:col-span-4">
          <h3 className="font-titular text-subtitulo">Con textura original</h3>
          <p className="mt-3 text-sm leading-relaxed text-texto-suave">
            El grano y el difuminado del logo original se conservan en WebP para piezas editoriales
            grandes (hero, campañas). Para navegación, iconos y textos pequeños, usa siempre el
            vector.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 md:col-span-8">
          <div className="grid aspect-square place-items-center bg-blanco p-4 ring-1 ring-linea-suave">
            <LogoTexture
              name="completo-negro"
              alt="Logo completo con textura, en negro"
              sizes="(min-width: 768px) 20vw, 30vw"
              className="max-h-full w-auto"
            />
          </div>
          <div className="grid aspect-square place-items-center bg-negro p-4">
            <LogoTexture
              name="completo-blanco"
              alt="Logo completo con textura, en blanco"
              sizes="(min-width: 768px) 20vw, 30vw"
              className="max-h-full w-auto"
            />
          </div>
          <div className="grano relative isolate grid aspect-square place-items-center overflow-hidden bg-degradado p-4">
            <LogoTexture
              name="figura-blanco"
              alt="Figura con textura sobre el degradado"
              sizes="(min-width: 768px) 20vw, 30vw"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
