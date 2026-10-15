/**
 * Dinero en Outspace: SIEMPRE pesos colombianos enteros (sin centavos, sin float).
 * Los precios y totales se calculan en el servidor; el cliente solo los formatea.
 */

const COP_FORMAT = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const NUMBER_FORMAT = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

export function assertCop(value: number): void {
  if (!Number.isSafeInteger(value)) {
    throw new TypeError(`Monto COP inválido: ${value}. Debe ser un entero.`);
  }
}

/**
 * Formatea un monto en COP: 459900 → "$ 459.900".
 * El espacio entre "$" y el número es de no separación (no se parte en dos líneas).
 */
export function formatCOP(value: number): string {
  assertCop(value);
  return COP_FORMAT.format(value);
}

/** Número con separador de miles colombiano: 12480 → "12.480". */
export function formatNumber(value: number): string {
  return NUMBER_FORMAT.format(value);
}

/** Wompi trabaja en centavos: 459900 COP → 45990000. */
export function copToCents(value: number): number {
  assertCop(value);
  return value * 100;
}

/** Porcentaje de descuento redondeado hacia abajo (nunca prometemos más de lo real). */
export function discountPercent(price: number, before: number): number {
  assertCop(price);
  assertCop(before);
  if (before <= 0 || price >= before) return 0;
  return Math.floor(((before - price) / before) * 100);
}
