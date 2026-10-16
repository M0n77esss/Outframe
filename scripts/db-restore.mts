/**
 * Restaura una copia en una base NUEVA (con las migraciones ya aplicadas).
 * Uso: DATABASE_URL=<base nueva> npm run db:migrate
 *      DATABASE_URL=<base nueva> npm run db:restore -- backups/outspace-....json.gz
 * Se niega a escribir en una base que ya tenga pedidos o productos (no mezcla dos tiendas).
 */
import fs from "node:fs";
import { gunzipSync } from "node:zlib";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { importDatabase, type Backup } from "../db/backup.ts";
import type { Database } from "../db/index.ts";
import * as schema from "../db/schema.ts";

const [file] = process.argv.slice(2);
const url = process.env.DATABASE_URL;
if (!file || !url) {
  console.error("Uso: DATABASE_URL=... npm run db:restore -- <archivo.json.gz>");
  process.exit(1);
}
const raw = fs.readFileSync(file);
const backup = JSON.parse(
  (file.endsWith(".gz") ? gunzipSync(raw) : raw).toString("utf8"),
) as Backup;
console.log(`Copia del ${backup.createdAt} · destino ${new URL(url).host}`);
const client = postgres(url, { prepare: false, max: 1 });
try {
  const res = await importDatabase(drizzle(client, { schema }) as unknown as Database, backup);
  console.log(`✓ Restauradas ${res.tables} tablas · ${res.rows} filas.`);
} finally {
  await client.end();
}
