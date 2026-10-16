import { z } from "zod";

/**
 * Esquemas de los parámetros de URL de las rutas API. Todas las entradas pasan por Zod (Fase 8):
 * lo que no cuadra se responde con 400 sin tocar la base de datos.
 */
const ORDER_NUMBER = /^(OUT-\d{6}|PRUEBA-[0-9A-F]{6})$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** ?pedido=OUT-000123&t=<llave del invitado> */
export const orderLookupSchema = z.object({
  pedido: z.string().regex(ORDER_NUMBER),
  t: z
    .string()
    .regex(/^[A-Za-z0-9_-]{16,128}$/)
    .nullish(),
});

/** ?q=… del buscador. */
export const searchSchema = z.object({ q: z.string().max(80).default("") });

/** ?productos=<uuid>,<uuid> de las sugerencias del carrito. */
export const suggestionsSchema = z.object({
  productos: z
    .string()
    .max(40 * 40)
    .default("")
    .transform((s) => s.split(",").filter(Boolean))
    .pipe(z.array(z.uuid()).max(40)),
});

const validDate = z
  .string()
  .regex(DATE)
  .refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00-05:00`)), "Fecha inválida");

/** Filtros de la lista y del CSV de pedidos del admin. */
export const adminOrderFiltersSchema = z.object({
  estado: z
    .string()
    .regex(/^[a-z_]*$/)
    .max(20)
    .default(""),
  q: z.string().max(80).default(""),
  desde: z.union([validDate, z.literal("")]).default(""),
  hasta: z.union([validDate, z.literal("")]).default(""),
});

/** Convierte URLSearchParams en objeto (solo la primera aparición de cada clave). */
export function paramsOf(url: string | URL): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of new URL(url).searchParams) if (!(k in out)) out[k] = v;
  return out;
}
