import "server-only";
import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getDb } from "@/db";
import { staff } from "@/db/schema";
import { demoAuthEnabled, getSessionUser, type SessionUser } from "@/lib/auth/session";

/**
 * Acceso al panel /admin: solo el equipo (tabla staff, rol admin). Se comprueba SIEMPRE en el
 * servidor; RLS (es_admin()) es la segunda barrera.
 * - Primer admin: los correos de ADMIN_EMAILS (separados por coma) entran al equipo al entrar.
 * - Pruebas (DEMO_AUTH=true): los clientes de prueba con clave "admin…" son admins.
 */
export async function isAdmin(user: SessionUser | null): Promise<boolean> {
  if (!user) return false;
  const db = await getDb();
  const [row] = await db.select({ role: staff.role }).from(staff).where(eq(staff.userId, user.id));
  if (row?.role === "admin") return true;
  const bootstrap = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const demoAdmin = demoAuthEnabled() && user.demo && user.email.startsWith("prueba+admin");
  if ((user.email && bootstrap.includes(user.email.toLowerCase()) && !user.demo) || demoAdmin) {
    await db.insert(staff).values({ userId: user.id, email: user.email }).onConflictDoNothing();
    return true;
  }
  return false;
}

/** Páginas del admin: sin sesión → entrar; con sesión pero sin rol → 404 (no revela que existe). */
export async function requireAdmin(path = "/admin"): Promise<SessionUser> {
  await connection();
  const user = await getSessionUser();
  if (!user) redirect(`/entrar?siguiente=${encodeURIComponent(path)}`);
  if (!(await isAdmin(user))) notFound();
  return user;
}

/** Acciones y rutas del admin: lanza error si no es admin. */
export async function assertAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || !(await isAdmin(user))) throw new AdminAccessError();
  return user;
}

export class AdminAccessError extends Error {
  constructor() {
    super("No tienes acceso al panel.");
  }
}
