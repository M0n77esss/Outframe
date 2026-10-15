/**
 * Envío por zonas. Funciones puras (sin base de datos) para poder probarlas y usarlas en el navegador.
 * Las tarifas vienen de la tabla shipping_rates (editables desde el admin).
 */
export type ShippingRate = {
  zone: string;
  label: string;
  priceCop: number;
  daysMin: number;
  daysMax: number;
  municipalities: string[];
};

export type ShippingQuote = {
  zone: string;
  label: string;
  /** Lo que paga el cliente (0 si aplica envío gratis). */
  costCop: number;
  /** Tarifa normal de la zona, para mostrar "antes $ 14.900 · gratis". */
  baseCop: number;
  free: boolean;
  daysMin: number;
  daysMax: number;
};

/** Zona del municipio (código DANE). Si no está en ninguna lista, la zona sin municipios ("resto"). */
export function zoneFor(municipalityCode: string, rates: ShippingRate[]): ShippingRate {
  const match = rates.find((r) => r.municipalities.includes(municipalityCode));
  const fallback = rates.find((r) => r.municipalities.length === 0);
  const rate = match ?? fallback;
  if (!rate) throw new Error("No hay tarifa de envío para ese municipio.");
  return rate;
}

/**
 * Costo del envío. El umbral de envío gratis se mide sobre el total de productos YA con descuento
 * (igual que la barra del carrito).
 */
export function quoteShipping(
  municipalityCode: string,
  productsTotalCop: number,
  rates: ShippingRate[],
  freeFromCop: number,
): ShippingQuote {
  const rate = zoneFor(municipalityCode, rates);
  const free = productsTotalCop >= freeFromCop;
  return {
    zone: rate.zone,
    label: rate.label,
    costCop: free ? 0 : rate.priceCop,
    baseCop: rate.priceCop,
    free,
    daysMin: rate.daysMin,
    daysMax: rate.daysMax,
  };
}

/** "1 a 2 días hábiles" / "3 días hábiles". */
export function deliveryWindow(daysMin: number, daysMax: number): string {
  return daysMin === daysMax
    ? `${daysMin} ${daysMin === 1 ? "día hábil" : "días hábiles"}`
    : `${daysMin} a ${daysMax} días hábiles`;
}
