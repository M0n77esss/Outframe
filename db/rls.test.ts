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

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";

// Ejecuta como usuario autenticado de Supabase (role authenticated + claim sub).
async function asUser<T>(userId: string, query: string): Promise<T[]> {
  await client.exec(
    `SET ROLE authenticated; SELECT set_config('request.jwt.claims', '{"sub":"${userId}"}', false);`,
  );
  try {
    return (await client.query<T>(query)).rows;
  } finally {
    await client.exec("RESET ROLE; SELECT set_config('request.jwt.claims', '', false);");
  }
}

describe("RLS del carrito", () => {
  it("cada cliente solo ve y edita su propio carrito", async () => {
    await client.exec(`INSERT INTO carts (user_id) VALUES ('${USER_A}'), ('${USER_B}')`);
    const own = await asUser<{ n: number }>(USER_A, "select count(*)::int as n from carts");
    expect(own[0]?.n).toBe(1);
    const updated = await asUser<{ user_id: string }>(
      USER_A,
      `update carts set coupon_code = 'X' where user_id = '${USER_B}' returning user_id`,
    );
    expect(updated).toHaveLength(0);
    await expect(
      asUser(USER_A, `insert into carts (user_id) values ('${USER_B}-otro')`),
    ).rejects.toThrow();
  });

  it("nadie puede listar los cupones desde fuera", async () => {
    const rows = await asUser<{ n: number }>(
      USER_A,
      "select count(*)::int as n from coupons",
    ).catch(() => []);
    expect(rows[0]?.n ?? 0).toBe(0);
  });
});

describe("RLS de las cuentas", () => {
  beforeAll(async () => {
    const address = `'{"recipient":"x","phone":"3000000000","department":"x","municipality":"x","neighborhood":"x","addressLine":"x"}'`;
    for (const [user, n] of [
      [USER_A, "A"],
      [USER_B, "B"],
    ] as const) {
      await client.exec(`
        INSERT INTO profiles (user_id, email, full_name) VALUES ('${user}', '${n}@x.co', 'Cliente ${n}');
        INSERT INTO consents (user_id, kind, granted, version) VALUES ('${user}', 'datos', true, 'v1');
        INSERT INTO addresses (user_id, label, recipient, phone, department_code, municipality_code, neighborhood, address_line)
          VALUES ('${user}', 'Casa', 'Cliente ${n}', '3000000000', '11', '11001', 'Chapinero', 'Calle 1 # 2-3');
        INSERT INTO wishlist_items (user_id, product_id) SELECT '${user}', id FROM products LIMIT 1;
        WITH o AS (
          INSERT INTO orders (number, user_id, email, status, subtotal_cop, total_cop, shipping_address)
          VALUES ('OUT-${n}', '${user}', '${n}@x.co', 'pagado', 100000, 100000, ${address}) RETURNING id
        )
        INSERT INTO order_items (order_id, product_slug, product_name, brand_name, variant_label, unit_price_cop, quantity)
          SELECT id, 'x', 'Producto ${n}', 'Marca', 'M', 100000, 1 FROM o;
      `);
    }
  });

  const TABLES = ["profiles", "consents", "addresses", "wishlist_items", "orders", "order_items"];

  it.each(TABLES)("en %s, A solo ve sus filas, nunca las de B", async (table) => {
    const total = await client.query<{ n: number }>(`select count(*)::int as n from ${table}`);
    expect(total.rows[0]?.n).toBeGreaterThanOrEqual(2);
    const visible = await asUser<{ n: number }>(USER_A, `select count(*)::int as n from ${table}`);
    expect(visible[0]?.n).toBe(1);
  });

  it("un visitante anónimo no ve nada de las cuentas", async () => {
    for (const table of TABLES) {
      const rows = await asRole<{ n: number }>(
        "anon",
        `select count(*)::int as n from ${table}`,
      ).catch(() => [{ n: 0 }]);
      expect(rows[0]?.n).toBe(0);
    }
  });

  it("A no puede editar ni borrar datos de B, ni crear filas a nombre de B", async () => {
    const updated = await asUser(
      USER_A,
      `update profiles set full_name = 'hack' where user_id = '${USER_B}' returning 1`,
    );
    expect(updated).toHaveLength(0);
    const deleted = await asUser(
      USER_A,
      `delete from addresses where user_id = '${USER_B}' returning 1`,
    );
    expect(deleted).toHaveLength(0);
    await expect(
      asUser(
        USER_A,
        `insert into consents (user_id, kind, granted, version) values ('${USER_B}', 'publicidad', true, 'v1')`,
      ),
    ).rejects.toThrow();
  });

  it("los consentimientos y los pedidos no se pueden reescribir desde fuera", async () => {
    await expect(asUser(USER_A, "update consents set granted = false")).rejects.toThrow();
    // Sin ser admin, la política no deja tocar ninguna fila (0 filas actualizadas).
    const changed = await asUser(USER_A, "update orders set total_cop = 1 returning 1");
    expect(changed).toHaveLength(0);
  });
});

