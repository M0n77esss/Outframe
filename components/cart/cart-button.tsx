"use client";

import { IconBag } from "@/components/ui/icons";
import { useCart } from "@/lib/cart/store";
import { cn } from "@/lib/utils";

/** Icono del carrito en la cabecera. Es el destino de "volar al carrito"; el contador rebota. */
export function CartButton() {
  const ready = useCart((s) => s.ready);
  const count = useCart((s) =>
    s.priced
      ? s.priced.itemCount
      : s.lines.filter((l) => !l.savedForLater).reduce((a, l) => a + l.quantity, 0),
  );
  const bump = useCart((s) => s.bump);
  const setDrawer = useCart((s) => s.setDrawer);
  const settled = useCart((s) => s.ready && !s.pending);
  const shown = ready ? count : 0;

  return (
    <button
      type="button"
      data-cart-target=""
      // Señal para pruebas y depuración: el carrito terminó de sincronizar con el servidor.
      data-cart-ready={settled ? "true" : "false"}
      onClick={() => setDrawer(true)}
      className="relative grid size-10 place-items-center rounded-pildora border border-blanco/30 transition-colors hover:bg-blanco hover:text-negro"
      aria-label={
        shown ? `Carrito, ${shown} ${shown === 1 ? "producto" : "productos"}` : "Carrito vacío"
      }
    >
      <IconBag size={19} />
      {shown > 0 && (
        <span
          key={bump}
          className={cn(
            "absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-pildora bg-azul-cielo px-1 font-mono text-[10px] font-bold text-negro",
            bump > 0 && "motion-ok:animate-[rebote_600ms_var(--ease-salto)_720ms_both]",
          )}
        >
          {shown}
        </span>
      )}
    </button>
  );
}
