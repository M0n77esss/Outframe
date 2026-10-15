import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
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

/* ───────────────────────────── CUENTAS (Fase 3) ───────────────────────────── */
// user_id es el id de Supabase Auth (uuid). No hay FK a auth.users para que el esquema funcione
// igual en PGlite; al borrar la cuenta se borran estas filas desde el servidor.

/** Datos del cliente. Se crea al terminar el registro (cuando acepta el tratamiento de datos). */
export const profiles = pgTable("profiles", {
  userId: uuid("user_id").primaryKey(),
  email: text("email").notNull(),
  fullName: text("full_name").notNull(),
  /** Celular colombiano, solo dígitos (10, empieza por 3). */
  phone: text("phone"),
  /** Cédula opcional, para la factura electrónica. */
  documentId: text("document_id"),
  /** Para el regalo de cumpleaños (Fase 5). */
  birthday: date("birthday"),
  usualSizeClothing: text("usual_size_clothing"),
  usualSizeShoes: text("usual_size_shoes"),
  welcomeSentAt: timestamp("welcome_sent_at", { withTimezone: true }),
  ...timestamps,
});

export const consentKindEnum = pgEnum("consent_kind", ["datos", "publicidad"]);

/**
 * Registro de consentimientos (Ley 1581 de 2012). Solo se insertan filas, nunca se editan:
 * el estado vigente de cada tipo es la fila más reciente. Guarda fecha y versión del texto.
 */
export const consents = pgTable(
  "consents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    kind: consentKindEnum("kind").notNull(),
    granted: boolean("granted").notNull(),
    version: text("version").notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("consents_user_idx").on(t.userId, t.kind, t.createdAt)],
);

/** Libreta de direcciones. Departamento y municipio con códigos DANE (lib/geo/colombia.json). */
export const addresses = pgTable(
  "addresses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    label: text("label").notNull(),
    recipient: text("recipient").notNull(),
    phone: text("phone").notNull(),
    departmentCode: text("department_code").notNull(),
    municipalityCode: text("municipality_code").notNull(),
    neighborhood: text("neighborhood").notNull(),
    addressLine: text("address_line").notNull(),
    notes: text("notes"),
    isDefault: boolean("is_default").notNull().default(false),
    ...timestamps,
  },
  (t) => [index("addresses_user_idx").on(t.userId)],
);

export const orderStatusEnum = pgEnum("order_status", [
  "pendiente_pago",
  "pagado",
  "preparando",
  "enviado",
  "entregado",
  "cancelado",
  "devuelto",
]);

/**
 * Pedidos. Base de la Fase 4 (checkout). Guarda una FOTO de la dirección y de los productos:
 * si luego cambia el catálogo, el pedido no cambia. user_id nulo = compra como invitado
 * (o cuenta borrada: el pedido se conserva por obligación contable, sin vínculo al cliente).
 */
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Número visible para el cliente, p. ej. OUT-2026-000123. */
    number: text("number").notNull().unique(),
    userId: uuid("user_id"),
    email: text("email").notNull(),
    status: orderStatusEnum("status").notNull().default("pendiente_pago"),
    subtotalCop: integer("subtotal_cop").notNull(),
    discountCop: integer("discount_cop").notNull().default(0),
    shippingCop: integer("shipping_cop").notNull().default(0),
    totalCop: integer("total_cop").notNull(),
    couponCode: text("coupon_code"),
    shippingAddress: jsonb("shipping_address").$type<OrderAddress>().notNull(),
    carrier: text("carrier"),
    trackingCode: text("tracking_code"),
    /** Pedido de prueba (creado desde las herramientas de desarrollo). */
    isTest: boolean("is_test").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("orders_user_idx").on(t.userId, t.createdAt),
    check(
      "orders_totals_valid",
      sql`${t.subtotalCop} >= 0 AND ${t.discountCop} >= 0 AND ${t.shippingCop} >= 0 AND ${t.totalCop} = ${t.subtotalCop} - ${t.discountCop} + ${t.shippingCop}`,
    ),
  ],
);

export type OrderAddress = {
  recipient: string;
  phone: string;
  department: string;
  municipality: string;
  neighborhood: string;
  addressLine: string;
  notes?: string | null;
};

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    productSlug: text("product_slug").notNull(),
    productName: text("product_name").notNull(),
    brandName: text("brand_name").notNull(),
    variantLabel: text("variant_label").notNull(),
    imageUrl: text("image_url"),
    unitPriceCop: integer("unit_price_cop").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    check("order_items_valid", sql`${t.unitPriceCop} >= 0 AND ${t.quantity} > 0`),
  ],
);

/** Historial de estados del pedido (para la línea de tiempo del seguimiento). */
export const orderEvents = pgTable(
  "order_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: orderStatusEnum("status").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId, t.createdAt)],
);

/** Lista de deseos. */
export const wishlistItems = pgTable(
  "wishlist_items",
  {
    userId: uuid("user_id").notNull(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })],
);
