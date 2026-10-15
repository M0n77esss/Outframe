import { describe, expect, it } from "vitest";
import { deliveryWindow, quoteShipping, zoneFor, type ShippingRate } from "./zones";

const RATES: ShippingRate[] = [
  {
    zone: "medellin",
    label: "Medellín y área metropolitana",
    priceCop: 9900,
    daysMin: 1,
    daysMax: 2,
    municipalities: ["05001", "05266"],
  },
  {
    zone: "principales",
    label: "Ciudades principales",
    priceCop: 14900,
    daysMin: 2,
    daysMax: 4,
    municipalities: ["11001"],
  },
  {
    zone: "resto",
    label: "Resto del país",
    priceCop: 19900,
    daysMin: 3,
    daysMax: 7,
    municipalities: [],
  },
];

describe("envío por zonas", () => {
  it("elige la zona por el código DANE y cae en 'resto' si no está listado", () => {
    expect(zoneFor("05266", RATES).zone).toBe("medellin");
    expect(zoneFor("11001", RATES).zone).toBe("principales");
    expect(zoneFor("97001", RATES).zone).toBe("resto");
  });

  it("cobra la tarifa de la zona por debajo del umbral y es gratis desde el umbral", () => {
    expect(quoteShipping("11001", 249_999, RATES, 250_000)).toMatchObject({
      costCop: 14900,
      free: false,
    });
    expect(quoteShipping("11001", 250_000, RATES, 250_000)).toMatchObject({
      costCop: 0,
      baseCop: 14900,
      free: true,
    });
  });

  it("describe los días hábiles", () => {
    expect(deliveryWindow(1, 2)).toBe("1 a 2 días hábiles");
    expect(deliveryWindow(3, 3)).toBe("3 días hábiles");
  });
});
