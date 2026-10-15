import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { safeNextPath } from "@/lib/auth/next-path";
import { supabaseAuthConfigured, supabaseServer } from "@/lib/supabase/server";

/**
 * Vuelta del enlace mágico y de Google. Canjea el código por la sesión y sigue en /entrar/listo,
 * que fusiona el carrito y decide si falta terminar el registro.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNextPath(url.searchParams.get("siguiente"));
  const done = new URL(`/entrar/listo?siguiente=${encodeURIComponent(next)}`, url.origin);
  const fail = new URL(`/entrar?error=enlace&siguiente=${encodeURIComponent(next)}`, url.origin);
  if (!supabaseAuthConfigured()) return NextResponse.redirect(fail);

  const supabase = await supabaseServer();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("Falta el código") };

  return NextResponse.redirect(error ? fail : done);
}
