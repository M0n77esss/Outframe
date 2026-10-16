import type { ReactNode } from "react";
import { Tag } from "@/components/ui/tag";

/** Encabezado de cada página de la cuenta: etiqueta entre corchetes y titular ancho. */
export function AccountHeading({
  tag,
  title,
  children,
}: {
  tag: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-8 grid gap-3">
      <Tag tone="azul">{tag}</Tag>
      <h1 className="font-titular text-[clamp(2rem,7vw,3.75rem)] leading-[0.9] tracking-[-0.02em]">
        {title}
      </h1>
      {children && <div className="max-w-xl text-sm text-texto-suave">{children}</div>}
    </header>
  );
}

export function AccountSkeleton() {
  return (
    <div className="grid gap-4" role="status" aria-busy="true" aria-label="Cargando">
      <div className="esqueleto h-6 w-32" />
      <div className="esqueleto h-14 w-2/3" />
      <div className="esqueleto mt-4 h-40" />
    </div>
  );
}
