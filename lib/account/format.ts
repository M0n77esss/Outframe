/** Formatos de la cuenta (sin dependencias: se pueden usar en el navegador). */
const TZ = "America/Bogota";

export function formatDate(value: string | Date): string {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatDateTime(value: string | Date): string {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export type OrderStatusKey =
  | "pendiente_pago"
  | "pagado"
  | "preparando"
  | "enviado"
  | "entregado"
  | "cancelado"
  | "devuelto"
  | "rechazado"
  | "reembolsado";

export const ORDER_STATUS: Record<OrderStatusKey, { label: string; hint: string }> = {
  pendiente_pago: {
    label: "Esperando pago",
    hint: "Recibimos tu pedido. Falta confirmar el pago.",
  },
  pagado: { label: "Pagado", hint: "Pago aprobado. Ya lo estamos alistando." },
  preparando: { label: "Preparando", hint: "Revisamos que todo sea original y lo empacamos." },
  enviado: { label: "En camino", hint: "Va con la transportadora. Usa la guía para seguirlo." },
  entregado: { label: "Entregado", hint: "Llegó a tu puerta. ¡Que lo disfrutes!" },
  cancelado: { label: "Cancelado", hint: "Este pedido se canceló." },
  devuelto: { label: "Devuelto", hint: "Recibimos la devolución de este pedido." },
  rechazado: { label: "Pago rechazado", hint: "El pago no se aprobó. Puedes intentarlo de nuevo." },
  reembolsado: { label: "Reembolsado", hint: "Te devolvimos el dinero de este pedido." },
};

/** Pasos de la línea de tiempo del seguimiento (cancelado/devuelto se muestran aparte). */
export const ORDER_STEPS: OrderStatusKey[] = [
  "pendiente_pago",
  "pagado",
  "preparando",
  "enviado",
  "entregado",
];
