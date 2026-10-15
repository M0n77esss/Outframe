"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** ¿El usuario pidió reducir el movimiento? En el servidor asume que sí (lo más seguro). */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => true,
  );
}

/** Lectura puntual, para código fuera de React. */
export function prefersReducedMotion() {
  return typeof window === "undefined" || window.matchMedia(QUERY).matches;
}
