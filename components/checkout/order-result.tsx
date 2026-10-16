"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Logo } from "@/components/brand/logo";
import { ORDER_STATUS, type OrderStatusKey } from "@/lib/account/format";
import { CONSENT_EVENT } from "@/lib/analytics/consent";
import { trackPurchaseOnce } from "@/lib/analytics/events";
import { useCart } from "@/lib/cart/store";
import type { CartInput } from "@/lib/cart/types";
import { formatCOP, formatNumber } from "@/lib/money";
import type { OrderResult } from "@/lib/orders/server";

const POLL_MS = 3000;
const POLL_MAX = 60; // ~3 minutos

/**
 * Resultado del pago. Mientras el pedido esté "esperando pago", pregunta al servidor cada 3 s
 * (el webhook de la pasarela puede tardar unos segundos). Nunca confía en la URL de vuelta.
 */
export function OrderResultView({
  order,
  token,
  signedIn,
}: {
  order: OrderResult;
  token: string | null;
  signedIn: boolean;
}) {
  const [status, setStatus] = useState<OrderStatusKey>(order.status);
  const [polls, setPolls] = useState(0);

  useEffect(() => {
    if (status !== "pendiente_pago" || polls >= POLL_MAX) return;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/pedidos/estado?pedido=${order.number}${token ? `&t=${token}` : ""}`,
          { cache: "no-store" },
        );
        if (res.ok) setStatus(((await res.json()) as { status: OrderStatusKey }).status);
      } finally {
        setPolls((p) => p + 1);
      }
    }, POLL_MS);
    return () => clearTimeout(t);
  }, [status, polls, order.number, token]);

  const paid = ["pagado", "preparando", "enviado", "entregado"].includes(status);

  // Analítica: la compra se informa una vez, cuando el servidor confirma el pago (nunca antes).
  useEffect(() => {
    if (!paid) return;
    const send = () =>
      trackPurchaseOnce({
        name: "purchase",
        transaction_id: order.number,
        value: order.totalCop,
        shipping: order.shippingCop,
        coupon: order.couponCode ?? undefined,
        items: order.items
          .filter((i) => i.unitPriceCop > 0) // la muestra gratis no cuenta como venta
          .map((i) => ({
            item_id: i.slug,
            item_name: i.name,
            item_brand: i.brand,
            item_variant: i.label,
            price: i.unitPriceCop,
            quantity: i.quantity,
          })),
      });
    send();
    window.addEventListener(CONSENT_EVENT, send, { once: true });
    return () => window.removeEventListener(CONSENT_EVENT, send);
  }, [paid, order]);
  const failed = ["rechazado", "cancelado"].includes(status);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <section
        aria-live="polite"
        className="relative grid content-start gap-6"
        data-testid="resultado-pedido"
        data-estado={status}
      >
        {paid && <Confetti />}
        <p className="font-etiqueta text-acento-texto">[ Pedido {order.number} ]</p>
        {paid ? (
          <>
            <Logo
              variant="figura"
              tone="azul"
              title=""
              className="w-28 sm:w-36 motion-ok:animate-[salto_1100ms_var(--ease-salto)_200ms_2_both]"
            />
            <h1 className="font-titular text-[clamp(2.5rem,9vw,5.5rem)] leading-[0.86] tracking-[-0.03em]">
              ¡Pago
              <br />
              <span className="text-acento-texto">confirmado!</span>
            </h1>
            <p className="max-w-lg text-base">
              Te enviamos la confirmación a <strong>{order.email}</strong>. Llega en{" "}
              {order.delivery ?? "pocos días"}.
            </p>
            <p className="text-base">
              Con este pedido ganas{" "}
              <strong className="font-mono">
                {formatNumber(order.pointsPreview)} puntos Outspace
              </strong>
              .
            </p>
            {!signedIn && (
              <div
                className="grid max-w-lg gap-2 border-2 border-linea p-5"
                data-testid="crear-cuenta-puntos"
              >
                <p className="font-titular">
                  Guarda tus {formatNumber(order.pointsPreview)} puntos
                </p>
                <p className="text-sm text-texto-suave">
                  Crea tu cuenta con {order.email} (sin contraseña): el pedido y sus puntos quedan
                  en ella.
                </p>
                <Link
                  href="/entrar?siguiente=%2Fcuenta%2Fpedidos"
                  className="justify-self-start bg-azul-cielo px-6 py-3 font-titular text-sm text-negro hover:bg-negro hover:text-blanco"
                >
                  Crear mi cuenta →
                </Link>
              </div>
            )}
          </>
        ) : failed ? (
          <Failed order={order} token={token} status={status} />
        ) : (
          <>
            <h1 className="font-titular text-[clamp(2.25rem,8vw,4.5rem)] leading-[0.9]">
              Esperando
              <br />
              <span className="text-acento-texto">tu pago…</span>
            </h1>
            <p className="max-w-lg text-sm">
              {polls >= POLL_MAX
                ? "La pasarela aún no nos confirma el pago. Si pagaste por PSE o en efectivo puede tardar un poco: te avisamos por correo apenas llegue."
                : "Estamos esperando la confirmación de la pasarela. Esta página se actualiza sola."}
            </p>
            <p className="font-etiqueta text-texto-suave motion-ok:animate-pulse">
              [ {ORDER_STATUS.pendiente_pago.label} ]
            </p>
          </>
        )}
      </section>

      <aside aria-label="Resumen del pedido" className="grid content-start gap-4 bg-tinta-50 p-5">
        <h2 className="font-titular text-sm">Resumen</h2>
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3">
          {order.items.map((i, k) => (
            <li key={k} className="flex items-center gap-3">
              <div className="relative size-14 shrink-0 overflow-hidden bg-niebla">
                {i.image && (
                  <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-titular text-xs">{i.name}</p>
                <p className="font-etiqueta text-texto-suave">
                  {i.label} · {i.quantity}
                </p>
              </div>
              <p className="font-mono text-xs">{i.totalCop ? formatCOP(i.totalCop) : "Gratis"}</p>
            </li>
          ))}
        </ul>
        <dl className="grid gap-2 border-t border-linea-suave pt-3 text-sm">
          <Row label="Productos" value={formatCOP(order.subtotalCop)} />
          {order.discountCop > 0 && (
            <Row label="Descuento" value={`−${formatCOP(order.discountCop)}`} />
          )}
          <Row label="Envío" value={order.shippingCop ? formatCOP(order.shippingCop) : "Gratis"} />
          <div className="flex justify-between border-t-2 border-linea pt-3 text-base">
            <dt className="font-titular">Total</dt>
            <dd className="font-mono font-bold" data-testid="total-resultado">
              {formatCOP(order.totalCop)}
            </dd>
          </div>
        </dl>
        <p className="text-xs text-texto-suave">
          Envío a {order.address.addressLine}, {order.address.neighborhood},{" "}
          {order.address.municipality}.
        </p>
      </aside>
    </div>
  );
}

function Failed({
  order,
  token,
  status,
}: {
  order: OrderResult;
  token: string | null;
  status: OrderStatusKey;
}) {
  const router = useRouter();
  const restore = useCart((s) => s.restore);
  const [pending, start] = useTransition();
  return (
    <>
      <h1 className="font-titular text-[clamp(2.25rem,8vw,4.5rem)] leading-[0.9]">
        {status === "rechazado" ? "El pago" : "El pedido"}
        <br />
        <span className="text-acento-texto">
          {status === "rechazado" ? "no pasó." : "se venció."}
        </span>
      </h1>
      <p className="max-w-lg text-sm">
        {status === "rechazado"
          ? "La pasarela no aprobó el pago y no se te cobró nada. Puedes intentarlo con otro medio."
          : "Pasaron 30 minutos sin pago y liberamos los productos. Puedes volver a intentarlo."}
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await fetch(
              `/api/pedidos/reintentar?pedido=${order.number}${token ? `&t=${token}` : ""}`,
            );
            if (res.ok) restore(((await res.json()) as { cart: CartInput }).cart);
            router.push("/checkout");
          })
        }
        className="h-14 justify-self-start bg-azul-cielo px-8 font-titular text-negro hover:bg-negro hover:text-blanco disabled:opacity-50"
      >
        Volver a intentarlo →
      </button>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd className="font-mono">{value}</dd>
    </div>
  );
}

/** Confeti azul sutil (decorativo). Sin movimiento reducido no se pinta. */
function Confetti() {
  const pieces = Array.from({ length: 22 }, (_, i) => i);
  const colors = [
    "var(--color-azul-cielo)",
    "var(--color-celeste)",
    "var(--color-azul-medio)",
    "var(--color-niebla)",
  ];
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 hidden overflow-hidden motion-ok:block"
    >
      {pieces.map((i) => (
        <span
          key={i}
          className="absolute top-0 block h-3 w-1.5 animate-[confeti_2600ms_cubic-bezier(.2,.6,.3,1)_both]"
          style={
            {
              left: `${(i * 37) % 100}%`,
              background: colors[i % colors.length],
              animationDelay: `${(i % 7) * 120}ms`,
              "--deriva": `${((i % 5) - 2) * 24}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
