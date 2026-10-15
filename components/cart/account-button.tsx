"use client";

import Link from "next/link";
import { IconUser } from "@/components/ui/icons";
import { useCart } from "@/lib/cart/store";

/** Acceso a la cuenta en la cabecera: icono en el móvil, nombre o "Entrar" desde 640 px. */
export function AccountButton() {
  const user = useCart((s) => s.user);
  const ready = useCart((s) => s.ready);
  const signedIn = ready && !!user;
  return (
    <Link
      href={signedIn ? "/cuenta" : "/entrar"}
      prefetch={false}
      className="grid h-10 min-w-10 place-items-center rounded-pildora border border-blanco/30 px-2 font-etiqueta transition-colors hover:bg-blanco hover:text-negro sm:flex sm:px-3"
      aria-label={signedIn ? `Tu cuenta: ${user.name}` : "Entrar a tu cuenta"}
    >
      <IconUser size={19} className="sm:hidden" />
      <span className="hidden max-w-28 truncate sm:inline">
        {signedIn ? user.name.split(" ")[0] : "Entrar"}
      </span>
    </Link>
  );
}
