"use client";

import { useMemo, useState } from "react";
import { flyToCart } from "@/components/cart/fly-to-cart";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics/events";
import { useCart } from "@/lib/cart/store";
import { IconWhatsApp } from "@/components/ui/icons";
import { compareSizes } from "@/lib/catalog/filters";
import type { CatalogVariant, CategoryKind } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { WishlistButton } from "@/components/account/wishlist-button";
import { SizeGuide } from "./size-guide";

type Props = {
  productId: string;
  name: string;
  kind: CategoryKind;
  variants: CatalogVariant[];
  /** Base del enlace de WhatsApp (calculado en el servidor). Se le añade la talla elegida. */
  whatsappNumber: string | null;
  productUrl: string;
  /** Precio que ve el cliente (solo para avisar si cambia; el carrito lo cotiza el servidor). */
  priceCop: number;
  /** Datos para la analítica (marca, categoría, slug). */
  brand: string;
  category: string;
  slug: string;
};

/**
 * Elección de color y talla con stock por talla. Las tallas agotadas se ven tachadas y no se
 * pueden elegir; con 1–2 unidades se avisa "Quedan N". Añadir lleva al carrito con "volar al carrito".
 */
export function ProductPurchase({
  productId,
  name,
  kind,
  variants,
  whatsappNumber,
  productUrl,
  priceCop,
  brand,
  category,
  slug,
}: Props) {
  const add = useCart((s) => s.add);
  const colors = useMemo(
    () => [...new Map(variants.map((v) => [v.colorName, v.colorHex])).entries()],
    [variants],
  );
  const [color, setColor] = useState(colors[0]?.[0] ?? "");
  const [size, setSize] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const forColor = variants
    .filter((v) => v.colorName === color)
    .sort((a, b) => compareSizes(a.size, b.size));
  const selected = forColor.find((v) => v.size === size);
  const singleSize = forColor.length === 1;
  const chosen = singleSize ? forColor[0] : selected;
  const soldOut = forColor.every((v) => v.stock === 0);

  const waText = `¡Hola Outspace! Tengo dudas con la talla de ${name}${chosen && !singleSize ? ` (talla ${chosen.size})` : ""}. ${productUrl}`;
  const waHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(waText)}`
    : "/contacto";

  return (
    <div className="grid gap-6">
      {colors.length > 1 && (
        <fieldset>
          <legend className="font-etiqueta text-texto-suave">
            Color: <span className="text-texto">{color}</span>
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {colors.map(([c, hex]) => (
              <label key={c} className="cursor-pointer">
                <input
                  type="radio"
                  name="color"
                  value={c}
                  checked={color === c}
                  onChange={() => {
                    setColor(c);
                    setSize(null);
                  }}
                  className="peer sr-only"
                />
                <span className="flex items-center gap-2 border-2 border-linea-suave px-3 py-2 text-sm peer-checked:border-texto peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--foco)]">
                  <span
                    aria-hidden="true"
                    className="size-4 rounded-full border border-texto/30"
                    style={{ backgroundColor: hex }}
                  />
                  {c}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {!singleSize && (
        <fieldset>
          <div className="flex items-center justify-between gap-4">
            <legend className="font-etiqueta text-texto-suave">
              Talla
              {selected ? (
                <>
                  : <span className="text-texto">{selected.size}</span>
                </>
              ) : (
                ""
              )}
            </legend>
            <SizeGuide kind={kind} />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
            {forColor.map((v) => {
              const out = v.stock === 0;
              const few = v.stock > 0 && v.stock <= 2;
              return (
                <label
                  key={v.id}
                  className={cn("relative", out ? "cursor-not-allowed" : "cursor-pointer")}
                >
                  <input
                    type="radio"
                    name="talla"
                    value={v.size}
                    disabled={out}
                    checked={size === v.size}
                    onChange={() => {
                      setSize(v.size);
                      setNotice("");
                    }}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      "grid h-12 place-items-center border font-mono text-sm transition-colors",
                      "peer-checked:border-texto peer-checked:bg-texto peer-checked:text-fondo",
                      "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--foco)]",
                      out
                        ? "border-linea-suave text-texto-suave line-through"
                        : "border-linea hover:bg-tinta-50",
                    )}
                  >
                    {v.size}
                  </span>
                  {few && (
                    <span className="absolute -top-2 right-1 bg-azul-cielo px-1 font-etiqueta text-[9px] text-negro">
                      Quedan {v.stock}
                    </span>
                  )}
                  <span className="sr-only">
                    {out ? " (agotada)" : few ? ` (quedan ${v.stock})` : ""}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="grid gap-3">
        <Button
          size="lg"
          arrow={!soldOut}
          disabled={soldOut}
          onClick={() => {
            if (!chosen) {
              setNotice("Elige tu talla primero.");
              return;
            }
            setNotice("");
            void flyToCart(document.querySelector("[data-fly-source]"));
            add(chosen.id, 1, priceCop);
            track({
              name: "add_to_cart",
              value: priceCop,
              items: [
                {
                  item_id: slug,
                  item_name: name,
                  item_brand: brand,
                  item_category: category,
                  item_variant: [chosen.colorName, chosen.size].filter(Boolean).join(" / "),
                  price: priceCop,
                  quantity: 1,
                },
              ],
            });
          }}
        >
          {soldOut ? "Agotado" : "Añadir al carrito"}
        </Button>
        <p role="status" className="min-h-5 font-etiqueta text-acento-texto">
          {notice}
        </p>
        <div className="flex gap-3">
          <a
            href={waHref}
            target={whatsappNumber ? "_blank" : undefined}
            rel="noopener noreferrer"
            className="flex h-12 min-w-0 flex-1 items-center justify-center gap-3 border-2 border-linea font-titular text-sm hover:bg-texto hover:text-fondo"
          >
            <IconWhatsApp size={20} /> ¿Dudas con la talla?
          </a>
          <WishlistButton productId={productId} productName={name} variant="ficha" />
        </div>
      </div>
    </div>
  );
}
