/**
 * Datos de ejemplo del catálogo (Fase 1). Precios en COP enteros, aproximados al mercado colombiano.
 * Las imágenes son ilustraciones de prueba generadas por scripts/products/build-images.ts
 * (se reemplazan por fotos reales desde el admin en la Fase 6).
 */

export type ArtKind =
  | "sneaker-alta"
  | "sneaker-baja"
  | "sneaker-runner"
  | "hoodie"
  | "crewneck"
  | "camiseta"
  | "chaqueta"
  | "jogger"
  | "cargo"
  | "short"
  | "gorra"
  | "bolso"
  | "perfume-rect"
  | "perfume-redondo"
  | "perfume-alto"
  | "perfume-facetado";

export type SeedColor = { name: string; hex: string };

export type SeedPerfume = {
  concentration: "edt" | "edp" | "extrait" | "parfum";
  ml: number;
  family: string;
  top: string[];
  heart: string[];
  base: string[];
  longevity: [number, number];
  occasions: string[];
};

export type SeedProduct = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  gender: "hombre" | "mujer" | "unisex";
  description: string;
  priceCop: number;
  compareAtCop?: number;
  tags?: string[];
  featured?: boolean;
  /** ISO con zona horaria de Colombia. */
  dropAt?: string;
  salesCount: number;
  /** Hace cuántos días entró al catálogo (para "[ NUEVO ]"). */
  createdDaysAgo: number;
  status?: "borrador" | "publicado";
  colors: SeedColor[];
  sizes: string[];
  /** Stock fijo para todas las variantes (los productos que usan las pruebas E2E de compra). */
  stock?: number;
  /** Tallas agotadas o con poco stock, para probar "[ ÚLTIMAS TALLAS ]". */
  lowStock?: Record<string, number>;
  art: { kind: ArtKind; main: string; accent: string; detail?: string };
  perfume?: SeedPerfume;
  looks?: string[];
};

export const SEED_BRANDS = [
  { slug: "nike", name: "Nike" },
  { slug: "jordan", name: "Jordan" },
  { slug: "adidas", name: "Adidas" },
  { slug: "new-balance", name: "New Balance" },
  { slug: "lattafa", name: "Lattafa" },
  { slug: "armaf", name: "Armaf" },
  { slug: "afnan", name: "Afnan" },
  { slug: "rasasi", name: "Rasasi" },
  { slug: "dior", name: "Dior" },
  { slug: "versace", name: "Versace" },
  { slug: "carolina-herrera", name: "Carolina Herrera" },
  { slug: "yves-saint-laurent", name: "Yves Saint Laurent" },
  { slug: "jean-paul-gaultier", name: "Jean Paul Gaultier" },
] as const;

export const SEED_CATEGORIES = [
  { slug: "ropa", name: "Ropa", kind: "ropa", position: 1 },
  { slug: "sneakers", name: "Sneakers", kind: "sneakers", position: 2 },
  { slug: "accesorios", name: "Accesorios", kind: "accesorios", position: 3 },
  { slug: "perfumes-arabes", name: "Perfumes árabes", kind: "perfume", position: 4 },
  { slug: "perfumes-disenador", name: "Perfumes de diseñador", kind: "perfume", position: 5 },
] as const;

const TALLAS_SNEAKER = ["38", "39", "40", "41", "42", "43", "44"];
const TALLAS_SNEAKER_MUJER = ["35", "36", "37", "38", "39", "40"];
const TALLAS_ROPA = ["S", "M", "L", "XL"];
const TALLAS_ROPA_MUJER = ["XS", "S", "M", "L"];

const NEGRO = { name: "Negro", hex: "#111111" };
const BLANCO = { name: "Blanco", hex: "#F4F4F4" };
const GRIS = { name: "Gris", hex: "#8A9199" };
const AZUL_UNI = { name: "Azul universitario", hex: "#7EC1E7" };

