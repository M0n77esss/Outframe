import "server-only";
import { getDb } from "@/db";
import { adminAudit } from "@/db/schema";

/** Deja constancia de un cambio hecho desde el admin (quién, qué, sobre qué y detalles). */
export async function audit(
  adminId: string,
  action: string,
  entity: string,
  entityId: string | null,
  detail?: Record<string, unknown>,
) {
  const db = await getDb();
  await db.insert(adminAudit).values({ adminId, action, entity, entityId, detail: detail ?? null });
}
