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
  uniqueIndex,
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
  "rechazado",
  "reembolsado",
]);

export const paymentProviderEnum = pgEnum("payment_provider", ["wompi", "mercadopago"]);

/**
 * Pedidos. Base de la Fase 4 (checkout). Guarda una FOTO de la dirección y de los productos:
 * si luego cambia el catálogo, el pedido no cambia. user_id nulo = compra como invitado
 * (o cuenta borrada: el pedido se conserva por obligación contable, sin vínculo al cliente).
 */
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Número visible para el cliente: OUT-000123 (secuencia order_number_seq). PRUEBA-… en pruebas. */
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
    /* ── Checkout (Fase 4) ── */
    customerName: text("customer_name"),
    customerPhone: text("customer_phone"),
    /** Cédula para la factura electrónica (opcional). */
    customerDocument: text("customer_document"),
    shippingZone: text("shipping_zone"),
    shippingDaysMin: integer("shipping_days_min"),
    shippingDaysMax: integer("shipping_days_max"),
    /** Puntos que ganará cuando el pago se confirme (se anotan en loyalty_ledger como pendientes). */
    pointsPreview: integer("points_preview").notNull().default(0),
    /** Puntos usados como descuento (Outspace Club) y su valor en COP. */
    pointsRedeemed: integer("points_redeemed").notNull().default(0),
    pointsDiscountCop: integer("points_discount_cop").notNull().default(0),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    paymentProvider: paymentProviderEnum("payment_provider"),
    /** Id de la transacción/pago en la pasarela (cuando llega el webhook). */
    paymentId: text("payment_id"),
    /** Stock apartado hasta esta hora; si el pago no llega, se libera. */
    reservedUntil: timestamp("reserved_until", { withTimezone: true }),
    stockReleasedAt: timestamp("stock_released_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    /** Llave para ver el resultado del pedido sin sesión (compras como invitado). */
    accessToken: text("access_token"),
    termsVersion: text("terms_version"),
    termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("orders_user_idx").on(t.userId, t.createdAt),
    index("orders_reserved_idx").on(t.status, t.reservedUntil),
    check(
      "orders_totals_valid",
      sql`${t.subtotalCop} >= 0 AND ${t.discountCop} >= 0 AND ${t.shippingCop} >= 0 AND ${t.pointsDiscountCop} >= 0 AND ${t.totalCop} = ${t.subtotalCop} - ${t.discountCop} - ${t.pointsDiscountCop} + ${t.shippingCop}`,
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

/* ───────────────────────────── CHECKOUT Y PAGOS (Fase 4) ───────────────────────────── */

/**
 * Tarifas de envío por zona (editables desde el admin en la Fase 6). La zona se elige por el
 * código DANE del municipio; "resto" es la zona por defecto (municipalities vacío).
 */
export const shippingRates = pgTable(
  "shipping_rates",
  {
    zone: text("zone").primaryKey(),
    label: text("label").notNull(),
    priceCop: integer("price_cop").notNull(),
    daysMin: integer("days_min").notNull(),
    daysMax: integer("days_max").notNull(),
    /** Códigos DANE de municipio que entran en esta zona. */
    municipalities: jsonb("municipalities").$type<string[]>().notNull().default([]),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [
    check(
      "shipping_rates_valid",
      sql`${t.priceCop} >= 0 AND ${t.daysMin} > 0 AND ${t.daysMax} >= ${t.daysMin}`,
    ),
  ],
);

/**
 * Eventos de las pasarelas (webhooks). (provider, event_key) es único: si el mismo evento llega
 * dos veces, el segundo no hace nada (idempotencia). Se guarda también lo que se rechazó.
 */
export const paymentEvents = pgTable(
  "payment_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    provider: paymentProviderEnum("provider").notNull(),
    eventKey: text("event_key").notNull(),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    reference: text("reference"),
    paymentId: text("payment_id"),
    status: text("status"),
    amountCop: integer("amount_cop"),
    verified: boolean("verified").notNull(),
    /** Qué se hizo: aplicado, ignorado (repetido o sin cambio), rechazado (firma o monto). */
    outcome: text("outcome").notNull(),
    payload: jsonb("payload").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("payment_events_key_idx").on(t.provider, t.eventKey),
    index("payment_events_order_idx").on(t.orderId),
  ],
);

/* ───────────────────────────── OUTSPACE CLUB (Fase 5) ───────────────────────────── */

/** Reglas del programa (una fila, clave "default"). Las edita el admin (Fase 6). */
export const loyaltySettings = pgTable("loyalty_settings", {
  key: text("key").primaryKey(),
  settings: jsonb("settings").$type<LoyaltySettingsJson>().notNull(),
  updatedBy: uuid("updated_by"),
  ...timestamps,
});
type LoyaltySettingsJson = import("@/lib/loyalty/rules").LoyaltySettings;

export const tierEnum = pgEnum("loyalty_tier", ["despegue", "orbita", "galaxia"]);

/** Socio del club: número OUT-XXXX-XXXX y nivel actual (se recalcula a diario y al pagar). */
export const loyaltyMembers = pgTable("loyalty_members", {
  userId: uuid("user_id").primaryKey(),
  memberNumber: text("member_number").notNull().unique(),
  tier: tierEnum("tier").notNull().default("despegue"),
  /** Compras de los últimos 12 meses (COP) usadas en el último cálculo del nivel. */
  spentLast12mCop: integer("spent_last_12m_cop").notNull().default(0),
  /** Último nivel que el cliente vio en su tarjeta (para la animación de subir de nivel). */
  seenTier: tierEnum("seen_tier").notNull().default("despegue"),
  ...timestamps,
});

export const ledgerTypeEnum = pgEnum("loyalty_entry_type", [
  "pendiente",
  "ganado",
  "canjeado",
  "caducado",
  "anulado",
  "ajuste",
]);

/**
 * Libro contable de puntos. INALTERABLE: solo se insertan filas (un trigger bloquea UPDATE y
 * DELETE; ver 0009). El saldo se calcula desde aquí (lib/loyalty/rules.ts → computeBalance).
 */
export const loyaltyLedger = pgTable(
  "loyalty_ledger",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    type: ledgerTypeEnum("type").notNull(),
    /** Con signo: + suma, − resta. */
    points: integer("points").notNull(),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    /** Entrada relacionada (el pendiente que se libera o se anula, el lote que caduca…). */
    relatedId: uuid("related_id"),
    reason: text("reason").notNull(),
    /** Lotes positivos: cuándo caducan. */
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    /** Ajustes manuales: quién lo hizo. */
    createdBy: uuid("created_by"),
    /** Evita duplicados (p. ej. "pendiente:<pedido>", "bono:registro"). */
    dedupeKey: text("dedupe_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("loyalty_ledger_user_idx").on(t.userId, t.createdAt),
    uniqueIndex("loyalty_ledger_dedupe_idx").on(t.userId, t.dedupeKey),
    check("loyalty_ledger_points_nonzero", sql`${t.points} <> 0`),
  ],
);

/** Avisos ya enviados (p. ej. "caducan en 30 días" por lote), para no repetirlos. */
export const loyaltyNotices = pgTable(
  "loyalty_notices",
  {
    userId: uuid("user_id").notNull(),
    key: text("key").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.key] })],
);

