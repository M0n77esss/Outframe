// @vitest-environment node
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { describe, expect, it } from "vitest";
import { exportDatabase, importDatabase, tablesInOrder } from "./backup";
import type { Database } from "./index";
import * as schema from "./schema";
import { seed } from "./seed";

async function fresh(): Promise<Database> {
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "db/migrations") });
  return db as unknown as Database;
}

const count = async (db: Database, t: string) => {
  const r = (await db.execute(sql.raw(`select count(*)::int as n from "${t}"`))) as unknown as {
    rows: { n: number }[];
  };
  return r.rows[0]!.n;
};

describe("copia de seguridad", () => {
  it("las tablas salen en orden de dependencias", async () => {
    const db = await fresh();
    const order = await tablesInOrder(db);
    expect(order.indexOf("brands")).toBeLessThan(order.indexOf("products"));
    expect(order.indexOf("products")).toBeLessThan(order.indexOf("product_variants"));
    expect(order.indexOf("orders")).toBeLessThan(order.indexOf("order_items"));
    expect(order).not.toContain("rate_limits");
  }, 60_000);

  it("copiar y restaurar deja los mismos datos y la misma numeración de pedidos", async () => {
    const origin = await fresh();
    await seed(origin);
    await origin.execute(sql`select nextval('order_number_seq'), nextval('order_number_seq')`);
    const backup = JSON.parse(JSON.stringify(await exportDatabase(origin))) as Awaited<
      ReturnType<typeof exportDatabase>
    >;

    const target = await fresh();
    const res = await importDatabase(target, backup);
    expect(res.rows).toBeGreaterThan(50);
    for (const t of [
      "brands",
      "products",
      "product_variants",
      "product_images",
      "coupons",
      "shipping_rates",
      "store_settings",
    ]) {
      expect(await count(target, t), t).toBe(await count(origin, t));
    }
    const next = (await target.execute(
      sql`select nextval('order_number_seq') as n`,
    )) as unknown as { rows: { n: number }[] };
    expect(Number(next.rows[0]!.n)).toBe(
      Number(backup.sequences.find((s) => s.name === "order_number_seq")!.value) + 1,
    );

    // Restaurar encima de datos existentes no se permite (evita mezclar dos tiendas).
    await expect(importDatabase(target, backup)).rejects.toThrow(/no está vacía/);
  }, 120_000);
});
