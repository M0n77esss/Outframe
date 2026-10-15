import { getCatalog } from "@/lib/catalog/queries";
import { searchCatalog } from "@/lib/catalog/search";

/** Búsqueda instantánea: GET /api/buscar?q=jordan → sugerencias de productos, marcas y categorías. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.slice(0, 80) ?? "";
  const catalog = await getCatalog();
  return Response.json(searchCatalog(catalog, q), {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=600" },
  });
}
