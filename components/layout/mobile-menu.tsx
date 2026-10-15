"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "radix-ui";
import { Logo } from "@/components/brand/logo";
import { IconClose } from "@/components/ui/icons";
import { NAV_HELP, NAV_PRIMARY } from "@/lib/nav";
import { cn } from "@/lib/utils";

/** Menú a pantalla completa (móvil y tablet): enlaces gigantes que entran en cascada. */
type MobileMenuProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Devuelve el foco al botón que abrió el menú. */
  returnFocus?: () => void;
};

export function MobileMenu({ open, onOpenChange: setOpen, returnFocus }: MobileMenuProps) {
  const pathname = usePathname();

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            if (!returnFocus) return;
            e.preventDefault();
            returnFocus();
          }}
          className="tema-oscuro fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-negro text-blanco motion-ok:data-[state=open]:animate-[vt-fundido_200ms_ease-out]"
        >
          <div className="pagina flex h-16 shrink-0 items-center justify-between">
            <Dialog.Title className="sr-only">Menú</Dialog.Title>
            <Logo variant="figura-nombre" tone="blanco" title="Outspace" className="w-24" />
            <Dialog.Close className="grid size-10 place-items-center" aria-label="Cerrar menú">
              <IconClose />
            </Dialog.Close>
          </div>
          <nav
            aria-label="Principal"
            className="pagina flex flex-1 flex-col justify-between gap-10 pt-6 pb-10"
          >
            <ul className="grid gap-1">
              {NAV_PRIMARY.map((item, i) => (
                <li
                  key={item.href}
                  className="motion-ok:animate-[linea-sube_600ms_var(--ease-out-expo)_both]"
                  style={{ animationDelay: `${60 + i * 50}ms` }}
                >
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className={cn(
                      "block font-titular text-[clamp(2rem,9vw,3.5rem)] leading-[1.02] hover:text-azul-cielo",
                      pathname === item.href && "text-azul-cielo",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-blanco/20 pt-6">
              {NAV_HELP.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="font-etiqueta text-tinta-300 hover:text-blanco"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
