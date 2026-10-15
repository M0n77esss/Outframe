"use client";

import type { PointerEvent, ReactNode } from "react";
import { useMotionValue, useReducedMotion, useSpring } from "motion/react";
import * as m from "motion/react-m";
import { cn } from "@/lib/utils";

type MagneticButtonProps = {
  children: ReactNode;
  /** Cuánto sigue al cursor (0–1). 0,3 es sutil; más de 0,5 se siente "chicle". */
  strength?: number;
  className?: string;
};

/**
 * Envuelve un botón para que siga levemente al cursor (Motion, muelle físico).
 * Solo reacciona a ratón: en táctil y con movimiento reducido es un contenedor normal.
 */
export function MagneticButton({ children, strength = 0.3, className }: MagneticButtonProps) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const spring = { stiffness: 260, damping: 18, mass: 0.5 };
  const sx = useSpring(x, spring);
  const sy = useSpring(y, spring);

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (reduce || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((event.clientY - (rect.top + rect.height / 2)) * strength);
  }

  function reset() {
    x.set(0);
    y.set(0);
  }

  return (
    <m.div
      className={cn("inline-block", className)}
      style={{ x: sx, y: sy }}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      onBlur={reset}
    >
      {children}
    </m.div>
  );
}
