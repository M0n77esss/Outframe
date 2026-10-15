/** Solo rutas internas ("/cuenta"), nunca "//otro-sitio" ni URLs absolutas (evita redirecciones abiertas). */
export function safeNextPath(value: string | null | undefined, fallback = "/cuenta"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\"))
    return fallback;
  return value;
}