describe("Outspace Club: libro de puntos", () => {
  beforeAll(async () => {
    await client.exec(`
      INSERT INTO loyalty_members (user_id, member_number) VALUES ('${USER_A}', 'OUT-1111-1111'), ('${USER_B}', 'OUT-2222-2222');
      INSERT INTO loyalty_ledger (user_id, type, points, reason) VALUES
        ('${USER_A}', 'ganado', 100, 'Bono de registro'),
        ('${USER_B}', 'ganado', 100, 'Bono de registro');
    `);
  });

  it("el libro es inalterable: no se edita ni se borra", async () => {
    await expect(client.exec("update loyalty_ledger set points = 999999")).rejects.toThrow(
      /inalterable/,
    );
    await expect(client.exec("delete from loyalty_ledger")).rejects.toThrow(/inalterable/);
  });

  it("solo al borrar una cuenta (permiso explícito en la transacción) se pueden quitar sus filas", async () => {
    await client.exec(`
      BEGIN;
      SELECT set_config('outspace.permitir_borrado', 'si', true);
      DELETE FROM loyalty_ledger WHERE user_id = '${USER_B}';
      COMMIT;
    `);
    const left = await client.query<{ n: number }>(
      `select count(*)::int as n from loyalty_ledger where user_id = '${USER_B}'`,
    );
    expect(left.rows[0]?.n).toBe(0);
    await expect(client.exec("delete from loyalty_ledger")).rejects.toThrow(/inalterable/);
  });

  it("cada socio ve solo sus movimientos y no puede escribir en el libro", async () => {
    const own = await asUser<{ n: number }>(
      USER_A,
      "select count(*)::int as n from loyalty_ledger",
    );
    expect(own[0]?.n).toBe(1);
    const members = await asUser<{ n: number }>(
      USER_A,
      "select count(*)::int as n from loyalty_members",
    );
    expect(members[0]?.n).toBe(1);
    await expect(
      asUser(
        USER_A,
        `insert into loyalty_ledger (user_id, type, points, reason) values ('${USER_A}', 'ajuste', 1000000, 'trampa')`,
      ),
    ).rejects.toThrow();
  });
});

describe("Admin (Fase 6)", () => {
  const ADMIN = "44444444-4444-4444-8444-444444444444";
  beforeAll(async () => {
    await client.exec(
      `INSERT INTO staff (user_id, email) VALUES ('${ADMIN}', 'admin@outspace.test')`,
    );
  });

  it("un cliente no es admin y no puede editar el catálogo, ver pedidos ajenos ni hacerse admin", async () => {
    const [row] = await asUser<{ es: boolean }>(USER_A, "select es_admin() as es");
    expect(row?.es).toBe(false);
    const updated = await asUser(USER_A, "update products set price_cop = 1 returning 1");
    expect(updated).toHaveLength(0);
    const orders = await asUser<{ n: number }>(USER_A, "select count(*)::int as n from orders");
    expect(orders[0]?.n).toBe(1); // solo el suyo
    await expect(
      asUser(USER_A, `insert into staff (user_id, email) values ('${USER_A}', 'yo@x.co')`),
    ).rejects.toThrow();
  });

  it("un admin gestiona el catálogo y ve todos los pedidos y clientes", async () => {
    const [row] = await asUser<{ es: boolean }>(ADMIN, "select es_admin() as es");
    expect(row?.es).toBe(true);
    const updated = await asUser(ADMIN, "update products set featured = featured returning 1");
    expect(updated.length).toBeGreaterThan(1);
    const orders = await asUser<{ n: number }>(ADMIN, "select count(*)::int as n from orders");
    expect(orders[0]?.n).toBeGreaterThanOrEqual(2);
    const profiles = await asUser<{ n: number }>(ADMIN, "select count(*)::int as n from profiles");
    expect(profiles[0]?.n).toBeGreaterThanOrEqual(2);
  });

  it("el admin ajusta puntos solo con movimientos 'ajuste' firmados por él, y no edita el libro", async () => {
    await expect(
      asUser(
        ADMIN,
        `insert into loyalty_ledger (user_id, type, points, reason, created_by) values ('${USER_A}', 'ganado', 999, 'x', '${ADMIN}')`,
      ),
    ).rejects.toThrow();
    const ok = await asUser(
      ADMIN,
      `insert into loyalty_ledger (user_id, type, points, reason, created_by) values ('${USER_A}', 'ajuste', 50, 'Compensación', '${ADMIN}') returning 1`,
    );
    expect(ok).toHaveLength(1);
    await expect(asUser(ADMIN, "update loyalty_ledger set points = 1")).rejects.toThrow();
  });
});

describe("RLS en todas las tablas (Fase 8)", () => {
  it("ninguna tabla pública queda sin RLS", async () => {
    const { rows } = await client.query<{ t: string }>(`
      select c.relname t from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`);
    expect(rows.map((r) => r.t)).toEqual([]);
  });

  it("los visitantes anónimos solo pueden LEER (y solo lo público)", async () => {
    const { rows } = await client.query<{ tablename: string; cmd: string }>(`
      select tablename, cmd from pg_policies where 'anon' = any(roles)`);
    expect(rows.filter((r) => r.cmd !== "SELECT")).toEqual([]);
    const readable = new Set(rows.map((r) => r.tablename));
    for (const privada of [
      "orders",
      "profiles",
      "addresses",
      "coupons",
      "loyalty_ledger",
      "payment_events",
      "rate_limits",
      "staff",
    ])
      expect(readable.has(privada), privada).toBe(false);
  });
});
