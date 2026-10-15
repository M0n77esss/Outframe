"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { formatDropDate, getTimeParts, pad2 } from "@/lib/countdown";
import { cn } from "@/lib/utils";

/** Reloj compartido: un solo intervalo para todas las cuentas atrás de la página. */
const clock = {
  listeners: new Set<() => void>(),
  now: 0,
  timer: undefined as ReturnType<typeof setInterval> | undefined,
  subscribe(listener: () => void) {
    clock.listeners.add(listener);
    if (!clock.timer) {
      clock.now = Date.now();
      clock.timer = setInterval(() => {
        clock.now = Date.now();
        clock.listeners.forEach((l) => l());
      }, 1000);
    }
    return () => {
      clock.listeners.delete(listener);
      if (clock.listeners.size === 0 && clock.timer) {
        clearInterval(clock.timer);
        clock.timer = undefined;
      }
    };
  },
  // Debe devolver el mismo valor entre ticks (requisito de useSyncExternalStore).
  snapshot: () => (clock.now ||= Date.now()),
  serverSnapshot: () => null,
};

type CountdownProps = {
  /** Fecha del drop en ISO con zona, p. ej. "2026-11-27T00:00:00-05:00". */
  target: string;
  /** Qué mostrar cuando llega la hora. */
  done?: ReactNode;
  className?: string;
  /** Clase para cada bloque de dígitos. */
  digitClassName?: string;
};

const UNITS = [
  ["days", "Días"],
  ["hours", "Horas"],
  ["minutes", "Minutos"],
  ["seconds", "Segundos"],
] as const;

/**
 * Cuenta atrás de drops (días : horas : minutos : segundos), estilo VOID.
 * En el servidor pinta "--" (la hora real solo se conoce en el navegador) y no hay salto de
 * diseño porque los dígitos son de ancho fijo. Para lectores de pantalla anuncia la fecha
 * del lanzamiento, no cada segundo.
 */
export function Countdown({ target, done, className, digitClassName }: CountdownProps) {
  const now = useSyncExternalStore(clock.subscribe, clock.snapshot, clock.serverSnapshot);
  const targetMs = new Date(target).getTime();
  const parts = now === null ? null : getTimeParts(targetMs, now);

  if (parts?.done && done) return <>{done}</>;

  return (
    <div className={cn("flex items-start gap-1.5 sm:gap-4", className)}>
      <p className="sr-only">Lanzamiento el {formatDropDate(target)}, hora de Colombia.</p>
      {UNITS.map(([key, label], i) => (
        <div key={key} className="flex items-start gap-1.5 sm:gap-4" aria-hidden="true">
          {i > 0 && (
            <span
              className={cn("font-titular leading-none text-acento", digitClassName, "opacity-60")}
            >
              :
            </span>
          )}
          <div className="flex flex-col items-center">
            <span
              className={cn(
                "block overflow-hidden font-titular leading-none tabular-nums",
                digitClassName,
              )}
            >
              <span key={parts ? parts[key] : "x"} className="block motion-ok:animate-tick">
                {parts ? pad2(parts[key]) : "--"}
              </span>
            </span>
            <span className="mt-2 font-etiqueta text-texto-suave">{label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
