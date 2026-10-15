"use client";

import { Dialog } from "radix-ui";
import { IconClose } from "@/components/ui/icons";
import { useCart } from "@/lib/cart/store";
import { CartContents } from "./cart-contents";
import { UndoToast } from "./undo-toast";

/** Carrito en panel lateral: entra desde la derecha al añadir un producto o tocar el icono. */
export default function CartDrawer() {
  const open = useCart((s) => s.drawerOpen);
  const setDrawer = useCart((s) => s.setDrawer);
  const count = useCart((s) => s.priced?.itemCount ?? 0);

  return (
    <Dialog.Root open={open} onOpenChange={setDrawer}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-negro/50 motion-ok:data-[state=open]:animate-[vt-fundido_250ms_ease-out]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-[100] flex w-full max-w-md flex-col bg-blanco text-negro shadow-[-24px_0_64px_-24px_rgb(0_0_0/0.4)] motion-ok:data-[state=open]:animate-[panel-entra_480ms_var(--ease-out-expo)]"
        >
          <header className="flex items-center justify-between border-b border-tinta-100 px-5 py-4">
            <Dialog.Title className="font-titular text-lg">
              Tu carrito{" "}
              {count > 0 && (
                <span className="font-mono text-sm font-normal text-tinta-500">({count})</span>
              )}
            </Dialog.Title>
            <Dialog.Close
              className="grid size-10 place-items-center hover:text-azul-profundo"
              aria-label="Cerrar carrito"
            >
              <IconClose />
            </Dialog.Close>
          </header>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
            <CartContents variant="drawer" onNavigate={() => setDrawer(false)} />
          </div>
          <UndoToast placement="inline" />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
