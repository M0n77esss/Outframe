import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

type Swatch = {
  name: string;
  hex: string;
  token: string;
  use: string;
  /** Texto legible encima del color. */
  ink: "negro" | "blanco";
  /** Notas de contraste ya calculadas (WCAG 2.2). */
  contrast: string;
};

const SWATCHES: Swatch[] = [
  {
    name: "Negro",
    hex: "#000000",
    token: "negro",
    use: "Base editorial, texto, bloques oscuros",
    ink: "blanco",
    contrast: "21:1 con blanco",
  },
  {
    name: "Blanco",
    hex: "#FFFFFF",
    token: "blanco",
    use: "Fondo principal, producto",
    ink: "negro",
    contrast: "21:1 con negro",
  },
  {
    name: "Azul cielo",
    hex: "#209DD7",
    token: "azul-cielo",
    use: "ACENTO PRINCIPAL. CTA con texto negro",
    ink: "negro",
    contrast: "6,9:1 con negro · 3,1:1 con blanco (solo titulares)",
  },
  {
    name: "Azul medio",
    hex: "#057CC2",
    token: "azul-medio",
    use: "Foco, enlaces sobre blanco",
    ink: "blanco",
    contrast: "4,5:1 con blanco",
  },
  {
    name: "Azul profundo",
    hex: "#005B97",
    token: "azul-profundo",
    use: "Texto azul pequeño sobre blanco",
    ink: "blanco",
    contrast: "7,1:1 con blanco",
  },
  {
    name: "Celeste",
    hex: "#7EC1E7",
    token: "celeste",
    use: "Detalles, degradado, estados",
    ink: "negro",
    contrast: "11:1 con negro",
  },
  {
    name: "Azul niebla",
    hex: "#C2DCF2",
    token: "niebla",
    use: "Paneles de producto (FRZN)",
    ink: "negro",
    contrast: "15:1 con negro",
  },
];

const STOPS = ["#005B97", "#057CC2", "#209DD7", "#7EC1E7", "#C2DCF2"];

export function ColorSection() {
  return (
    <section aria-labelledby="color" className="pagina py-seccion">
      <SectionHeading
        id="color"
        index="02"
        kicker="Color"
        title={
          <>
            Blanco y negro. <span className="text-acento-texto">El azul salta.</span>
          </>
        }
      >
        Base editorial en blanco y negro con contraste fuerte. El único acento es el azul de marca o
        su degradado: nada de otros colores de acento.
      </SectionHeading>

      <ul className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
        {SWATCHES.map((s, i) => (
          <Reveal
            as="li"
            key={s.token}
            delay={i * 50}
            className={cn(i === 2 && "col-span-2 sm:col-span-1")}
          >
            <div
              className={cn(
                "flex aspect-[3/4] flex-col justify-between p-3 ring-1 ring-linea-suave ring-inset",
                i === 2 && "aspect-[16/9] sm:aspect-[3/4]",
                s.ink === "blanco" ? "text-blanco" : "text-negro",
              )}
              style={{ backgroundColor: s.hex }}
            >
              <span className="font-etiqueta">{s.hex}</span>
              <span className="font-titular text-lg leading-none">{s.name}</span>
            </div>
            <p className="mt-2 font-etiqueta text-texto-suave">--color-{s.token}</p>
            <p className="mt-1 text-xs leading-snug">{s.use}</p>
            <p className="mt-1 text-xs leading-snug text-texto-suave">{s.contrast}</p>
          </Reveal>
        ))}
      </ul>

      <Reveal className="grano relative isolate mt-12 overflow-hidden bg-degradado-horizontal">
        <div className="flex h-36 items-end justify-between p-4 sm:h-48">
          {STOPS.map((hex, i) => (
            <span key={hex} className={cn("font-etiqueta", i < 2 ? "text-blanco" : "text-negro")}>
              {hex}
            </span>
          ))}
        </div>
      </Reveal>
      <p className="mt-3 font-etiqueta text-texto-suave">
        [ Degradado de marca · var(--gradient-marca) · siempre con grano ]
      </p>
    </section>
  );
}
