import { z } from "zod";

/**
 * Formulario de producto del admin. Lo usan el navegador (React) y el servidor (vuelve a validar).
 * Dinero SIEMPRE en COP enteros.
 */

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const cop = z
  .number({ error: "Escribe un valor en pesos." })
  .int("Sin centavos: pesos enteros.")
  .positive("Debe ser mayor que 0.");

const list = z
  .array(z.string().trim().min(1).max(40))
  .max(20)
  .transform((a) => [...new Set(a)]);

export const variantSchema = z.object({
  id: z.uuid().optional(),
  size: z.string().trim().min(1, "Talla").max(20),
  colorName: z.string().trim().min(1, "Color").max(30),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color en formato #RRGGBB"),
  sku: z
    .string()
    .trim()
    .min(3, "SKU")
    .max(40)
    .regex(/^[A-Z0-9-]+$/, "SKU: mayúsculas, números y guiones"),
  stock: z.number().int("Unidades enteras").min(0, "No puede ser negativo").max(100_000),
});

export const imageSchema = z.object({
  id: z.uuid().optional(),
  url: z.string().min(1).max(500),
  alt: z.string().trim().min(3, "Describe la foto (texto alternativo).").max(160),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export const perfumeSchema = z
  .object({
    concentration: z.enum(["edt", "edp", "extrait", "parfum"]),
    ml: z.number().int().min(1).max(1000),
    family: z.string().trim().min(2).max(40),
    top: list,
    heart: list,
    base: list,
    longevityMinH: z.number().int().min(1).max(48),
    longevityMaxH: z.number().int().min(1).max(48),
    occasions: list,
  })
  .refine((p) => p.longevityMaxH >= p.longevityMinH, {
    path: ["longevityMaxH"],
    message: "La duración máxima no puede ser menor que la mínima.",
  });

export const productSchema = z
  .object({
    name: z.string().trim().min(3, "Escribe el nombre.").max(120),
    slug: z
      .string()
      .trim()
      .min(3, "El enlace necesita al menos 3 letras.")
      .max(80)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Solo minúsculas, números y guiones."),
    brandId: z.uuid("Elige la marca."),
    categoryId: z.uuid("Elige la categoría."),
    gender: z.enum(["hombre", "mujer", "unisex"]),
    description: z.string().trim().min(20, "Escribe al menos 20 caracteres.").max(2000),
    priceCop: cop,
    compareAtCop: cop.nullable(),
    tags: list,
    status: z.enum(["borrador", "publicado"]),
    featured: z.boolean(),
    /** ISO con zona horaria, o null. */
    dropAt: z.iso.datetime({ offset: true, error: "Fecha inválida." }).nullable(),
    perfume: perfumeSchema.nullable(),
    variants: z.array(variantSchema).min(1, "Agrega al menos una talla/variante.").max(60),
    images: z.array(imageSchema).max(12, "Máximo 12 fotos."),
  })
  .refine((p) => p.compareAtCop === null || p.compareAtCop > p.priceCop, {
    path: ["compareAtCop"],
    message: "El precio anterior debe ser mayor que el actual.",
  })
  .refine((p) => p.status === "borrador" || p.images.length > 0, {
    path: ["images"],
    message: "Para publicar, sube al menos una foto.",
  })
  .refine((p) => new Set(p.variants.map((v) => v.sku)).size === p.variants.length, {
    path: ["variants"],
    message: "Hay SKU repetidos.",
  });

export type ProductInput = z.input<typeof productSchema>;
export type ProductData = z.output<typeof productSchema>;