export const SEED_PRODUCTS: SeedProduct[] = [
  // ─────────────────────────── SNEAKERS ───────────────────────────
  {
    slug: "air-jordan-1-mid-university-blue",
    name: "Air Jordan 1 Mid University Blue",
    brand: "jordan",
    category: "sneakers",
    gender: "hombre",
    description:
      "El clásico que cambió la cancha y la calle. Cuero premium, Air en el talón y ese azul universitario que combina con todo. Original, con caja y etiquetas.",
    priceCop: 689900,
    featured: true,
    salesCount: 214,
    createdDaysAgo: 6,
    colors: [AZUL_UNI],
    sizes: TALLAS_SNEAKER,
    lowStock: { "38": 0, "44": 1 },
    art: { kind: "sneaker-alta", main: "#7EC1E7", accent: "#111111", detail: "#F4F4F4" },
    looks: ["nike-tech-fleece-hoodie-negro", "lattafa-khamrah-edp-100"],
  },
  {
    slug: "air-jordan-4-retro-black-cat",
    name: "Air Jordan 4 Retro Black Cat",
    brand: "jordan",
    category: "sneakers",
    gender: "hombre",
    description:
      "Todo negro, de pies a cabeza. Nubuck, malla lateral y la unidad Air visible. Llega en el drop de Black Friday: activa la alerta y no te lo pierdas.",
    priceCop: 1299900,
    tags: ["drop"],
    featured: true,
    dropAt: "2026-11-27T00:00:00-05:00",
    salesCount: 0,
    createdDaysAgo: 2,
    colors: [NEGRO],
    sizes: TALLAS_SNEAKER,
    art: { kind: "sneaker-alta", main: "#1A1A1A", accent: "#2E2E2E", detail: "#5B636C" },
  },
  {
    slug: "nike-dunk-low-panda",
    name: "Nike Dunk Low Panda",
    brand: "nike",
    category: "sneakers",
    gender: "unisex",
    description:
      "Blanco y negro, sin vueltas. El Dunk que sale con jean, cargo o sudadera. Cuero liso y suela de goma con agarre de basket.",
    priceCop: 649900,
    featured: true,
    salesCount: 342,
    createdDaysAgo: 40,
    colors: [{ name: "Blanco/Negro", hex: "#F4F4F4" }],
    sizes: [...TALLAS_SNEAKER_MUJER.slice(0, 3), ...TALLAS_SNEAKER],
    lowStock: { "35": 1, "36": 0, "41": 2, "42": 1, "43": 0 },
    art: { kind: "sneaker-baja", main: "#F4F4F4", accent: "#111111", detail: "#F4F4F4" },
    looks: ["nike-windrunner-chaqueta", "versace-eros-edt-100"],
  },
  {
    slug: "nike-air-force-1-07-blanco",
    name: "Nike Air Force 1 '07",
    brand: "nike",
    category: "sneakers",
    gender: "unisex",
    description:
      "El blanco que nunca falla. Cuero, Air encapsulado y la silueta que lleva cuatro décadas en la calle.",
    priceCop: 579900,
    salesCount: 298,
    createdDaysAgo: 90,
    colors: [BLANCO],
    sizes: [...TALLAS_SNEAKER_MUJER.slice(0, 3), ...TALLAS_SNEAKER],
    art: { kind: "sneaker-baja", main: "#F7F7F7", accent: "#E4E4E4", detail: "#F7F7F7" },
  },
  {
    slug: "nike-air-max-90",
    name: "Nike Air Max 90",
    brand: "nike",
    category: "sneakers",
    gender: "hombre",
    description:
      "Amortiguación Air visible y líneas de los 90. Para caminar la ciudad entera sin pensar en los pies.",
    priceCop: 699900,
    compareAtCop: 779900,
    salesCount: 133,
    createdDaysAgo: 55,
    colors: [{ name: "Blanco/Azul", hex: "#209DD7" }],
    sizes: TALLAS_SNEAKER,
    lowStock: { "39": 0, "40": 2 },
    art: { kind: "sneaker-runner", main: "#F4F4F4", accent: "#209DD7", detail: "#111111" },
  },
  {
    slug: "adidas-samba-og",
    name: "Adidas Samba OG",
    brand: "adidas",
    category: "sneakers",
    gender: "unisex",
    description:
      "Nació para el fútbol sala, se quedó en la calle. Cuero, puntera de gamuza y suela de caucho color miel.",
    priceCop: 549900,
    featured: true,
    salesCount: 276,
    createdDaysAgo: 12,
    colors: [NEGRO, BLANCO],
    sizes: [...TALLAS_SNEAKER_MUJER.slice(0, 3), ...TALLAS_SNEAKER],
    lowStock: { "35": 0, "42": 1 },
    art: { kind: "sneaker-baja", main: "#111111", accent: "#F4F4F4", detail: "#C79A5B" },
    looks: ["adidas-firebird-chaqueta", "lattafa-yara-edp-100"],
  },
  {
    slug: "adidas-campus-00s",
    name: "Adidas Campus 00s",
    brand: "adidas",
    category: "sneakers",
    gender: "mujer",
    description:
      "Gamuza gruesa, lengüeta acolchada y las tres rayas en blanco. El skate de los 2000 vuelto a la calle.",
    priceCop: 529900,
    salesCount: 188,
    createdDaysAgo: 8,
    colors: [GRIS],
    sizes: TALLAS_SNEAKER_MUJER,
    art: { kind: "sneaker-baja", main: "#8A9199", accent: "#F4F4F4", detail: "#F4F4F4" },
  },
  {
    slug: "new-balance-550-blanco-verde",
    name: "New Balance 550",
    brand: "new-balance",
    category: "sneakers",
    gender: "unisex",
    description:
      "Basket de los 80 con perfil bajo. Cuero perforado, el logo N en contraste y suela que aguanta todo el día.",
    priceCop: 599900,
    salesCount: 151,
    createdDaysAgo: 30,
    colors: [{ name: "Blanco/Verde", hex: "#2F6B4F" }],
    sizes: TALLAS_SNEAKER,
    lowStock: { "43": 0, "44": 0, "38": 1 },
    art: { kind: "sneaker-baja", main: "#F4F4F4", accent: "#2F6B4F", detail: "#F4F4F4" },
  },
  {
    slug: "new-balance-9060",
    name: "New Balance 9060",
    brand: "new-balance",
    category: "sneakers",
    gender: "hombre",
    description:
      "Suela esculpida y gamuza en capas. El runner de diseño que se ve de lejos. Comodidad ABZORB y SBS.",
    priceCop: 789900,
    salesCount: 97,
    createdDaysAgo: 4,
    colors: [{ name: "Gris lluvia", hex: "#B8BEC4" }],
    sizes: TALLAS_SNEAKER,
    art: { kind: "sneaker-runner", main: "#B8BEC4", accent: "#E8EDF2", detail: "#5B636C" },
  },

  // ─────────────────────────── ROPA ───────────────────────────
  {
    slug: "nike-tech-fleece-hoodie-negro",
    name: "Nike Tech Fleece Hoodie",
    brand: "nike",
    category: "ropa",
    gender: "hombre",
    description:
      "Abriga sin peso. Felpa Tech Fleece de doble cara, cremallera completa y bolsillo con cierre en el pecho.",
    priceCop: 459900,
    compareAtCop: 529900,
    featured: true,
    salesCount: 305,
    createdDaysAgo: 20,
    colors: [NEGRO, GRIS],
    sizes: TALLAS_ROPA,
    lowStock: { S: 1, XL: 0 },
    stock: 90,
    art: { kind: "hoodie", main: "#151515", accent: "#2A2F35" },
    looks: ["nike-tech-fleece-jogger", "air-jordan-1-mid-university-blue", "dior-sauvage-edt-100"],
  },
  {
    slug: "nike-tech-fleece-jogger",
    name: "Nike Tech Fleece Jogger",
    brand: "nike",
    category: "ropa",
    gender: "hombre",
    description:
      "El jogger que completa el conjunto. Ajuste entallado, puños elásticos y bolsillo con cremallera.",
    priceCop: 389900,
    salesCount: 241,
    createdDaysAgo: 20,
    colors: [NEGRO, GRIS],
    sizes: TALLAS_ROPA,
    art: { kind: "jogger", main: "#151515", accent: "#2A2F35" },
  },
  {
    slug: "jordan-essentials-camiseta",
    name: "Jordan Essentials Camiseta",
    brand: "jordan",
    category: "ropa",
    gender: "hombre",
    description:
      "Algodón pesado, corte relajado y el Jumpman bordado. La base de cualquier outfit.",
    priceCop: 159900,
    salesCount: 198,
    createdDaysAgo: 70,
    colors: [BLANCO, NEGRO],
    sizes: TALLAS_ROPA,
    art: { kind: "camiseta", main: "#F4F4F4", accent: "#111111" },
  },
  {
    slug: "nike-phoenix-fleece-crewneck",
    name: "Nike Phoenix Fleece Crewneck",
    brand: "nike",
    category: "ropa",
    gender: "mujer",
    description:
      "Oversize de verdad: hombros caídos, felpa gruesa y puños anchos. Para el frío de Bogotá o el aire acondicionado.",
    priceCop: 299900,
    salesCount: 122,
    createdDaysAgo: 9,
    colors: [{ name: "Azul niebla", hex: "#C2DCF2" }, GRIS],
    sizes: TALLAS_ROPA_MUJER,
    art: { kind: "crewneck", main: "#C2DCF2", accent: "#7EC1E7" },
    looks: ["adidas-campus-00s", "carolina-herrera-good-girl-edp-80"],
  },
  {
    slug: "nike-windrunner-chaqueta",
    name: "Nike Windrunner Chaqueta",
    brand: "nike",
    category: "ropa",
    gender: "unisex",
    description:
      "El cortavientos del chevrón en el pecho. Liviana, repele el agua y se guarda en cualquier maleta.",
    priceCop: 379900,
    salesCount: 87,
    createdDaysAgo: 35,
    colors: [{ name: "Negro/Azul", hex: "#209DD7" }],
    sizes: TALLAS_ROPA,
    lowStock: { M: 2, L: 1, XL: 0, S: 0 },
    art: { kind: "chaqueta", main: "#111111", accent: "#209DD7" },
  },
  {
    slug: "adidas-firebird-chaqueta",
    name: "Adidas Firebird Track Jacket",
    brand: "adidas",
    category: "ropa",
    gender: "mujer",
    description:
      "La chaqueta de tres rayas de toda la vida. Tejido tricot, cuello alto y cremallera completa.",
    priceCop: 349900,
    salesCount: 141,
    createdDaysAgo: 14,
    colors: [NEGRO],
    sizes: TALLAS_ROPA_MUJER,
    art: { kind: "chaqueta", main: "#111111", accent: "#F4F4F4" },
  },
  {
    slug: "jordan-flight-cargo",
    name: "Jordan Flight Pantalón Cargo",
    brand: "jordan",
    category: "ropa",
    gender: "hombre",
    description:
      "Cargo de lona ligera con bolsillos amplios y bota ajustable. Funciona con Jordans, obvio.",
    priceCop: 329900,
    salesCount: 76,
    createdDaysAgo: 5,
    colors: [{ name: "Oliva", hex: "#55583F" }, NEGRO],
    sizes: TALLAS_ROPA,
    art: { kind: "cargo", main: "#55583F", accent: "#3D4030" },
  },
  {
    slug: "nike-club-fleece-short",
    name: "Nike Club Fleece Short",
    brand: "nike",
    category: "ropa",
    gender: "unisex",
    description:
      "Short de felpa para la casa, el parque o el viaje. Cintura con cordón y bolsillos.",
    priceCop: 149900,
    salesCount: 64,
    createdDaysAgo: 60,
    colors: [GRIS],
    sizes: TALLAS_ROPA,
    art: { kind: "short", main: "#8A9199", accent: "#5B636C" },
  },
  {
    slug: "nike-sportswear-crop-camiseta",
    name: "Nike Sportswear Camiseta Crop",
    brand: "nike",
    category: "ropa",
    gender: "mujer",
    description:
      "Corte cropped, algodón suave y el swoosh en el pecho. Fresca para el calor de Cali.",
    priceCop: 129900,
    salesCount: 109,
    createdDaysAgo: 11,
    colors: [BLANCO],
    sizes: TALLAS_ROPA_MUJER,
    art: { kind: "camiseta", main: "#F4F4F4", accent: "#209DD7" },
  },

  // ─────────────────────────── ACCESORIOS ───────────────────────────
  {
    slug: "nike-heritage86-gorra",
    name: "Nike Heritage86 Gorra",
    brand: "nike",
    category: "accesorios",
    gender: "unisex",
    description: "Gorra de seis paneles con correa ajustable. La de siempre, en negro.",
    priceCop: 129900,
    salesCount: 155,
    createdDaysAgo: 45,
    colors: [NEGRO],
    sizes: ["Única"],
    art: { kind: "gorra", main: "#111111", accent: "#F4F4F4" },
  },
  {
    slug: "jordan-pro-jumpman-gorra",
    name: "Jordan Pro Jumpman Gorra",
    brand: "jordan",
    category: "accesorios",
    gender: "unisex",
    description: "Copa estructurada, visera plana y el Jumpman bordado al frente.",
    priceCop: 139900,
    salesCount: 58,
    createdDaysAgo: 3,
    colors: [{ name: "Azul universitario", hex: "#7EC1E7" }],
    sizes: ["Única"],
    lowStock: { Única: 2 },
    art: { kind: "gorra", main: "#7EC1E7", accent: "#111111" },
  },
  {
    slug: "nike-heritage-bolso-cruzado",
    name: "Nike Heritage Bolso Cruzado",
    brand: "nike",
    category: "accesorios",
    gender: "unisex",
    description:
      "Celular, billetera y llaves a mano. Correa ajustable y bolsillo frontal con cremallera.",
    priceCop: 119900,
    salesCount: 93,
    createdDaysAgo: 25,
    colors: [NEGRO],
    sizes: ["Única"],
    art: { kind: "bolso", main: "#111111", accent: "#F4F4F4" },
  },

  // ─────────────────────────── PERFUMES ÁRABES ───────────────────────────
  {
    slug: "lattafa-khamrah-edp-100",
    name: "Lattafa Khamrah EDP 100 ml",
    brand: "lattafa",
    category: "perfumes-arabes",
    gender: "unisex",
    description:
      "Dulce, especiado y con estela de verdad. Canela, dátiles y praliné sobre vainilla y ámbar. El árabe que todos te preguntan cuál es.",
    priceCop: 239900,
    featured: true,
    salesCount: 412,
    createdDaysAgo: 16,
    colors: [{ name: "Ámbar", hex: "#B5522B" }],
    sizes: ["100 ml"],
    stock: 90,
    art: { kind: "perfume-facetado", main: "#B5522B", accent: "#D9A05B" },
    perfume: {
      concentration: "edp",
      ml: 100,
      family: "Ámbar especiado",
      top: ["Canela", "Nuez moscada", "Bergamota"],
      heart: ["Dátiles", "Praliné", "Nardo"],
      base: ["Vainilla", "Haba tonka", "Ámbar", "Mirra"],
      longevity: [8, 10],
      occasions: ["Noche", "Fiesta", "Clima frío"],
    },
  },
  {
    slug: "lattafa-asad-edp-100",
    name: "Lattafa Asad EDP 100 ml",
    brand: "lattafa",
    category: "perfumes-arabes",
    gender: "hombre",
    description:
      "Pimienta negra, piña y tabaco. Intenso y masculino, con una proyección que se nota al entrar.",
    priceCop: 189900,
    salesCount: 268,
    createdDaysAgo: 28,
    colors: [{ name: "Negro/Dorado", hex: "#1A1A1A" }],
    sizes: ["100 ml"],
    art: { kind: "perfume-rect", main: "#1A1A1A", accent: "#C9A44C" },
    perfume: {
      concentration: "edp",
      ml: 100,
      family: "Ámbar amaderado",
      top: ["Pimienta negra", "Piña", "Tabaco"],
      heart: ["Café", "Iris", "Pachulí"],
      base: ["Vainilla", "Ámbar", "Benjuí", "Ládano"],
      longevity: [7, 9],
      occasions: ["Noche", "Oficina en invierno"],
    },
  },
  {
    slug: "armaf-club-de-nuit-intense-man-edt-105",
    name: "Armaf Club de Nuit Intense Man EDT 105 ml",
    brand: "armaf",
    category: "perfumes-arabes",
    gender: "hombre",
    description:
      "Limón, piña y abedul ahumado. Fresco al salir, amaderado al final. Un clásico de los que arrancan elogios.",
    priceCop: 229900,
    salesCount: 301,
    createdDaysAgo: 120,
    colors: [{ name: "Negro", hex: "#111111" }],
    sizes: ["105 ml"],
    art: { kind: "perfume-alto", main: "#111111", accent: "#8A9199" },
    perfume: {
      concentration: "edt",
      ml: 105,
      family: "Chipre afrutado",
      top: ["Limón", "Piña", "Bergamota", "Grosella negra"],
      heart: ["Abedul", "Jazmín", "Rosa"],
      base: ["Almizcle", "Ámbar gris", "Pachulí", "Vainilla"],
      longevity: [6, 8],
      occasions: ["Día", "Oficina", "Cita"],
    },
  },
  {
    slug: "afnan-9pm-edp-100",
    name: "Afnan 9PM EDP 100 ml",
    brand: "afnan",
    category: "perfumes-arabes",
    gender: "hombre",
    description:
      "Manzana, canela y vainilla. Dulce de noche, hecho para salir. Su nombre lo dice todo.",
    priceCop: 219900,
    compareAtCop: 259900,
    salesCount: 233,
    createdDaysAgo: 18,
    colors: [{ name: "Negro/Azul", hex: "#057CC2" }],
    sizes: ["100 ml"],
    lowStock: { "100 ml": 2 },
    art: { kind: "perfume-rect", main: "#0B0E11", accent: "#057CC2" },
    perfume: {
      concentration: "edp",
      ml: 100,
      family: "Oriental vainilla",
      top: ["Manzana", "Canela", "Lavanda silvestre", "Bergamota"],
      heart: ["Flor de azahar", "Lirio del valle"],
      base: ["Vainilla", "Haba tonka", "Ámbar", "Pachulí"],
      longevity: [7, 9],
      occasions: ["Noche", "Fiesta"],
    },
  },
  {
    slug: "rasasi-hawas-for-him-edp-100",
    name: "Rasasi Hawas for Him EDP 100 ml",
    brand: "rasasi",
    category: "perfumes-arabes",
    gender: "hombre",
    description: "Acuático y frutal, perfecto para el calor. Manzana, ciruela y ámbar gris marino.",
    priceCop: 289900,
    salesCount: 144,
    createdDaysAgo: 7,
    colors: [{ name: "Azul hielo", hex: "#7EC1E7" }],
    sizes: ["100 ml"],
    art: { kind: "perfume-alto", main: "#7EC1E7", accent: "#C2DCF2" },
    perfume: {
      concentration: "edp",
      ml: 100,
      family: "Acuático aromático",
      top: ["Manzana", "Bergamota", "Limón", "Canela"],
      heart: ["Ciruela", "Flor de azahar", "Cardamomo"],
      base: ["Ámbar gris", "Almizcle", "Pachulí", "Madera de deriva"],
      longevity: [8, 10],
      occasions: ["Día", "Clima cálido", "Playa"],
    },
  },
  {
    slug: "lattafa-yara-edp-100",
    name: "Lattafa Yara EDP 100 ml",
    brand: "lattafa",
    category: "perfumes-arabes",
    gender: "mujer",
    description:
      "Rosado por dentro y por fuera. Orquídea, heliotropo y vainilla cremosa: dulce, suave y adictivo.",
    priceCop: 199900,
    featured: true,
    salesCount: 356,
    createdDaysAgo: 10,
    colors: [{ name: "Rosa", hex: "#E7A3B5" }],
    sizes: ["100 ml"],
    art: { kind: "perfume-redondo", main: "#E7A3B5", accent: "#C9A44C" },
    perfume: {
      concentration: "edp",
      ml: 100,
      family: "Floral gourmand",
      top: ["Orquídea", "Heliotropo", "Mandarina"],
      heart: ["Acorde gourmand", "Frutas tropicales"],
      base: ["Vainilla", "Almizcle", "Sándalo"],
      longevity: [6, 8],
      occasions: ["Día", "Cita", "Universidad"],
    },
  },

  // ─────────────────────────── PERFUMES DE DISEÑADOR ───────────────────────────
  {
    slug: "dior-sauvage-edt-100",
    name: "Dior Sauvage EDT 100 ml",
    brand: "dior",
    category: "perfumes-disenador",
    gender: "hombre",
    description:
      "Bergamota de Calabria y ambroxan. Fresco, crudo y reconocible a metros. El más pedido del mundo por algo.",
    priceCop: 589900,
    featured: true,
    salesCount: 389,
    createdDaysAgo: 100,
    colors: [{ name: "Azul noche", hex: "#1B2B44" }],
    sizes: ["100 ml"],
    art: { kind: "perfume-rect", main: "#1B2B44", accent: "#8A9199" },
    perfume: {
      concentration: "edt",
      ml: 100,
      family: "Aromático fougère",
      top: ["Bergamota de Calabria", "Pimienta"],
      heart: ["Pimienta de Sichuan", "Lavanda", "Geranio", "Elemí"],
      base: ["Ambroxan", "Cedro", "Ládano"],
      longevity: [7, 9],
      occasions: ["Día", "Oficina", "Noche"],
    },
  },
  {
    slug: "versace-eros-edt-100",
    name: "Versace Eros EDT 100 ml",
    brand: "versace",
    category: "perfumes-disenador",
    gender: "hombre",
    description: "Menta, manzana verde y vainilla. Seductor, fresco y con mucha presencia.",
    priceCop: 459900,
    compareAtCop: 519900,
    salesCount: 211,
    createdDaysAgo: 80,
    colors: [{ name: "Turquesa", hex: "#2BA6A0" }],
    sizes: ["100 ml"],
    art: { kind: "perfume-alto", main: "#2BA6A0", accent: "#C9A44C" },
    perfume: {
      concentration: "edt",
      ml: 100,
      family: "Aromático fougère",
      top: ["Menta", "Manzana verde", "Limón"],
      heart: ["Haba tonka", "Ambroxan", "Geranio"],
      base: ["Vainilla de Madagascar", "Cedro", "Vetiver", "Musgo de roble"],
      longevity: [6, 8],
      occasions: ["Noche", "Cita", "Fiesta"],
    },
  },
  {
    slug: "carolina-herrera-good-girl-edp-80",
    name: "Carolina Herrera Good Girl EDP 80 ml",
    brand: "carolina-herrera",
    category: "perfumes-disenador",
    gender: "mujer",
    description:
      "El tacón más famoso de la perfumería. Jazmín, tuberosa y cacao: luminosa y oscura a la vez.",
    priceCop: 619900,
    salesCount: 247,
    createdDaysAgo: 65,
    colors: [{ name: "Azul medianoche", hex: "#1B2B44" }],
    sizes: ["80 ml"],
    lowStock: { "80 ml": 1 },
    art: { kind: "perfume-facetado", main: "#1B2B44", accent: "#C9A44C" },
    perfume: {
      concentration: "edp",
      ml: 80,
      family: "Floral ámbar",
      top: ["Almendra", "Café", "Bergamota"],
      heart: ["Jazmín sambac", "Tuberosa", "Flor de azahar"],
      base: ["Haba tonka", "Cacao", "Vainilla", "Sándalo"],
      longevity: [8, 10],
      occasions: ["Noche", "Evento", "Cita"],
    },
  },
  {
    slug: "ysl-libre-edp-90",
    name: "Yves Saint Laurent Libre EDP 90 ml",
    brand: "yves-saint-laurent",
    category: "perfumes-disenador",
    gender: "mujer",
    description:
      "Lavanda francesa y flor de azahar de Marruecos. Libre, intensa, con un fondo de vainilla que no se olvida.",
    priceCop: 649900,
    salesCount: 162,
    createdDaysAgo: 13,
    colors: [{ name: "Dorado", hex: "#C9A44C" }],
    sizes: ["90 ml"],
    art: { kind: "perfume-rect", main: "#E8E2D6", accent: "#C9A44C" },
    perfume: {
      concentration: "edp",
      ml: 90,
      family: "Floral lavanda",
      top: ["Lavanda", "Mandarina", "Grosella negra"],
      heart: ["Flor de azahar", "Jazmín", "Lavanda"],
      base: ["Vainilla de Madagascar", "Almizcle", "Cedro", "Ámbar gris"],
      longevity: [8, 10],
      occasions: ["Día", "Oficina", "Noche"],
    },
  },
  {
    slug: "jpg-le-male-elixir-parfum-125",
    name: "Jean Paul Gaultier Le Male Elixir Parfum 125 ml",
    brand: "jean-paul-gaultier",
    category: "perfumes-disenador",
    gender: "hombre",
    description:
      "El marinero en versión dorada. Lavanda, miel y tabaco sobre haba tonka: intenso y adictivo.",
    priceCop: 579900,
    salesCount: 118,
    createdDaysAgo: 3,
    colors: [{ name: "Dorado", hex: "#C9A44C" }],
    sizes: ["125 ml"],
    art: { kind: "perfume-redondo", main: "#C9A44C", accent: "#7A5B1E" },
    perfume: {
      concentration: "parfum",
      ml: 125,
      family: "Ámbar fougère",
      top: ["Lavanda", "Menta"],
      heart: ["Vainilla", "Benjuí"],
      base: ["Miel", "Tabaco", "Haba tonka"],
      longevity: [10, 12],
      occasions: ["Noche", "Clima frío", "Evento"],
    },
  },
  {
    slug: "nike-air-max-plus-borrador",
    name: "Nike Air Max Plus (borrador)",
    brand: "nike",
    category: "sneakers",
    gender: "hombre",
    description:
      "Producto en borrador: no debe verse en la tienda (sirve para probar RLS y filtros).",
    priceCop: 799900,
    salesCount: 0,
    createdDaysAgo: 1,
    status: "borrador",
    colors: [NEGRO],
    sizes: TALLAS_SNEAKER,
    art: { kind: "sneaker-runner", main: "#111111", accent: "#209DD7" },
  },
];

