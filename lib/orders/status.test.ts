import { describe, expect, it } from "vitest";
import { canMoveManually, statusAfterPayment } from "./status";

describe("estados del pedido por pago", () => {
  it("aprobado pasa a pagado (también tras un intento rechazado o vencido)", () => {
    expect(statusAfterPayment("pendiente_pago", "aprobado")).toBe("pagado");
    expect(statusAfterPayment("rechazado", "aprobado")).toBe("pagado");
    expect(statusAfterPayment("cancelado", "aprobado")).toBe("pagado");
  });

  it("rechazado o error solo afecta pedidos pendientes", () => {
    expect(statusAfterPayment("pendiente_pago", "rechazado")).toBe("rechazado");
    expect(statusAfterPayment("pendiente_pago", "error")).toBe("rechazado");
    expect(statusAfterPayment("pagado", "rechazado")).toBeNull();
  });

  it("pendiente no cambia nada; un evento repetido de aprobado tampoco", () => {
    expect(statusAfterPayment("pendiente_pago", "pendiente")).toBeNull();
    expect(statusAfterPayment("pagado", "aprobado")).toBeNull();
  });

  it("anulado cancela un pedido sin pagar y reembolsa uno pagado", () => {
    expect(statusAfterPayment("pendiente_pago", "anulado")).toBe("cancelado");
    expect(statusAfterPayment("enviado", "anulado")).toBe("reembolsado");
    expect(statusAfterPayment("pagado", "reembolsado")).toBe("reembolsado");
  });

  it("el equipo no puede marcar un pedido como pagado a mano", () => {
    expect(canMoveManually("pendiente_pago", "pagado")).toBe(false);
    expect(canMoveManually("pagado", "enviado")).toBe(true);
    expect(canMoveManually("enviado", "entregado")).toBe(true);
  });
});
