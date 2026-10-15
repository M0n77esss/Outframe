import { ORDER_STATUS, type OrderStatusKey } from "@/lib/account/format";
import { cn } from "@/lib/utils";

/** Estado del pedido como etiqueta mono. Entregado en azul; cancelado/devuelto tachado suave. */
export function OrderStatusTag({ status, dark }: { status: OrderStatusKey; dark?: boolean }) {
  const done = status === "entregado";
  const off = ["cancelado", "devuelto", "rechazado", "reembolsado"].includes(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 px-2.5 py-1 font-etiqueta",
        dark ? "bg-blanco text-negro" : "bg-tinta-100 text-negro",
        done && "bg-azul-cielo text-negro",
        off && "bg-transparent text-texto-suave line-through",
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 bg-current", !done && !off && "motion-ok:animate-pulse")}
      />
      {ORDER_STATUS[status].label}
    </span>
  );
}
