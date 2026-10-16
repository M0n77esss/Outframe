import type { CSSProperties, ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

type LetterHeadlineProps = {
  as?: ElementType;
  id?: string;
  /** Líneas del titular. Cada línea puede llevar su propia clase (p. ej. el color azul). */
  lines: { text: string; className?: string }[];
  className?: string;
  /** Retraso inicial en ms y separación entre letras. */
  delay?: number;
  stagger?: number;
  extra?: ReactNode;
};

/**
 * Titular que entra LETRA A LETRA solo con CSS (sin JS): empieza en el primer pintado, así sirve
 * para el hero sin retrasar el LCP. El texto completo va en una copia para lectores de pantalla.
 * Con movimiento reducido se muestra quieto.
 */
export function LetterHeadline({
  as: Tag = "h1",
  id,
  lines,
  className,
  delay = 120,
  stagger = 35,
  extra,
}: LetterHeadlineProps) {
  let index = 0;
  return (
    <Tag id={id} className={className}>
      <span className="sr-only">{lines.map((l) => l.text).join(" ")}</span>
      <span aria-hidden="true" className="block">
        {lines.map((line, li) => (
          <span
            key={li}
            className={cn(
              "-mt-[0.16em] block overflow-clip pt-[0.16em] pb-[0.04em] whitespace-nowrap",
              line.className,
            )}
          >
            {[...line.text].map((ch, ci) => {
              const i = index++;
              return ch === " " ? (
                <span key={ci}> </span>
              ) : (
                <span
                  key={ci}
                  className="inline-block motion-ok:animate-[linea-sube_800ms_var(--ease-out-expo)_both]"
                  style={{ animationDelay: `${delay + i * stagger}ms` } as CSSProperties}
                >
                  {ch}
                </span>
              );
            })}
          </span>
        ))}
      </span>
      {extra}
    </Tag>
  );
}
