import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tagVariants = cva("inline-flex items-center gap-[0.5em] font-etiqueta whitespace-nowrap", {
  variants: {
    tone: {
      /** Corchetes sobre el fondo: "[ NUEVO DROP ]" */
      corchetes: "text-texto",
      /** Corchetes en azul (sobre fondo oscuro o en titulares). */
      azul: "text-acento-texto",
      /** Bloque sólido azul con texto negro (estilo "BESTSELLER" de VOID). */
      bloque: "bg-azul-cielo px-2 py-1 text-negro",
      /** Bloque negro. */
      invertido: "bg-texto px-2 py-1 text-fondo",
    },
  },
  defaultVariants: { tone: "corchetes" },
});

type TagProps = VariantProps<typeof tagVariants> & {
  children: ReactNode;
  className?: string;
  /** Punto azul delante (para "en vivo", "disponible"). */
  dot?: boolean;
};

/** Microetiqueta monoespaciada: "[ NUEVO DROP ]", "[ ÚLTIMAS TALLAS ]", "[ 100 % ORIGINAL ]". */
export function Tag({ children, tone, className, dot }: TagProps) {
  const brackets = tone === "corchetes" || tone === "azul" || !tone;
  return (
    <span className={cn(tagVariants({ tone }), className)}>
      {brackets && <span aria-hidden="true">[</span>}
      {dot && <span aria-hidden="true" className="size-[0.6em] rounded-full bg-azul-cielo" />}
      <span>{children}</span>
      {brackets && <span aria-hidden="true">]</span>}
    </span>
  );
}
