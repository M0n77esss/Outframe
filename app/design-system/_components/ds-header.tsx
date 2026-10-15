import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  ["#logo", "Logo"],
  ["#color", "Color"],
  ["#tipografia", "Tipografía"],
  ["#botones", "Botones"],
  ["#etiquetas", "Etiquetas"],
  ["#tarjetas", "Tarjetas"],
  ["#movimiento", "Movimiento"],
] as const;

export function DsHeader() {
  return (
    <header
      className="tema-oscuro sticky top-0 z-50 border-b border-linea-suave"
      style={{ viewTransitionName: "cabecera" }}
    >
      <div className="pagina flex h-14 items-center gap-4 sm:h-16">
        <Link href="/" transitionTypes={["nav-atras"]} aria-label="Outspace, ir al inicio">
          <Logo variant="figura-nombre" tone="blanco" title="" className="w-24 sm:w-28" />
        </Link>
        <span className="hidden font-etiqueta text-texto-suave sm:inline">
          [ Sistema de diseño · v0.1 ]
        </span>
        <nav
          aria-label="Secciones"
          className="-mr-[var(--spacing-margen)] ml-auto min-w-0 [scrollbar-width:none] overflow-x-auto md:mr-0"
        >
          <ul className="flex gap-2 pr-[var(--spacing-margen)] md:pr-0">
            {NAV.map(([href, label]) => (
              <li key={href}>
                <a
                  href={href}
                  className={cn(
                    buttonVariants({ variant: "pildora", size: "sm" }),
                    "border-blanco/30",
                  )}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
