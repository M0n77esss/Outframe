"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart/store";

/** Acceso a la cuenta en la cabecera (sesión de prueba hasta la Fase 3). */
export function AccountButton() {
  const user = useCart((s) => s.user);
  const ready = useCart((s) => s.ready);
  return (
    <Link
      href="/entrar"
      className="hidden h-10 items-center rounded-pildora border border-blanco/30 px-3 font-etiqueta transition-colors hover:bg-blanco hover:text-negro sm:flex"
      aria-label={user ? `Tu cuenta: ${user.name}` : "Entrar a tu cuenta"}
    >
      {ready && user ? user.name.split(" ")[0] : "Entrar"}
    </Link>
  );
}
