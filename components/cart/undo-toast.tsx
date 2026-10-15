"use client";

import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart/store";
import { cn } from "@/lib/utils";

/**
 * "Quitaste X · Deshacer": visible 6 segundos después de quitar un producto.
 * - placement "fixed": abajo en la pantalla (página /carrito).
 * - placement "inline": dentro del panel lateral. Va DENTRO del diálogo modal: fuera de él no se
 *   podría tocar sin cerrar el panel ni lo leerían los lectores de pantalla.
 */
export function UndoToast({ placement }: { placement: "fixed" | "inline" }) {
  const removed = useCart((s) => s.removed);
  const undo = useCart((s) => s.undoRemove);
  // El aviso se oculta solo a los 6 s: se recuerda cuál ya expiró.
  const [expired, setExpired] = useState<typeof removed>(null);
  const visible = removed !== null && removed !== expired;

  useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setExpired(removed), 6000);
    return () => clearTimeout(t);
  }, [removed]);

  return (
    <div
      aria-live="polite"
      className={cn(
        placement === "fixed"
          ? "pointer-events-none fixed inset-x-0 bottom-4 z-[150] flex justify-center px-4"
          : "sticky bottom-0 z-10",
      )}
    >
      {visible && removed && (
        <div className="pointer-events-auto flex items-center justify-between gap-4 bg-negro px-5 py-3 text-sm text-blanco shadow-[0_16px_40px_-16px_rgb(0_0_0/0.6)] motion-ok:animate-[linea-sube_400ms_var(--ease-out-expo)]">
          <span>
            Quitaste <strong>{removed.name}</strong>.
          </span>
          <button
            type="button"
            onClick={undo}
            className="font-titular text-xs text-azul-cielo underline underline-offset-4 hover:text-blanco"
          >
            Deshacer
          </button>
        </div>
      )}
    </div>
  );
}
