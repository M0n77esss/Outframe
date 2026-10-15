import { z } from "zod";

const publicEnv = z
  .object({
    NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
    NEXT_PUBLIC_WHATSAPP_NUMBER: z
      .string()
      .regex(/^\d{10,15}$/, "Formato internacional sin + ni espacios, p. ej. 573001234567")
      .optional(),
  })
  .parse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || undefined,
  });

export const SITE = {
  name: "OUTSPACE",
  url: publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, ""),
  slogan: "Sal de tu espacio.",
  description:
    "Ropa urbana, sneakers y perfumes 100 % originales. Nike, Jordan, perfumes árabes y de diseñador con envíos a toda Colombia.",
  locale: "es_CO",
  whatsapp: publicEnv.NEXT_PUBLIC_WHATSAPP_NUMBER,
} as const;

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
