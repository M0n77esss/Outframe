import { z } from "zod";
import { addressSchema } from "@/lib/account/address-schema";
import { emailSchema, fullNameSchema, mobileSchema } from "@/lib/account/schemas";

/**
 * Lo que manda el formulario del checkout. NUNCA trae precios: el servidor vuelve a cotizar el
 * carrito, calcula el envío y el total. Se valida en el navegador (ayuda) y en el servidor (manda).
 */
export const TERMS_VERSION = "2026-10";

export const contactSchema = z.object({
  email: emailSchema,
  fullName: fullNameSchema,
  phone: mobileSchema,
  documentId: z
    .string()
    .trim()
    .transform((v) => v.replace(/[.\s]/g, "") || null)
    .pipe(
      z
        .string()
        .regex(/^\d{6,10}$/, "La cédula tiene de 6 a 10 dígitos, sin puntos.")
        .nullable(),
    )
    .nullable()
    .optional(),
});
export type ContactInput = z.input<typeof contactSchema>;

/** Dirección: una guardada en la cuenta (id) o una nueva con los mismos campos de la libreta. */
export const shippingSchema = z.union([
  z.object({ addressId: z.uuid() }),
  z.object({ address: addressSchema, saveToAccount: z.boolean().optional() }),
]);

export const checkoutSchema = z.object({
  contact: contactSchema,
  shipping: shippingSchema,
  provider: z.enum(["wompi", "mercadopago"]).optional(),
  /** Puntos Outspace que quiere usar (el servidor los valida y ajusta al máximo permitido). */
  pointsToUse: z.number().int().min(0).max(10_000_000).optional(),
  acceptTerms: z.literal(true, "Acepta los términos y condiciones para pagar."),
  cart: z.object({
    lines: z
      .array(
        z.object({
          variantId: z.uuid(),
          quantity: z.number().int().min(1).max(99),
          savedForLater: z.boolean().optional(),
          seenPriceCop: z.number().int().nonnegative().optional(),
        }),
      )
      .max(60),
    couponCode: z.string().max(40).nullish(),
    sampleVariantId: z.uuid().nullish(),
  }),
});
export type CheckoutInput = z.input<typeof checkoutSchema>;
