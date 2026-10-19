import { Reveal } from "@/components/motion/reveal";
import { Price } from "@/components/ui/price";
import { Tag } from "@/components/ui/tag";
import { SectionHeading } from "./section-heading";

const SCALE = [
  { token: "text-mega", sample: "Salta", note: "Hero, una palabra. 68 → 280 px" },
  { token: "text-giga", sample: "Nuevo drop", note: "Titulares de sección grandes" },
  { token: "text-display", sample: "Lo más pedido", note: "Bloques destacados" },
  { token: "text-titulo", sample: "Perfumes árabes", note: "Títulos de sección" },
  { token: "text-subtitulo", sample: "Completa el look", note: "Subtítulos" },
] as const;

const SIZE_CLASS: Record<(typeof SCALE)[number]["token"], string> = {
  "text-mega": "text-mega",
  "text-giga": "text-giga",
  "text-display": "text-display",
  "text-titulo": "text-titulo",
  "text-subtitulo": "text-subtitulo",
};

export function TypeSection() {
  return (
    <section aria-labelledby="tipografia" className="tema-oscuro py-seccion">
      <div className="pagina">
        <SectionHeading
          id="tipografia"
          index="03"
          kicker="Tipografía"
          title="Pesada, ancha y sin pedir permiso."
        >
          Archivo (800–900, ancho 125 %) para titulares, Montserrat para leer y Space Mono para
          etiquetas, precios y datos. Escala fluida con clamp(): de 390 a 1440 px sin saltos.
        </SectionHeading>

        <div className="mt-14 grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p
              aria-hidden="true"
              className="font-titular text-[clamp(7rem,34vw,15rem)] leading-[0.8] text-azul-cielo normal-case"
            >
              Aa
            </p>
            <dl className="mt-6 grid grid-cols-3 gap-4 font-etiqueta">
              <div>
                <dt className="text-texto-suave">Titular</dt>
                <dd className="mt-1">Archivo</dd>
              </div>
              <div>
                <dt className="text-texto-suave">Texto</dt>
                <dd className="mt-1">Montserrat</dd>
              </div>
              <div>
                <dt className="text-texto-suave">Datos</dt>
                <dd className="mt-1">Space Mono</dd>
              </div>
            </dl>
          </div>

          <div className="grid content-start gap-8 md:col-span-7">
            <div>
              <Tag tone="azul">Anchura variable</Tag>
              <div
                aria-hidden="true"
                className="mt-4 grid gap-1 font-display text-[clamp(2.5rem,9vw,5rem)] leading-[0.9] font-black uppercase"
              >
                <span style={{ fontStretch: "75%" }}>Salta</span>
                <span style={{ fontStretch: "100%" }}>Salta</span>
                <span style={{ fontStretch: "125%" }} className="text-azul-cielo">
                  Salta
                </span>
              </div>
            </div>
            <div className="grid gap-4 border-t border-linea-suave pt-8 sm:grid-cols-2">
              <p className="text-base leading-relaxed">
                Montserrat para el texto corrido. Frases cortas, tuteo y verbos de movimiento: sal,
                salta, gira, cruza. Lo que compras llega revisado y rápido a cualquier parte de
                Colombia.
              </p>
              <div className="grid content-start gap-3">
                <Tag>Nuevo drop</Tag>
                <Tag tone="azul">Space Mono · mayúsculas</Tag>
                <Price value={459900} before={529900} className="text-lg" />
              </div>
            </div>
          </div>
        </div>

        <ol className="mt-16 border-t border-linea-suave">
          {SCALE.map((s, i) => (
            <Reveal
              as="li"
              key={s.token}
              delay={i * 40}
              className="grid gap-2 border-b border-linea-suave py-6 md:grid-cols-12 md:items-baseline"
            >
              <div className="font-etiqueta text-texto-suave md:col-span-3">
                <span className="text-acento-texto">{s.token}</span>
                <span className="mt-1 block normal-case">{s.note}</span>
              </div>
              <p
                className={`font-titular ${s.token === "text-mega" ? "md:col-span-12" : "md:col-span-9"} ${SIZE_CLASS[s.token]}`}
              >
                {s.sample}
              </p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
