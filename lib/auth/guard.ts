import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getProfile, needsOnboarding, type Profile } from "@/lib/account/server";
import { getSessionUser, type SessionUser } from "./session";

/**
 * Páginas de la cuenta: exige sesión (si no, a /entrar y de vuelta aquí) y registro completo
 * (si no aceptó el tratamiento de datos, a /cuenta/bienvenida).
 */
export async function requireAccount(
  path: string,
): Promise<{ user: SessionUser; profile: Profile }> {
  // Datos privados: siempre al momento de la petición (nunca en la precarga ni en caché).
  await connection();
  const user = await getSessionUser();
  if (!user) redirect(`/entrar?siguiente=${encodeURIComponent(path)}`);
  const profile = await getProfile(user.id);
  if (!profile || (await needsOnboarding(user.id))) {
    redirect(`/cuenta/bienvenida?siguiente=${encodeURIComponent(path)}`);
  }
  return { user: { ...user, name: profile.fullName }, profile };
}

/** Para acciones de servidor: sesión obligatoria, sin redirecciones. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new Error("Tu sesión terminó. Vuelve a entrar.");
  return user;
}
