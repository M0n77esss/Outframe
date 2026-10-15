import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * SESIÓN DE PRUEBA (Fase 2). El inicio de sesión real con Supabase Auth llega en la Fase 3;
 * hasta entonces existe un "cliente de prueba" para probar el carrito de usuarios con sesión.
 *
 * - Solo funciona si DEMO_AUTH=true (nunca lo actives en producción).
 * - La cookie va firmada con HMAC-SHA256 (SESSION_SECRET), así no se puede falsificar otro usuario.
 * - En la Fase 3, getSessionUser() pasará a leer la sesión de Supabase Auth; el resto del carrito
 *   (tablas, fusión, API) no cambia.
 */

export type SessionUser = { id: string; name: string; demo: boolean };

const COOKIE = "outspace_sesion";
/** Id fijo del cliente de prueba (formato uuid, como los de Supabase Auth). */
export const DEMO_USER = { id: "00000000-0000-4000-8000-000000000001", name: "Cliente de prueba" };

export function demoAuthEnabled(): boolean {
  return process.env.DEMO_AUTH === "true";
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

export async function getSessionUser(): Promise<SessionUser | null> {
  if (!demoAuthEnabled()) return null;
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, signature] = raw.split(".");
  if (!id || !signature) return null;
  const expected = Buffer.from(sign(id));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return id === DEMO_USER.id ? { ...DEMO_USER, demo: true } : null;
}

export async function startDemoSession(): Promise<SessionUser> {
  if (!demoAuthEnabled()) throw new Error("La sesión de prueba está desactivada.");
  (await cookies()).set(COOKIE, `${DEMO_USER.id}.${sign(DEMO_USER.id)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !!process.env.VERCEL,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return { ...DEMO_USER, demo: true };
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
