"use client";

import Image from "next/image";
import { Dialog } from "radix-ui";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { IconArrowLeft, IconArrowRight, IconClose, IconZoom } from "@/components/ui/icons";
import { IndexCounter } from "@/components/ui/index-counter";
import type { CatalogImage } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

/**
 * Galería de producto.
 * - Móvil: deslizamiento con scroll-snap (nativo, sin librerías) y contador "01 —— 02".
 * - Escritorio: flechas, miniaturas y zoom que sigue al cursor (solo transform).
 * - Toque o clic en la lupa: pantalla completa con pellizco para ampliar (zoom nativo).
 */
export function ProductGallery({ images, name }: { images: CatalogImage[]; name: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    const next = (i + images.length) % images.length;
    el.scrollTo({
      left: next * el.clientWidth,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    setIndex(next);
  };

  return (
    <div className="relative">
      <div
        ref={track}
        className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain [&::-webkit-scrollbar]:hidden"
        aria-roledescription="carrusel"
        aria-label={`Fotos de ${name}`}
      >
        {images.map((img, i) => (
          <div
            key={img.url}
            className="w-full shrink-0 snap-center"
            aria-roledescription="diapositiva"
            aria-label={`${i + 1} de ${images.length}`}
            data-fly-source={i === 0 ? "" : undefined}
          >
            <ZoomableImage image={img} preload={i === 0} onOpen={() => setZoomOpen(true)} />
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <IndexCounter current={index + 1} total={images.length} label="foto" />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            className="grid size-10 place-items-center border border-linea hover:bg-texto hover:text-fondo"
            aria-label="Foto anterior"
          >
            <IconArrowLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            className="grid size-10 place-items-center border border-linea hover:bg-texto hover:text-fondo"
            aria-label="Foto siguiente"
          >
            <IconArrowRight size={18} />
          </button>
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="grid size-10 place-items-center bg-texto text-fondo hover:bg-azul-cielo hover:text-negro"
            aria-label="Ver en pantalla completa"
          >
            <IconZoom size={18} />
          </button>
        </div>
      </div>

      <ul className="mt-4 hidden gap-3 lg:flex" aria-label="Miniaturas">
        {images.map((img, i) => (
          <li key={img.url}>
            <button
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Ver foto ${i + 1}`}
              aria-current={i === index}
              className={cn(
                "relative block size-20 overflow-hidden border-2 transition-colors",
                i === index ? "border-texto" : "border-transparent hover:border-linea-suave",
              )}
            >
              <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>

      <Dialog.Root open={zoomOpen} onOpenChange={setZoomOpen}>
        <Dialog.Portal>
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-[100] [touch-action:pinch-zoom] overflow-auto bg-blanco"
          >
            <Dialog.Title className="sr-only">Fotos de {name}</Dialog.Title>
            <Dialog.Close
              className="fixed top-4 right-4 z-10 grid size-12 place-items-center bg-negro text-blanco octagono"
              aria-label="Cerrar"
            >
              <IconClose />
            </Dialog.Close>
            <div className="grid gap-2">
              {images.map((img) => (
                <Image
                  key={img.url}
                  src={img.url}
                  alt={img.alt}
                  width={img.width}
                  height={img.height}
                  sizes="100vw"
                  className="mx-auto h-auto w-full max-w-5xl"
                />
              ))}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

/** Imagen con zoom que sigue al cursor (solo ratón). En táctil abre la pantalla completa. */
function ZoomableImage({
  image,
  preload,
  onOpen,
}: {
  image: CatalogImage;
  preload: boolean;
  onOpen: () => void;
}) {
  const [origin, setOrigin] = useState<string | null>(null);

  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(
      `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`,
    );
  };

  return (
    <button
      type="button"
      onClick={onOpen}
      onPointerMove={onMove}
      onPointerLeave={() => setOrigin(null)}
      className="relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-tinta-50 esquina-cortada"
      aria-label={`Ampliar: ${image.alt}`}
    >
      <Image
        src={image.url}
        alt={image.alt}
        fill
        preload={preload}
        sizes="(min-width: 1024px) 55vw, 100vw"
        className="object-cover transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={origin ? { transform: "scale(1.9)", transformOrigin: origin } : undefined}
      />
    </button>
  );
}
