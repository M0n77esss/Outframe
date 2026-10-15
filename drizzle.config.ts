import { defineConfig } from "drizzle-kit";

/**
 * Migraciones versionadas en db/migrations. Para aplicarlas en Supabase:
 *   DATABASE_URL=... npm run db:migrate
 * (usa la conexión directa o el pooler en modo sesión para migrar, no el de transacción).
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./db/migrations",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
  strict: true,
  verbose: true,
});
