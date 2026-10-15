"use client";

import { useEffect, useRef, useState } from "react";
import { formatCOP, formatNumber } from "@/lib/money";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { DURATION } from "@/lib/motion/tokens";
import { cn } from "@/lib/utils";

type CounterProps = {
  /** Valor final (entero). */
  value: number;
  /** Desde dónde cuenta. */
  from?: number;
  /** "cop" → $ 459.900 · "numero" → 12.480 */
  format?: "cop" | "numero";
  /** Duración en segundos. */
  duration?: number;
  /** Texto después del número (p. ej. " pts"). */
  suffix?: string;
  className?: string;
};

const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Número que cuenta hasta su valor al entrar en pantalla (puntos, precios, estadísticas).
 * El HTML del servidor ya trae el valor final (SEO, sin JS, movimiento reducido).
 * Los lectores de pantalla solo oyen el valor final, nunca los intermedios.
 */
export function Counter({
  value,
  from = 0,
  format = "numero",
  duration = DURATION.epica,
  suffix = "",
  className,
}: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);
  const fmt = (n: number) => (format === "cop" ? formatCOP(n) : formatNumber(n));

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / (duration * 1000));
          setDisplay(Math.round(from + (value - from) * easeOutExpo(t)));
          if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, from, duration]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      <span aria-hidden="true">
        {fmt(display)}
        {suffix}
      </span>
      <span className="sr-only">
        {fmt(value)}
        {suffix}
      </span>
    </span>
  );
}
