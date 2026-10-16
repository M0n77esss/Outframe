"use server";

import { headers } from "next/headers";
import { safeNextPath } from "@/lib/auth/next-path";
import { emailSchema, otpSchema } from "@/lib/account/schemas";
import { clientIp, hit, limitKey, LIMITS, tooManyMessage } from "@/lib/security/rate-limit";
import { SITE } from "@/lib/site";
import { supabaseAuthConfigured, supabaseServer } from "@/lib/supabase/server";

export type AuthResult = { ok: true; url?: string } | { ok: false; error: string };

async function origin(): Promise<string> {
  const h = await headers();
  return h.get("origin") ?? SITE.url;
}

function friendly(message: string): string {
  if (/rate limit|too many|security purposes/i.test(message)) {
    return "Pediste varios códigos seguidos. Espera un minuto y vuelve a intentarlo.";
  }
  if (/expired|invalid/i.test(message))
    return "El código no es válido o ya venció. Pide uno nuevo.";
  if (/signups not allowed/i.test(message)) return "Por ahora no estamos creando cuentas nuevas.";
  return "No pudimos completar el acceso. Intenta de nuevo.";
}

const notConfigured: AuthResult = {
  ok: false,
  error: "El acceso con correo aún no está configurado en este entorno.",
};

/** Envía un correo con código de 6 dígitos y enlace mágico. Si la cuenta no existe, la crea. */
export async function sendCode(email: string, next: string): Promise<AuthResult> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { ok: false, error: "Escribe un correo válido." };
  if (!supabaseAuthConfigured()) return notConfigured;
  // Límite por correo (no llenarle el buzón a nadie) y por IP (no usarnos para mandar spam).
  const byEmail = await hit(limitKey("acceso-correo", parsed.data), LIMITS.loginEmail);
  const byIp = await hit(limitKey("acceso-ip", clientIp(await headers())), LIMITS.loginIp);
  if (!byEmail.ok || !byIp.ok)
    return {
      ok: false,
      error: tooManyMessage(Math.max(byEmail.retryAfterSec, byIp.retryAfterSec)),
    };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${await origin()}/auth/callback?siguiente=${encodeURIComponent(safeNextPath(next))}`,
    },
  });
  return error ? { ok: false, error: friendly(error.message) } : { ok: true };
}

/** Valida el código que llegó al correo y deja la sesión iniciada (cookies). */
export async function verifyCode(email: string, token: string): Promise<AuthResult> {
  const e = emailSchema.safeParse(email);
  const t = otpSchema.safeParse(token);
  if (!e.success || !t.success) return { ok: false, error: "El código tiene 6 dígitos." };
  if (!supabaseAuthConfigured()) return notConfigured;
  // Un código de 6 dígitos se adivina a fuerza de intentos: máximo 10 cada 15 minutos por correo.
  const tries = await hit(limitKey("codigo-correo", e.data), LIMITS.verifyEmail);
  if (!tries.ok) return { ok: false, error: tooManyMessage(tries.retryAfterSec) };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.verifyOtp({ email: e.data, token: t.data, type: "email" });
  return error ? { ok: false, error: friendly(error.message) } : { ok: true };
}

/** Devuelve la URL de Google a la que hay que ir (el navegador redirige). */
export async function googleSignIn(next: string): Promise<AuthResult> {
  if (!supabaseAuthConfigured()) return notConfigured;
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await origin()}/auth/callback?siguiente=${encodeURIComponent(safeNextPath(next))}`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    return {
      ok: false,
      error: /provider is not enabled/i.test(error?.message ?? "")
        ? "El acceso con Google aún no está activado."
        : "No pudimos conectar con Google. Intenta de nuevo.",
    };
  }
  return { ok: true, url: data.url };
}
