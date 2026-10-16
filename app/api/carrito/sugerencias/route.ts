import { sortProducts } from "@/lib/catalog/filters";
import { getCatalog } from "@/lib/catalog/queries";
import { paramsOf, suggestionsSchema } from "@/lib/security/params";

/**
 * GET /api/carrito/sugerencias?productos=id1,id2 → "Completa el look": hasta 3 productos de los
 * tipos que aún no tienes (ropa, sneaker, perfume), priorizando los que eligió el equipo.
 * Los precios aquí son solo vitrina: al añadir, el carrito se cotiza de nuevo en el servidor.
 */
export async function GET(request: Request) {
  const p = suggestionsSchema.safeParse(paramsOf(request.url));
  if (!p.success) return Response.json({ error: "Datos inválidos." }, { status: 400 });
  const ids = new Set(p.data.productos);
  const catalog = await getCatalog();
  const inCart = catalog.filter((p) => ids.has(p.id));
  const kinds = new Set(inCart.map((p) => p.category.kind));
  const pool = catalog.filter(
    (p) =>
      !ids.has(p.id) &&
      !p.badges.upcoming &&
      !p.badges.soldOut &&
      p.variants.some((v) => v.stock > 0),
  );

  const curated = inCart.flatMap((p) => p.looks).map((slug) => pool.find((x) => x.slug === slug));
  const picked = [...new Set(curated.filter(Boolean))].slice(0, 3) as typeof pool;
  for (const kind of ["sneakers", "ropa", "perfume"] as const) {
    if (picked.length >= 3) break;
    if (kinds.has(kind) || picked.some((x) => x.category.kind === kind)) continue;
    const best = sortProducts(
      pool.filter((x) => x.category.kind === kind),
      "mas-pedido",
    )[0];
    if (best) picked.push(best);
  }

  return Response.json(
    picked.map((p) => {
      const variant = p.variants.find((v) => v.stock > 0)!;
      const sizes = new Set(p.variants.map((v) => v.size));
      return {
        slug: p.slug,
        name: p.name,
        brand: p.brand.name,
        priceCop: p.priceCop,
        image: p.images[0]?.url ?? "",
        // Si tiene una sola talla se puede añadir directo; si no, se elige en la ficha.
        quickAddVariantId: sizes.size === 1 ? variant.id : null,
      };
    }),
    { headers: { "Cache-Control": "private, max-age=60" } },
  );
}
