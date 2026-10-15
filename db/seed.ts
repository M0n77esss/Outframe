import { sql } from "drizzle-orm";
import type { Database } from "./index";
import {
  brands,
  categories,
  perfumeDetails,
  productImages,
  productLooks,
  products,
  productVariants,
} from "./schema";
import { SEED_BRANDS, SEED_CATEGORIES, SEED_PRODUCTS, productSku, seedStock } from "./seed-data";

/** Medidas de las imágenes de prueba (public/productos/*.webp, ver scripts/products). */
export const PRODUCT_IMAGE_SIZE = { width: 1000, height: 1250 };

const DAY = 86_400_000;

/**
 * Carga el catálogo de ejemplo. Idempotente: si ya hay marcas, no hace nada.
 * Las fechas de creación son relativas a una fecha fija para que el seed sea reproducible.
 */
export async function seed(db: Database, now = new Date("2026-10-14T12:00:00-05:00")) {
  const existing = await db.select({ n: sql<number>`count(*)::int` }).from(brands);
  if ((existing[0]?.n ?? 0) > 0) return;

  await db.transaction(async (tx) => {
    const brandRows = await tx
      .insert(brands)
      .values([...SEED_BRANDS])
      .returning();
    const categoryRows = await tx
      .insert(categories)
      .values(SEED_CATEGORIES.map((c) => ({ ...c })))
      .returning();
    const brandId = new Map(brandRows.map((b) => [b.slug, b.id]));
    const categoryId = new Map(categoryRows.map((c) => [c.slug, c.id]));

    const productIds = new Map<string, string>();
    for (const [index, p] of SEED_PRODUCTS.entries()) {
      const created = new Date(now.getTime() - p.createdDaysAgo * DAY);
      const [row] = await tx
        .insert(products)
        .values({
          name: p.name,
          slug: p.slug,
          brandId: brandId.get(p.brand)!,
          categoryId: categoryId.get(p.category)!,
          gender: p.gender,
          description: p.description,
          priceCop: p.priceCop,
          compareAtCop: p.compareAtCop ?? null,
          tags: p.tags ?? [],
          status: p.status ?? "publicado",
          featured: p.featured ?? false,
          dropAt: p.dropAt ? new Date(p.dropAt) : null,
          salesCount: p.salesCount,
          createdAt: created,
          updatedAt: created,
        })
        .returning({ id: products.id });
      const id = row!.id;
      productIds.set(p.slug, id);

      await tx.insert(productVariants).values(
        p.colors.flatMap((color, ci) =>
          p.sizes.map((size, si) => {
            const sku = `${productSku(p.slug, color.name, size)}-${index}`;
            const low = p.lowStock?.[size];
            return {
              productId: id,
              size,
              colorName: color.name,
              colorHex: color.hex,
              sku,
              // Las tallas con poco stock solo aplican al primer color.
              stock: ci === 0 && low !== undefined ? low : seedStock(sku),
              position: ci * 100 + si,
            };
          }),
        ),
      );

      await tx.insert(productImages).values(
        [1, 2].map((n) => ({
          productId: id,
          url: `/productos/${p.slug}-${n}.webp`,
          alt:
            n === 1
              ? `${p.name}, vista principal sobre fondo blanco`
              : `${p.name}, detalle sobre fondo de color`,
          position: n - 1,
          ...PRODUCT_IMAGE_SIZE,
        })),
      );

      if (p.perfume) {
        await tx.insert(perfumeDetails).values({
          productId: id,
          concentration: p.perfume.concentration,
          ml: p.perfume.ml,
          olfactoryFamily: p.perfume.family,
          notesTop: p.perfume.top,
          notesHeart: p.perfume.heart,
          notesBase: p.perfume.base,
          longevityMinH: p.perfume.longevity[0],
          longevityMaxH: p.perfume.longevity[1],
          occasions: p.perfume.occasions,
        });
      }
    }

    const looks = SEED_PRODUCTS.flatMap((p) =>
      (p.looks ?? []).map((slug) => ({
        productId: productIds.get(p.slug)!,
        relatedId: productIds.get(slug)!,
      })),
    );
    if (looks.length) await tx.insert(productLooks).values(looks);
  });
}
