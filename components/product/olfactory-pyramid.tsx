import { Reveal } from "@/components/motion/reveal";
import { CONCENTRATION_LABELS } from "@/lib/catalog/filters";
import type { CatalogPerfume } from "@/lib/catalog/types";

const TIERS = [
  { key: "top", label: "Salida", hint: "Los primeros 15 minutos", width: "w-[46%]" },
  { key: "heart", label: "Corazón", hint: "De 30 min a 4 horas", width: "w-[72%]" },
  { key: "base", label: "Fondo", hint: "Lo que queda en la piel", width: "w-full" },
] as const;

/** Pirámide olfativa: tres niveles que entran de arriba abajo, del más ligero al más profundo. */
export function OlfactoryPyramid({ perfume }: { perfume: CatalogPerfume }) {
  const max = 12;
  return (
    <section
      aria-labelledby="piramide"
      className="tema-oscuro relative isolate overflow-hidden p-6 sm:p-10"
    >
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="font-etiqueta text-acento-texto">[ Pirámide olfativa ]</p>
          <h2 id="piramide" className="mt-3 font-titular text-titulo">
            {perfume.family}
          </h2>
          <dl className="mt-6 grid grid-cols-2 gap-4 font-etiqueta">
            <div>
              <dt className="text-texto-suave">Concentración</dt>
              <dd className="mt-1">{CONCENTRATION_LABELS[perfume.concentration]}</dd>
            </div>
            <div>
              <dt className="text-texto-suave">Contenido</dt>
              <dd className="mt-1">{perfume.ml} ml</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-texto-suave">Duración estimada</dt>
              <dd className="mt-2">
                <span className="block h-2 bg-blanco/15">
                  <span
                    className="block h-full bg-azul-cielo"
                    style={{ width: `${(perfume.longevityMaxH / max) * 100}%` }}
                  />
                </span>
                <span className="mt-1 block">
                  {perfume.longevityMinH}–{perfume.longevityMaxH} horas
                </span>
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-texto-suave">Ocasión</dt>
              <dd className="mt-2 flex flex-wrap gap-2">
                {perfume.occasions.map((o) => (
                  <span key={o} className="border border-blanco/30 px-2 py-1">
                    {o}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </div>
        <ol className="grid content-center justify-items-center gap-2 lg:col-span-8">
          {TIERS.map((tier, i) => (
            <Reveal
              as="li"
              key={tier.key}
              delay={i * 160}
              y={40}
              className={`${tier.width} min-w-0`}
            >
              <div
                className="relative px-6 py-5 text-center text-negro"
                style={{
                  background: ["#C2DCF2", "#7EC1E7", "#209DD7"][i],
                  clipPath: "polygon(6% 0, 94% 0, 100% 100%, 0 100%)",
                }}
              >
                <p className="font-etiqueta">
                  {tier.label} · <span className="opacity-70">{tier.hint}</span>
                </p>
                <p className="mt-1 font-titular text-sm sm:text-base">
                  {perfume[tier.key].join(" · ")}
                </p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
