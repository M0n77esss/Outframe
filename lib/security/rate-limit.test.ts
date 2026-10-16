// @vitest-environment node
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "@/db";
import * as schema from "@/db/schema";

vi.mock("server-only", () => ({}));
const { clientIp, hit, isLimited, limitKey, purgeRateLimits } = await import("./rate-limit");

let db: Database;

beforeAll(async () => {
  const client = new PGlite();
  const d = drizzle(client, { schema });
  await migrate(d, { migrationsFolder: path.join(process.cwd(), "db/migrations") });
  db = d as unknown as Database;
}, 60_000);

describe("límite de intentos", () => {
  it("deja pasar hasta el límite y bloquea el siguiente", async () => {
    const key = limitKey("prueba", "a@b.co");
    const limit = { limit: 3, windowSec: 60 };
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await hit(key, limit, db));
    expect(results.map((r) => r.ok)).toEqual([true, true, true, false]);
    expect(results[3]!.retryAfterSec).toBeGreaterThan(0);
    expect(await isLimited(key, limit, db)).toBe(true);
  });

  it("la ventana vencida vuelve a empezar", async () => {
    const key = limitKey("prueba", "vencida");
    const limit = { limit: 1, windowSec: 60 };
    await hit(key, limit, db);
    expect((await hit(key, limit, db)).ok).toBe(false);
    await db.execute(
      sql`update rate_limits set window_start = now() - interval '2 minutes' where key = ${key}`,
    );
    expect(await isLimited(key, limit, db)).toBe(false);
    expect((await hit(key, limit, db)).ok).toBe(true);
  });

  it("intentos simultáneos no se pierden (UPSERT atómico)", async () => {
    const key = limitKey("prueba", "paralelo");
    const rs = await Promise.all(
      Array.from({ length: 8 }, () => hit(key, { limit: 5, windowSec: 60 }, db)),
    );
    expect(rs.filter((r) => r.ok)).toHaveLength(5);
  });

  it("no guarda el correo ni el IP en claro", () => {
    const key = limitKey("login", "Laura@Correo.com");
    expect(key).not.toContain("laura");
    expect(key).toBe(limitKey("login", " laura@correo.com "));
  });

  it("toma el primer IP de x-forwarded-for", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "190.1.2.3, 10.0.0.1" }))).toBe("190.1.2.3");
    expect(clientIp(new Headers())).toBe("local");
  });

  it("la limpieza borra ventanas viejas", async () => {
    await db.execute(
      sql`insert into rate_limits (key, window_start, count) values ('vieja', now() - interval '3 days', 1)`,
    );
    expect(await purgeRateLimits(db)).toBeGreaterThanOrEqual(1);
  });
});
