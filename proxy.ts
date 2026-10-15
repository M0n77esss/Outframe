import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Renueva la sesión de Supabase Auth (cookies) antes de renderizar.
 * Solo trabaja si el navegador trae cookies de Supabase: los visitantes sin sesión no pagan nada.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  if (!url || !key || !hasSession) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  // Valida el token y, si venció, lo renueva (escribe las cookies nuevas en la respuesta).
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: [
    // Todo menos archivos estáticos, imágenes y metadatos.
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|brand/|productos/|fonts/|.*\.(?:png|jpg|jpeg|webp|avif|svg|woff2?)$).*)",
  ],
};
