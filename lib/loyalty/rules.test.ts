import { describe, expect, it } from "vitest";
import { addBusinessDays, colombianHolidays, isBusinessDay } from "./business-days";
import {
  clampRedemption,
  computeBalance,
  DEFAULT_LOYALTY_SETTINGS as S,
  earnPoints,
  expiringSoon,
  isBirthdayMonth,
  maxRedeemablePoints,
  nextTierProgress,
  tierFor,
  type LedgerEntry,
} from "./rules";

const tier = (key: string) => S.tiers.find((t) => t.key === key)!;
const d = (s: string) => new Date(s);

describe("niveles", () => {
  it("según lo comprado en 12 meses", () => {
    expect(tierFor(0, S).key).toBe("despegue");
    expect(tierFor(799_999, S).key).toBe("despegue");
    expect(tierFor(800_000, S).key).toBe("orbita");
    expect(tierFor(2_000_000, S).key).toBe("galaxia");
  });

  it("progreso hacia el siguiente nivel", () => {
    expect(nextTierProgress(400_000, S)).toMatchObject({ missingCop: 400_000, progress: 0.5 });
    expect(nextTierProgress(2_500_000, S)).toBeNull();
  });
});

describe("ganar puntos", () => {
  const base = { pointsDiscountCop: 0, birthdayMonth: false, settings: S };

  it("1 punto por cada $ 1.000 en productos, hacia abajo", () => {
    expect(earnPoints({ ...base, productsCop: 239_900, tier: tier("despegue") })).toBe(239);
  });

  it("no cuenta lo pagado con puntos", () => {
    expect(
      earnPoints({
        ...base,
        productsCop: 239_900,
        pointsDiscountCop: 50_000,
        tier: tier("despegue"),
      }),
    ).toBe(189);
  });

  it("multiplicadores de nivel: x1,25 y x1,5", () => {
    expect(earnPoints({ ...base, productsCop: 400_000, tier: tier("orbita") })).toBe(500);
    expect(earnPoints({ ...base, productsCop: 400_000, tier: tier("galaxia") })).toBe(600);
  });

  it("puntos dobles en el mes de cumpleaños (x3 en Galaxia)", () => {
    expect(
      earnPoints({ ...base, productsCop: 100_000, tier: tier("despegue"), birthdayMonth: true }),
    ).toBe(200);
    expect(
      earnPoints({ ...base, productsCop: 100_000, tier: tier("galaxia"), birthdayMonth: true }),
    ).toBe(450);
    expect(isBirthdayMonth("1999-10-21", "2026-10-02")).toBe(true);
    expect(isBirthdayMonth("1999-11-21", "2026-10-02")).toBe(false);
  });
});

describe("canje", () => {
  it("máximo 30 % del valor de los productos (1 punto = $ 10)", () => {
    // 30 % de 239.900 = 71.970 → 7.197 puntos.
    expect(maxRedeemablePoints(239_900, 100_000, S)).toBe(7_197);
  });

  it("nunca más de lo disponible", () => {
    expect(maxRedeemablePoints(239_900, 500, S)).toBe(500);
  });

  it("ajusta lo pedido al máximo permitido", () => {
    expect(clampRedemption(99_999, 100_000, 99_999, S)).toEqual({
      points: 3_000,
      discountCop: 30_000,
    });
    expect(clampRedemption(-5, 100_000, 999, S)).toEqual({ points: 0, discountCop: 0 });
  });
});

