import { getCatalog } from "@/lib/catalog/queries";
import { searchCatalog } from "@/lib/catalog/search";
import { paramsOf, searchSchema } from "@/lib/security/params";

/** Búsqueda instantánea: GET /api/buscar?q=jordan → sugerencias de productos, marcas y categorías. */
export async function GET(request: Request) {
  const p = searchSchema.safeParse(paramsOf(request.url));
  if (!p.success) return Response.json({ error: "Datos inválidos." }, { status: 400 });
  const { q } = p.data;
  const catalog = await getCatalog();
  return Response.json(searchCatalog(catalog, q), {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=600" },
  });
}
