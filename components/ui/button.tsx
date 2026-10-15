import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Botones de Outspace. Esquinas vivas, titular ancho en mayúsculas y una flecha que se desplaza.
 * La píldora existe, pero solo para navegación, filtros y búsqueda (nunca como CTA principal).
 */
export const buttonVariants = cva(
  [
    "group/boton relative inline-flex items-center justify-center gap-3 select-none",
    "font-titular tracking-[0.01em] whitespace-nowrap",
    "transition-[background-color,color,box-shadow,translate] duration-200 ease-[var(--ease-out-expo)]",
    "active:translate-y-px disabled:pointer-events-none disabled:opacity-40",
  ],
  {
    variants: {
      variant: {
        /** CTA principal: azul cielo con texto negro (6,9:1). Al pasar: se invierte a negro. */
        primario:
          "bg-azul-cielo text-negro hover:bg-negro hover:text-blanco dark:hover:bg-blanco dark:hover:text-negro",
        /** Negro sólido; en secciones oscuras pasa a blanco. */
        solido: "bg-texto text-fondo hover:bg-azul-cielo hover:text-negro",
        /** Contorno de 2 px con sombra dura que aparece al pasar. */
        contorno:
          "border-2 border-linea bg-transparent text-texto hover:shadow-[4px_4px_0_0_var(--color-azul-cielo)]",
        /** Píldora monoespaciada para filtros, navegación y chips. */
        pildora:
          "rounded-pildora border border-linea bg-transparent font-etiqueta! tracking-[var(--tracking-mono)] text-texto hover:bg-texto hover:text-fondo aria-pressed:bg-texto aria-pressed:text-fondo",
        /** Enlace subrayado grande, estilo "COMPRAR AHORA →". */
        enlace:
          "px-0! underline decoration-2 underline-offset-[0.3em] hover:text-acento-texto hover:decoration-acento",
      },
      size: {
        sm: "h-9 px-4 text-xs",
        md: "h-12 px-6 text-sm",
        lg: "h-14 px-8 text-base sm:h-16 sm:px-10 sm:text-lg",
      },
    },
    compoundVariants: [{ variant: "pildora", size: ["sm", "md", "lg"], className: "h-9 px-4" }],
    defaultVariants: { variant: "primario", size: "md" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Renderiza el hijo (p. ej. un <Link>) con los estilos del botón. */
    asChild?: boolean;
    /** Muestra la flecha animada al final. */
    arrow?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  arrow = false,
  children,
  ...props
}: ButtonProps) {
  if (asChild) {
    // Slottable: el hijo (p. ej. <Link>) recibe los estilos y la flecha se añade dentro.
    return (
      <Slot.Root className={cn(buttonVariants({ variant, size }), className)} {...props}>
        <Slot.Slottable>{children}</Slot.Slottable>
        {arrow && <Arrow />}
      </Slot.Root>
    );
  }
  return (
    <button className={cn(buttonVariants({ variant, size }), className)} {...props}>
      {children}
      {arrow && <Arrow />}
    </button>
  );
}

/** Flecha que avanza al pasar el ratón por el botón que la contiene. */
export function Arrow({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={cn(
        "size-[1.1em] shrink-0 transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover/boton:translate-x-1",
        className,
      )}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="square"
    >
      <path d="M3 12h17M14 5l7 7-7 7" />
    </svg>
  );
}
