import { z } from "zod";
import { findDepartment, findMunicipality } from "@/lib/geo/colombia";
import { fullNameSchema, mobileSchema, optionalText } from "./schemas";

/** Dirección de envío (aparte de schemas.ts porque trae la lista DANE, ~27 kB). */
export const addressSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(2, "Ponle un nombre, p. ej. Casa.")
      .max(30, "Máximo 30 caracteres."),
    recipient: fullNameSchema,
    phone: mobileSchema,
    departmentCode: z.string().refine((c) => !!findDepartment(c), "Elige el departamento."),
    municipalityCode: z.string().min(1, "Elige el municipio."),
    neighborhood: z.string().trim().min(2, "Escribe el barrio.").max(60, "Máximo 60 caracteres."),
    addressLine: z
      .string()
      .trim()
      .min(5, "Escribe la dirección completa, p. ej. Calle 45 # 12-30 apto 501.")
      .max(120, "Máximo 120 caracteres."),
    notes: optionalText(200),
    isDefault: z.boolean().optional(),
  })
  .refine((a) => findMunicipality(a.departmentCode, a.municipalityCode), {
    path: ["municipalityCode"],
    message: "Ese municipio no pertenece al departamento elegido.",
  });
export type AddressInput = z.input<typeof addressSchema>;
export type AddressData = z.output<typeof addressSchema>;
