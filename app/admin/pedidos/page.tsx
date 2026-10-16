import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  AdminTitle,
  buttonClass,
  inputClass,
  StatusBadge,
  TableWrap,
  tableClass,
} from "@/components/admin/ui";
import { formatDateTime, ORDER_STATUS, type OrderStatusKey } from "@/lib/account/format";
import { listAdminOrders } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { adminOrderFiltersSchema } from "@/lib/security/params";
import { formatCOP, formatNumber } from "@/lib/money";

export const metadata: Metadata = { title: "Pedidos" };

export default function PedidosPage({ searchParams }: PageProps<"/admin/pedidos">) {
  return (
    <Suspense fallback={<p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>}>
      <Pedidos searchParams={searchParams} />
    </Suspense>
  );
}

async function Pedidos({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin("/admin/pedidos");
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  // Filtros raros (una fecha mal escrita) se ignoran en vez de romper la consulta.
  const parsed = adminOrderFiltersSchema.safeParse({
    estado: str("estado"),
    q: str("q"),
    desde: str("desde"),
    hasta: str("hasta"),
  });
  const f = parsed.success ? parsed.data : { estado: "", q: "", desde: "", hasta: "" };
  const filters = { status: f.estado, q: f.q, from: f.desde, to: f.hasta };
  const rows = await listAdminOrders(filters);
  const query = new URLSearchParams(
    Object.entries({
      estado: filters.status,
      q: filters.q,
      desde: filters.from,
      hasta: filters.to,
    }).filter(([, v]) => v),
  );

  return (
    <>
      <AdminTitle
        title="Pedidos"
        actions={
          <a href={`/admin/exportar/pedidos?${query}`} className={buttonClass.secondary} download>
            Exportar CSV
          </a>
        }
      >
        {formatNumber(rows.length)} pedidos con este filtro.
      </AdminTitle>
      <form className="mb-4 grid gap-2 sm:flex sm:flex-wrap sm:items-end" role="search">
        <label className="grid gap-1 text-xs">
          Buscar
          <input
            name="q"
            defaultValue={filters.q}
            placeholder="OUT-000123, correo o nombre"
            className={`${inputClass} sm:w-64`}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Estado
          <select name="estado" defaultValue={filters.status} className={`${inputClass} sm:w-44`}>
            <option value="">Todos</option>
            {(Object.keys(ORDER_STATUS) as OrderStatusKey[]).map((s) => (
              <option key={s} value={s}>
                {ORDER_STATUS[s].label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Desde
          <input
            type="date"
            name="desde"
            defaultValue={filters.from}
            className={`${inputClass} sm:w-40`}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Hasta
          <input
            type="date"
            name="hasta"
            defaultValue={filters.to}
            className={`${inputClass} sm:w-40`}
          />
        </label>
        <button className={buttonClass.primary}>Filtrar</button>
        <Link href="/admin/pedidos" className={buttonClass.link}>
          Limpiar
        </Link>
      </form>
      <TableWrap label="Pedidos">
        <table className={tableClass} data-testid="tabla-pedidos">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Cliente</th>
              <th>Ciudad</th>
              <th>Estado</th>
              <th className="text-right">Unid.</th>
              <th className="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td>
                  <Link href={`/admin/pedidos/${o.number}`} className="font-mono hover:underline">
                    {o.number}
                  </Link>
                  <span className="block text-xs text-texto-suave">
                    {formatDateTime(o.createdAt)}
                  </span>
                </td>
                <td className="max-w-56">
                  <span className="block truncate">{o.customerName ?? "—"}</span>
                  <span className="block truncate text-xs text-texto-suave">{o.email}</span>
                </td>
                <td>{o.city}</td>
                <td>
                  <StatusBadge status={o.status} label={ORDER_STATUS[o.status].label} />
                  {o.isTest && (
                    <span className="ml-1 font-etiqueta text-texto-suave">[ prueba ]</span>
                  )}
                </td>
                <td className="text-right font-mono">{o.items}</td>
                <td className="text-right font-mono">{formatCOP(o.totalCop)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="text-texto-suave">
                  No hay pedidos con este filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}
