import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminTitle, Card, Stat, StatusBadge, TableWrap, tableClass } from "@/components/admin/ui";
import { ORDER_STATUS, type OrderStatusKey } from "@/lib/account/format";
import { getDashboard, listAdminOrders } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { formatDateTime } from "@/lib/account/format";
import { formatCOP, formatNumber } from "@/lib/money";

export const metadata: Metadata = { title: "Resumen" };

export default function AdminHome() {
  return (
    <Suspense fallback={<p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const admin = await requireAdmin("/admin");
  const [d, latest] = await Promise.all([getDashboard(), listAdminOrders({}, 8)]);
  const statusCount = Object.fromEntries(d.byStatus.map((s) => [s.status, s.n])) as Partial<
    Record<OrderStatusKey, number>
  >;
  const flow: OrderStatusKey[] = [
    "pendiente_pago",
    "pagado",
    "preparando",
    "enviado",
    "entregado",
    "cancelado",
    "rechazado",
    "devuelto",
    "reembolsado",
  ];

  return (
    <>
      <AdminTitle title="Resumen">
        Hola, {admin.name.split(" ")[0]}. Ventas pagadas (sin pedidos de prueba), en hora de
        Colombia.
      </AdminTitle>
      <div className="grid gap-3 sm:grid-cols-3" data-testid="ventas">
        <Stat
          label="Hoy"
          value={formatCOP(d.today.totalCop)}
          hint={`${formatNumber(d.today.orders)} pedidos`}
        />
        <Stat
          label="Esta semana"
          value={formatCOP(d.thisWeek.totalCop)}
          hint={`${formatNumber(d.thisWeek.orders)} pedidos`}
        />
        <Stat
          label="Este mes"
          value={formatCOP(d.thisMonth.totalCop)}
          hint={`${formatNumber(d.thisMonth.orders)} pedidos`}
        />
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card title="Últimos pedidos">
          <TableWrap label="Últimos pedidos">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Estado</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {latest.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link
                        href={`/admin/pedidos/${o.number}`}
                        className="font-mono underline-offset-4 hover:underline"
                      >
                        {o.number}
                      </Link>
                      <span className="block text-xs text-texto-suave">
                        {formatDateTime(o.createdAt)}
                      </span>
                    </td>
                    <td className="max-w-48 truncate">{o.customerName ?? o.email}</td>
                    <td>
                      <StatusBadge status={o.status} label={ORDER_STATUS[o.status].label} />
                    </td>
                    <td className="text-right font-mono">{formatCOP(o.totalCop)}</td>
                  </tr>
                ))}
                {latest.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-texto-suave">
                      Aún no hay pedidos.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </TableWrap>
          <Link href="/admin/pedidos" className="font-etiqueta underline underline-offset-4">
            Ver todos los pedidos →
          </Link>
        </Card>

        <div className="grid content-start gap-6">
          <Card title="Pedidos por estado">
            <ul className="grid gap-2 text-sm" data-testid="pedidos-por-estado">
              {flow.map((s) => (
                <li key={s} className="flex items-center justify-between gap-2">
                  <Link href={`/admin/pedidos?estado=${s}`} className="hover:underline">
                    {ORDER_STATUS[s].label}
                  </Link>
                  <span className="font-mono">{formatNumber(statusCount[s] ?? 0)}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card title={`Poco stock (${d.lowStock.length})`}>
            {d.lowStock.length === 0 ? (
              <p className="text-sm text-texto-suave">Todo con stock de sobra.</p>
            ) : (
              <ul className="grid gap-2 text-sm" data-testid="poco-stock">
                {d.lowStock.map((v) => (
                  <li key={v.sku} className="flex items-start justify-between gap-3">
                    <Link
                      href={`/admin/productos/${v.productId}`}
                      className="min-w-0 hover:underline"
                    >
                      <span className="block truncate">{v.product}</span>
                      <span className="font-mono text-xs text-texto-suave">
                        {v.size} · {v.color} · {v.sku}
                      </span>
                    </Link>
                    <span
                      className={v.stock === 0 ? "font-titular text-acento-texto" : "font-mono"}
                    >
                      {v.stock === 0 ? "Agotado" : v.stock}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
