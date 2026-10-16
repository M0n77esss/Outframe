"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useCart } from "@/lib/cart/store";

/**
 * Drop que aún no sale: los socios Órbita y Galaxia pueden comprarlo antes (acceso anticipado).
 * El servidor también lo valida al cotizar; esto solo decide qué se muestra.
 */
export function EarlyAccess({
  dropAt,
  upcoming,
  purchase,
}: {
  dropAt: string;
  upcoming: ReactNode;
  purchase: ReactNode;
}) {
  const user = useCart((s) => s.user);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    fetch("/api/club/acceso", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ earlyAccessHours: number }>)
      .then((d) => {
        const hours = d.earlyAccessHours;
        if (alive)
          setOpen(hours > 0 && new Date(dropAt).getTime() - hours * 3_600_000 <= Date.now());
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [user, dropAt]);

  if (!open) return <>{upcoming}</>;
  return (
    <div className="grid gap-4">
      <p
        className="border-l-4 border-azul-cielo bg-niebla px-4 py-3 text-sm text-negro"
        data-testid="acceso-anticipado"
      >
        <strong className="font-titular">Acceso anticipado Outspace Club.</strong> Por tu nivel
        puedes comprarlo antes de que salga para todos.
      </p>
      {purchase}
    </div>
  );
}