/* ───────────────────────────── ADMIN (Fase 6) ───────────────────────────── */

export const staffRoleEnum = pgEnum("staff_role", ["admin"]);

/** Equipo con acceso al panel /admin. El rol se comprueba en el servidor y con RLS (es_admin()). */
export const staff = pgTable("staff", {
  userId: uuid("user_id").primaryKey(),
  email: text("email").notNull(),
  role: staffRoleEnum("role").notNull().default("admin"),
  createdBy: uuid("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Ajustes de la tienda editables desde el admin (p. ej. "tienda" → umbral de envío gratis). */
export const storeSettings = pgTable("store_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedBy: uuid("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Registro de lo que hace el equipo en el admin: quién, qué y cuándo. Solo inserciones. */
export const adminAudit = pgTable(
  "admin_audit",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    adminId: uuid("admin_id").notNull(),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    detail: jsonb("detail"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("admin_audit_entity_idx").on(t.entity, t.entityId, t.createdAt)],
);

/**
 * Límite de intentos por ventana fija (login, cupones, webhooks…). La clave lleva el motivo y un
 * hash del IP o del correo, nunca el dato en claro. Solo la usa el servidor (RLS sin políticas).
 */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
    count: integer("count").notNull().default(0),
  },
  (t) => [index("rate_limits_window_idx").on(t.windowStart)],
);
