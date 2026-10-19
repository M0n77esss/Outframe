// Archivo generado por scripts/brand/build-logos.mjs. No lo edites a mano.

/** Formas vectoriales en public/brand/{forma}-{negro|blanco|azul|degradado}.svg (medidas en pt). */
export const LOGO_SHAPES = {
  "logo-completo": { label: "Logo completo: figura, nombre y globo", width: 185.8, height: 251.32 },
  "figura-globo": { label: "Figura saltando sobre el globo", width: 185.8, height: 252.76 },
  "figura-nombre": { label: "Figura con el nombre OUTSPACE", width: 174.28, height: 99.88 },
  "figura": { label: "Figura saltando", width: 115.72, height: 69.64 },
  "globo": { label: "Globo terráqueo con retícula", width: 185.8, height: 186.52 },
} as const;

export type LogoShape = keyof typeof LOGO_SHAPES;

/** Versiones con la textura original (grano, difuminado) en public/brand/textura/{nombre}.webp (px). */
export const LOGO_TEXTURES = {
  "completo-negro": { width: 770, height: 1043 },
  "figura-globo-negro": { width: 770, height: 1046 },
  "globo-negro": { width: 770, height: 773 },
  "figura-globo-blanco": { width: 770, height: 1049 },
  "globo-linea-blanco": { width: 770, height: 773 },
  "completo-blanco": { width: 770, height: 1043 },
  "figura-nombre-negro": { width: 722, height: 412 },
  "figura-blanco-azul": { width: 478, height: 286 },
  "figura-blanco-gris": { width: 478, height: 286 },
  "figura-azul": { width: 478, height: 286 },
  "figura-gris": { width: 478, height: 286 },
  "figura-blanco": { width: 478, height: 286 },
  "spray-azul": { width: 448, height: 286 },
  "spray-gris": { width: 448, height: 286 },
} as const;

export type LogoTexture = keyof typeof LOGO_TEXTURES;
