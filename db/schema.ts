import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Esquema del catálogo. Dinero SIEMPRE en pesos colombianos enteros (integer), nunca float.
 * Las políticas RLS están en la migración 0001_rls.sql.
 */

export const genderEnum = pgEnum("gender", ["hombre", "mujer", "unisex"]);
export const productStatusEnum = pgEnum("product_status", ["borrador", "publicado"]);
export const concentrationEnum = pgEnum("perfume_concentration", [
  "edt",
  "edp",
  "extrait",
  "parfum",
]);
export const categoryKindEnum = pgEnum("category_kind", [
  "ropa",
  "sneakers",
  "accesorios",
  "perfume",
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const brands = pgTable("brands", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  ...timestamps,
});

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  kind: categoryKindEnum("kind").notNull(),
  position: integer("position").notNull().default(0),
  ...timestamps,
});

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "restrict" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    gender: genderEnum("gender").notNull(),
    description: text("description").notNull(),
    /** Precio actual en COP enteros. */
    priceCop: integer("price_cop").notNull(),
    /** Precio anterior (tachado). Nulo si no hay descuento. */
    compareAtCop: integer("compare_at_cop"),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    status: productStatusEnum("status").notNull().default("borrador"),
    featured: boolean("featured").notNull().default(false),
    /** Fecha de lanzamiento (drop). Antes de esa fecha se muestra con cuenta atrás y no se vende. */
    dropAt: timestamp("drop_at", { withTimezone: true }),
    /** Unidades vendidas (alimenta "Lo más pedido"; en la Fase 4 se actualiza con los pedidos). */
    salesCount: integer("sales_count").notNull().default(0),
    ...timestamps,
  },
  (t) => [
    index("products_category_idx").on(t.categoryId),
    index("products_brand_idx").on(t.brandId),
    index("products_status_idx").on(t.status),
    check("products_price_positive", sql`${t.priceCop} > 0`),
    check(
      "products_compare_at_gt_price",
      sql`${t.compareAtCop} IS NULL OR ${t.compareAtCop} > ${t.priceCop}`,
    ),
  ],
);

export const perfumeDetails = pgTable("perfume_details", {
  productId: uuid("product_id")
    .primaryKey()
    .references(() => products.id, { onDelete: "cascade" }),
  concentration: concentrationEnum("concentration").notNull(),
  ml: integer("ml").notNull(),
  olfactoryFamily: text("olfactory_family").notNull(),
  notesTop: text("notes_top").array().notNull(),
  notesHeart: text("notes_heart").array().notNull(),
  notesBase: text("notes_base").array().notNull(),
  /** Duración estimada en horas (mín. y máx.). */
  longevityMinH: integer("longevity_min_h").notNull(),
  longevityMaxH: integer("longevity_max_h").notNull(),
  occasions: text("occasions").array().notNull(),
});

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: text("size").notNull(),
    colorName: text("color_name").notNull(),
    colorHex: text("color_hex").notNull(),
    sku: text("sku").notNull().unique(),
    stock: integer("stock").notNull().default(0),
    position: integer("position").notNull().default(0),
    ...timestamps,
  },
  (t) => [
    index("variants_product_idx").on(t.productId),
    check("variants_stock_non_negative", sql`${t.stock} >= 0`),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt").notNull(),
    position: integer("position").notNull().default(0),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
  },
  (t) => [index("images_product_idx").on(t.productId)],
);

/** Productos que combinan entre sí para "Completa el look". */
export const productLooks = pgTable(
  "product_looks",
  {
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    relatedId: uuid("related_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.relatedId] })],
);

/** Suscriptores del newsletter (inserción pública vía servidor; lectura solo admin). */
export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  consentVersion: text("consent_version").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ───────────────────────────── CARRITO Y CUPONES (Fase 2) ───────────────────────────── */

export const couponTypeEnum = pgEnum("coupon_type", ["porcentaje", "valor"]);

/** Cupones de descuento. El valor es % (1–100) o COP enteros según el tipo. */
export const coupons = pgTable(
  "coupons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Código en mayúsculas, sin espacios. */
    code: text("code").notNull().unique(),
    type: couponTypeEnum("type").notNull(),
    value: integer("value").notNull(),
    /** Subtotal mínimo de productos (COP) para aplicarlo. */
    minSubtotalCop: integer("min_subtotal_cop").notNull().default(0),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    /** Usos máximos en total. Nulo = ilimitado. Los usos se cuentan al pagar (Fase 4). */
    maxUses: integer("max_uses"),
    uses: integer("uses").notNull().default(0),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check("coupons_value_positive", sql`${t.value} > 0`),
    check("coupons_percent_max", sql`${t.type} <> 'porcentaje' OR ${t.value} <= 100`),
  ],
);

/**
 * Carrito guardado de un usuario con sesión (los invitados lo guardan en localStorage).
 * user_id es el id de Supabase Auth (texto). Un carrito por usuario.
 */
export const carts = pgTable("carts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().unique(),
  couponCode: text("coupon_code"),
  sampleVariantId: uuid("sample_variant_id").references(() => productVariants.id, {
    onDelete: "set null",
  }),
  ...timestamps,
});

export const cartItems = pgTable(
  "cart_items",
  {
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull(),
    savedForLater: boolean("saved_for_later").notNull().default(false),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.cartId, t.variantId] }),
    check("cart_items_quantity_positive", sql`${t.quantity} > 0`),
  ],
);
