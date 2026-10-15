import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AccountHeading, AccountSkeleton } from "@/components/account/account-heading";
import { OrderStatusTag } from "@/components/account/order-status";
import { TestOrderTools } from "@/components/account/test-order-tools";
import { formatDate } from "@/lib/account/format";
import { listOrders } from "@/lib/account/server";
import { requireAccount } from "@/lib/auth/guard";
import { demoAuthEnabled } from "@/lib/auth/session";
import { formatCOP } from "@/lib/money";

export const metadata: Metadata = { title: "Pedidos" };

export default function PedidosPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Pedidos />
    </Suspense>
  );
}

async function Pedidos() {
  const { user } = await requireAccount("/cuenta/pedidos");
  const orders = await listOrders(user.id);

  return (
    <>
      <AccountHeading tag="Pedidos" title="Tus pedidos">
        Sigue cada pedido desde que lo pagas hasta que llega a tu puerta.
      </AccountHeading>

      {demoAuthEnabled() && <TestOrderTools />}

      {orders.length === 0 ? (
        <div className="grid justify-items-start gap-4 border-2 border-dashed border-linea p-8">
          <p className="font-titular text-xl">Aún no tienes pedidos.</p>
          <Link
            href="/tienda?orden=mas-pedido"
            className="bg-azul-cielo px-6 py-3 font-titular text-sm text-negro hover:bg-negro hover:text-blanco"
          >
            Ver lo más vendido →
          </Link>
        </div>
      ) : (
        <ol className="grid border-t-2 border-linea" data-testid="lista-pedidos">
          {orders.map((o) => (
            <li key={o.number} className="border-b border-linea-suave">
              <Link
                href={`/cuenta/pedidos/${o.number}`}
                className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 py-5 hover:bg-tinta-50 sm:px-3"
              >
                <span className="flex -space-x-4" aria-hidden="true">
                  {o.images.map((src, i) => (
                    <span
                      key={i}
                      className="relative size-14 overflow-hidden border-2 border-fondo bg-niebla sm:size-16"
                    >
                      <Image src={src} alt="" fill sizes="64px" className="object-cover" />
                    </span>
                  ))}
                </span>
                <span className="grid min-w-0 gap-1.5">
                  <span className="truncate font-titular text-sm sm:text-base">
                    {o.number}{" "}
                    {o.isTest && <span className="font-etiqueta text-texto-suave">[ prueba ]</span>}
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <OrderStatusTag status={o.status} />
                    <span className="font-mono text-xs text-texto-suave">
                      {formatDate(o.createdAt)} · {o.itemCount}{" "}
                      {o.itemCount === 1 ? "producto" : "productos"}
                    </span>
                  </span>
                </span>
                <span className="grid justify-items-end gap-1">
                  <span className="font-mono text-sm font-bold">{formatCOP(o.totalCop)}</span>
                  <span
                    className="font-etiqueta transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
