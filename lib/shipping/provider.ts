/**
 * Transportadoras (preparado para después). Hoy el envío se cobra por zona (zones.ts) y la guía se
 * escribe a mano desde el admin. Para conectar Coordinadora, Servientrega, Envía o un agregador como
 * Mipaquete, implementa esta interfaz y elígela por variable de entorno, igual que los pagos.
 */
export type ShipmentRequest = {
  orderNumber: string;
  recipient: string;
  phone: string;
  departmentCode: string;
  municipalityCode: string;
  addressLine: string;
  neighborhood: string;
  notes?: string | null;
  /** Valor declarado (COP enteros) y paquetes. */
  declaredValueCop: number;
  packages: { weightGrams: number; lengthCm: number; widthCm: number; heightCm: number }[];
};

export type Shipment = {
  carrier: string;
  trackingCode: string;
  labelUrl?: string;
  trackingUrl?: string;
};

export interface ShippingProvider {
  readonly id: string;
  /** Cotiza con la transportadora (si no se implementa, se usan las tarifas por zona). */
  quote?(request: ShipmentRequest): Promise<{ costCop: number; daysMin: number; daysMax: number }>;
  /** Genera la guía. */
  createShipment(request: ShipmentRequest): Promise<Shipment>;
  /** Estado actual según la transportadora (para pasar el pedido a "entregado"). */
  track?(trackingCode: string): Promise<{ delivered: boolean; lastEvent?: string }>;
}

/** Proveedor manual: la guía la escribe el equipo en el admin (Fase 6). */
export const manualShipping: ShippingProvider = {
  id: "manual",
  async createShipment() {
    throw new Error("Con el envío manual, la guía se registra desde el admin.");
  },
};
