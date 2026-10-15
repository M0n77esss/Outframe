"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Navegación en píldora (lucir), solo escritorio. Marca la sección actual. */
export function NavLinks({ items }: { items: readonly { href: string; label: string }[] }) {
  const pathname = usePathname();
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
