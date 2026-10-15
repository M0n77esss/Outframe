import { z } from "zod";

/**
 * Validaciones de la cuenta. Las usan el formulario (React Hook Form) y el servidor (acciones):
 * el servidor SIEMPRE vuelve a validar, el navegador solo ayuda a corregir antes de enviar.
 */

/** Versión vigente de los textos que acepta el cliente. Si cambia el texto, sube la versión. */
export const CONSENT_VERSIONS = { datos: "2026-10", publicidad: "2026-10" } as const;

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres.`)
    .transform((v) => v || null)
    .nullable()
    .optional();

export const fullNameSchema = z
  .string()
  .trim()
  .min(3, "Escribe tu nombre y apellido.")
  .max(80, "Máximo 80 caracteres.");

/** Celular colombiano: 10 dígitos empezando por 3 (se aceptan espacios y +57). */
export const mobileSchema = z
  .string()
  .transform((v) => v.replace(/[\s()-]/g, "").replace(/^\+?57(?=3\d{9}$)/, ""))
  .pipe(z.string().regex(/^3\d{9}$/, "Escribe un celular de 10 dígitos que empiece por 3."));

const optionalMobile = z
  .string()
  .trim()
  .transform((v) => v || null)
  .pipe(mobileSchema.nullable())
  .nullable()
  .optional();

/** Cumpleaños: fecha real, mayor de 14 años y menor de 100. */
export const birthdaySchema = z
  .string()
  .trim()
  .transform((v) => v || null)
  .pipe(
    z.iso
      .date("Elige una fecha válida.")
      .refine((v) => {
        const years = (Date.now() - new Date(`${v}T12:00:00-05:00`).getTime()) / 31_557_600_000;
        return years >= 14 && years <= 100;
      }, "Revisa la fecha de tu cumpleaños.")
      .nullable(),
  )
  .nullable()
  .optional();

export const CLOTHING_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export const SHOE_SIZES = [
  "35",
  "36",
  "37",
  "38",
  "39",
  "40",
  "41",
  "42",
  "43",
  "44",
  "45",
] as const;

export const profileSchema = z.object({
  fullName: fullNameSchema,
  phone: optionalMobile,
  /** Cédula: de 6 a 10 dígitos. */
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
  birthday: birthdaySchema,
  usualSizeClothing: z
    .enum(CLOTHING_SIZES)
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  usualSizeShoes: z
    .enum(SHOE_SIZES)
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
});
export type ProfileInput = z.input<typeof profileSchema>;
export type ProfileData = z.output<typeof profileSchema>;

/** Registro: nombre + aceptación OBLIGATORIA del tratamiento de datos + publicidad opcional. */
export const onboardingSchema = z.object({
  fullName: fullNameSchema,
  phone: optionalMobile,
  birthday: birthdaySchema,
  acceptData: z.literal(
    true,
    "Para crear tu cuenta necesitamos que aceptes el tratamiento de datos.",
  ),
  acceptMarketing: z.boolean(),
});
export type OnboardingInput = z.input<typeof onboardingSchema>;

export const emailSchema = z.email("Escribe un correo válido.").trim().toLowerCase();
export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "El código tiene 6 dígitos.");
