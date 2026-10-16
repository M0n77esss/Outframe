"use client";

import { useEffect, useRef } from "react";
import { LogoTexture } from "@/components/brand/logo";
import { loadGsap } from "@/lib/motion/load-gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { whenNear } from "@/lib/motion/when-near";
import { cn } from "@/lib/utils";

export type TierPanel = {
  key: string;
  index: string;
  name: string;
  from: string;
  multiplier: string;
  perks: string[];
};

/** Fondos sólidos con contraste AA: negro, azul cielo (texto negro) y azul profundo (texto blanco). */
const THEMES = [
  "bg-negro text-blanco",
  "grano bg-azul-cielo text-negro",
  "grano bg-azul-profundo text-blanco",
] as const;

/**
 * Los tres niveles del club, apilados: al hacer scroll cada nivel sube y tapa al anterior, que se
 * aleja (GSAP ScrollTrigger con scrub, solo transform/opacity). Sin JS o con movimiento reducido
 * se ven uno debajo del otro.
 */
export function TierScroller({ tiers }: { tiers: TierPanel[] }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    let revert: (() => void) | undefined;
    let cancelled = false;
    const stop = whenNear(el, () =>
      loadGsap().then(({ gsap }) => {
        if (cancelled) return;
        const ctx = gsap.context(() => {
          const panels = gsap.utils.toArray<HTMLElement>("[data-nivel]");
          const tl = gsap.timeline({
            scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.6 },
          });
          panels.forEach((panel, i) => {
            if (i === 0) return;
            tl.fromTo(panel, { yPercent: 110 }, { yPercent: 0, ease: "none" }, i - 1).to(
              panels[i - 1]!,
              { scale: 0.92, yPercent: -6, ease: "none" },
              i - 1,
            );
          });
          gsap.to("[data-globo-club]", {
            rotate: 120,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: true },
          });
        }, el);
        revert = () => ctx.revert();
      }),
    );
    return () => {
      cancelled = true;
      stop?.();
      revert?.();
    };
  }, []);

  return (
    <section
      ref={root}
      aria-labelledby="niveles"
      className="relative motion-ok:h-[320vh]"
      data-testid="niveles-club"
    >
      <div className="motion-ok:sticky motion-ok:top-0 motion-ok:flex motion-ok:h-svh motion-ok:items-center motion-ok:overflow-hidden">
        <div className="relative pagina w-full py-10">
          <h2
            id="niveles"
            className="mb-6 font-titular text-[clamp(1.8rem,6vw,3.5rem)] leading-none"
          >
            Tres niveles. <span className="text-acento-texto">Un solo despegue.</span>
          </h2>
          <div
            data-globo-club
            aria-hidden="true"
            className="pointer-events-none absolute top-[10%] -right-[20%] -z-10 w-[70%] opacity-15 md:w-[42%]"
          >
            <LogoTexture name="globo-negro" alt="" sizes="40vw" />
          </div>
          <ol className="grid gap-5 motion-ok:relative motion-ok:block motion-ok:h-[min(62svh,30rem)]">
            {tiers.map((t, i) => (
              <li
                key={t.key}
                data-nivel
                className={cn(
                  "grid content-between gap-6 overflow-hidden p-6 esquina-cortada sm:p-10",
                  "motion-ok:absolute motion-ok:inset-0 motion-ok:origin-top motion-ok:will-change-transform",
                  i > 0 && "motion-ok:translate-y-[110%]",
                  THEMES[i % THEMES.length],
                )}
                style={{ zIndex: i + 1 }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-etiqueta opacity-80">
                      [ Nivel {t.index} · desde {t.from} ]
                    </p>
                    <p className="mt-2 font-titular text-[clamp(2.6rem,11vw,6.5rem)] leading-[0.85]">
                      {t.name}
                    </p>
                  </div>
                  <p className="font-titular text-[clamp(1.6rem,6vw,3.2rem)] leading-none">
                    {t.multiplier}
                  </p>
                </div>
                <ul className="grid gap-2 text-sm sm:grid-cols-2 sm:text-base">
                  {t.perks.map((p) => (
                    <li key={p} className="flex gap-2">
                      <span aria-hidden="true">✦</span>
                      {p}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
