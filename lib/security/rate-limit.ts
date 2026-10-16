import "server-only";
import { createHash } from "node:crypto";
import { eq, lt, sql } from "drizzle-orm";
import { getDb, type Database } from "@/db";
import { rateLimits } from "@/db/schema";

/**
 * Límite de intentos con ventana fija, guardado en Postgres (en Vercel cada petición puede caer en
 * una instancia distinta: un contador en memoria no sirve). La clave es "motivo:hash", así no se
 * guarda ni el IP ni el correo en claro.
 */
export type Limit = { limit: number; windowSec: number };

export const LIMITS = {
  /** Pedir código o enlace de acceso: por correo y por IP. */
  loginEmail: { limit: 5, windowSec: 15 * 60 },
  loginIp: { limit: 20, windowSec: 15 * 60 },
  /** Probar códigos de 6 dígitos (fuerza bruta). */
  verifyEmail: { limit: 10, windowSec: 15 * 60 },
  /** Cupones que NO existen o no aplican: adivinar códigos. */
  couponMiss: { limit: 10, windowSec: 15 * 60 },
  /** Crear pedidos (cada uno aparta stock 30 min): que un bot no vacíe la tienda. */
  orderIp: { limit: 15, windowSec: 10 * 60 },
  /** Webhooks de las pasarelas (además de la firma): frena inundaciones. */
  webhookIp: { limit: 300, windowSec: 60 },
} satisfies Record<string, Limit>;

/** RATE_LIMIT_FACTOR multiplica los límites (p. ej. 100 en las pruebas E2E, que salen de un solo IP). */
function scaled(l: Limit): Limit {
  const factor = Number(process.env.RATE_LIMIT_FACTOR ?? 1);
  return {
    ...l,
    limit: Math.max(1, Math.round(l.limit * (Number.isFinite(factor) && factor > 0 ? factor : 1))),
  };
}

export function limitKey(scope: string, value: string): string {
  const salt = process.env.RATE_LIMIT_SALT ?? "outspace";
  return `${scope}:${createHash("sha256").update(`${salt}:${value.trim().toLowerCase()}`).digest("hex").slice(0, 32)}`;
}

/** IP del cliente: Vercel la pone primera en x-forwarded-for (y en x-real-ip). */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    "local"
  );
}

export type LimitResult = { ok: boolean; count: number; retryAfterSec: number };

/** Cuenta un intento y dice si todavía está dentro del límite. Atómico (un solo UPSERT). */
export async function hit(key: string, limit: Limit, db?: Database): Promise<LimitResult> {
  const { limit: max, windowSec } = scaled(limit);
  const conn = db ?? (await getDb());
  const expired = sql`${rateLimits.windowStart} <= now() - make_interval(secs => ${windowSec})`;
  const [row] = await conn
    .insert(rateLimits)
    .values({ key, count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimits.count} + 1 end`,
        windowStart: sql`case when ${expired} then now() else ${rateLimits.windowStart} end`,
      },
    })
    .returning({ count: rateLimits.count, windowStart: rateLimits.windowStart });
  const count = row?.count ?? 1;
  const ends = (row?.windowStart ?? new Date()).getTime() + windowSec * 1000;
  return {
    ok: count <= max,
    count,
    retryAfterSec: Math.max(1, Math.ceil((ends - Date.now()) / 1000)),
  };
}

/** ¿Ya superó el límite? (sin contar un intento nuevo). */
export async function isLimited(key: string, limit: Limit, db?: Database): Promise<boolean> {
  const { limit: max, windowSec } = scaled(limit);
  const conn = db ?? (await getDb());
  const [row] = await conn.select().from(rateLimits).where(eq(rateLimits.key, key));
  if (!row) return false;
  if (row.windowStart.getTime() + windowSec * 1000 <= Date.now()) return false;
  return row.count >= max;
}

/** Limpieza (tarea diaria): borra ventanas de hace más de un día. */
export async function purgeRateLimits(db?: Database): Promise<number> {
  const conn = db ?? (await getDb());
  const gone = await conn
    .delete(rateLimits)
    .where(lt(rateLimits.windowStart, sql`now() - interval '1 day'`))
    .returning({ key: rateLimits.key });
  return gone.length;
}

export function tooManyMessage(retryAfterSec: number): string {
  const min = Math.ceil(retryAfterSec / 60);
  return `Demasiados intentos. Espera ${min} ${min === 1 ? "minuto" : "minutos"} y vuelve a probar.`;
}
