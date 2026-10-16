import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { supabaseAuthConfigured, supabaseServer } from "@/lib/supabase/server";

/**
 * Sesión del cliente.
 * - Real: Supabase Auth (correo con código o enlace mágico, y Google). Ver lib/supabase/server.ts.
 * - De PRUEBA: "cliente de prueba" para desarrollo y pruebas E2E, solo si DEMO_AUTH=true (nunca en
 *   producción). Cookie firmada con HMAC-SHA256 (SESSION_SECRET), así no se puede falsificar.
 */

export type SessionUser = { id: string; name: string; email: string; demo: boolean };

const COOKIE = "outspace_sesion";
/** Id fijo del cliente de prueba (formato uuid, como los de Supabase Auth). */
export const DEMO_USER = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Cliente de prueba",
  email: "cliente.prueba@outspace.test",
};

export function demoAuthEnabled(): boolean {
  // Nunca en producción, aunque alguien deje DEMO_AUTH=true (daría acceso de admin sin contraseña).
  return process.env.DEMO_AUTH === "true" && process.env.VERCEL_ENV !== "production";
}

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production" && process.env.VERCEL) {
    throw new Error("Falta SESSION_SECRET (mínimo 32 caracteres).");
  }
  return "solo-desarrollo-no-usar-en-produccion-outspace";
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

/** Quién es el cliente de esta petición (o null si es invitado). */
export async function getSessionUser(): Promise<SessionUser | null> {
  return (await getSupabaseUser()) ?? (await getDemoUser());
}

async function getSupabaseUser(): Promise<SessionUser | null> {
  if (!supabaseAuthConfigured()) return null;
  const jar = await cookies();
  if (!jar.getAll().some((c) => c.name.startsWith("sb-"))) return null;
  const supabase = await supabaseServer();
  // getClaims valida la firma del token (no confía ciegamente en la cookie).
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const meta = (claims.user_metadata ?? {}) as { full_name?: string; name?: string };
  const email = typeof claims.email === "string" ? claims.email : "";
  return {
    id: claims.sub,
    email,
    name: meta.full_name ?? meta.name ?? email.split("@")[0] ?? "Cliente",
    demo: false,
  };
}

/**
 * Clientes de prueba. Sin clave es el cliente de prueba de siempre; con clave (solo letras, números
 * y guiones) es otro cliente distinto, para que las pruebas E2E en paralelo no se pisen.
 */
function demoUser(key?: string): SessionUser {
  if (!key) return { ...DEMO_USER, demo: true };
  const h = createHash("sha1").update(`demo:${key}`).digest("hex");
  const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
  return { id, name: DEMO_USER.name, email: `prueba+${key}@outspace.test`, demo: true };
}

async function getDemoUser(): Promise<SessionUser | null> {
  if (!demoAuthEnabled()) return null;
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [key, signature] = raw.split(".");
  if (key === undefined || !signature) return null;
  const expected = Buffer.from(sign(key));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return demoUser(key === "base" ? undefined : key);
}

export async function startDemoSession(key?: string): Promise<SessionUser> {
  if (!demoAuthEnabled()) throw new Error("La sesión de prueba está desactivada.");
  const safeKey = key && /^[a-z0-9-]{1,80}$/i.test(key) ? key : "base";
  (await cookies()).set(COOKIE, `${safeKey}.${sign(safeKey)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !!process.env.VERCEL,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return demoUser(safeKey === "base" ? undefined : safeKey);
}

/** Cierra la sesión (real y de prueba). */
export async function endSession(): Promise<void> {
  if (supabaseAuthConfigured()) {
    const supabase = await supabaseServer();
    await supabase.auth.signOut();
  }
  (await cookies()).delete(COOKIE);
}
