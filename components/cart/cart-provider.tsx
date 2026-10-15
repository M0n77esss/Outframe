"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart/store";
import { UndoToast } from "./undo-toast";

/** El panel del carrito se carga la primera vez que se abre (no pesa en la carga inicial). */
const CartDrawer = dynamic(() => import("./cart-drawer"), { ssr: false });

/**
 * Arranca el carrito una vez por visita: lee la sesión, carga el carrito de la cuenta si la hay
 * y lo cotiza en el servidor. Además pinta el panel lateral y el aviso de "deshacer".
 */
export function CartProvider() {
  const init = useCart((s) => s.init);
  const drawerOpen = useCart((s) => s.drawerOpen);
  const [drawerLoaded, setDrawerLoaded] = useState(false);
  // Una vez abierto, el panel queda montado (para que anime al cerrar y al volver a abrir).
  if (drawerOpen && !drawerLoaded) setDrawerLoaded(true);

  useEffect(() => {
    void init();
  }, [init]);

  return (
    <>
      {drawerLoaded && <CartDrawer />}
      {/* Con el panel abierto, el aviso de deshacer vive dentro del panel. */}
      {!drawerOpen && <UndoToast placement="fixed" />}
    </>
  );
}
