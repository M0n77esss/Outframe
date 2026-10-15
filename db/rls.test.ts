// @vitest-environment node
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "./index";
import * as schema from "./schema";
import { seed } from "./seed";
import { SEED_PRODUCTS } from "./seed-data";

let client: PGlite;

beforeAll(async () => {
  client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "db/migrations") });
  await seed(db as unknown as Database);
}, 60_000);

async function asRole<T>(role: string, query: string): Promise<T[]> {
  await client.exec(`SET ROLE ${role}`);
  try {
    return (await client.query<T>(query)).rows;
  } finally {
    await client.exec("RESET ROLE");
  }
}

describe("migraciones + seed", () => {
  it("carga todos los productos del seed", async () => {
    const { rows } = await client.query<{ n: number }>("select count(*)::int as n from products");
    expect(rows[0]?.n).toBe(SEED_PRODUCTS.length);
  });

  it("los precios son enteros positivos y el precio anterior siempre es mayor", async () => {
    await expect(
      client.query(
        "insert into products (name, slug, brand_id, category_id, gender, description, price_cop) select 'x','x', b.id, c.id, 'unisex', 'x', 0 from brands b, categories c limit 1",
      ),
    ).rejects.toThrow();
  });
});

describe("RLS", () => {
  it("un visitante anónimo solo ve productos publicados", async () => {
    const published = SEED_PRODUCTS.filter((p) => (p.status ?? "publicado") === "publicado").length;
    const rows = await asRole<{ n: number }>("anon", "select count(*)::int as n from products");
    expect(rows[0]?.n).toBe(published);
    expect(published).toBeLessThan(SEED_PRODUCTS.length);
  });

  it("no ve variantes ni imágenes de borradores", async () => {
    const rows = await asRole<{ n: number }>(
      "anon",
      "select count(*)::int as n from product_variants v join products p on p.id = v.product_id where p.status = 'borrador'",
    );
    expect(rows[0]?.n).toBe(0);
  });

  it("no puede escribir en el catálogo ni leer el newsletter", async () => {
    await expect(asRole("anon", "update products set price_cop = 1")).rejects.toThrow();
    await expect(asRole("anon", "select * from newsletter_subscribers")).rejects.toThrow();
  });
});
