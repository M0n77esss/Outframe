"use client";

import { useEffect, useState, type ComponentType } from "react";
import { LogoTexture } from "@/components/brand/logo";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { onFirstScroll } from "@/lib/motion/when-near";
import { cn } from "@/lib/utils";

type NavigatorExtras = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

/** ¿Vale la pena el 3D? No en móviles modestos, datos ahorrados, red lenta ni movimiento reducido. */
function canRender3D(): boolean {
  if (prefersReducedMotion()) return false;
  const nav = navigator as NavigatorExtras;
  if (nav.connection?.saveData) return false;
  if (nav.connection?.effectiveType && /(^|-)2g|3g/.test(nav.connection.effectiveType))
    return false;
  const desktop = window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;
  const strongPhone = (nav.deviceMemory ?? 0) >= 6 && (nav.hardwareConcurrency ?? 0) >= 6;
  if (!desktop && !strongPhone) return false;
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Globo del hero: siempre pinta la versión estática (textura del logo); en dispositivos capaces
 * carga el globo 3D (React Three Fiber) cuando el navegador está libre y lo funde encima.
 */
export function HeroGlobe({ className }: { className?: string }) {
  const [Globe, setGlobe] = useState<ComponentType<{ onReady?: () => void }> | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!canRender3D()) return;
    let cancelled = false;
    const load = () =>
      import("./globe-3d").then((m) => {
        if (!cancelled) setGlobe(() => m.default);
      });
    // Escritorio: cuando el navegador está libre. Teléfonos potentes: solo tras la primera
    // interacción, para no competir con la carga inicial en móvil.
    if (window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches) {
      const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
      const handle = idle(load, { timeout: 3000 } as IdleRequestOptions);
      return () => {
        cancelled = true;
        window.cancelIdleCallback?.(handle as number);
      };
    }
    const stop = onFirstScroll(load, ["pointerdown", "touchstart", "scroll", "keydown"]);
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  return (
    <div className={cn("relative aspect-square", className)} aria-hidden="true">
      <LogoTexture
        name="globo-linea-blanco"
        alt=""
        preload
        sizes="(min-width: 1024px) 45vw, 60vw"
        className={cn(
          "absolute inset-0 w-full opacity-60 transition-opacity duration-1000",
          ready && "opacity-0",
        )}
      />
      {Globe && (
        <div
          className={cn(
            "absolute inset-[-6%] opacity-0 transition-opacity duration-1000",
            ready && "opacity-100",
          )}
        >
          <Globe onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}
