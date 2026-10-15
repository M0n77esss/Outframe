"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { IconHeart } from "@/components/ui/icons";
import { useCart } from "@/lib/cart/store";
import { cn } from "@/lib/utils";
import { useWishlist } from "@/lib/wishlist/store";

/** Corazón de la lista de deseos. Sin sesión, lleva a entrar y vuelve a esta página. */
export function WishlistButton({
  productId,
  productName,
  variant = "tarjeta",
  className,
}: {
  productId: string;
  productName: string;
  variant?: "tarjeta" | "ficha";
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useCart((s) => s.user);
  const ready = useCart((s) => s.ready);
  const status = useWishlist((s) => s.status);
  const load = useWishlist((s) => s.load);
  const toggle = useWishlist((s) => s.toggle);
  const saved = useWishlist((s) => s.ids.includes(productId));

  useEffect(() => {
    if (user && status === "idle") void load();
  }, [user, status, load]);

  function onClick() {
    if (!ready) return; // aún no sabemos si hay sesión
    if (!user) {
      router.push(`/entrar?siguiente=${encodeURIComponent(pathname)}`);
      return;
    }
    void toggle(productId);
  }

  const label = saved
    ? `Quitar ${productName} de tu lista de deseos`
    : `Guardar ${productName} en tu lista de deseos`;

  if (variant === "ficha") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        aria-label={label}
        className={cn(
          "flex h-12 shrink-0 items-center justify-center gap-2 border-2 border-linea px-4 font-titular text-sm transition-colors hover:bg-texto hover:text-fondo aria-pressed:border-azul-medio aria-pressed:text-acento-texto aria-pressed:hover:text-fondo",
          className,
        )}
      >
        <IconHeart
          size={20}
          filled={saved}
          className={cn(saved && "motion-ok:animate-[rebote_500ms_var(--ease-salto)]")}
        />
        <span className="sr-only sm:not-sr-only">{saved ? "Guardado" : "Guardar"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={label}
      className={cn(
        "grid size-10 place-items-center bg-blanco/90 text-negro backdrop-blur-sm transition-colors hover:bg-negro hover:text-blanco aria-pressed:text-azul-profundo aria-pressed:hover:text-blanco",
        className,
      )}
    >
      <IconHeart
        size={19}
        filled={saved}
        className={cn(saved && "motion-ok:animate-[rebote_500ms_var(--ease-salto)]")}
      />
    </button>
  );
}
