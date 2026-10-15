import "server-only";
import path from "node:path";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

/**
 * Conexión a la base de datos.
 * - Con DATABASE_URL: Supabase (Postgres) vía postgres-js. Usa el pooler en modo transacción
 *   (puerto 6543), por eso `prepare: false`.
 * - Sin DATABASE_URL (desarrollo, pruebas, build local): Postgres embebido (PGlite) en memoria.
 *   Aplica las MISMAS migraciones (incluida RLS) y carga el seed al arrancar.
 */
// En globalThis: Next empaqueta este módulo por separado en cada ruta, y así todas comparten una
// sola conexión (y un solo Postgres embebido) por proceso.
const globalDb = globalThis as typeof globalThis & { __outspaceDb?: Promise<Database> };

export function getDb(): Promise<Database> {
  globalDb.__outspaceDb ??= process.env.DATABASE_URL
    ? connectPostgres(process.env.DATABASE_URL)
    : connectPglite();
  return globalDb.__outspaceDb;
}

async function connectPostgres(url: string): Promise<Database> {
  const [{ drizzle }, { default: postgres }] = await Promise.all([
    import("drizzle-orm/postgres-js"),
    import("postgres"),
  ]);
  const client = postgres(url, { prepare: false, max: 5 });
  return drizzle(client, { schema });
}

async function connectPglite(): Promise<Database> {
  const [{ PGlite }, { drizzle }, { migrate }, { seed }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("drizzle-orm/pglite"),
    import("drizzle-orm/pglite/migrator"),
    import("./seed"),
  ]);
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "db/migrations") });
  // Misma API de consultas que postgres-js; el tipo común simplifica el resto del código.
  const typed = db as unknown as Database;
  await seed(typed);
  return typed;
}
