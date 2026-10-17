import "server-only";
import path from "node:path";
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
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
//
// OJO con "use cache": una función cacheada no puede esperar una promesa creada fuera de ella
// (Next la corta: "awaiting a promise created outside it"). Por eso getDb es async (cada llamada
// devuelve SU promesa) y lo compartido es la conexión ya lista, no una promesa pendiente.
const globalDb = globalThis as typeof globalThis & {
  __outspaceDb?: Database;
  __outspaceDbPending?: Promise<Database>;
};

export async function getDb(): Promise<Database> {
  if (globalDb.__outspaceDb) return globalDb.__outspaceDb;
  const url = process.env.DATABASE_URL;
  if (url) {
    // postgres-js conecta de forma perezosa: crear el cliente es síncrono.
    globalDb.__outspaceDb = drizzlePostgres(postgres(url, { prepare: false, max: 5 }), { schema });
    return globalDb.__outspaceDb;
  }
  // Postgres embebido: instrumentation.ts lo deja listo al arrancar, antes de la primera petición.
  globalDb.__outspaceDbPending ??= connectPglite().then((db) => (globalDb.__outspaceDb = db));
  return await globalDb.__outspaceDbPending;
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
