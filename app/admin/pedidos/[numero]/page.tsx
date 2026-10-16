import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderActions } from "@/components/admin/order-actions";
import { AdminTitle, buttonClass, Card, StatusBadge } from "@/components/admin/ui";
import { formatDateTime, ORDER_STATUS, type OrderStatusKey } from "@/lib/account/format";
import { getAdminOrder } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { canMoveManually } from "@/lib/orders/status";
import { formatCOP, formatNumber } from "@/lib/money";

export const metadata: Metadata = { title: "Pedido" };

const TARGETS: OrderStatusKey[] = ["preparando", "enviado", "entregado", "cancelado", "devuelto"];

export default function PedidoAdminPage({ params }: PageProps<"/admin/pedidos/[numero]">) {
  return (
    <Suspense fallback={<p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>}>
      <Pedido params={params} />
    </Suspense>
  );
}

async function Pedido({ params }: { params: Promise<{ numero: string }> }) {
  const { numero } = await params;
  await requireAdmin(`/admin/pedidos/${numero}`);
  const data = await getAdminOrder(decodeURIComponent(numero));
  if (!data) notFound();
  const { order, items, events } = data;
  const a = order.shippingAddress;
  const allowed = TARGETS.filter((t) => canMoveManually(order.status, t));

  return (
    <>
      <p className="mb-2 font-etiqueta">
        <Link href="/admin/pedidos" className="text-texto-suave hover:text-texto">
          ← Pedidos
        </Link>
      </p>
      <AdminTitle
        title={order.number}
        actions={
          <Link
            href={`/admin/pedidos/${order.number}/despacho`}
            className={buttonClass.secondary}
            target="_blank"
          >
            Imprimir orden de despacho
          </Link>
        }
      >
        Creado el {formatDateTime(order.createdAt)}
        {order.paidAt && ` · pagado el ${formatDateTime(order.paidAt)}`}
        {order.paymentProvider &&
          ` · ${order.paymentProvider === "wompi" ? "Wompi" : "Mercado Pago"}`}
        {order.paymentId && ` · transacción ${order.paymentId}`}
      </AdminTitle>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid content-start gap-6">
          <Card title="Productos">
            <ul className="grid gap-3">
              {items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 text-sm">
                  <span className="relative size-14 shrink-0 overflow-hidden bg-tinta-50">
                    {i.imageUrl && (
                      <Image src={i.imageUrl} alt="" fill sizes="56px" className="object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{i.productName}</span>
                    <span className="block text-xs text-texto-suave">
                      {i.brandName} · {i.variantLabel} · {i.quantity} × {formatCOP(i.unitPriceCop)}
                    </span>
                  </span>
                  <span className="font-mono">
                    {i.unitPriceCop ? formatCOP(i.unitPriceCop * i.quantity) : "Gratis"}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="grid gap-1 border-t border-linea-suave pt-3 text-sm">
              <Row label="Productos" value={formatCOP(order.subtotalCop)} />
              {order.discountCop > 0 && (
                <Row
                  label={`Cupón ${order.couponCode ?? ""}`}
                  value={`−${formatCOP(order.discountCop)}`}
                />
              )}
              {order.pointsDiscountCop > 0 && (
                <Row
                  label={`Puntos (${formatNumber(order.pointsRedeemed)})`}
                  value={`−${formatCOP(order.pointsDiscountCop)}`}
                />
              )}
              <Row
                label={`Envío · ${order.shippingZone ?? ""}`}
                value={order.shippingCop ? formatCOP(order.shippingCop) : "Gratis"}
              />
              <div className="flex justify-between border-t-2 border-linea pt-2 font-titular">
                <dt>Total</dt>
                <dd className="font-mono">{formatCOP(order.totalCop)}</dd>
              </div>
            </dl>
          </Card>
          <Card title="Historial">
            <ol className="grid gap-2 text-sm" data-testid="historial-admin">
              {events.map((e) => (
                <li key={e.id} className="grid grid-cols-[9rem_1fr] gap-3">
                  <span className="font-mono text-xs text-texto-suave">
                    {formatDateTime(e.createdAt)}
                  </span>
                  <span>
                    <strong>{ORDER_STATUS[e.status].label}</strong>
                    {e.note && <span className="text-texto-suave"> — {e.note}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card title="Estado">
            <StatusBadge status={order.status} label={ORDER_STATUS[order.status].label} />
            {order.trackingCode && (
              <p className="text-sm">
                Guía <span className="font-mono">{order.trackingCode}</span> · {order.carrier}
              </p>
            )}
            <OrderActions orderId={order.id} allowed={allowed} />
          </Card>
          <Card title="Cliente y envío">
            <div className="grid gap-1 text-sm">
              <p className="font-semibold">{order.customerName ?? a.recipient}</p>
              <p>{order.email}</p>
              {order.customerPhone && <p>{order.customerPhone}</p>}
              {order.customerDocument && <p>CC {order.customerDocument}</p>}
              {order.userId && (
                <Link
                  href={`/admin/clientes/${order.userId}`}
                  className="font-etiqueta underline underline-offset-4"
                >
                  Ver ficha del cliente
                </Link>
              )}
              <p className="mt-3 font-semibold">Entregar a {a.recipient}</p>
              <p>
                {a.addressLine}, {a.neighborhood}
              </p>
              <p>
                {a.municipality}, {a.department} · {a.phone}
              </p>
              {a.notes && <p className="text-texto-suave">{a.notes}</p>}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd className="font-mono">{value}</dd>
    </div>
  );
}
