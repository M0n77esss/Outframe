import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { storeSettings } from "@/db/schema";
import { SITE } from "@/lib/site";

/** Ajustes de la tienda editables desde el admin. Se leen frescos (son pocos datos). */
export type StoreSettings = { freeShippingFromCop: number };

export async function getStoreSettings(): Promise<StoreSettings> {
  const db = await getDb();
  const [row] = await db.select().from(storeSettings).where(eq(storeSettings.key, "tienda"));
  const value = (row?.value ?? {}) as Partial<StoreSettings>;
  const free = Number(value.freeShippingFromCop);
  return {
    freeShippingFromCop: Number.isSafeInteger(free) && free > 0 ? free : SITE.freeShippingFromCop,
  };
}

/** Etiqueta de caché de los ajustes públicos de la tienda: updateTag("tienda") al guardarlos. */
export const STORE_TAG = "tienda";

/** Versión cacheada para textos visibles (cinta de avisos, ficha, home). */
export async function getPublicStoreSettings(): Promise<StoreSettings> {
  "use cache";
  const { cacheLife, cacheTag } = await import("next/cache");
  cacheLife("hours");
  cacheTag(STORE_TAG);
  return getStoreSettings();
}
