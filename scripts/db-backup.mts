/**
 * Copia de seguridad lógica de DATABASE_URL → backups/outspace-AAAA-MM-DD-HHmm.json.gz
 * Uso: npm run db:backup   (o BACKUP_DIR=otra/carpeta npm run db:backup)
 * Guárdala FUERA del computador también (Drive, OneDrive…): contiene datos personales de clientes.
 */
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { exportDatabase } from "../db/backup.ts";
import type { Database } from "../db/index.ts";
import * as schema from "../db/schema.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL (ver .env.example).");
  process.exit(1);
}
const client = postgres(url, { prepare: false, max: 1 });
const backup = await exportDatabase(drizzle(client, { schema }) as unknown as Database);
await client.end();

const dir = process.env.BACKUP_DIR ?? "backups";
fs.mkdirSync(dir, { recursive: true });
const stamp = new Date()
  .toLocaleString("sv-SE", { timeZone: "America/Bogota" })
  .replace(/[: ]/g, "-")
  .slice(0, 16);
const file = path.join(dir, `outspace-${stamp}.json.gz`);
fs.writeFileSync(file, gzipSync(JSON.stringify(backup)));
const rows = backup.tables.reduce((n, t) => n + t.rows.length, 0);
console.log(
  `✓ ${file} · ${backup.tables.length} tablas · ${rows} filas · ${(fs.statSync(file).size / 1024).toFixed(0)} KB`,
);
