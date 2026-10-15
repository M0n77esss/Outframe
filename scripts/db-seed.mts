/**
 * Carga el catálogo de ejemplo en la base de datos de DATABASE_URL (Supabase).
 * Uso: npm run db:migrate && npm run db:seed
 * Es idempotente: si ya hay marcas cargadas, no hace nada.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type { Database } from "../db/index.ts";
import * as schema from "../db/schema.ts";
import { seed } from "../db/seed.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL (ver .env.example).");
  process.exit(1);
}

const client = postgres(url, { prepare: false, max: 1 });
await seed(drizzle(client, { schema }) as unknown as Database, new Date());
await client.end();
console.log("Seed cargado.");
