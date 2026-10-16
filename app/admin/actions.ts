"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath, revalidateTag, updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { coupons, loyaltySettings, products, shippingRates, storeSettings } from "@/db/schema";
import { audit } from "@/lib/admin/audit";
import { assertAdmin, AdminAccessError } from "@/lib/admin/guard";
import { productSchema, type ProductInput } from "@/lib/admin/product-schema";
import { duplicateProduct, ProductSaveError, saveProduct } from "@/lib/admin/products";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { CLUB_TAG } from "@/lib/loyalty/public";
import { DEFAULT_LOYALTY_SETTINGS } from "@/lib/loyalty/rules";
import { adjustPoints } from "@/lib/loyalty/server";
import { adminChangeStatus, OrderTransitionError } from "@/lib/orders/server";
import { saveProductImage, UploadError } from "@/lib/storage";
import { STORE_TAG } from "@/lib/store/settings";

/**
 * Acciones del panel. TODAS: 1) verifican que quien llama es admin, 2) validan con Zod,
 * 3) dejan constancia en admin_audit y 4) refrescan lo que cambió en la tienda.
 */
export type AdminResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: string; fields?: Record<string, string> };

function fail(e: unknown): { ok: false; error: string; fields?: Record<string, string> } {
  if (
    e instanceof AdminAccessError ||
    e instanceof UploadError ||
    e instanceof OrderTransitionError
  ) {
    return { ok: false, error: e.message };
  }
  if (e instanceof ProductSaveError) {
    return { ok: false, error: e.message, fields: e.field ? { [e.field]: e.message } : undefined };
  }
  if (e instanceof z.ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of e.issues) fields[issue.path.join(".")] ??= issue.message;
    return { ok: false, error: "Revisa los campos marcados.", fields };
  }
  console.error("[admin]", e);
  return { ok: false, error: "Algo falló. Intenta de nuevo." };
}

