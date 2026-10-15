import { pad2 } from "@/lib/countdown";
import { cn } from "@/lib/utils";

type IndexCounterProps = {
  current: number;
  total: number;
  className?: string;
  /** Qué se cuenta, para lectores de pantalla ("imagen", "producto"). */
  label?: string;
};

/** Contador numerado "01 —— 07" (FRZN). La línea se llena según el avance. */
export function IndexCounter({ current, total, className, label = "elemento" }: IndexCounterProps) {
  const progress = total > 1 ? (current - 1) / (total - 1) : 1;
  return (
    <div className={cn("flex items-center gap-3 font-etiqueta tabular-nums", className)}>
      <span className="sr-only">
        {label} {current} de {total}
      </span>
      <span aria-hidden="true">{pad2(current)}</span>
      <span aria-hidden="true" className="relative h-px w-16 bg-current/25 sm:w-24">
        <span
          className="absolute inset-y-0 left-0 w-full origin-left bg-current transition-transform duration-500 ease-[var(--ease-out-expo)]"
          style={{ transform: `scaleX(${progress})` }}
        />
      </span>
      <span aria-hidden="true" className="text-texto-suave">
        {pad2(total)}
      </span>
    </div>
  );
}
