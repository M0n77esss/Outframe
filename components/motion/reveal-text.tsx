"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import { loadGsap } from "@/lib/motion/load-gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { DURATION, EASE, STAGGER } from "@/lib/motion/tokens";
import { whenNear } from "@/lib/motion/when-near";

type RevealTextProps<T extends ElementType> = {
  as?: T;
  children: ReactNode;
  /** Unidad que entra: líneas (por defecto), palabras o letras. */
  by?: "lines" | "words" | "chars";
  /** "scroll": al entrar en pantalla. "load": en cuanto carga. */
  trigger?: "scroll" | "load";
  /** Retraso en ms. */
  delay?: number;
  className?: string;
  id?: string;
};

/**
 * Titulares que suben desde una máscara, por líneas, palabras o letras (GSAP SplitText).
 * - GSAP se carga e inicializa solo cuando el texto se acerca a la pantalla.
 * - SplitText re-divide al cambiar el ancho o cargar las fuentes (autoSplit).
 * - Accesibilidad: el texto real va en una copia solo para lectores de pantalla y la versión
 *   dividida es aria-hidden (así no hace falta aria-label, que no se permite en <p>).
 * - Con movimiento reducido el texto se muestra tal cual.
 * Para el titular del primer pantallazo usa <StackedHeadline> (CSS puro, no retrasa el LCP).
 */
export function RevealText<T extends ElementType = "h2">({
  as,
  children,
  by = "lines",
  trigger = "scroll",
  delay = 0,
  className,
  id,
}: RevealTextProps<T>) {
  const Tag: ElementType = as ?? "h2";
  const ref = useRef<HTMLElement>(null);
  const splitRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const target = splitRef.current;
    if (!el || !target) return;
    if (prefersReducedMotion()) {
      el.dataset.split = "true";
      return;
    }

    let revert: (() => void) | undefined;
    let cancelled = false;

    const start = () =>
      loadGsap().then(({ gsap, SplitText }) => {
        if (cancelled) return;
        const ctx = gsap.context(() => {
          SplitText.create(target, {
            // Con letras también se dividen palabras, para que una palabra nunca se parta en dos líneas.
            type: by === "lines" ? "lines" : by === "words" ? "lines,words" : "lines,words,chars",
            mask: "lines",
            linesClass: "rt-linea",
            aria: "none",
            autoSplit: true,
            onSplit(self) {
              el.dataset.split = "true";
              const targets =
                by === "chars" ? self.chars : by === "words" ? self.words : self.lines;
              return gsap.from(targets, {
                yPercent: 115,
                duration: by === "chars" ? DURATION.lenta : DURATION.epica * 0.75,
                ease: EASE.entrada,
                stagger: by === "chars" ? STAGGER.letras : STAGGER.lineas,
                delay: delay / 1000,
                scrollTrigger:
                  trigger === "scroll" ? { trigger: el, start: "top 88%", once: true } : undefined,
              });
            },
          });
        }, el);
        revert = () => ctx.revert();
      });

    const stopWatching = trigger === "load" ? (start(), undefined) : whenNear(el, start);

    return () => {
      cancelled = true;
      stopWatching?.();
      revert?.();
    };
  }, [by, trigger, delay]);

  return (
    <Tag ref={ref} id={id} data-reveal-text="" className={className}>
      <span className="sr-only">{children}</span>
      <span ref={splitRef} aria-hidden="true" className="block">
        {children}
      </span>
    </Tag>
  );
}
