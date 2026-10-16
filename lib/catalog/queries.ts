import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { getDb } from "@/db";
import {
  brands,
  categories,
  perfumeDetails,
  productImages,
  productLooks,
  products,
  productVariants,
} from "@/db/schema";
import type { Brand, CatalogProduct, Category } from "./types";

/** Etiqueta de caché del catálogo: invalídala con revalidateTag("catalogo") al editar productos. */
export const CATALOG_TAG = "catalogo";

const NEW_DAYS = 30;
const DAY = 86_400_000;

/**
 * Catálogo publicado completo, con variantes, imágenes, datos de perfume y "completa el look".
 * Se cachea y se comparte entre páginas: filtrar y ordenar se hace sobre este conjunto
 * (lib/catalog/filters.ts). Con miles de productos, mover filtros y paginación a SQL.
 */
export async function getCatalog(): Promise<CatalogProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  return loadCatalog();
}

/** Catálogo leído directo de la base de datos (sin caché). */
async function loadCatalog(): Promise<CatalogProduct[]> {
  const db = await getDb();
  const [rows, variants, images, perfumes, looks] = await Promise.all([
    db
      .select({
        p: products,
        brandSlug: brands.slug,
        brandName: brands.name,
        categorySlug: categories.slug,
        categoryName: categories.name,
        categoryKind: categories.kind,
      })
      .from(products)
      .innerJoin(brands, eq(products.brandId, brands.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      // El servidor salta RLS: filtramos el estado aquí también.
      .where(eq(products.status, "publicado")),
    db.select().from(productVariants).orderBy(asc(productVariants.position)),
    db.select().from(productImages).orderBy(asc(productImages.position)),
    db.select().from(perfumeDetails),
    db
      .select({ productId: productLooks.productId, slug: products.slug })
      .from(productLooks)
      .innerJoin(products, eq(productLooks.relatedId, products.id)),
  ]);

  const group = <T extends { productId: string }>(list: T[]) => {
    const map = new Map<string, T[]>();
    for (const item of list) map.set(item.productId, [...(map.get(item.productId) ?? []), item]);
    return map;
  };
  const variantsBy = group(variants);
  const imagesBy = group(images);
  const looksBy = group(looks);
  const perfumeBy = new Map(perfumes.map((p) => [p.productId, p]));
  const now = Date.now();

  return rows.map(({ p, ...r }) => {
    const v = (variantsBy.get(p.id) ?? []).map((x) => ({
      id: x.id,
      size: x.size,
      colorName: x.colorName,
      colorHex: x.colorHex,
      sku: x.sku,
      stock: x.stock,
    }));
    const inStock = v.filter((x) => x.stock > 0);
    const sizesTotal = new Set(v.map((x) => x.size)).size;
    const sizesAvailable = new Set(inStock.map((x) => x.size)).size;
    const totalStock = inStock.reduce((acc, x) => acc + x.stock, 0);
    const perfume = perfumeBy.get(p.id);
    const dropAt = p.dropAt?.toISOString() ?? null;

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: { slug: r.brandSlug, name: r.brandName },
      category: { slug: r.categorySlug, name: r.categoryName, kind: r.categoryKind },
      gender: p.gender,
      description: p.description,
      priceCop: p.priceCop,
      compareAtCop: p.compareAtCop,
      tags: p.tags,
      featured: p.featured,
      dropAt,
      salesCount: p.salesCount,
      createdAt: p.createdAt.toISOString(),
      images: (imagesBy.get(p.id) ?? []).map((i) => ({
        url: i.url,
        alt: i.alt,
        width: i.width,
        height: i.height,
      })),
      variants: v,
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
      looks: (looksBy.get(p.id) ?? []).map((l) => l.slug),
      badges: {
        isNew: now - p.createdAt.getTime() <= NEW_DAYS * DAY,
        lastSizes:
          totalStock > 0 &&
          (totalStock <= 3 || (sizesTotal > 2 && sizesAvailable <= Math.ceil(sizesTotal / 2))),
        soldOut: totalStock === 0,
        upcoming: dropAt !== null && new Date(dropAt).getTime() > now,
      },
    } satisfies CatalogProduct;
  });
}

export async function getProduct(slug: string): Promise<CatalogProduct | undefined> {
  const catalog = await getCatalog();
  const cached = catalog.find((p) => p.slug === slug);
  if (cached) return cached;
  // Producto recién publicado desde el admin: si la caché aún no lo tiene, se busca directo.
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return undefined;
  // Esa respuesta no se guarda como página estática (sin la etiqueta del catálogo no se refrescaría).
  await connection();
  return (await loadCatalog()).find((p) => p.slug === slug);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const db = await getDb();
  return db
    .select({ slug: categories.slug, name: categories.name, kind: categories.kind })
    .from(categories)
    .orderBy(asc(categories.position));
}

export async function getBrands(): Promise<Brand[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const db = await getDb();
  return db.select({ slug: brands.slug, name: brands.name }).from(brands).orderBy(asc(brands.name));
}
