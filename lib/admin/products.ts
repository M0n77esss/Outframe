import "server-only";
import { and, asc, desc, eq, ilike, inArray, notInArray, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  brands,
  categories,
  perfumeDetails,
  productImages,
  products,
  productVariants,
} from "@/db/schema";
import type { ProductData, ProductInput } from "./product-schema";

/** Productos en el admin (incluye borradores). Todo con el usuario ya verificado como admin. */

export async function listBrandsAndCategories() {
  const db = await getDb();
  const [b, c] = await Promise.all([
    db.select({ id: brands.id, name: brands.name }).from(brands).orderBy(asc(brands.name)),
    db
      .select({ id: categories.id, name: categories.name, kind: categories.kind })
      .from(categories)
      .orderBy(asc(categories.position), asc(categories.name)),
  ]);
  return { brands: b, categories: c };
}

export type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category: string;
  priceCop: number;
  status: "borrador" | "publicado";
  stock: number;
  variants: number;
  image: string | null;
  updatedAt: string;
};

export async function listAdminProducts(q?: string, status?: string): Promise<AdminProductRow[]> {
  const db = await getDb();
  const term = q?.trim();
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      brand: brands.name,
      category: categories.name,
      priceCop: products.priceCop,
      status: products.status,
      updatedAt: products.updatedAt,
      stock: sql<number>`coalesce((select sum(${productVariants.stock}) from ${productVariants} where ${productVariants.productId} = ${products.id}), 0)::int`,
      variants: sql<number>`(select count(*) from ${productVariants} where ${productVariants.productId} = ${products.id})::int`,
      image: sql<
        string | null
      >`(select ${productImages.url} from ${productImages} where ${productImages.productId} = ${products.id} order by ${productImages.position} limit 1)`,
    })
    .from(products)
    .innerJoin(brands, eq(brands.id, products.brandId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(
      and(
        term
          ? or(
              ilike(products.name, `%${term}%`),
              ilike(brands.name, `%${term}%`),
              ilike(products.slug, `%${term}%`),
            )
          : undefined,
        status === "borrador" || status === "publicado" ? eq(products.status, status) : undefined,
      ),
    )
    .orderBy(desc(products.updatedAt))
    .limit(200);
  return rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }));
}

/** Datos del formulario de edición. */
export async function getProductForEdit(
  id: string,
): Promise<(ProductInput & { id: string }) | null> {
  const db = await getDb();
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p) return null;
  const [variants, images, [perfume]] = await Promise.all([
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, id))
      .orderBy(asc(productVariants.position)),
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(asc(productImages.position)),
    db.select().from(perfumeDetails).where(eq(perfumeDetails.productId, id)),
  ]);
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    brandId: p.brandId,
    categoryId: p.categoryId,
    gender: p.gender,
    description: p.description,
    priceCop: p.priceCop,
    compareAtCop: p.compareAtCop,
    tags: p.tags,
    status: p.status,
    featured: p.featured,
    dropAt: p.dropAt?.toISOString() ?? null,
    perfume: perfume
      ? {
          concentration: perfume.concentration,
          ml: perfume.ml,
          family: perfume.olfactoryFamily,
          top: perfume.notesTop,
          heart: perfume.notesHeart,
          base: perfume.notesBase,
          longevityMinH: perfume.longevityMinH,
          longevityMaxH: perfume.longevityMaxH,
          occasions: perfume.occasions,
        }
      : null,
    variants: variants.map((v) => ({
      id: v.id,
      size: v.size,
      colorName: v.colorName,
      colorHex: v.colorHex,
      sku: v.sku,
      stock: v.stock,
    })),
    images: images.map((i) => ({
      id: i.id,
      url: i.url,
      alt: i.alt,
      width: i.width,
      height: i.height,
    })),
  };
}

export class ProductSaveError extends Error {
  constructor(
    message: string,
    public field?: string,
  ) {
    super(message);
  }
}

