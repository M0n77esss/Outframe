"use server";

import { requireUser } from "@/lib/auth/guard";
import { demoAuthEnabled } from "@/lib/auth/session";
import { adjustPoints, markTierSeen, simulateRetractoEnd } from "@/lib/loyalty/server";

/** El socio ya vio la animación de su nivel. */
export async function markTierSeenAction(): Promise<void> {
  const user = await requireUser();
  await markTierSeen(user.id);
}

/**
 * SOLO PRUEBAS (DEMO_AUTH=true): simula que pasaron los 5 días hábiles del retracto desde la
 * última entrega, para ver los puntos pendientes pasar a disponibles.
 */
export async function simulateRetractoAction(): Promise<{
  ok: boolean;
  released?: number;
  error?: string;
}> {
  if (!demoAuthEnabled())
    return { ok: false, error: "Las herramientas de prueba están desactivadas." };
  const user = await requireUser();
  const result = await simulateRetractoEnd(user.id);
  return { ok: true, released: result.released };
}

/** SOLO PRUEBAS: suma 10.000 puntos como ajuste registrado (motivo y autor), para probar el canje. */
export async function addTestPointsAction(): Promise<{ ok: boolean; error?: string }> {
  if (!demoAuthEnabled())
    return { ok: false, error: "Las herramientas de prueba están desactivadas." };
  const user = await requireUser();
  await adjustPoints(user.id, 10_000, "Puntos de prueba (herramienta de desarrollo)", user.id);
  return { ok: true };
}
