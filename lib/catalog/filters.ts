import type {
  CatalogFilters,
  CatalogProduct,
  Concentration,
  Facets,
  Gender,
  SortKey,
} from "./types";

const SORTS: SortKey[] = ["novedad", "mas-pedido", "precio-asc", "precio-desc"];
const GENDERS: Gender[] = ["hombre", "mujer", "unisex"];
const CONCENTRATIONS: Concentration[] = ["edt", "edp", "extrait", "parfum"];

export const SORT_LABELS: Record<SortKey, string> = {
  novedad: "Lo más nuevo",
  "mas-pedido": "Lo más pedido",
  "precio-asc": "Precio: menor a mayor",
  "precio-desc": "Precio: mayor a menor",
};

export const CONCENTRATION_LABELS: Record<Concentration, string> = {
  edt: "Eau de Toilette",
  edp: "Eau de Parfum",
  extrait: "Extrait",
  parfum: "Parfum",
};

export const GENDER_LABELS: Record<Gender, string> = {
  hombre: "Hombre",
  mujer: "Mujer",
  unisex: "Unisex",
};

/** Orden natural de tallas: letras de ropa en su orden, números de menor a mayor. */
const LETTER_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
export function compareSizes(a: string, b: string): number {
  const ia = LETTER_SIZES.indexOf(a);
  const ib = LETTER_SIZES.indexOf(b);
  if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  const na = parseFloat(a);
  const nb = parseFloat(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  return a.localeCompare(b, "es");
}

type Params = Record<string, string | string[] | undefined>;

function list(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value.join(",") : (value ?? "");
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 30);
}

function int(value: string | string[] | undefined): number | undefined {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isSafeInteger(n) && n >= 0 ? n : undefined;
}

/** Lee los filtros de la URL (?marca=nike,jordan&talla=42&orden=precio-asc). Ignora lo inválido. */
export function parseFilters(params: Params): CatalogFilters {
  const orden = (Array.isArray(params.orden) ? params.orden[0] : params.orden) as SortKey;
  const q = (Array.isArray(params.q) ? params.q[0] : params.q)?.trim().slice(0, 80);
  return {
    categoria: list(params.categoria),
    marca: list(params.marca),
    talla: list(params.talla),
    color: list(params.color),
    genero: list(params.genero).filter((g): g is Gender => GENDERS.includes(g as Gender)),
    familia: list(params.familia),
    concentracion: list(params.concentracion).filter((c): c is Concentration =>
      CONCENTRATIONS.includes(c as Concentration),
    ),
    min: int(params.min),
    max: int(params.max),
    orden: SORTS.includes(orden) ? orden : "novedad",
    q: q || undefined,
  };
}