async function origin(): Promise<string> {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

/**
 * La tienda ve el cambio al instante: updateTag caduca los datos con la etiqueta "catalogo" y, con
 * ellos, las páginas que los usan (ficha, colecciones, home). NO uses revalidatePath("/", "layout"):
 * marca todo el sitio como viejo a la vez. Si una navegación del cliente se corta mientras una
 * página se regenera (error 412 de React), app/error.tsx y app/global-error.tsx recargan una vez.
 */
function refreshStore(...slugs: string[]) {
  updateTag(CATALOG_TAG);
  // Las fichas que no se generaron al compilar (productos creados desde el admin) no se enteran de
  // la etiqueta: se refresca su ruta exacta (solo esa página, nunca todo el sitio).
  for (const slug of new Set(slugs)) revalidatePath(`/producto/${slug}`);
  // Una lectura del catálogo que empezó ANTES de guardar (otra visita en ese momento) puede terminar
  // DESPUÉS y dejar en caché la versión vieja. Dos barridos tras responder lo corrigen.
  after(async () => {
    for (const wait of [3_000, 7_000]) {
      await new Promise((r) => setTimeout(r, wait));
      revalidateTag(CATALOG_TAG, { expire: 0 });
      for (const slug of new Set(slugs)) revalidatePath(`/producto/${slug}`);
    }
  });
}

/* ───────────── Productos ───────────── */

export async function uploadImageAction(
  form: FormData,
): Promise<AdminResult<{ url: string; width: number; height: number }>> {
  try {
    const admin = await assertAdmin();
    const file = form.get("foto");
    if (!(file instanceof File)) return { ok: false, error: "No llegó ninguna foto." };
    const saved = await saveProductImage(file);
    await audit(admin.id, "subir_foto", "producto", null, { url: saved.url });
    return { ok: true, ...saved };
  } catch (e) {
    return fail(e);
  }
}

export async function saveProductAction(
  input: ProductInput,
  id?: string,
): Promise<AdminResult<{ id: string; slug: string }>> {
  try {
    const admin = await assertAdmin();
    const data = productSchema.parse(input);
    const productId = id ? z.uuid().parse(id) : undefined;
    const before = productId
      ? (
          await (
            await getDb()
          )
            .select({ slug: products.slug })
            .from(products)
            .where(eq(products.id, productId))
        )[0]
      : undefined;
    const saved = await saveProduct(data, productId);
    await audit(admin.id, id ? "editar" : "crear", "producto", saved.id, {
      nombre: data.name,
      estado: data.status,
      precio: data.priceCop,
      variantes: data.variants.length,
      fotos: data.images.length,
    });
    refreshStore(saved.slug, ...(before ? [before.slug] : []));
    return { ok: true, ...saved };
  } catch (e) {
    return fail(e);
  }
}

export async function duplicateProductAction(id: string): Promise<AdminResult<{ id: string }>> {
  try {
    const admin = await assertAdmin();
    const copy = await duplicateProduct(z.uuid().parse(id));
    if (!copy) return { ok: false, error: "Ese producto ya no existe." };
    await audit(admin.id, "duplicar", "producto", copy.id, { desde: id });
    refreshStore();
    return { ok: true, id: copy.id };
  } catch (e) {
    return fail(e);
  }
}

/* ───────────── Pedidos ───────────── */

const statusSchema = z.enum(["preparando", "enviado", "entregado", "cancelado", "devuelto"]);

export async function changeOrderStatusAction(
  orderId: string,
  to: string,
  opts: { carrier?: string; trackingCode?: string; note?: string } = {},
): Promise<AdminResult> {
  try {
    const admin = await assertAdmin();
    const target = statusSchema.parse(to);
    await adminChangeStatus(z.uuid().parse(orderId), target, await origin(), {
      carrier: opts.carrier?.slice(0, 60),
      trackingCode: opts.trackingCode?.slice(0, 60),
      note: opts.note?.slice(0, 300),
    });
    await audit(admin.id, `estado:${target}`, "pedido", orderId, opts);
    refreshStore(); // el stock pudo cambiar
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/* ───────────── Clientes y puntos ───────────── */

const adjustSchema = z.object({
  points: z
    .number()
    .int("Puntos enteros")
    .refine((n) => n !== 0, "Escribe una cantidad distinta de 0.")
    .refine((n) => Math.abs(n) <= 1_000_000, "Cantidad demasiado grande."),
  reason: z.string().trim().min(5, "Explica el motivo (mínimo 5 letras).").max(200),
});

export async function adjustPointsAction(userId: string, input: unknown): Promise<AdminResult> {
  try {
    const admin = await assertAdmin();
    const { points, reason } = adjustSchema.parse(input);
    const id = z.uuid().parse(userId);
    await adjustPoints(id, points, reason, admin.id);
    await audit(admin.id, "ajuste_puntos", "cliente", id, { puntos: points, motivo: reason });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/* ───────────── Club ───────────── */

const clubSchema = z
  .object({
    copPerPoint: z.number().int().min(100).max(100_000),
    pointValueCop: z.number().int().min(1).max(10_000),
    maxRedeemPercent: z.number().int().min(0).max(100),
    tiers: z
      .array(
        z.object({
          key: z.enum(["despegue", "orbita", "galaxia"]),
          minSpentCop: z.number().int().min(0),
          multiplier: z.number().min(1).max(5),
        }),
      )
      .length(3),
  })
  .refine((s) => s.tiers[0]!.minSpentCop === 0, {
    path: ["tiers"],
    message: "Despegue empieza en $ 0.",
  })
  .refine(
    (s) =>
      s.tiers[0]!.minSpentCop < s.tiers[1]!.minSpentCop &&
      s.tiers[1]!.minSpentCop < s.tiers[2]!.minSpentCop,
    {
      path: ["tiers"],
      message: "Los umbrales deben ir de menor a mayor.",
    },
  );

export async function saveClubSettingsAction(input: unknown): Promise<AdminResult> {
  try {
    const admin = await assertAdmin();
    const data = clubSchema.parse(input);
    const db = await getDb();
    const [row] = await db.select().from(loyaltySettings).where(eq(loyaltySettings.key, "default"));
    const current = { ...DEFAULT_LOYALTY_SETTINGS, ...(row?.settings ?? {}) };
    const next = {
      ...current,
      copPerPoint: data.copPerPoint,
      pointValueCop: data.pointValueCop,
      maxRedeemPercent: data.maxRedeemPercent,
      tiers: current.tiers.map((t) => {
        const edit = data.tiers.find((x) => x.key === t.key)!;
        return { ...t, minSpentCop: edit.minSpentCop, multiplier: edit.multiplier };
      }),
    };
    await db
      .insert(loyaltySettings)
      .values({ key: "default", settings: next, updatedBy: admin.id })
      .onConflictDoUpdate({
        target: loyaltySettings.key,
        set: { settings: next, updatedBy: admin.id, updatedAt: new Date() },
      });
    await audit(admin.id, "editar_reglas", "club", "default", {
      antes: row?.settings ?? null,
      despues: next,
    });
    updateTag(CLUB_TAG);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/* ───────────── Cupones ───────────── */

const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{3,30}$/, "Código: 3 a 30 letras o números, sin espacios."),
    type: z.enum(["porcentaje", "valor"]),
    value: z.number().int().positive("Debe ser mayor que 0."),
    minSubtotalCop: z.number().int().min(0),
    startsAt: z.iso.datetime({ offset: true }).nullable(),
    endsAt: z.iso.datetime({ offset: true }).nullable(),
    maxUses: z.number().int().positive().nullable(),
    active: z.boolean(),
  })
  .refine((c) => c.type !== "porcentaje" || c.value <= 100, {
    path: ["value"],
    message: "Máximo 100 %.",
  })
  .refine((c) => !c.startsAt || !c.endsAt || new Date(c.endsAt) > new Date(c.startsAt), {
    path: ["endsAt"],
    message: "Debe terminar después de empezar.",
  });

export async function saveCouponAction(input: unknown, id?: string): Promise<AdminResult> {
  try {
    const admin = await assertAdmin();
    const data = couponSchema.parse(input);
    const db = await getDb();
    const values = {
      ...data,
      startsAt: data.startsAt ? new Date(data.startsAt) : null,
      endsAt: data.endsAt ? new Date(data.endsAt) : null,
      updatedAt: new Date(),
    };
    const [taken] = await db
      .select({ id: coupons.id })
      .from(coupons)
      .where(eq(coupons.code, data.code));
    if (taken && taken.id !== id)
      return {
        ok: false,
        error: "Ese código ya existe.",
        fields: { code: "Ese código ya existe." },
      };
    if (id)
      await db
        .update(coupons)
        .set(values)
        .where(eq(coupons.id, z.uuid().parse(id)));
    else await db.insert(coupons).values(values);
    await audit(admin.id, id ? "editar" : "crear", "cupon", id ?? data.code, data);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/* ───────────── Envíos ───────────── */

const shippingSchema = z.object({
  freeShippingFromCop: z.number().int().min(0).max(100_000_000),
  rates: z
    .array(
      z
        .object({
          zone: z.string().min(1),
          label: z.string().trim().min(3).max(60),
          priceCop: z.number().int().min(0).max(1_000_000),
          daysMin: z.number().int().min(1).max(60),
          daysMax: z.number().int().min(1).max(60),
          municipalities: z
            .array(z.string().regex(/^\d{5}$/, "Códigos DANE de 5 dígitos."))
            .max(1200),
        })
        .refine((r) => r.daysMax >= r.daysMin, { path: ["daysMax"], message: "Máximo ≥ mínimo." }),
    )
    .min(1),
});

export async function saveShippingAction(input: unknown): Promise<AdminResult> {
  try {
    const admin = await assertAdmin();
    const data = shippingSchema.parse(input);
    const db = await getDb();
    await db.transaction(async (tx) => {
      for (const r of data.rates) {
        await tx
          .update(shippingRates)
          .set({
            label: r.label,
            priceCop: r.priceCop,
            daysMin: r.daysMin,
            daysMax: r.daysMax,
            municipalities: r.municipalities,
            updatedAt: new Date(),
          })
          .where(eq(shippingRates.zone, r.zone));
      }
      const value = { freeShippingFromCop: data.freeShippingFromCop };
      await tx
        .insert(storeSettings)
        .values({ key: "tienda", value, updatedBy: admin.id })
        .onConflictDoUpdate({
          target: storeSettings.key,
          set: { value, updatedBy: admin.id, updatedAt: new Date() },
        });
    });
    await audit(admin.id, "editar", "envios", null, data);
    updateTag(STORE_TAG); // la cinta de avisos, el carrito y la ficha leen el umbral con esta etiqueta
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
