import type { CSSProperties, ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

type StackedHeadlineProps = {
  as?: ElementType;
  id?: string;
  /** Cada elemento es una línea del titular apilado. */
  lines: ReactNode[];
  className?: string;
  lineClassName?: string;
  /** Clases por línea (p. ej. un z-index distinto para que una pase por delante de la foto). */
  lineClassNames?: (string | undefined)[];
  /** Retraso inicial en ms. */
  delay?: number;
};

/**
 * Titular apilado para el PRIMER pantallazo (hero). Cada línea sube desde una máscara con
 * animación CSS pura: arranca en el primer pintado, sin esperar a JS, así no retrasa el LCP.
 * Debajo del primer pantallazo usa <RevealText> (GSAP SplitText), que divide líneas reales.
 */
export function StackedHeadline({
  as: Tag = "h1",
  id,
  lines,
  className,
  lineClassName,
  lineClassNames,
  delay = 0,
}: StackedHeadlineProps) {
  return (
    <Tag id={id} className={className}>
      {lines.map((line, i) => (
        <span
          key={i}
          className={cn(
            "-mt-[0.16em] block overflow-clip pt-[0.16em] pb-[0.06em]",
            lineClassName,
            lineClassNames?.[i],
          )}
        >
          <span
            className="block motion-ok:animate-[linea-sube_var(--duration-epica)_var(--ease-out-expo)_both]"
            style={{ animationDelay: `${delay + i * 90}ms` } as CSSProperties}
          >
            {line}
          </span>
          {i < lines.length - 1 && " "}
        </span>
      ))}
    </Tag>
  );
}
