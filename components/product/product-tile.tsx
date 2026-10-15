import Image from "next/image";
import Link from "next/link";
import { WishlistButton } from "@/components/account/wishlist-button";
import { ColorDots } from "@/components/ui/color-dots";
import { Price } from "@/components/ui/price";
import { Tag } from "@/components/ui/tag";
import type { CatalogProduct } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export function productBadge(p: CatalogProduct): string | null {
  if (p.badges.upcoming) return "Próximo drop";
  if (p.badges.soldOut) return "Agotado";
  if (p.badges.lastSizes) return "Últimas tallas";
  if (p.badges.isNew) return "Nuevo";
  return null;
}

type ProductTileProps = {
  product: CatalogProduct;
  /** Tamaños de la imagen para next/image según la rejilla donde va. */
  sizes?: string;
  /** Proporción del panel (la rejilla asimétrica usa varias). */
  aspect?: "4/5" | "3/4" | "1/1" | "4/3";
  preload?: boolean;
  className?: string;
};

/**
 * Tarjeta de producto del catálogo: panel con esquina cortada, segunda foto al pasar el ratón,
 * etiqueta automática, puntos de color y precio. Toda la tarjeta es un único enlace.
 */
export function ProductTile({
  product: p,
  sizes = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
  aspect = "4/5",
  preload,
  className,
}: ProductTileProps) {
  const [first, second] = p.images;
  const badge = productBadge(p);
  const colors = [
    ...new Map(
      p.variants.map((v) => [v.colorName, { name: v.colorName, hex: v.colorHex }]),
    ).values(),
  ];

  return (
    <article className={cn("group/tarjeta relative", className)}>
      <Link
        href={`/producto/${p.slug}`}
        className="block focus-visible:outline-offset-4"
        prefetch={false}
      >
        <div
          className="relative isolate overflow-hidden bg-tinta-50 esquina-cortada"
          style={{ aspectRatio: aspect }}
        >
          {first && (
            <Image
              src={first.url}
              alt={first.alt}
              fill
              sizes={sizes}
              preload={preload}
              className="object-cover transition-[opacity,scale] duration-700 ease-[var(--ease-out-expo)] group-hover/tarjeta:scale-[1.03]"
            />
          )}
          {second && (
            <Image
              src={second.url}
              alt=""
              fill
              sizes={sizes}
              className="object-cover opacity-0 transition-opacity duration-500 ease-[var(--ease-out-expo)] group-hover/tarjeta:opacity-100 motion-reduce:transition-none"
            />
          )}
          {badge && (
            <Tag
              tone={badge === "Próximo drop" ? "bloque" : "invertido"}
              className="absolute top-3 left-3"
            >
              {badge}
            </Tag>
          )}
          <span
            aria-hidden="true"
            className="absolute right-3 bottom-3 grid size-11 place-items-center bg-negro text-blanco transition-colors duration-300 octagono group-hover/tarjeta:bg-azul-cielo group-hover/tarjeta:text-negro"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5 -rotate-45 transition-transform duration-300 ease-[var(--ease-salto)] group-hover/tarjeta:rotate-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinecap="square"
            >
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          </span>
        </div>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-etiqueta text-texto-suave">{p.brand.name}</p>
            <h3 className="mt-1 font-titular text-sm leading-tight">{p.name}</h3>
          </div>
        </div>
      </Link>
      <WishlistButton
        productId={p.id}
        productName={p.name}
        className="absolute top-3 right-3 z-10"
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <Price value={p.priceCop} before={p.compareAtCop ?? undefined} className="text-sm" />
        {colors.length > 0 && <ColorDots colors={colors} className="shrink-0" />}
      </div>
    </article>
  );
}
