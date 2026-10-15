import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AddToCartButton } from "@/components/ui/add-to-cart-button";
import { ColorDots, type ColorOption } from "@/components/ui/color-dots";
import { Price } from "@/components/ui/price";
import { Tag } from "@/components/ui/tag";

type ProductCardProps = {
  brand: string;
  name: string;
  href: string;
  price: number;
  priceBefore?: number;
  colors?: ColorOption[];
  /** Etiqueta del producto: "NUEVO", "ÚLTIMAS TALLAS"… */
  tag?: string;
  /** Imagen principal (en la Fase 1, <Image> de producto). */
  media: ReactNode;
  /** Fondo del panel: niebla (FRZN) o degradado de marca (perfumes, destacados). */
  panel?: "niebla" | "degradado" | "blanco";
  className?: string;
};

/**
 * Tarjeta de producto: panel con esquina cortada, etiqueta entre corchetes, botón octogonal de
 * añadir y datos en monoespaciada. Toda la tarjeta es un enlace (patrón de enlace estirado);
 * el botón de añadir queda por encima.
 */
export function ProductCard({
  brand,
  name,
  href,
  price,
  priceBefore,
  colors,
  tag,
  media,
  panel = "niebla",
  className,
}: ProductCardProps) {
  return (
    <article className={cn("group/tarjeta relative", className)}>
      {/* El botón va fuera del panel: el clip-path del panel crea un contexto de apilamiento
          y el enlace estirado lo taparía. */}
      <div className="relative">
        <div
          className={cn(
            "grano relative isolate grid aspect-[4/5] place-items-center overflow-hidden esquina-cortada",
            panel === "niebla" && "bg-niebla",
            panel === "degradado" && "bg-degradado",
            panel === "blanco" && "border border-linea-suave bg-blanco",
          )}
        >
          <div className="w-[78%] transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover/tarjeta:-translate-y-1 group-hover/tarjeta:scale-[1.04]">
            {media}
          </div>
          {tag && (
            <Tag tone="invertido" className="absolute top-3 left-3">
              {tag}
            </Tag>
          )}
        </div>
        <AddToCartButton productName={name} className="absolute right-3 bottom-3 z-10" />
      </div>

      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-etiqueta text-texto-suave">{brand}</p>
          <h3 className="mt-1 font-titular text-sm leading-tight">
            <a
              href={href}
              className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-4 focus-visible:after:outline-[var(--foco)]"
            >
              {name}
            </a>
          </h3>
        </div>
        {colors && <ColorDots colors={colors} className="mt-1 shrink-0" />}
      </div>
      <Price value={price} before={priceBefore} className="mt-2 text-sm" />
    </article>
  );
}