describe("libro de puntos", () => {
  const now = d("2026-10-15T12:00:00Z");

  it("una compra queda pendiente y al liberarse pasa a disponible", () => {
    const entries: LedgerEntry[] = [
      { id: "p1", type: "pendiente", points: 239, createdAt: d("2026-10-01T00:00:00Z") },
    ];
    expect(computeBalance(entries, now)).toMatchObject({ pending: 239, available: 0 });
    entries.push({
      id: "g1",
      type: "ganado",
      points: 239,
      relatedId: "p1",
      createdAt: d("2026-10-12T00:00:00Z"),
      expiresAt: d("2027-10-12T00:00:00Z"),
    });
    expect(computeBalance(entries, now)).toMatchObject({ pending: 0, available: 239 });
  });

  it("si el pedido se devuelve antes de liberarse, se anulan los pendientes", () => {
    const entries: LedgerEntry[] = [
      { id: "p1", type: "pendiente", points: 300, createdAt: d("2026-10-01T00:00:00Z") },
      {
        id: "a1",
        type: "anulado",
        points: -300,
        relatedId: "p1",
        createdAt: d("2026-10-03T00:00:00Z"),
      },
    ];
    expect(computeBalance(entries, now)).toMatchObject({ pending: 0, available: 0 });
  });

  it("si se devuelve después de liberarse, se descuentan de los disponibles", () => {
    const entries: LedgerEntry[] = [
      {
        id: "g0",
        type: "ganado",
        points: 100,
        createdAt: d("2026-09-01T00:00:00Z"),
        expiresAt: d("2027-09-01T00:00:00Z"),
      },
      {
        id: "g1",
        type: "ganado",
        points: 300,
        createdAt: d("2026-10-01T00:00:00Z"),
        expiresAt: d("2027-10-01T00:00:00Z"),
      },
      {
        id: "a1",
        type: "anulado",
        points: -300,
        relatedId: "g1",
        createdAt: d("2026-10-05T00:00:00Z"),
      },
    ];
    expect(computeBalance(entries, now).available).toBe(100);
  });

  it("los canjes consumen primero los puntos más viejos y caducan a los 12 meses", () => {
    const entries: LedgerEntry[] = [
      {
        id: "viejo",
        type: "ganado",
        points: 100,
        createdAt: d("2025-10-10T00:00:00Z"),
        expiresAt: d("2026-10-10T00:00:00Z"),
      },
      {
        id: "nuevo",
        type: "ganado",
        points: 200,
        createdAt: d("2026-05-01T00:00:00Z"),
        expiresAt: d("2027-05-01T00:00:00Z"),
      },
      { id: "c1", type: "canjeado", points: -60, createdAt: d("2026-06-01T00:00:00Z") },
    ];
    const balance = computeBalance(entries, now);
    expect(balance.available).toBe(240);
    // Del lote viejo quedaron 40 y ya vencieron.
    expect(balance.expired).toEqual([{ lotId: "viejo", points: 40 }]);
    entries.push({ id: "x1", type: "caducado", points: -40, relatedId: "viejo", createdAt: now });
    expect(computeBalance(entries, now)).toMatchObject({ available: 200, expired: [] });
  });

  it("avisa de los puntos que caducan en los próximos 30 días", () => {
    const entries: LedgerEntry[] = [
      {
        id: "g",
        type: "ganado",
        points: 80,
        createdAt: d("2025-11-01T00:00:00Z"),
        expiresAt: d("2026-11-01T00:00:00Z"),
      },
    ];
    expect(expiringSoon(computeBalance(entries, now), now, 30).map((l) => l.id)).toEqual(["g"]);
    expect(expiringSoon(computeBalance(entries, now), now, 10)).toEqual([]);
  });

  it("un ajuste manual positivo es un lote nuevo; uno negativo descuenta", () => {
    const entries: LedgerEntry[] = [
      {
        id: "aj1",
        type: "ajuste",
        points: 500,
        createdAt: d("2026-10-01T00:00:00Z"),
        expiresAt: d("2027-10-01T00:00:00Z"),
        reason: "Compensación",
      },
      {
        id: "aj2",
        type: "ajuste",
        points: -120,
        createdAt: d("2026-10-02T00:00:00Z"),
        reason: "Error",
      },
    ];
    expect(computeBalance(entries, now).available).toBe(380);
  });
});

describe("días hábiles en Colombia", () => {
  it("conoce los festivos (Emiliani y Pascua) de 2026", () => {
    const h = colombianHolidays(2026);
    for (const day of [
      "2026-01-01",
      "2026-01-12",
      "2026-04-02",
      "2026-04-03",
      "2026-10-12",
      "2026-11-02",
      "2026-11-16",
      "2026-12-08",
    ]) {
      expect(h.has(day), day).toBe(true);
    }
    expect(isBusinessDay("2026-10-12")).toBe(false); // Día de la Raza (lunes)
    expect(isBusinessDay("2026-10-13")).toBe(true);
  });

  it("5 días hábiles tras la entrega saltan fines de semana y festivos", () => {
    // Entregado el viernes 9 oct 2026: lun 12 es festivo → 13, 14, 15, 16, 19 → vence el 19 al final del día.
    const due = addBusinessDays(d("2026-10-09T20:00:00Z"), 5);
    expect(due.toISOString()).toBe("2026-10-20T04:59:59.000Z");
  });
});
