"use client";

import { usePathname } from "next/navigation";
import { IconWhatsApp } from "@/components/ui/icons";

/** Mensaje prellenado según la página. En la ficha se lee el nombre del producto del titular. */
export function whatsappMessage(pathname: string, productName?: string | null): string {
  if (pathname.startsWith("/producto/") && productName)
    return `¡Hola Outspace! Me interesa ${productName}. ¿Me ayudas? ${location.origin}${pathname}`;
  if (pathname.startsWith("/checkout"))
    return "¡Hola Outspace! Tengo una duda con el pago de mi pedido.";
  if (pathname.startsWith("/carrito"))
    return "¡Hola Outspace! Tengo una duda antes de terminar mi compra.";
  if (pathname.startsWith("/cuenta/pedidos"))
    return "¡Hola Outspace! Tengo una pregunta sobre mi pedido.";
  if (pathname.startsWith("/cuenta/club") || pathname.startsWith("/club"))
    return "¡Hola Outspace! Tengo una pregunta sobre el Outspace Club.";
  if (pathname.startsWith("/perfumes")) return "¡Hola Outspace! Busco un perfume, ¿me recomiendas?";
  if (pathname.startsWith("/sneakers"))
    return "¡Hola Outspace! Busco unos sneakers, ¿me ayudas con la talla?";
  if (pathname.startsWith("/cambios-y-devoluciones"))
    return "¡Hola Outspace! Quiero pedir un cambio o una devolución.";
  return "¡Hola Outspace! Tengo una pregunta.";
}

/**
 * Botón flotante de WhatsApp. El enlace se arma al hacer clic (así toma el producto que se está
 * viendo). Sin número configurado lleva a /contacto. No aparece en el simulador de pago.
 */
export function WhatsAppFloat({ number }: { number: string | null }) {
  const pathname = usePathname();
  if (pathname.startsWith("/checkout/simulador")) return null;

  return (
    <a
      href={number ? `https://wa.me/${number}` : "/contacto"}
      target={number ? "_blank" : undefined}
      rel={number ? "noopener noreferrer" : undefined}
      data-testid="whatsapp-flotante"
      onClick={(e) => {
        if (!number) return;
        const name = document.querySelector("main h1")?.textContent?.trim();
        e.currentTarget.href = `https://wa.me/${number}?text=${encodeURIComponent(whatsappMessage(pathname, name))}`;
      }}
      className="group fixed right-4 bottom-4 z-[60] flex size-12 items-center justify-center border-2 border-negro bg-azul-cielo text-negro shadow-dura transition-transform duration-300 ease-[var(--ease-out-expo)] hover:-translate-y-1 sm:right-6 sm:bottom-6 sm:size-14 motion-ok:animate-[entra-flotante_0.6s_var(--ease-out-expo)_1.2s_both]"
    >
      <IconWhatsApp className="size-6 sm:size-7" aria-hidden="true" />
      <span className="sr-only">Escríbenos por WhatsApp</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-[calc(100%+0.75rem)] hidden bg-negro px-3 py-2 font-etiqueta whitespace-nowrap text-blanco opacity-0 transition-opacity group-hover:opacity-100 md:block"
      >
        [ ¿Dudas? Escríbenos ]
      </span>
    </a>
  );
}
