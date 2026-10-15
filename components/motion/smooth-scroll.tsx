"use client";

import { useEffect } from "react";
import { loadGsap } from "@/lib/motion/load-gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { onFirstScroll } from "@/lib/motion/when-near";

/**
 * Scroll suave con Lenis, sincronizado con GSAP ScrollTrigger. Va una sola vez en el layout raíz.
 * - Marca <html> con .motion-ready al hidratar (desactiva el "mostrar sin JS" de seguridad).
 * - Lenis y GSAP se cargan con la primera rueda del ratón: no compiten con la carga inicial.
 * - En táctil no hace nada (el scroll nativo del móvil ya es bueno) y con movimiento reducido tampoco.
 */
export function SmoothScroll() {
  useEffect(() => {
    document.documentElement.classList.add("motion-ready");
    if (prefersReducedMotion() || !window.matchMedia("(pointer: fine)").matches) return;

    let destroy: (() => void) | undefined;
    let cancelled = false;

    const stop = onFirstScroll(() => {
      Promise.all([import("lenis"), loadGsap()]).then(
        ([{ default: Lenis }, { gsap, ScrollTrigger }]) => {
          if (cancelled) return;
          const lenis = new Lenis({ lerp: 0.12, anchors: true });
          lenis.on("scroll", ScrollTrigger.update);
          const tick = (time: number) => lenis.raf(time * 1000);
          gsap.ticker.add(tick);
          gsap.ticker.lagSmoothing(0);
          destroy = () => {
            gsap.ticker.remove(tick);
            lenis.destroy();
          };
        },
      );
    }, ["wheel"]);

    return () => {
      cancelled = true;
      stop();
      destroy?.();
    };
  }, []);

  return null;
}
