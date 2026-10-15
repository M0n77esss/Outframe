/**
 * Tokens de movimiento para JS (GSAP / Motion). Espejo de las variables CSS de app/globals.css.
 * Regla: entradas con out-expo, transiciones con in-out-quart. Entradas entre 0,4 y 0,8 s.
 */
export const DURATION = {
  rapida: 0.16,
  base: 0.4,
  lenta: 0.8,
  epica: 1.2,
} as const;

/** Curvas en formato GSAP. */
export const EASE = {
  entrada: "expo.out",
  transicion: "quart.inOut",
  salto: "back.out(1.7)",
} as const;

/** Mismas curvas como cubic-bezier, para Motion. */
export const BEZIER = {
  entrada: [0.16, 1, 0.3, 1],
  transicion: [0.76, 0, 0.24, 1],
  salto: [0.34, 1.56, 0.64, 1],
} as const;

/** Escalonado entre elementos (letras, líneas, tarjetas). */
export const STAGGER = {
  letras: 0.025,
  lineas: 0.08,
  tarjetas: 0.06,
} as const;