/** Crea o edita un producto con sus variantes, fotos (en orden) y datos de perfume. */
export async function saveProduct(
  data: ProductData,
  id?: string,
): Promise<{ id: string; slug: string }> {
  const db = await getDb();
  // Unicidad con mensajes claros (antes de que lo diga la base de datos).
  const [slugTaken] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.slug, data.slug), id ? sql`${products.id} <> ${id}` : undefined));
  if (slugTaken) throw new ProductSaveError("Ese enlace ya lo usa otro producto.", "slug");
  const skus = data.variants.map((v) => v.sku);
  const skuTaken = await db
    .select({ sku: productVariants.sku })
    .from(productVariants)
    .where(
      and(
        inArray(productVariants.sku, skus),
        id ? sql`${productVariants.productId} <> ${id}` : undefined,
      ),
    );
  if (skuTaken.length)
    throw new ProductSaveError(
      `El SKU ${skuTaken[0]!.sku} ya existe en otro producto.`,
      "variants",
    );

  return db.transaction(async (tx) => {
    const values = {
      name: data.name,
      slug: data.slug,
      brandId: data.brandId,
      categoryId: data.categoryId,
      gender: data.gender,
      description: data.description,
      priceCop: data.priceCop,
      compareAtCop: data.compareAtCop,
      tags: data.tags,
      status: data.status,
      featured: data.featured,
      dropAt: data.dropAt ? new Date(data.dropAt) : null,
      updatedAt: new Date(),
    };
    let productId = id;
    if (productId) {
      const updated = await tx
        .update(products)
        .set(values)
        .where(eq(products.id, productId))
        .returning({ id: products.id });
      if (!updated.length) throw new ProductSaveError("Ese producto ya no existe.");
    } else {
      const [created] = await tx.insert(products).values(values).returning({ id: products.id });
      productId = created!.id;
    }

    // Perfume.
    if (data.perfume) {
      const p = data.perfume;
      const perfume = {
        concentration: p.concentration,
        ml: p.ml,
        olfactoryFamily: p.family,
        notesTop: p.top,
        notesHeart: p.heart,
        notesBase: p.base,
        longevityMinH: p.longevityMinH,
        longevityMaxH: p.longevityMaxH,
        occasions: p.occasions,
      };
      await tx
        .insert(perfumeDetails)
        .values({ productId, ...perfume })
        .onConflictDoUpdate({ target: perfumeDetails.productId, set: perfume });
    } else {
      await tx.delete(perfumeDetails).where(eq(perfumeDetails.productId, productId));
    }

    // Variantes: se borran las que ya no están; se actualizan o crean las demás (en orden).
    const keepIds = data.variants.map((v) => v.id).filter((v): v is string => !!v);
    await tx
      .delete(productVariants)
      .where(
        and(
          eq(productVariants.productId, productId),
          keepIds.length ? notInArray(productVariants.id, keepIds) : undefined,
        ),
      );
    for (const [position, v] of data.variants.entries()) {
      const row = {
        size: v.size,
        colorName: v.colorName,
        colorHex: v.colorHex.toUpperCase(),
        sku: v.sku,
        stock: v.stock,
        position,
        updatedAt: new Date(),
      };
      if (v.id) {
        await tx
          .update(productVariants)
          .set(row)
          .where(and(eq(productVariants.id, v.id), eq(productVariants.productId, productId)));
      } else {
        await tx.insert(productVariants).values({ ...row, productId });
      }
    }

    // Fotos: mismo criterio, el orden del formulario es el de la galería.
    const keepImages = data.images.map((i) => i.id).filter((v): v is string => !!v);
    await tx
      .delete(productImages)
      .where(
        and(
          eq(productImages.productId, productId),
          keepImages.length ? notInArray(productImages.id, keepImages) : undefined,
        ),
      );
    for (const [position, img] of data.images.entries()) {
      const row = { url: img.url, alt: img.alt, width: img.width, height: img.height, position };
      if (img.id) {
        await tx
          .update(productImages)
          .set(row)
          .where(and(eq(productImages.id, img.id), eq(productImages.productId, productId)));
      } else {
        await tx.insert(productImages).values({ ...row, productId });
      }
    }
    return { id: productId, slug: data.slug };
  });
}

/** Copia un producto como borrador (enlace y SKU con sufijo) para crear otro parecido rápido. */
export async function duplicateProduct(id: string): Promise<{ id: string } | null> {
  const source = await getProductForEdit(id);
  if (!source) return null;
  const db = await getDb();
  let n = 2;
  let slug = `${source.slug}-copia`;
  while (
    (await db.select({ id: products.id }).from(products).where(eq(products.slug, slug))).length
  ) {
    slug = `${source.slug}-copia-${n++}`;
  }
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const saved = await saveProduct({
    ...source,
    name: `${source.name} (copia)`,
    slug,
    status: "borrador",
    featured: false,
    tags: source.tags ?? [],
    perfume: source.perfume
      ? {
          ...source.perfume,
          top: source.perfume.top ?? [],
          heart: source.perfume.heart ?? [],
          base: source.perfume.base ?? [],
          occasions: source.perfume.occasions ?? [],
        }
      : null,
    variants: source.variants.map((v) => ({
      ...v,
      id: undefined,
      sku: `${v.sku}-${suffix}`.slice(0, 40),
    })),
    images: source.images.map((i) => ({ ...i, id: undefined })),
  } as ProductData);
  return { id: saved.id };
}
