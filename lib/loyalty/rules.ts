/**
 * Reglas del Outspace Club. Funciones PURAS (sin base de datos ni fechas implícitas): el servidor
 * las usa dentro de transacciones y las pruebas las cubren todas. Los valores salen de la tabla
 * loyalty_settings (editables desde el admin en la Fase 6); estos son los de por defecto.
 */

export type TierKey = "despegue" | "orbita" | "galaxia";

export type TierRule = {
  key: TierKey;
  name: string;
  /** Compras (productos, COP) en los últimos 12 meses para entrar al nivel. */
  minSpentCop: number;
  multiplier: number;
  freeShipping: boolean;
  earlyAccess: boolean;
  /** Multiplicador de puntos en el mes de cumpleaños. */
  birthdayMultiplier: number;
  surprise: boolean;
  perks: string[];
};

export type LoyaltySettings = {
  /** Se gana 1 punto por cada copPerPoint pagados en productos. */
  copPerPoint: number;
  /** Valor de 1 punto al canjear (COP). */
  pointValueCop: number;
  /** % máximo del valor de los productos que se puede pagar con puntos. */
  maxRedeemPercent: number;
  /** Días hábiles después de la entrega para que los puntos pasen a disponibles (retracto). */
  pendingBusinessDays: number;
  /** Meses que dura un punto desde que se gana. */
  expiryMonths: number;
  /** Días antes de caducar en que se avisa por correo. */
  expiryNoticeDays: number;
  /** Horas de acceso anticipado a los drops para los niveles que lo tienen. */
  earlyAccessHours: number;
  bonuses: { signup: number; reviewWithPhoto: number };
  tiers: TierRule[];
};

export const DEFAULT_LOYALTY_SETTINGS: LoyaltySettings = {
  copPerPoint: 1000,
  pointValueCop: 10,
  maxRedeemPercent: 30,
  pendingBusinessDays: 5,
  expiryMonths: 12,
  expiryNoticeDays: 30,
  earlyAccessHours: 24,
  bonuses: { signup: 100, reviewWithPhoto: 50 },
  tiers: [
    {
      key: "despegue",
      name: "Despegue",
      minSpentCop: 0,
      multiplier: 1,
      freeShipping: false,
      earlyAccess: false,
      birthdayMultiplier: 2,
      surprise: false,
      perks: [
        "1 punto por cada $ 1.000",
        "Puntos dobles en tu mes de cumpleaños",
        "100 puntos de bienvenida",
      ],
    },
    {
      key: "orbita",
      name: "Órbita",
      minSpentCop: 800_000,
      multiplier: 1.25,
      freeShipping: true,
      earlyAccess: true,
      birthdayMultiplier: 2,
      surprise: false,
      perks: [
        "x1,25 puntos en cada compra",
        "Envío gratis siempre",
        "Acceso anticipado a los drops",
      ],
    },
    {
      key: "galaxia",
      name: "Galaxia",
      minSpentCop: 2_000_000,
      multiplier: 1.5,
      freeShipping: true,
      earlyAccess: true,
      birthdayMultiplier: 3,
      surprise: true,
      perks: [
        "x1,5 puntos en cada compra",
        "Regalo de cumpleaños mejorado (puntos x3)",
        "Envío gratis y acceso anticipado",
        "Producto sorpresa en algunos pedidos",
      ],
    },
  ],
};

/* ───────────── Niveles ───────────── */

export function sortedTiers(settings: LoyaltySettings): TierRule[] {
  return [...settings.tiers].sort((a, b) => a.minSpentCop - b.minSpentCop);
}

export function tierFor(spentLast12mCop: number, settings: LoyaltySettings): TierRule {
  const tiers = sortedTiers(settings);
  return tiers.reduce((current, t) => (spentLast12mCop >= t.minSpentCop ? t : current), tiers[0]!);
}

/** Cuánto falta para el siguiente nivel (null si ya está en el más alto). */
export function nextTierProgress(spentLast12mCop: number, settings: LoyaltySettings) {
  const tiers = sortedTiers(settings);
  const current = tierFor(spentLast12mCop, settings);
  const next = tiers.find((t) => t.minSpentCop > current.minSpentCop);
  if (!next) return null;
  const span = next.minSpentCop - current.minSpentCop;
  return {
    next,
    missingCop: Math.max(0, next.minSpentCop - spentLast12mCop),
    progress: Math.min(1, Math.max(0, (spentLast12mCop - current.minSpentCop) / span)),
  };
}

/* ───────────── Ganar y canjear ───────────── */

/** ¿El mes de la fecha (en Colombia) es el mes de cumpleaños? */
export function isBirthdayMonth(
  birthday: string | null | undefined,
  bogotaDateIso: string,
): boolean {
  return !!birthday && birthday.slice(5, 7) === bogotaDateIso.slice(5, 7);
}

/**
 * Puntos que gana una compra: 1 por cada $ copPerPoint pagados EN PRODUCTOS, sin envío y sin lo
 * pagado con puntos; luego el multiplicador del nivel (o el de cumpleaños, el mayor). Hacia abajo.
 */
