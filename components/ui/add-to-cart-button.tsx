import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type AddToCartButtonProps = Omit<ComponentProps<"button">, "children"> & {
  /** Nombre del producto, para el texto accesible ("Añadir Air Jordan 1 al carrito"). */
  productName: string;
};

/** Botón octogonal con flecha (FRZN). La flecha gira hacia adelante al pasar el ratón. */
export function AddToCartButton({ productName, className, ...props }: AddToCartButtonProps) {
  return (
    <button
      type="button"
      aria-label={`Añadir ${productName} al carrito`}
      className={cn(
        "group/carrito grid size-12 place-items-center bg-negro text-blanco octagono",
        "transition-[background-color,color,scale] duration-300 ease-[var(--ease-out-expo)]",
        "hover:bg-azul-cielo hover:text-negro active:scale-95",
        "focus-visible:outline-offset-4",
        className,
      )}
      {...props}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5 -rotate-45 transition-transform duration-300 ease-[var(--ease-salto)] group-hover/carrito:rotate-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="square"
      >
        <path d="M4 12h15M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}
