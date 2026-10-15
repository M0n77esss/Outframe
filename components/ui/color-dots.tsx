import { cn } from "@/lib/utils";

export type ColorOption = { name: string; hex: string };

/** Puntos de color de un producto (VOID). El nombre de cada color va para lectores de pantalla. */
export function ColorDots({ colors, className }: { colors: ColorOption[]; className?: string }) {
  return (
    <ul className={cn("flex items-center gap-1.5", className)} aria-label="Colores disponibles">
      {colors.map((c) => (
        <li key={c.name} title={c.name}>
          <span
            className="block size-3 rounded-full border border-texto/30"
            style={{ backgroundColor: c.hex }}
          />
          <span className="sr-only">{c.name}</span>
        </li>
      ))}
    </ul>
  );
}
