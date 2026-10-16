"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useTransition } from "react";
import { useCart } from "@/lib/cart/store";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/cuenta", label: "Resumen" },
  { href: "/cuenta/club", label: "Club" },
  { href: "/cuenta/pedidos", label: "Pedidos" },
  { href: "/cuenta/deseos", label: "Deseos" },
  { href: "/cuenta/direcciones", label: "Direcciones" },
  { href: "/cuenta/perfil", label: "Perfil" },
  { href: "/cuenta/privacidad", label: "Privacidad" },
] as const;

/** Menú de la cuenta: chips desplazables en el móvil, columna con contador "01 —" en escritorio. */
export function AccountNav() {
  // Suspense: en rutas dinámicas la ruta actual llega al pedir la página (ver nav-links.tsx).
  return (
    <Suspense fallback={<AccountNavList pathname="" />}>
      <ActiveAccountNav />
    </Suspense>
  );
}

function ActiveAccountNav() {
  return <AccountNavList pathname={usePathname()} />;
}

function AccountNavList({ pathname }: { pathname: string }) {
  const router = useRouter();
  const logout = useCart((s) => s.logout);
  const [pending, start] = useTransition();
  if (pathname.startsWith("/cuenta/bienvenida")) return null;

  const active = (href: string) =>
    href === "/cuenta" ? pathname === "/cuenta" : pathname.startsWith(href);

  return (
    <nav aria-label="Tu cuenta" className="-mx-[var(--spacing-margen)] min-w-0 lg:mx-0">
      <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto px-[var(--spacing-margen)] pb-2 lg:grid lg:gap-0 lg:overflow-visible lg:border-t lg:border-linea lg:px-0">
        {ITEMS.map((item, i) => (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={active(item.href) ? "page" : undefined}
              className={cn(
                "flex h-9 items-center rounded-pildora border border-linea px-4 font-etiqueta transition-colors hover:bg-texto hover:text-fondo aria-[current=page]:bg-texto aria-[current=page]:text-fondo",
                "lg:h-auto lg:rounded-none lg:border-0 lg:border-b lg:border-linea-suave lg:px-0 lg:py-3 lg:hover:bg-transparent lg:hover:text-acento-texto lg:aria-[current=page]:bg-transparent lg:aria-[current=page]:text-acento-texto",
              )}
            >
              <span className="mr-3 hidden text-texto-suave lg:inline" aria-hidden="true">
                {String(i + 1).padStart(2, "0")} —
              </span>
              {item.label}
            </Link>
          </li>
        ))}
        <li className="shrink-0 lg:pt-4">
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await logout();
                router.replace("/");
              })
            }
            className="flex h-9 items-center px-4 font-etiqueta text-texto-suave underline underline-offset-4 hover:text-texto disabled:opacity-50 lg:h-auto lg:px-0"
          >
            {pending ? "Saliendo…" : "Salir"}
          </button>
        </li>
      </ul>
    </nav>
  );
}
