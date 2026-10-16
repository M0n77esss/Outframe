"use client";

import { useEffect, useRef, useState } from "react";

const INTERACTIVE =
  "a, button, [role='button'], label, select, summary, input[type='radio'], input[type='checkbox']";

/**
 * Cursor de marca, sutil: un anillo azul que sigue al puntero con un leve retraso y crece sobre
 * lo que se puede pulsar. El cursor del sistema sigue visible (accesibilidad). Solo con ratón
 * (pointer: fine) y sin "reducir movimiento"; solo transform y opacity.
 */
export function CustomCursor() {
  const ring = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(fine.matches && !reduced.matches);
    const t = setTimeout(update, 0);
    fine.addEventListener("change", update);
    reduced.addEventListener("change", update);
    return () => {
      clearTimeout(t);
      fine.removeEventListener("change", update);
      reduced.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const el = ring.current;
    if (!enabled || !el) return;
    let x = -100;
    let y = -100;
    let cx = x;
    let cy = y;
    let scale = 1;
    let targetScale = 1;
    let visible = false;
    let frame = 0;

    const loop = () => {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      scale += (targetScale - scale) * 0.2;
      el.style.transform = `translate3d(${cx - 16}px, ${cy - 16}px, 0) scale(${scale})`;
      frame =
        Math.abs(x - cx) + Math.abs(y - cy) + Math.abs(targetScale - scale) > 0.1
          ? requestAnimationFrame(loop)
          : 0;
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      if (!visible) {
        visible = true;
        cx = x;
        cy = y;
        el.style.opacity = "1";
      }
      const over = (e.target as Element | null)?.closest?.(INTERACTIVE);
      targetScale = over ? 1.6 : 1;
      el.dataset.over = over ? "true" : "false";
      kick();
    };
    const onLeave = () => {
      visible = false;
      el.style.opacity = "0";
    };
    const onDown = () => {
      targetScale *= 0.8;
      kick();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div
      ref={ring}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[300] size-8 rounded-full border-2 border-azul-cielo opacity-0 transition-[opacity,background-color] duration-200 will-change-transform data-[over=true]:bg-azul-cielo/15"
    />
  );
}
