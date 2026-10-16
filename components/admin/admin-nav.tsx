"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Resumen" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/productos", label: "Productos" },
  { href: "/admin/clientes", label: "Clientes" },
  { href: "/admin/club", label: "Club" },
  { href: "/admin/cupones", label: "Cupones" },
  { href: "/admin/envios", label: "Envíos" },
] as const;

/** Navegación del panel: columna en escritorio, fila desplazable en el móvil. */
export function AdminNav() {
  return (
    <Suspense fallback={<NavList pathname="" />}>
      <ActiveNav />
    </Suspense>
  );
}

function ActiveNav() {
  return <NavList pathname={usePathname()} />;
}

function NavList({ pathname }: { pathname: string }) {
  const active = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  return (
    <nav aria-label="Panel" className="min-w-0">
      <ul className="flex [scrollbar-width:none] gap-1 overflow-x-auto lg:grid lg:gap-0.5">
        {ITEMS.map((item, i) => (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={active(item.href) ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 px-3 py-2 font-etiqueta text-tinta-300 transition-colors hover:text-blanco",
                "aria-[current=page]:bg-blanco aria-[current=page]:text-negro",
              )}
            >
              <span
                className="hidden text-tinta-300 group-aria-[current=page]:text-tinta-500 lg:inline"
                aria-hidden="true"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
