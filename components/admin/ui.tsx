import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Piezas comunes del admin: títulos, tarjetas, tablas y estados. Claridad antes que animación. */
export function AdminTitle({
  title,
  children,
  actions,
}: {
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-1">
        <h1 className="font-titular text-2xl sm:text-3xl">{title}</h1>
        {children && <p className="text-sm text-texto-suave">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Card({
  children,
  className,
  title,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <section
      className={cn(
        "grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4 border border-linea-suave bg-blanco p-4 sm:p-5",
        className,
      )}
    >
      {title && <h2 className="font-titular text-sm">{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="grid gap-1 border border-linea-suave bg-blanco p-4">
      <p className="font-etiqueta text-texto-suave">{label}</p>
      <p className="font-titular text-2xl">{value}</p>
      {hint && <p className="text-xs text-texto-suave">{hint}</p>}
    </div>
  );
}

export const tableClass =
  "w-full border-collapse text-left text-sm [&_th]:border-b-2 [&_th]:border-linea [&_th]:px-3 [&_th]:py-2 [&_th]:font-etiqueta [&_th]:font-normal [&_th]:text-texto-suave [&_td]:border-b [&_td]:border-linea-suave [&_td]:px-3 [&_td]:py-2.5 [&_tbody_tr:hover]:bg-tinta-50";

/** Tabla con desplazamiento lateral: se puede enfocar para moverla con las flechas del teclado. */
export function TableWrap({ children, label = "Tabla" }: { children: ReactNode; label?: string }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="overflow-x-auto border border-linea-suave bg-blanco"
    >
      {children}
    </div>
  );
}

export const buttonClass = {
  primary:
    "inline-flex h-10 items-center justify-center bg-negro px-4 font-titular text-xs text-blanco hover:bg-azul-cielo hover:text-negro disabled:opacity-50",
  secondary:
    "inline-flex h-10 items-center justify-center border-2 border-linea px-4 font-titular text-xs hover:bg-negro hover:text-blanco disabled:opacity-50",
  link: "font-etiqueta underline underline-offset-4 hover:text-acento-texto",
};

export const inputClass =
  "h-10 w-full min-w-0 border-2 border-linea bg-blanco px-2.5 text-sm aria-invalid:border-azul-medio aria-invalid:bg-niebla/40";

export function StatusBadge({ status, label }: { status: string; label: string }) {
  const tone =
    status === "pendiente_pago" || status === "borrador"
      ? "bg-tinta-100 text-negro"
      : status === "rechazado" ||
          status === "cancelado" ||
          status === "devuelto" ||
          status === "reembolsado"
        ? "bg-transparent text-texto-suave line-through"
        : status === "entregado" || status === "publicado"
          ? "bg-azul-cielo text-negro"
          : "bg-negro text-blanco";
  return (
    <span className={cn("inline-block px-2 py-0.5 font-etiqueta whitespace-nowrap", tone)}>
      {label}
    </span>
  );
}
