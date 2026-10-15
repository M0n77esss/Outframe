"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, use, useTransition, type ReactNode } from "react";
import { filtersToQuery } from "@/lib/catalog/filters";
import type { CatalogFilters } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type CatalogNav = {
  filters: CatalogFilters;
  pending: boolean;
  /** Aplica cambios a los filtros y actualiza la URL (sin perder el scroll). */
  update: (patch: Partial<CatalogFilters>) => void;
  reset: () => void;
};

const Ctx = createContext<CatalogNav | null>(null);

export function useCatalogNav(): CatalogNav {
  const value = use(Ctx);
  if (!value) throw new Error("useCatalogNav debe usarse dentro de <CatalogShell>");
  return value;
}

/**
 * Estado de navegación del catálogo. Los filtros viven en la URL: cada cambio hace
 * router.replace dentro de una transición, así la lista anterior se mantiene (atenuada) hasta
 * que llegan los resultados nuevos. Sin parpadeos ni saltos.
 */
export function CatalogShell({
  filters,
  children,
}: {
  filters: CatalogFilters;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const go = (next: Partial<CatalogFilters>) =>
    startTransition(() => {
      router.replace(`${pathname}${filtersToQuery(next)}`, { scroll: false });
    });

  return (
    <Ctx
      value={{
        filters,
        pending,
        update: (patch) => go({ ...filters, ...patch }),
        reset: () => go({ orden: filters.orden, q: filters.q }),
      }}
    >
      {children}
    </Ctx>
  );
}

/** Envoltorio de resultados: se atenúa mientras cargan los nuevos. */
export function CatalogResultsFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { pending } = useCatalogNav();
  return (
    <div
      aria-busy={pending}
      className={cn(
        "transition-opacity duration-300",
        pending && "pointer-events-none opacity-50",
        className,
      )}
    >
      {children}
    </div>
  );
}
