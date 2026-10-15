import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import type { ActionResult } from "@/app/(tienda)/cuenta/actions";

/** Pinta en el formulario los errores que devolvió el servidor (por campo y general). */
export function applyServerErrors<T extends FieldValues>(
  form: UseFormReturn<T, unknown, unknown>,
  res: Extract<ActionResult, { ok: false }>,
) {
  let focused = false;
  for (const [field, message] of Object.entries(res.fields ?? {})) {
    form.setError(field as Path<T>, { message }, { shouldFocus: !focused });
    focused = true;
  }
  if (res.error && !res.fields) form.setError("root", { message: res.error });
}
