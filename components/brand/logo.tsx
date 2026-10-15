import Image from "next/image";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { LOGO_SHAPES, LOGO_TEXTURES, type LogoShape, type LogoTexture } from "./logo-data";

export type LogoTone = "negro" | "blanco" | "azul" | "degradado" | "actual";

const TONE_PAINT: Record<LogoTone, string> = {
  negro: "var(--color-negro)",
  blanco: "var(--color-blanco)",
  azul: "var(--color-azul-cielo)",
  degradado: "var(--gradient-marca)",
  actual: "currentColor",
};

type LogoProps = {
  /** Forma del logo. Por defecto, figura + nombre (la versión para cabeceras). */
  variant?: LogoShape;
  /** Color: negro, blanco, azul cielo, degradado de marca o el color de texto actual. */
  tone?: LogoTone;
  /** Texto alternativo. Pasa "" si el logo es decorativo (por ejemplo, junto a un texto que ya dice Outspace). */
  title?: string;
  className?: string;
  style?: CSSProperties;
};

/**
 * Logo vectorial de Outspace. Usa el SVG como máscara y lo pinta con CSS, así sirve un único
 * archivo por forma para cualquier color o degradado. El ancho lo decide `className` (p. ej. `w-40`);
 * la altura sale de la proporción real del dibujo.
 */
export function Logo({
  variant = "figura-nombre",
  tone = "actual",
  title = "Outspace",
  className,
  style,
}: LogoProps) {
  const shape = LOGO_SHAPES[variant];
  const mask = `url(/brand/${variant}-negro.svg)`;
  const decorative = title === "";

  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative || undefined}
      data-logo={variant}
      className={cn("inline-block shrink-0 align-middle [forced-color-adjust:none]", className)}
      style={{
        aspectRatio: `${shape.width} / ${shape.height}`,
        background: TONE_PAINT[tone],
        maskImage: mask,
        WebkitMaskImage: mask,
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
        ...style,
      }}
    />
  );
}

type LogoTextureProps = {
  name: LogoTexture;
  /** Texto alternativo. Pasa "" si es decorativo. */
  alt?: string;
  className?: string;
  preload?: boolean;
  sizes?: string;
  /** Sirve el archivo tal cual (para recursos ya diminutos, como el spray desenfocado). */
  unoptimized?: boolean;
};

/** Versión con la textura original del logo (grano y difuminado), para usos editoriales grandes. */
export function LogoTexture({
  name,
  alt = "Outspace",
  className,
  preload,
  sizes = "(min-width: 768px) 40vw, 80vw",
  unoptimized,
}: LogoTextureProps) {
  const { width, height } = LOGO_TEXTURES[name];
  return (
    <Image
      src={`/brand/textura/${name}.webp`}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      preload={preload}
      unoptimized={unoptimized}
      className={cn("h-auto select-none", className)}
      draggable={false}
    />
  );
}
