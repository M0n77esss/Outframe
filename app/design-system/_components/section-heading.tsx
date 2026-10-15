import type { ReactNode } from "react";
import { RevealText } from "@/components/motion/reveal-text";
import { Tag } from "@/components/ui/tag";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  index: string;
  kicker: string;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
  id: string;
};

/** Cabecera de sección: número, etiqueta, titular grande y bajada. */
export function SectionHeading({
  index,
  kicker,
  title,
  children,
  className,
  id,
}: SectionHeadingProps) {
  return (
    <header className={cn("grid gap-6 md:grid-cols-12 md:items-end", className)}>
      <div className="flex items-center gap-4 md:col-span-12">
        <span className="font-etiqueta text-acento-texto">{index}</span>
        <span aria-hidden="true" className="h-px w-10 bg-current" />
        <Tag>{kicker}</Tag>
      </div>
      <RevealText as="h2" id={id} className="font-titular text-titulo md:col-span-8">
        {title}
      </RevealText>
      {children && (
        <div className="max-w-prose text-sm leading-relaxed text-texto-suave md:col-span-4 md:pb-1">
          {children}
        </div>
      )}
    </header>
  );
}