export function earnPoints(input: {
  productsCop: number;
  pointsDiscountCop: number;
  tier: TierRule;
  birthdayMonth: boolean;
  settings: LoyaltySettings;
}): number {
  const base = Math.max(0, input.productsCop - input.pointsDiscountCop);
  const raw = Math.floor(base / input.settings.copPerPoint);
  const multiplier = input.birthdayMonth
    ? Math.max(input.tier.multiplier, input.tier.birthdayMultiplier * input.tier.multiplier)
    : input.tier.multiplier;
  return Math.floor(raw * multiplier);
}

/** Máximo de puntos usables: hasta maxRedeemPercent del valor de los productos y el saldo disponible. */
export function maxRedeemablePoints(
  productsCop: number,
  available: number,
  settings: LoyaltySettings,
): number {
  const capCop = Math.floor((productsCop * settings.maxRedeemPercent) / 100);
  return Math.max(0, Math.min(available, Math.floor(capCop / settings.pointValueCop)));
}

/** Ajusta lo que pidió el cliente a lo permitido. */
export function clampRedemption(
  requested: number,
  productsCop: number,
  available: number,
  settings: LoyaltySettings,
): { points: number; discountCop: number } {
  const max = maxRedeemablePoints(productsCop, available, settings);
  const points = Math.max(0, Math.min(Math.floor(requested || 0), max));
  return { points, discountCop: points * settings.pointValueCop };
}

/* ───────────── Libro contable ───────────── */

export type LedgerType = "pendiente" | "ganado" | "canjeado" | "caducado" | "anulado" | "ajuste";

export type LedgerEntry = {
  id: string;
  type: LedgerType;
  /** Con signo: + suma, − resta. */
  points: number;
  createdAt: Date;
  /** Solo "ganado" y "ajuste" positivo: cuándo caduca ese lote. */
  expiresAt?: Date | null;
  /** Entrada a la que se refiere (p. ej. el "pendiente" que se liberó o se anuló). */
  relatedId?: string | null;
  orderId?: string | null;
  reason?: string | null;
};

export type Lot = {
  id: string;
  points: number;
  remaining: number;
  createdAt: Date;
  expiresAt: Date;
};

export type Balance = {
  available: number;
  pending: number;
  /** Lotes con saldo, del más viejo al más nuevo (FIFO). */
  lots: Lot[];
  /** Lotes cuyo saldo ya venció (lo que caducaría hoy). */
  expired: { lotId: string; points: number }[];
};

const isPendingSide = (e: LedgerEntry, byId: Map<string, LedgerEntry>) =>
  e.type === "pendiente" ||
  (e.type === "anulado" && !!e.relatedId && byId.get(e.relatedId)?.type === "pendiente");

/**
 * Saldo calculado SIEMPRE desde el libro (nunca un número guardado aparte).
 * - Pendiente = "pendiente" − liberados ("ganado" que apunta a un pendiente) − anulados.
 * - Disponible = lotes ganados (FIFO) menos lo canjeado, caducado o descontado.
 */
export function computeBalance(entries: LedgerEntry[], now: Date): Balance {
  const sorted = [...entries].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const byId = new Map(sorted.map((e) => [e.id, e]));

  let pending = 0;
  for (const e of sorted) {
    if (isPendingSide(e, byId)) pending += e.points;
    if (e.type === "ganado" && e.relatedId && byId.get(e.relatedId)?.type === "pendiente")
      pending -= e.points;
  }

  const lots: Lot[] = [];
  let debt = 0; // lo consumido que aún no se aplicó a un lote (p. ej. canje antes de ganar)
  const consume = (amount: number, onlyLot?: string) => {
    let left = amount;
    for (const lot of lots) {
      if (left <= 0) break;
      if (onlyLot && lot.id !== onlyLot) continue;
      const take = Math.min(lot.remaining, left);
      lot.remaining -= take;
      left -= take;
    }
    return left;
  };
  for (const e of sorted) {
    if (isPendingSide(e, byId)) continue;
    if (e.points > 0) {
      const expiresAt = e.expiresAt ?? new Date(e.createdAt.getTime() + 365 * 86_400_000);
      lots.push({
        id: e.id,
        points: e.points,
        remaining: e.points,
        createdAt: e.createdAt,
        expiresAt,
      });
      if (debt > 0) debt = consume(debt);
    } else if (e.points < 0) {
      // Una caducidad apunta a su lote; lo demás se descuenta del lote más viejo.
      const left =
        e.type === "caducado" && e.relatedId ? consume(-e.points, e.relatedId) : consume(-e.points);
      debt += left;
    }
  }

  const live = lots.filter((l) => l.remaining > 0);
  const available = live.reduce((n, l) => n + l.remaining, 0) - debt;
  return {
    available,
    pending: Math.max(0, pending),
    lots: live,
    expired: live
      .filter((l) => l.expiresAt.getTime() <= now.getTime())
      .map((l) => ({ lotId: l.id, points: l.remaining })),
  };
}

/** Lotes que caducan entre ahora y `withinDays` (para el aviso por correo). */
export function expiringSoon(balance: Balance, now: Date, withinDays: number) {
  const limit = now.getTime() + withinDays * 86_400_000;
  return balance.lots.filter(
    (l) => l.expiresAt.getTime() > now.getTime() && l.expiresAt.getTime() <= limit,
  );
}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}

/** Número de socio OUT-XXXX-XXXX a partir de 8 dígitos aleatorios. */
export function formatMemberNumber(digits: string): string {
  return `OUT-${digits.slice(0, 4)}-${digits.slice(4, 8)}`;
}