/** Stock determinista por SKU (siempre el mismo seed), entre 3 y 14 unidades. */
export function seedStock(sku: string): number {
  let h = 0;
  for (const ch of sku) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return 3 + (h % 12);
}

export function productSku(slug: string, color: string, size: string): string {
  const c = color
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z]/g, "")
    .slice(0, 3)
    .toUpperCase();
  const s = size.replace(/\s+/g, "").toUpperCase();
  const base = slug
    .split("-")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 6);
  return `OUT-${base}-${c}-${s}`;
}

/** Cupones de ejemplo: dos válidos, uno vencido y uno agotado (para probar los mensajes). */
export const SEED_COUPONS = [
  {
    code: "BIENVENIDA10",
    type: "porcentaje",
    value: 10,
    minSubtotalCop: 100000,
    maxUses: null,
    uses: 0,
  },
  { code: "SAL20MIL", type: "valor", value: 20000, minSubtotalCop: 150000, maxUses: 500, uses: 0 },
  {
    code: "VERANO2025",
    type: "porcentaje",
    value: 15,
    minSubtotalCop: 0,
    maxUses: null,
    uses: 0,
    endsAt: "2025-09-30T23:59:59-05:00",
  },
  { code: "AGOTADO", type: "valor", value: 30000, minSubtotalCop: 0, maxUses: 10, uses: 10 },
] as const;
