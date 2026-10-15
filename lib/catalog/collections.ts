import type { CatalogProduct } from "./types";

/** Colecciones con URL propia (en español). Cada una es un filtro base sobre el catálogo. */
export type Collection = {
  path: string;
  title: string;
  kicker: string;
  /** Titular gigante de la cabecera; la palabra en `accent` va en azul. */
  headline: [string, string];
  description: string;
  /** Muestra filtros de perfume (familia olfativa y concentración). */
  perfume: boolean;
  /** Muestra filtro de género. */
  genderFilter: boolean;
  /** Muestra filtro de categoría. */
  categoryFilter: boolean;
  match: (p: CatalogProduct) => boolean;
};

export const COLLECTIONS = {
  tienda: {
    path: "/tienda",
    title: "Toda la tienda",
    kicker: "Catálogo completo",
    headline: ["Todo lo que", "sale."],
    description:
      "Ropa urbana, sneakers, accesorios y perfumes 100 % originales. Filtra, ordena y encuentra lo tuyo.",
    perfume: false,
    genderFilter: true,
    categoryFilter: true,
    match: () => true,
  },
  hombre: {
    path: "/hombre",
    title: "Hombre",
    kicker: "Para él",
    headline: ["Hombre", "en salida."],
    description: "Sneakers, ropa y perfumes para hombre. Originales y con envío a toda Colombia.",
    perfume: false,
    genderFilter: false,
    categoryFilter: true,
    match: (p) => p.gender === "hombre" || p.gender === "unisex",
  },
  mujer: {
    path: "/mujer",
    title: "Mujer",
    kicker: "Para ella",
    headline: ["Mujer", "sin frenos."],
    description: "Sneakers, ropa y perfumes para mujer. Originales y con envío a toda Colombia.",
    perfume: false,
    genderFilter: false,
    categoryFilter: true,
    match: (p) => p.gender === "mujer" || p.gender === "unisex",
  },
  sneakers: {
    path: "/sneakers",
    title: "Sneakers",
    kicker: "Para pisar fuerte",
    headline: ["Pisa", "fuerte."],
    description: "Jordan, Nike, Adidas, New Balance. Sneakers originales con caja y etiquetas.",
    perfume: false,
    genderFilter: true,
    categoryFilter: false,
    match: (p) => p.category.slug === "sneakers",
  },
  perfumesArabes: {
    path: "/perfumes/arabes",
    title: "Perfumes árabes",
    kicker: "Estela que se queda",
    headline: ["Perfumes", "árabes."],
    description:
      "Lattafa, Armaf, Afnan, Rasasi. Perfumes árabes originales con estela intensa y gran duración.",
    perfume: true,
    genderFilter: true,
    categoryFilter: false,
    match: (p) => p.category.slug === "perfumes-arabes",
  },
  perfumesDisenador: {
    path: "/perfumes/disenador",
    title: "Perfumes de diseñador",
    kicker: "Los clásicos",
    headline: ["Perfumes de", "diseñador."],
    description:
      "Dior, Versace, Carolina Herrera, YSL. Perfumes de diseñador originales y sellados.",
    perfume: true,
    genderFilter: true,
    categoryFilter: false,
    match: (p) => p.category.slug === "perfumes-disenador",
  },
  buscar: {
    path: "/buscar",
    title: "Búsqueda",
    kicker: "Resultados",
    headline: ["Lo que", "buscas."],
    description: "Resultados de tu búsqueda en todo el catálogo. Afina con los filtros.",
    perfume: false,
    genderFilter: true,
    categoryFilter: true,
    match: () => true,
  },
} satisfies Record<string, Collection>;

export type CollectionKey = keyof typeof COLLECTIONS;
