"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart/store";
import { formatCOP, formatNumber } from "@/lib/money";

/**
 * Al abrir el checkout se vuelve a cotizar el carrito con precios y stock frescos.
 * Si algo cambió, se muestra antes de pagar. (El formulario y el pago llegan en la Fase 4.)
 */
export function CheckoutReview() {
  const ready = useCart((s) => s.ready);
  const sync = useCart((s) => s.sync);
  const priced = useCart((s) => s.priced);
  const pending = useCart((s) => s.pending);
  const notices = useCart((s) => s.notices);
  const user = useCart((s) => s.user);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!ready) return;
    // Revisión pasiva: conserva los avisos que ya traía el carrito.
    void sync(true).then(() => setChecked(true));
  }, [ready, sync]);

  if (!checked || !priced) {
    return (
      <p role="status" className="font-etiqueta text-texto-suave">
        [ Revisando precios y disponibilidad… ]
      </p>
    );
  }

  if (priced.lines.length === 0) {
    return (
      <div className="grid gap-4">
        <p className="text-base">No tienes productos para pagar.</p>
        <Link href="/tienda" className="font-titular underline underline-offset-4">
          Ir a la tienda →
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-12">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4 lg:col-span-7">
        {notices.length > 0 ? (
          <div
            role="alert"
            data-testid="avisos-checkout"
            className="grid gap-2 border-l-4 border-azul-cielo bg-niebla p-4 text-negro"
          >
            <p className="font-titular text-sm">Revisamos tu carrito y algo cambió:</p>
            <ul className="grid list-disc gap-1 pl-5 text-sm">
              {notices.map((n, i) => (
                <li key={i}>{n.message}</li>
              ))}
            </ul>
            <Link href="/carrito" className="font-etiqueta underline underline-offset-4">
              Revisar mi carrito
            </Link>
          </div>
        ) : (
          <p role="status" className="font-etiqueta whitespace-normal text-acento-texto">
            [ Precios y disponibilidad confirmados ]
          </p>
        )}
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3" aria-label="Productos del pedido">
          {priced.lines.map((l) => (
            <li
              key={l.variantId}
              className="flex items-center gap-4 border-b border-linea-suave pb-3"
            >
              <div className="relative size-16 shrink-0 overflow-hidden bg-tinta-50">
                {l.image && (
                  <Image
                    src={l.image}
                    alt={l.imageAlt}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-titular text-sm">{l.name}</p>
                <p className="font-etiqueta text-texto-suave">
                  {l.size} · {l.quantity} × {formatCOP(l.unitPriceCop)}
                </p>
              </div>
              <p className="font-mono text-sm">{formatCOP(l.lineTotalCop)}</p>
            </li>
          ))}
        </ul>
      </div>
      <aside className="grid content-start gap-3 bg-tinta-50 p-5 lg:col-span-5" aria-label="Total">
        <dl className="grid gap-2 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd className="font-mono">{formatCOP(priced.subtotalCop)}</dd>
          </div>
          {priced.discountCop > 0 && (
            <div className="flex justify-between text-acento-texto">
              <dt>Descuento ({priced.coupon?.code})</dt>
              <dd className="font-mono">-{formatCOP(priced.discountCop)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t-2 border-linea pt-3 text-base">
            <dt className="font-titular">Total productos</dt>
            <dd className="font-mono font-bold" data-testid="total-checkout">
              {formatCOP(priced.totalCop)}
            </dd>
          </div>
        </dl>
        <p className="text-sm">
          Ganas <strong className="font-mono">{formatNumber(priced.points)} puntos Outspace</strong>
          .
        </p>
        <button
          type="button"
          disabled
          className="h-14 bg-azul-cielo font-titular text-negro opacity-50"
          aria-describedby="pago-proximamente"
        >
          {pending ? "Revisando…" : "Pagar"}
        </button>
        <p id="pago-proximamente" className="font-etiqueta whitespace-normal text-texto-suave">
          [ Envío y pago con PSE, Nequi y tarjeta: próximamente ]
        </p>
        {!user && (
          // Comprar como invitado está permitido; la cuenta es opcional y sirve para guardar puntos.
          <div
            className="mt-2 grid gap-2 border-t border-linea pt-4 text-sm"
            data-testid="invitado-checkout"
          >
            <p>
              <strong className="font-titular">Compras como invitado.</strong> Si creas tu cuenta
              (gratis, sin contraseña), guardas estos {formatNumber(priced.points)} puntos y sigues
              tu pedido.
            </p>
            <Link
              href="/entrar?siguiente=%2Fcheckout"
              className="justify-self-start font-titular text-sm underline decoration-2 underline-offset-[0.3em] hover:text-acento-texto"
            >
              Crear cuenta y guardar mis puntos →
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
