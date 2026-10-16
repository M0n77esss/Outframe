import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";

/**
 * Comprobación de salud para monitoreo y despliegues: responde 200 si la base de datos contesta.
 * No dice nada de la configuración (ni nombres de variables ni errores internos).
 */
export async function GET() {
  await connection();
  const started = Date.now();
  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
    return Response.json(
      {
        ok: true,
        service: "outspace-web",
        db: "ok",
        ms: Date.now() - started,
        env: process.env.VERCEL_ENV ?? "local",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("[health]", e);
    return Response.json(
      { ok: false, service: "outspace-web", db: "error" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
