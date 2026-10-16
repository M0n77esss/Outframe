import { sql, type SQL } from "drizzle-orm";
import type { Database } from "./index";

/**
 * Copia lógica de la base de datos (todas las tablas del esquema public) a JSON, y restauración
 * en una base con las MISMAS migraciones aplicadas. Sirve con Supabase (postgres-js) y con PGlite.
 * No incluye auth.users (lo respalda Supabase) ni los límites de intentos (datos efímeros).
 */
export type Backup = {
  format: "outspace-backup";
  version: 1;
  createdAt: string;
  /** Última migración aplicada (la restauración exige la misma). */
  migration: string | null;
  tables: { name: string; rows: Record<string, unknown>[] }[];
  sequences: { name: string; value: number; called: boolean }[];
};

const SKIP = new Set(["rate_limits"]);
/** Tablas que las migraciones ya llenan con valores por defecto: se reemplazan por los de la copia. */
const DEFAULTS_FROM_MIGRATIONS = new Set(["loyalty_settings", "shipping_rates", "store_settings"]);

async function rows<T>(db: Database, query: SQL): Promise<T[]> {
  const r = (await db.execute(query)) as unknown as T[] | { rows: T[] };
  return Array.isArray(r) ? r : r.rows;
}

const ident = (name: string) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) throw new Error(`Nombre de tabla inesperado: ${name}`);
  return `"${name}"`;
};

/** Tablas en orden de dependencias: primero las que no apuntan a otras. */
export async function tablesInOrder(db: Database): Promise<string[]> {
  const tables = (
    await rows<{ t: string }>(
      db,
      sql`select c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
          where n.nspname = 'public' and c.relkind = 'r' order by 1`,
    )
  )
    .map((r) => r.t)
    .filter((t) => !SKIP.has(t));
  const deps = await rows<{ child: string; parent: string }>(
    db,
    sql`select cl.relname as child, pa.relname as parent from pg_constraint k
        join pg_class cl on cl.oid = k.conrelid join pg_class pa on pa.oid = k.confrelid
        join pg_namespace n on n.oid = cl.relnamespace
        where k.contype = 'f' and n.nspname = 'public'`,
  );
  const ordered: string[] = [];
  const pending = new Set(tables);
  while (pending.size) {
    const ready = [...pending].filter((t) =>
      deps.every((d) => d.child !== t || d.parent === t || !pending.has(d.parent)),
    );
    if (!ready.length) throw new Error("Dependencias circulares entre tablas.");
    for (const t of ready.sort()) {
      ordered.push(t);
      pending.delete(t);
    }
  }
  return ordered;
}

async function lastMigration(db: Database): Promise<string | null> {
  try {
    const [r] = await rows<{ hash: string }>(
      db,
      sql`select hash from drizzle.__drizzle_migrations order by created_at desc limit 1`,
    );
    return r?.hash ?? null;
  } catch {
    return null;
  }
}

export async function exportDatabase(db: Database): Promise<Backup> {
  const tables = [];
  for (const name of await tablesInOrder(db)) {
    tables.push({
      name,
      rows: await rows<Record<string, unknown>>(db, sql.raw(`select * from ${ident(name)}`)),
    });
  }
  const seqs = await rows<{ name: string }>(
    db,
    sql`select c.relname as name from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'S' order by 1`,
  );
  const sequences = [];
  for (const { name } of seqs) {
    const [s] = await rows<{ last_value: string | number; is_called: boolean }>(
      db,
      sql.raw(`select last_value, is_called from ${ident(name)}`),
    );
    if (s) sequences.push({ name, value: Number(s.last_value), called: s.is_called });
  }
  return {
    format: "outspace-backup",
    version: 1,
    createdAt: new Date().toISOString(),
    migration: await lastMigration(db),
    tables,
    sequences,
  };
}

/**
 * Restaura en una base VACÍA con las migraciones ya aplicadas (npm run db:migrate). Todo en una
 * transacción: si algo falla, no queda nada a medias.
 */
const byName0 = (b: Backup) => new Map(b.tables.map((x) => [x.name, x.rows]));

export async function importDatabase(
  db: Database,
  backup: Backup,
  opts: { allowNonEmpty?: boolean } = {},
) {
  if (backup.format !== "outspace-backup" || backup.version !== 1)
    throw new Error("Archivo de copia no reconocido.");
  const current = await lastMigration(db);
  if (backup.migration && current && backup.migration !== current) {
    throw new Error(
      "La base de destino tiene otras migraciones. Aplica las mismas antes de restaurar.",
    );
  }
  const order = await tablesInOrder(db);
  await db.transaction(async (tx) => {
    const t = tx as unknown as Database;
    if (!opts.allowNonEmpty) {
      for (const name of order.filter((n) => !DEFAULTS_FROM_MIGRATIONS.has(n))) {
        const [r] = await rows<{ n: number }>(
          t,
          sql.raw(`select count(*)::int as n from ${ident(name)}`),
        );
        if (r && r.n > 0)
          throw new Error(`La tabla ${name} no está vacía; restaura en una base nueva.`);
      }
    }
    for (const name of DEFAULTS_FROM_MIGRATIONS) {
      if (byName0(backup).has(name)) await t.execute(sql.raw(`delete from ${ident(name)}`));
    }
    const byName = byName0(backup);
    for (const name of order) {
      const data = byName.get(name) ?? [];
      for (let i = 0; i < data.length; i += 500) {
        const chunk = JSON.stringify(data.slice(i, i + 500));
        await t.execute(
          sql`insert into ${sql.raw(ident(name))} select * from json_populate_recordset(null::${sql.raw(ident(name))}, ${chunk}::json)`,
        );
      }
    }
    for (const s of backup.sequences) {
      await t.execute(
        sql`select setval(${`public.${ident(s.name)}`}::regclass, ${s.value}, ${s.called})`,
      );
    }
  });
  return {
    tables: backup.tables.length,
    rows: backup.tables.reduce((n, x) => n + x.rows.length, 0),
  };
}
