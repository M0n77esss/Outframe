/** Tipos del carrito compartidos entre cliente y servidor (sin dependencias). */

/** Lo que guarda el cliente: solo identificadores y cantidades. Nunca precios. */
export type CartLineInput = {
  variantId: string;
  quantity: number;
  savedForLater?: boolean;
  /** Precio que el cliente vio la última vez (para avisar si cambió). No decide nada. */
  seenPriceCop?: number;
};

export type CartInput = {
  lines: CartLineInput[];
  couponCode?: string | null;
  sampleVariantId?: string | null;
};

/** Datos frescos de una variante leídos de la base de datos en el servidor. */
export type VariantInfo = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  brand: string;
  kind: "ropa" | "sneakers" | "accesorios" | "perfume";
  size: string;
  colorName: string;
  colorHex: string;
  priceCop: number;
  compareAtCop: number | null;
  stock: number;
  image: string;
  imageAlt: string;
  /** Producto publicado y ya a la venta (no es un drop futuro). */
  purchasable: boolean;
};

export type CouponInfo = {
  code: string;
  type: "porcentaje" | "valor";
  value: number;
  minSubtotalCop: number;
  startsAt: Date | null;
  endsAt: Date | null;
  maxUses: number | null;
  uses: number;
  active: boolean;
};

export type PricedLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  brand: string;
  kind: VariantInfo["kind"];
  image: string;
  imageAlt: string;
  size: string;
  colorName: string;
  colorHex: string;
  unitPriceCop: number;
  compareAtCop: number | null;
  quantity: number;
  lineTotalCop: number;
  stock: number;
  maxQuantity: number;
  /** Otras tallas del mismo producto y color, para cambiar la talla desde el carrito. */
  sizes: { variantId: string; size: string; stock: number }[];
};

export type CartNotice = {
  kind: "precio" | "stock" | "agotado" | "no-disponible" | "cupon" | "muestra";
  message: string;
  variantId?: string;
};

export type SampleOption = { variantId: string; name: string; brand: string; image: string };

export type PricedCart = {
  lines: PricedLine[];
  saved: PricedLine[];
  notices: CartNotice[];
  itemCount: number;
  subtotalCop: number;
  discountCop: number;
  totalCop: number;
  coupon: { code: string; label: string } | null;
  couponError: string | null;
  shipping: { freeFromCop: number; missingCop: number; progress: number; free: boolean };
  sample: {
    thresholdCop: number;
    eligible: boolean;
    missingCop: number;
    options: SampleOption[];
    selected: SampleOption | null;
  };
  /** Vista previa de puntos Outspace (regla de la Fase 5). */
  points: number;
  /** Las líneas normalizadas que el cliente debe guardar (cantidades ajustadas, etc.). */
  normalized: CartInput;
};

export type CartSettings = {
  freeShippingFromCop: number;
  sampleFromCop: number;
  /** COP por cada punto ganado (1 punto por cada $ 1.000). */
  copPerPoint: number;
  /** Multiplicador del nivel del cliente (Despegue = 1). */
  tierMultiplier: number;
  maxPerLine: number;
};

export const DEFAULT_CART_SETTINGS: CartSettings = {
  freeShippingFromCop: 250000,
  sampleFromCop: 150000,
  copPerPoint: 1000,
  tierMultiplier: 1,
  maxPerLine: 10,
};
