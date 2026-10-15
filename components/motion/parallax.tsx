"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import { loadGsap } from "@/lib/motion/load-gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { onFirstScroll, whenNear } from "@/lib/motion/when-near";

type ParallaxProps<T extends ElementType> = {
  as?: T;
  children?: ReactNode;
  /**
   * Velocidad relativa. Positivo: la capa va más lenta que el scroll (se queda atrás, "lejos").
   * Negativo: va más rápida ("cerca"). Valores útiles entre -0.4 y 0.4.
   */
  speed?: number;
  className?: string;
};

/**
 * Capa que se desplaza a otra velocidad que el scroll (GSAP ScrollTrigger, solo transform).
 * GSAP se carga con el primer scroll y solo si la capa está cerca de la pantalla.
 */
export function Parallax<T extends ElementType = "div">({
  as,
  children,
  speed = 0.15,
  className,
}: ParallaxProps<T>) {
  const Tag: ElementType = as ?? "div";
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let revert: (() => void) | undefined;
    let cancelled = false;

    const start = () =>
      loadGsap().then(({ gsap }) => {
        if (cancelled) return;
        const ctx = gsap.context(() => {
          gsap.fromTo(
            el,
            { yPercent: -speed * 100 },
            {
              yPercent: speed * 100,
              ease: "none",
              scrollTrigger: {
                trigger: el.parentElement ?? el,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            },
          );
        }, el);
        revert = () => ctx.revert();
      });

    // Solo importa al desplazarse: espera al primer scroll y a que la capa esté cerca.
    let stopNear: (() => void) | undefined;
    const stopScroll = onFirstScroll(() => {
      stopNear = whenNear(el, start, "50% 0px");
    });

    return () => {
      cancelled = true;
      stopScroll();
      stopNear?.();
      revert?.();
    };
  }, [speed]);

  return (
    <Tag ref={ref} className={className} style={{ willChange: "transform" }}>
      {children}
    </Tag>
  );
}
