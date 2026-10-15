import { Logo, LogoTexture } from "@/components/brand/logo";
import { Parallax } from "@/components/motion/parallax";
import { RevealText } from "@/components/motion/reveal-text";

const PROHIBIDO = [
  "Sombras grises difusas",
  "Botones redondeados por defecto",
  "Gradientes morados (o cualquier acento que no sea el azul)",
  "Iconos de stock sin estilo",
  "Escribir OUTSPACE con una fuente",
  "Animar width, height, top o left",
];

/** Bloque final (FRZN): globo, frase en tres líneas y lo que nunca hacemos. */
export function Closing() {
  return (
    <footer className="tema-oscuro relative isolate overflow-hidden">
      <div className="grano relative isolate overflow-hidden bg-degradado">
        <Parallax
          speed={0.18}
          className="pointer-events-none absolute -bottom-[35%] left-1/2 -z-10 w-[150%] -translate-x-1/2 sm:-bottom-[45%] sm:left-[68%] sm:w-[72%]"
        >
          <LogoTexture
            name="globo-negro"
            alt=""
            sizes="(min-width: 640px) 80vw, 150vw"
            className="w-full opacity-90"
          />
        </Parallax>
        <div className="pagina grid min-h-[80svh] content-between gap-16 py-16 sm:py-24">
          <p className="relative max-w-[16rem] font-etiqueta text-blanco">
            Outspace nació para salir: de la casa, del barrio, de lo de siempre.
          </p>
          <RevealText
            as="p"
            by="lines"
            className="font-titular text-[clamp(2.75rem,11.5vw,11rem)] leading-[0.86] tracking-[-0.03em] text-blanco"
          >
            Vístete.
            <br />
            Perfúmate.
            <br />
            Sal.
          </RevealText>
        </div>
      </div>

      <div className="pagina grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo variant="figura-nombre" tone="blanco" className="w-40" />
          <p className="mt-4 font-etiqueta text-texto-suave">[ Sal de tu espacio. ]</p>
        </div>
        <div className="md:col-span-8">
          <h2 className="font-etiqueta text-acento-texto">Prohibido</h2>
          <ul className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            {PROHIBIDO.map((p) => (
              <li key={p} className="flex gap-3">
                <span aria-hidden="true" className="text-azul-cielo">
                  ✕
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
