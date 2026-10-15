import { describe, expect, it } from "vitest";
import {
  compareSizes,
  computeFacets,
  filterProducts,
  filtersToQuery,
  normalize,
  parseFilters,
} from "./filters";
import { searchCatalog } from "./search";
import type { CatalogProduct } from "./types";

function product(over: Partial<CatalogProduct> & Pick<CatalogProduct, "slug">): CatalogProduct {
  return {
    id: over.slug,
    name: over.slug,
    brand: { slug: "nike", name: "Nike" },
    category: { slug: "sneakers", name: "Sneakers", kind: "sneakers" },
    gender: "unisex",
    description: "",
    priceCop: 100000,
    compareAtCop: null,
    tags: [],
    featured: false,
    dropAt: null,
    salesCount: 0,
    createdAt: "2026-10-01T00:00:00.000Z",
    images: [{ url: "/x.webp", alt: "x", width: 1, height: 1 }],
    variants: [{ id: "v", size: "42", colorName: "Negro", colorHex: "#000", sku: "s", stock: 3 }],
    perfume: null,
    looks: [],
    badges: { isNew: false, lastSizes: false, soldOut: false, upcoming: false },
    ...over,
  };
}

const CATALOG = [
  product({
    slug: "aj1",
    name: "Air Jordan 1",
    brand: { slug: "jordan", name: "Jordan" },
    priceCop: 689900,
    salesCount: 200,
    gender: "hombre",
    createdAt: "2026-10-10T00:00:00Z",
  }),
  product({
    slug: "dunk",
    name: "Nike Dunk Low",
    priceCop: 649900,
    salesCount: 300,
    variants: [
      { id: "a", size: "40", colorName: "Blanco", colorHex: "#fff", sku: "a", stock: 0 },
      { id: "b", size: "42", colorName: "Negro", colorHex: "#000", sku: "b", stock: 2 },
    ],
  }),
  product({
    slug: "khamrah",
    name: "Lattafa Khamrah",
    brand: { slug: "lattafa", name: "Lattafa" },
    category: { slug: "perfumes-arabes", name: "Perfumes árabes", kind: "perfume" },
    priceCop: 239900,
    salesCount: 400,
    variants: [
      { id: "k", size: "100 ml", colorName: "Ámbar", colorHex: "#b55", sku: "k", stock: 5 },
    ],
    perfume: {
      concentration: "edp",
      ml: 100,
      family: "Ámbar especiado",
      top: ["Canela"],
      heart: ["Dátiles"],
      base: ["Vainilla"],
      longevityMinH: 8,
      longevityMaxH: 10,
      occasions: ["Noche"],
    },
  }),
];

describe("parseFilters / filtersToQuery", () => {
  it("lee listas separadas por comas e ignora valores inválidos", () => {
    const f = parseFilters({
      marca: "nike,jordan",
      genero: "hombre,alien",
      orden: "x",
      min: "-5",
      max: "300000",
    });
    expect(f.marca).toEqual(["nike", "jordan"]);
    expect(f.genero).toEqual(["hombre"]);
    expect(f.orden).toBe("novedad");
    expect(f.min).toBeUndefined();
    expect(f.max).toBe(300000);
  });

  it("ida y vuelta: los filtros sobreviven a la URL", () => {
    const f = parseFilters({ marca: "nike", talla: "42", orden: "precio-asc" });
    expect(
      parseFilters(Object.fromEntries(new URLSearchParams(filtersToQuery(f).slice(1)))),
    ).toEqual(f);
  });

  it("orden por defecto no ensucia la URL", () => {
    expect(filtersToQuery(parseFilters({}))).toBe("");
  });
});

describe("filterProducts", () => {
  it("filtra por marca y ordena por precio", () => {
    const f = parseFilters({ marca: "nike,jordan", orden: "precio-asc" });
    expect(filterProducts(CATALOG, f).map((p) => p.slug)).toEqual(["dunk", "aj1"]);
  });

  it("talla + color exigen una variante con stock que cumpla ambos", () => {
    expect(filterProducts(CATALOG, parseFilters({ talla: "40" })).map((p) => p.slug)).toEqual([]);
    expect(
      filterProducts(CATALOG, parseFilters({ talla: "42", color: "Negro" }))
        .map((p) => p.slug)
        .sort(),
    ).toEqual(["aj1", "dunk"]);
  });

  it("filtra perfumes por familia y concentración", () => {
    expect(
      filterProducts(CATALOG, parseFilters({ concentracion: "edp" })).map((p) => p.slug),
    ).toEqual(["khamrah"]);
    expect(
      filterProducts(CATALOG, parseFilters({ familia: "Ámbar especiado" })).map((p) => p.slug),
    ).toEqual(["khamrah"]);
  });

  it("rango de precio en COP enteros", () => {
    expect(filterProducts(CATALOG, parseFilters({ max: "300000" })).map((p) => p.slug)).toEqual([
      "khamrah",
    ]);
  });

  it("'lo más pedido' ordena por ventas", () => {
    expect(
      filterProducts(CATALOG, parseFilters({ orden: "mas-pedido" })).map((p) => p.slug),
    ).toEqual(["khamrah", "dunk", "aj1"]);
  });
});

describe("computeFacets", () => {
  it("solo cuenta tallas con stock y ordena tallas de forma natural", () => {
    const facets = computeFacets(CATALOG);
    expect(facets.tallas.map((t) => t.value)).toEqual(["42", "100 ml"]);
    expect(facets.precio).toEqual({ min: 239900, max: 689900 });
    expect(facets.marcas.map((m) => m.label)).toEqual(["Jordan", "Lattafa", "Nike"]);
  });

  it("compareSizes respeta XS < S < M < L < XL y números", () => {
    expect(["L", "S", "XL", "M"].sort(compareSizes)).toEqual(["S", "M", "L", "XL"]);
    expect(["44", "38", "40"].sort(compareSizes)).toEqual(["38", "40", "44"]);
  });
});

describe("búsqueda", () => {
  it("ignora tildes y mayúsculas", () => {
    expect(normalize("Perfumes ÁRABES")).toBe("perfumes arabes");
    expect(searchCatalog(CATALOG, "arabes").products.map((p) => p.slug)).toEqual(["khamrah"]);
  });

  it("encuentra por notas olfativas y sugiere la marca", () => {
    const r = searchCatalog(CATALOG, "vainilla");
    expect(r.products.map((p) => p.slug)).toEqual(["khamrah"]);
    expect(searchCatalog(CATALOG, "jordan").links).toContainEqual({
      href: "/tienda?marca=jordan",
      label: "Jordan",
      kind: "marca",
    });
  });

  it("no busca con menos de 2 letras", () => {
    expect(searchCatalog(CATALOG, "a").total).toBe(0);
  });
});
