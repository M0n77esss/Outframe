import { z } from "zod";

const publicEnv = z
  .object({
    NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
    NEXT_PUBLIC_WHATSAPP_NUMBER: z
      .string()
      .regex(/^\d{10,15}$/, "Formato internacional sin + ni espacios, p. ej. 573001234567")
      .optional(),
    NEXT_PUBLIC_INSTAGRAM_URL: z.url().optional(),
    NEXT_PUBLIC_TIKTOK_URL: z.url().optional(),
  })
  .parse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || undefined,
    NEXT_PUBLIC_INSTAGRAM_URL: process.env.NEXT_PUBLIC_INSTAGRAM_URL || undefined,
    NEXT_PUBLIC_TIKTOK_URL: process.env.NEXT_PUBLIC_TIKTOK_URL || undefined,
  });

function freeShippingFrom(): number {
  const n = Number(process.env.FREE_SHIPPING_FROM_COP);
  return Number.isSafeInteger(n) && n > 0 ? n : 250000;
}

export const SITE = {
  name: "OUTSPACE",
  url: publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, ""),
  slogan: "Sal de tu espacio.",
  description:
    "Ropa urbana, sneakers y perfumes 100 % originales. Nike, Jordan, perfumes árabes y de diseñador con envíos a toda Colombia.",
  locale: "es_CO",
  whatsapp: publicEnv.NEXT_PUBLIC_WHATSAPP_NUMBER,
  instagram: publicEnv.NEXT_PUBLIC_INSTAGRAM_URL ?? "https://www.instagram.com/",
  tiktok: publicEnv.NEXT_PUBLIC_TIKTOK_URL ?? "https://www.tiktok.com/",
  /** Umbral de envío gratis en COP (FREE_SHIPPING_FROM_COP; en la Fase 6 se edita desde el admin). */
  freeShippingFromCop: freeShippingFrom(),
} as const;

/** Enlace a WhatsApp con mensaje prellenado. Sin número configurado, lleva a /contacto. */
export function whatsappLink(message: string): string {
  if (!SITE.whatsapp) return "/contacto";
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
}

/** Marcas para la cinta (ejemplo; en la Fase 1 salen de la base de datos). */
export const BRANDS = [
  "Nike",
  "Jordan",
  "Adidas",
  "New Balance",
  "Lattafa",
  "Armaf",
  "Afnan",
  "Rasasi",
  "Dior",
  "Versace",
] as const;

export { NAV_HELP, NAV_PRIMARY } from "./nav";