/** Convierte filtros a query string estable (para enlaces y para el router). */
export function filtersToQuery(f: Partial<CatalogFilters>): string {
  const sp = new URLSearchParams();
  const put = (k: string, v: string[] | undefined) => v?.length && sp.set(k, v.join(","));
  put("categoria", f.categoria);
  put("marca", f.marca);
  put("talla", f.talla);
  put("color", f.color);
  put("genero", f.genero);
  put("familia", f.familia);
  put("concentracion", f.concentracion);
  if (f.min !== undefined) sp.set("min", String(f.min));
  if (f.max !== undefined) sp.set("max", String(f.max));
  if (f.orden && f.orden !== "novedad") sp.set("orden", f.orden);
  if (f.q) sp.set("q", f.q);
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export function activeFilterCount(f: CatalogFilters): number {
  return (
    f.categoria.length +
    f.marca.length +
    f.talla.length +
    f.color.length +
    f.genero.length +
    f.familia.length +
    f.concentracion.length +
    (f.min !== undefined || f.max !== undefined ? 1 : 0)
  );
}

/** Quita tildes y pasa a minúsculas, para buscar "perfumes arabes" = "Perfumes árabes". */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function matchesQuery(p: CatalogProduct, q: string): boolean {
  const haystack = normalize(
    [
      p.name,
      p.brand.name,
      p.category.name,
      p.gender,
      ...p.tags,
      ...(p.perfume
        ? [p.perfume.family, ...p.perfume.top, ...p.perfume.heart, ...p.perfume.base]
        : []),
      ...p.variants.map((v) => v.colorName),
    ].join(" "),
  );
  return normalize(q)
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

export function filterProducts(products: CatalogProduct[], f: CatalogFilters): CatalogProduct[] {
  const result = products.filter((p) => {
    if (f.categoria.length && !f.categoria.includes(p.category.slug)) return false;
    if (f.marca.length && !f.marca.includes(p.brand.slug)) return false;
    if (f.genero.length && !f.genero.includes(p.gender)) return false;
    if (f.min !== undefined && p.priceCop < f.min) return false;
    if (f.max !== undefined && p.priceCop > f.max) return false;
    if (f.familia.length && (!p.perfume || !f.familia.includes(p.perfume.family))) return false;
    if (
      f.concentracion.length &&
      (!p.perfume || !f.concentracion.includes(p.perfume.concentration))
    )
      return false;
    // Talla y color: debe existir una variante CON STOCK que cumpla ambos a la vez.
    if (f.talla.length || f.color.length) {
      const ok = p.variants.some(
        (v) =>
          v.stock > 0 &&
          (!f.talla.length || f.talla.includes(v.size)) &&
          (!f.color.length || f.color.includes(v.colorName)),
      );
      if (!ok) return false;
    }
    if (f.q && !matchesQuery(p, f.q)) return false;
    return true;
  });
  return sortProducts(result, f.orden);
}

export function sortProducts(products: CatalogProduct[], sort: SortKey): CatalogProduct[] {
  const copy = [...products];
  switch (sort) {
    case "precio-asc":
      return copy.sort((a, b) => a.priceCop - b.priceCop);
    case "precio-desc":
      return copy.sort((a, b) => b.priceCop - a.priceCop);
    case "mas-pedido":
      return copy.sort((a, b) => b.salesCount - a.salesCount);
    case "novedad":
      return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

function countBy<T>(items: T[], key: (item: T) => string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) for (const k of new Set(key(item))) map.set(k, (map.get(k) ?? 0) + 1);
  return map;
}

/** Opciones de filtro disponibles para un conjunto de productos (con su número de resultados). */
export function computeFacets(products: CatalogProduct[]): Facets {
  const categories = countBy(products, (p) => [p.category.slug]);
  const brands = countBy(products, (p) => [p.brand.slug]);
  const sizes = countBy(products, (p) => p.variants.filter((v) => v.stock > 0).map((v) => v.size));
  const colors = countBy(products, (p) => p.variants.map((v) => v.colorName));
  const genders = countBy(products, (p) => [p.gender]);
  const families = countBy(products, (p) => (p.perfume ? [p.perfume.family] : []));
  const concentrations = countBy(products, (p) => (p.perfume ? [p.perfume.concentration] : []));
  const colorHex = new Map(
    products.flatMap((p) => p.variants.map((v) => [v.colorName, v.colorHex] as const)),
  );
  const label = (slug: string, pick: (p: CatalogProduct) => { slug: string; name: string }) =>
    products.map(pick).find((x) => x.slug === slug)?.name ?? slug;
  const prices = products.map((p) => p.priceCop);

  return {
    categorias: [...categories].map(([value, count]) => ({
      value,
      count,
      label: label(value, (p) => p.category),
    })),
    marcas: [...brands]
      .map(([value, count]) => ({ value, count, label: label(value, (p) => p.brand) }))
      .sort((a, b) => a.label.localeCompare(b.label, "es")),
    tallas: [...sizes]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => compareSizes(a.value, b.value)),
    colores: [...colors]
      .map(([value, count]) => ({ value, count, hex: colorHex.get(value) ?? "#000" }))
      .sort((a, b) => b.count - a.count),
    generos: GENDERS.filter((g) => genders.has(g)).map((value) => ({
      value,
      count: genders.get(value)!,
    })),
    familias: [...families]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value.localeCompare(b.value, "es")),
    concentraciones: CONCENTRATIONS.filter((c) => concentrations.has(c)).map((value) => ({
      value,
      count: concentrations.get(value)!,
    })),
    precio: {
      min: prices.length ? Math.min(...prices) : 0,
      max: prices.length ? Math.max(...prices) : 0,
    },
  };
}
