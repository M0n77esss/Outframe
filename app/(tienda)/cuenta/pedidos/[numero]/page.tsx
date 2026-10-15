import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccountSkeleton } from "@/components/account/account-heading";
import { OrderStatusTag } from "@/components/account/order-status";
import { Tag } from "@/components/ui/tag";
import { formatDate, formatDateTime, ORDER_STATUS, ORDER_STEPS } from "@/lib/account/format";
import { AdvanceOrder } from "@/components/account/advance-order";
import { getOrder } from "@/lib/account/server";
import { demoAuthEnabled } from "@/lib/auth/session";
import { requireAccount } from "@/lib/auth/guard";
import { formatCOP } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pedido" };

export default function PedidoPage({ params }: PageProps<"/cuenta/pedidos/[numero]">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Pedido params={params} />
    </Suspense>
  );
}

async function Pedido({ params }: { params: Promise<{ numero: string }> }) {
  const { numero } = await params;
  const { user } = await requireAccount(`/cuenta/pedidos/${numero}`);
  // Solo encuentra el pedido si es de este cliente (filtra por user_id en el servidor).
  const data = await getOrder(user.id, decodeURIComponent(numero));
  if (!data) notFound();
  const { order, items, events } = data;
  const off = !ORDER_STEPS.includes(order.status);
  const reached = ORDER_STEPS.indexOf(order.status);
  const address = order.shippingAddress;

  return (
    <div className="grid gap-10">
      <header className="grid gap-3">
        <Link href="/cuenta/pedidos" className="font-etiqueta text-texto-suave hover:text-texto">
          ← Tus pedidos
        </Link>
        <Tag tone="azul">{order.isTest ? "Pedido de prueba" : "Pedido"}</Tag>
        <h1 className="font-titular text-[clamp(1.75rem,6vw,3.25rem)] leading-[0.95] break-all">
          {order.number}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <OrderStatusTag status={order.status} />
          <span className="font-mono text-xs text-texto-suave">
            Hecho el {formatDate(order.createdAt)}
          </span>
        </div>
      </header>

      {/* Seguimiento: línea de tiempo con los 5 pasos y lo que pasó en cada uno. */}
      <section aria-labelledby="seguimiento" className="grid gap-5">
        <h2 id="seguimiento" className="font-titular text-lg">
          Seguimiento
        </h2>
        {off ? (
          <p className="border-l-4 border-linea bg-tinta-50 px-4 py-3 text-sm">
            {ORDER_STATUS[order.status].hint}
          </p>
        ) : (
          <ol className="grid sm:grid-cols-5" data-testid="seguimiento">
            {ORDER_STEPS.map((step, i) => {
              const event = events.find((e) => e.status === step);
              const done = i <= reached;
              const current = i === reached;
              return (
                <li
                  key={step}
                  aria-current={current ? "step" : undefined}
                  className="relative grid grid-cols-[auto_1fr] gap-x-4 pb-6 sm:grid-cols-1 sm:gap-y-3 sm:pr-4 sm:pb-0"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-5 bottom-0 left-[9px] w-0.5 sm:top-[9px] sm:right-0 sm:bottom-auto sm:left-5 sm:h-0.5 sm:w-auto",
                      i === ORDER_STEPS.length - 1 && "hidden",
                      i < reached ? "bg-azul-cielo" : "bg-tinta-100",
                    )}
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "relative z-10 size-5 border-2 octagono",
                      done ? "border-azul-cielo bg-azul-cielo" : "border-tinta-300 bg-fondo",
                      current && "motion-ok:animate-[rebote_700ms_var(--ease-salto)]",
                    )}
                  />
                  <span className="grid gap-1">
                    <span className={cn("font-titular text-sm", !done && "text-texto-suave")}>
                      {ORDER_STATUS[step].label}
                      <span className="sr-only">{done ? " (hecho)" : " (pendiente)"}</span>
                    </span>
                    {event && (
                      <span className="font-mono text-xs text-texto-suave">
                        {formatDateTime(event.createdAt)}
                      </span>
                    )}
                    {current && (
                      <span className="text-xs">{event?.note ?? ORDER_STATUS[step].hint}</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        {demoAuthEnabled() &&
          !order.isTest &&
          ["pagado", "preparando", "enviado"].includes(order.status) && (
            <AdvanceOrder
              number={order.number}
              next={order.status === "enviado" ? "entregado" : "enviado"}
            />
          )}
        {order.trackingCode && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-negro p-5 text-blanco">
            <div>
              <p className="font-etiqueta text-celeste">[ Guía de envío ]</p>
              <p className="mt-1 font-mono text-lg">{order.trackingCode}</p>
            </div>
            <p className="text-sm text-tinta-300">{order.carrier}</p>
          </div>
        )}
      </section>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="productos">
          <h2 id="productos" className="mb-4 font-titular text-lg">
            Productos
          </h2>
          <ul className="grid border-t-2 border-linea">
            {items.map((item) => (
              <li
                key={item.id}
                className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-4 border-b border-linea-suave py-4"
              >
                <span className="relative aspect-[4/5] overflow-hidden bg-niebla">
                  {item.imageUrl && (
                    <Image src={item.imageUrl} alt="" fill sizes="72px" className="object-cover" />
                  )}
                </span>
                <span className="grid gap-1">
                  <span className="font-etiqueta text-texto-suave">{item.brandName}</span>
                  <Link
                    href={`/producto/${item.productSlug}`}
                    className="font-titular text-sm hover:text-acento-texto"
                  >
                    {item.productName}
                  </Link>
                  <span className="text-xs text-texto-suave">
                    {item.variantLabel} · {item.quantity} × {formatCOP(item.unitPriceCop)}
                  </span>
                </span>
                <span className="font-mono text-sm">
                  {formatCOP(item.unitPriceCop * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <aside className="grid content-start gap-6">
          <section aria-labelledby="total" className="grid gap-2 bg-tinta-50 p-5 text-sm">
            <h2 id="total" className="font-titular">
              Total
            </h2>
            <dl className="grid gap-2">
              <Row label="Productos" value={formatCOP(order.subtotalCop)} />
              {order.discountCop > 0 && (
                <Row
                  label={`Descuento${order.couponCode ? ` (${order.couponCode})` : ""}`}
                  value={`− ${formatCOP(order.discountCop)}`}
                />
              )}
              <Row
                label="Envío"
                value={order.shippingCop ? formatCOP(order.shippingCop) : "Gratis"}
              />
              <div className="mt-1 flex justify-between border-t border-linea pt-3 font-titular text-base">
                <dt>Pagaste</dt>
                <dd className="font-mono">{formatCOP(order.totalCop)}</dd>
              </div>
            </dl>
          </section>
          <section aria-labelledby="envio" className="grid gap-1 text-sm">
            <h2 id="envio" className="mb-1 font-titular">
              Enviamos a
            </h2>
            <p className="font-semibold">{address.recipient}</p>
            <p>
              {address.addressLine}, {address.neighborhood}
            </p>
            <p>
              {address.municipality === address.department
                ? address.municipality
                : `${address.municipality}, ${address.department}`}
            </p>
            {address.notes && <p className="text-texto-suave">{address.notes}</p>}
          </section>
        </aside>
      </div>
    </div>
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
