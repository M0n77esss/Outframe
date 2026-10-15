import { discountPercent, formatCOP } from "@/lib/money";
import { cn } from "@/lib/utils";

type PriceProps = {
  /** Precio actual en COP (entero, calculado en el servidor). */
  value: number;
  /** Precio anterior, si hay descuento. */
  before?: number;
  className?: string;
};

/** Precio en Space Mono: "$ 459.900", con precio anterior tachado y % de descuento. */
export function Price({ value, before, className }: PriceProps) {
  const off = before ? discountPercent(value, before) : 0;
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 font-mono tabular-nums", className)}>
      <span className="sr-only">Precio:</span>
      <span>{formatCOP(value)}</span>
      {before && off > 0 && (
        <>
          <span className="sr-only">, antes</span>
          <s className="text-[0.85em] text-texto-suave">{formatCOP(before)}</s>
          <span className="text-[0.85em] text-acento-texto">-{off} %</span>
        </>
      )}
    </p>
  );
}
