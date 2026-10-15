import { matchesQuery, normalize } from "./filters";
import type { CatalogProduct } from "./types";

export type SearchSuggestion = {
  products: {
    slug: string;
    name: string;
    brand: string;
    priceCop: number;
    image: string;
    imageAlt: string;
  }[];
  links: { href: string; label: string; kind: "marca" | "categoria" }[];
  total: number;
};

const CATEGORY_PATHS: Record<string, string> = {
  sneakers: "/sneakers",
  "perfumes-arabes": "/perfumes/arabes",
  "perfumes-disenador": "/perfumes/disenador",
};

/**
 * Sugerencias de búsqueda instantánea: productos que contienen todos los términos (sin importar
 * tildes) y atajos a marcas o categorías cuyo nombre coincide. Prioriza coincidencias en el nombre.
 */
export function searchCatalog(
  products: CatalogProduct[],
  query: string,
  limit = 6,
): SearchSuggestion {
  const q = normalize(query.trim());
  if (q.length < 2) return { products: [], links: [], total: 0 };

  const matches = products.filter((p) => matchesQuery(p, q));
  const score = (p: CatalogProduct) =>
    (normalize(p.name).startsWith(q) ? 3 : 0) +
    (normalize(p.name).includes(q) ? 2 : 0) +
    (normalize(p.brand.name).includes(q) ? 1 : 0) +
    p.salesCount / 1000;
  matches.sort((a, b) => score(b) - score(a));

  const links: SearchSuggestion["links"] = [];
  const seen = new Set<string>();
  for (const p of products) {
    if (normalize(p.brand.name).includes(q) && !seen.has(`m:${p.brand.slug}`)) {
      seen.add(`m:${p.brand.slug}`);
      links.push({ href: `/tienda?marca=${p.brand.slug}`, label: p.brand.name, kind: "marca" });
    }
    if (normalize(p.category.name).includes(q) && !seen.has(`c:${p.category.slug}`)) {
      seen.add(`c:${p.category.slug}`);
      links.push({
        href: CATEGORY_PATHS[p.category.slug] ?? `/tienda?categoria=${p.category.slug}`,
        label: p.category.name,
        kind: "categoria",
      });
    }
  }

  return {
    products: matches.slice(0, limit).map((p) => ({
      slug: p.slug,
      name: p.name,
      brand: p.brand.name,
      priceCop: p.priceCop,
      image: p.images[0]?.url ?? "",
      imageAlt: p.images[0]?.alt ?? p.name,
    })),
    links: links.slice(0, 4),
    total: matches.length,
  };
}
