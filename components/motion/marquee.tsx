import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

type MarqueeProps = {
  items: ReactNode[];
  /** Segundos que tarda en recorrer una vuelta completa. */
  duration?: number;
  /** Sentido contrario (de izquierda a derecha). */
  reverse?: boolean;
  /** Separador entre elementos. */
  separator?: ReactNode;
  /** Nombre accesible de la lista (p. ej. "Marcas que vendemos"). */
  label: string;
  className?: string;
  itemClassName?: string;
};

/**
 * Cinta infinita (marcas, frases). Solo CSS: un transform que se repite, sin JS.
 * - Se pausa al pasar el ratón o al enfocar dentro.
 * - La segunda copia es aria-hidden para que no se lea dos veces.
 * - Sin .motion-ok (movimiento reducido o sin JS) es una lista estática que hace salto de línea.
 */
export function Marquee({
  items,
  duration = 30,
  reverse = false,
  separator = <span aria-hidden="true">✦</span>,
  label,
  className,
  itemClassName,
}: MarqueeProps) {
  const list = (hidden: boolean) => (
    <ul
      aria-label={hidden ? undefined : label}
      aria-hidden={hidden || undefined}
      // La copia del bucle no debe recibir foco (puede contener enlaces).
      inert={hidden || undefined}
      className={cn(
        "flex min-w-0 flex-wrap items-center justify-center gap-x-[0.6em] gap-y-2 pr-[0.6em]",
        "motion-ok:shrink-0 motion-ok:flex-nowrap",
        hidden && "hidden motion-ok:flex",
      )}
    >
      {items.map((item, i) => (
        <li key={i} className="flex items-center gap-[0.6em] whitespace-nowrap">
          <span className={itemClassName}>{item}</span>
          {separator}
        </li>
      ))}
    </ul>
  );

  return (
    <div className={cn("group relative max-w-full min-w-0 overflow-hidden", className)}>
      <div
        className={cn(
          "flex justify-center motion-ok:w-max motion-ok:animate-marquee",
          "group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused]",
          reverse && "[animation-direction:reverse]",
        )}
        style={{ "--marquee-duration": `${duration}s` } as CSSProperties}
      >
        {list(false)}
        {list(true)}
      </div>
    </div>
  );
}
