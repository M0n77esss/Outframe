import { Archivo, Montserrat, Space_Mono } from "next/font/google";

/** Titulares: grotesca pesada y ancha. Variable con eje de anchura (wdth 62–125). */
export const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

/** Texto corrido. */
export const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
  // Sin precarga: no compite con el LCP. El fallback ajustado evita saltos (CLS).
  preload: false,
});

/** Microetiquetas, precios y datos técnicos. */
export const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
  display: "swap",
  preload: false,
});

export const fontVariables = `${archivo.variable} ${montserrat.variable} ${spaceMono.variable}`;
