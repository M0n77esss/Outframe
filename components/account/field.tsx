import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Campo de formulario de Outspace: etiqueta mono entre corchetes, borde de 2 px con esquinas vivas
 * y error en azul profundo asociado al campo (aria-describedby).
 */
export function Field({
  id,
  label,
  hint,
  error,
  optional,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <label htmlFor={id} className="font-etiqueta text-texto-suave">
        {label} {optional && <span className="normal-case opacity-80">(opcional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-ayuda`} className="text-xs text-texto-suave">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-semibold text-acento-texto">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  "h-12 w-full min-w-0 border-2 border-linea bg-fondo px-3 text-base text-texto placeholder:text-texto-suave/70 aria-invalid:border-azul-medio aria-invalid:bg-niebla/40 disabled:opacity-50";

export function describedBy(id: string, error?: string, hint?: boolean) {
  return error ? `${id}-error` : hint ? `${id}-ayuda` : undefined;
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputClass, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(inputClass, "appearance-auto pr-2", className)} {...props} />;
}

/** Casilla grande con el texto al lado (para consentimientos). */
export function Checkbox({
  id,
  children,
  error,
  ...props
}: ComponentProps<"input"> & { id: string; error?: string }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm leading-snug">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-5 shrink-0 accent-azul-medio"
          {...props}
        />
        <span>{children}</span>
      </label>
      {error && (
        <p id={`${id}-error`} role="alert" className="pl-8 text-xs font-semibold text-acento-texto">
          {error}
        </p>
      )}
    </div>
  );
}
