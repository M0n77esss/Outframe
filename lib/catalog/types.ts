export type Gender = "hombre" | "mujer" | "unisex";
export type CategoryKind = "ropa" | "sneakers" | "accesorios" | "perfume";
export type Concentration = "edt" | "edp" | "extrait" | "parfum";

export type CatalogImage = { url: string; alt: string; width: number; height: number };

export type CatalogVariant = {
  id: string;
  size: string;
  colorName: string;
  colorHex: string;
  sku: string;
  stock: number;
};

export type CatalogPerfume = {
  concentration: Concentration;
  ml: number;
  family: string;
  top: string[];
  heart: string[];
  base: string[];
  longevityMinH: number;
  longevityMaxH: number;
  occasions: string[];
};

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  brand: { slug: string; name: string };
  category: { slug: string; name: string; kind: CategoryKind };
  gender: Gender;
  description: string;
  /** COP enteros, calculados en el servidor. */
  priceCop: number;
  compareAtCop: number | null;
  tags: string[];
  featured: boolean;
  /** ISO. Si está en el futuro, el producto es un drop que aún no se vende. */
  dropAt: string | null;
  salesCount: number;
  createdAt: string;
  images: CatalogImage[];
  variants: CatalogVariant[];
  perfume: CatalogPerfume | null;
  looks: string[];
  /** Etiquetas calculadas: nuevo (≤ 30 días), últimas tallas, agotado, próximo drop. */
  badges: { isNew: boolean; lastSizes: boolean; soldOut: boolean; upcoming: boolean };
};

export type Category = { slug: string; name: string; kind: CategoryKind };
export type Brand = { slug: string; name: string };

export type SortKey = "novedad" | "mas-pedido" | "precio-asc" | "precio-desc";

export type CatalogFilters = {
  categoria: string[];
  marca: string[];
  talla: string[];
  color: string[];
  genero: Gender[];
  familia: string[];
  concentracion: Concentration[];
  min?: number;
  max?: number;
  orden: SortKey;
  q?: string;
};

export type Facets = {
  categorias: { value: string; label: string; count: number }[];
  marcas: { value: string; label: string; count: number }[];
  tallas: { value: string; count: number }[];
  colores: { value: string; hex: string; count: number }[];
  generos: { value: Gender; count: number }[];
  familias: { value: string; count: number }[];
  concentraciones: { value: Concentration; count: number }[];
  precio: { min: number; max: number };
};
