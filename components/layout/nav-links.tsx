"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

type Items = readonly { href: string; label: string }[];

/**
 * Navegación en píldora (lucir), solo escritorio. Marca la sección actual.
 * En rutas dinámicas (p. ej. /cuenta/pedidos/[numero]) la ruta solo se conoce al pedirla: mientras
 * tanto se pinta la misma navegación sin marcar (Suspense), así no bloquea el prerender.
 */
export function NavLinks({ items }: { items: Items }) {
  return (
    <Suspense fallback={<NavList items={items} pathname="" />}>
      <ActiveNavLinks items={items} />
    </Suspense>
  );
}

function ActiveNavLinks({ items }: { items: Items }) {
  return <NavList items={items} pathname={usePathname()} />;
}

function NavList({ items, pathname }: { items: Items; pathname: string }) {
  return (
    <nav aria-label="Principal" className="mx-auto hidden lg:block">
      <ul className="flex items-center rounded-pildora border border-blanco/25 p-1">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-pildora px-4 py-1.5 font-etiqueta transition-colors",
                  active ? "bg-blanco text-negro" : "hover:bg-blanco/10",
                )}
              >
                {item.label
                  .replace("Perfumes árabes", "Perfumes")
                  .replace("Toda la tienda", "Tienda")}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
