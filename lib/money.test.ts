import { describe, expect, it } from "vitest";
import { copToCents, discountPercent, formatCOP, formatNumber } from "./money";

const NBSP = " ";

describe("formatCOP", () => {
  it("formatea con el estilo es-CO: $ 459.900", () => {
    expect(formatCOP(459900)).toBe(`$${NBSP}459.900`);
  });

  it("no muestra decimales", () => {
    expect(formatCOP(1249900)).toBe(`$${NBSP}1.249.900`);
    expect(formatCOP(0)).toBe(`$${NBSP}0`);
  });

  it("rechaza montos que no son enteros", () => {
    expect(() => formatCOP(459900.5)).toThrow(TypeError);
    expect(() => formatCOP(Number.NaN)).toThrow(TypeError);
  });
});

describe("formatNumber", () => {
  it("usa punto de miles", () => {
    expect(formatNumber(12480)).toBe("12.480");
  });
});

describe("copToCents", () => {
  it("multiplica por 100 para Wompi", () => {
    expect(copToCents(459900)).toBe(45990000);
  });
});

describe("discountPercent", () => {
  it("redondea hacia abajo", () => {
    expect(discountPercent(389900, 459900)).toBe(15);
  });

  it("es 0 si no hay descuento real", () => {
    expect(discountPercent(459900, 459900)).toBe(0);
    expect(discountPercent(500000, 459900)).toBe(0);
  });
});
