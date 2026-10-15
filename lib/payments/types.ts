/**
 * Pagos: interfaz común para Wompi (principal) y Mercado Pago (secundario).
 * El proveedor activo se elige con PAYMENT_PROVIDER. REGLA: un pedido solo cambia de estado por un
 * evento (webhook) VERIFICADO; nunca por lo que diga el navegador al volver de la pasarela.
 */
export type ProviderId = "wompi" | "mercadopago";

/** Estado del pago, igual para todas las pasarelas. */
export type PaymentStatus =
  "aprobado" | "rechazado" | "pendiente" | "anulado" | "reembolsado" | "error";

export type CheckoutOrder = {
  number: string;
  totalCop: number;
  email: string;
  customerName: string;
  customerPhone: string;
  customerDocument?: string | null;
  addressLine: string;
  city: string;
  region: string;
  /** Adónde vuelve el cliente al terminar (página de resultado, con su llave de acceso). */
  returnUrl: string;
  /** URL pública del webhook (Mercado Pago la recibe por pedido; Wompi la tiene en su panel). */
  webhookUrl: string;
  /** Vencimiento del pago = fin de la reserva de stock. */
  expiresAt: Date;
  items: { title: string; quantity: number; unitPriceCop: number }[];
  shippingCop: number;
  discountCop: number;
};

/** Lo que trae un webhook YA verificado y normalizado. */
export type VerifiedPaymentEvent = {
  provider: ProviderId;
  /** Clave única del evento para la idempotencia. */
  eventKey: string;
  /** Referencia = número del pedido. */
  reference: string;
  paymentId: string;
  status: PaymentStatus;
  amountCop: number;
  currency: string;
  payload: unknown;
};

export type ParsedWebhook =
  { ok: true; event: VerifiedPaymentEvent } | { ok: false; reason: string; payload: unknown };

export interface PaymentProvider {
  readonly id: ProviderId;
  /** URL a la que se manda al cliente para pagar (calculada y firmada en el servidor). */
  createCheckout(order: CheckoutOrder): Promise<{ url: string }>;
  /**
   * Verifica la firma del webhook y lo normaliza. ok: false si la firma no es válida.
   * Puede consultar la pasarela (Mercado Pago solo manda el id del pago).
   */
  parseWebhook(request: { headers: Headers; url: string; body: string }): Promise<ParsedWebhook>;
}
