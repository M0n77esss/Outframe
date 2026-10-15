import type { OrderStatusKey } from "@/lib/account/format";
import type { PaymentStatus } from "@/lib/payments/types";

/**
 * Estados del pedido: pendiente_pago → pagado → preparando → enviado → entregado;
 * y cancelado, rechazado, reembolsado (devuelto queda para cambios/devoluciones).
 * Funciones puras: el servidor las usa al aplicar un webhook VERIFICADO o un cambio del equipo.
 */

/** Nuevo estado tras un evento de pago, o null si no cambia nada. */
export function statusAfterPayment(
  current: OrderStatusKey,
  payment: PaymentStatus,
): OrderStatusKey | null {
  const open = current === "pendiente_pago" || current === "rechazado" || current === "cancelado";
  const paidLike =
    current === "pagado" ||
    current === "preparando" ||
    current === "enviado" ||
    current === "entregado";
  switch (payment) {
    case "aprobado":
      // También si se había vencido o rechazado un intento anterior con la misma referencia.
      return open ? "pagado" : null;
    case "rechazado":
    case "error":
      return current === "pendiente_pago" ? "rechazado" : null;
    case "anulado":
      if (current === "pendiente_pago") return "cancelado";
      return paidLike ? "reembolsado" : null;
    case "reembolsado":
      return paidLike ? "reembolsado" : null;
    case "pendiente":
      return null;
  }
}

/** Cambios que puede hacer el equipo a mano (admin, Fase 6). El pago lo decide solo el webhook. */
const MANUAL: Partial<Record<OrderStatusKey, OrderStatusKey[]>> = {
  pagado: ["preparando", "enviado", "cancelado"],
  preparando: ["enviado", "cancelado"],
  enviado: ["entregado", "devuelto"],
  entregado: ["devuelto"],
  pendiente_pago: ["cancelado"],
};

export function canMoveManually(from: OrderStatusKey, to: OrderStatusKey): boolean {
  return MANUAL[from]?.includes(to) ?? false;
}

/** ¿Este estado libera el stock apartado? */
export function releasesStock(status: OrderStatusKey): boolean {
  return status === "rechazado" || status === "cancelado";
}
