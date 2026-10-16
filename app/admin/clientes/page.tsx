import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminTitle, buttonClass, inputClass, TableWrap, tableClass } from "@/components/admin/ui";
import { formatDate } from "@/lib/account/format";
import { listCustomers } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { formatCOP, formatNumber } from "@/lib/money";

export const metadata: Metadata = { title: "Clientes" };

const TIER: Record<string, string> = { despegue: "Despegue", orbita: "Órbita", galaxia: "Galaxia" };

export default function ClientesPage({ searchParams }: PageProps<"/admin/clientes">) {
  return (
    <Suspense fallback={<p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>}>
      <Clientes searchParams={searchParams} />
    </Suspense>
  );
}

async function Clientes({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin("/admin/clientes");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const rows = await listCustomers(q);

  return (
    <>
      <AdminTitle
        title="Clientes"
        actions={
          <a href="/admin/exportar/clientes" className={buttonClass.secondary} download>
            Exportar CSV
          </a>
        }
      >
        {formatNumber(rows.length)} clientes con cuenta. Compras pagadas, sin pedidos de prueba.
      </AdminTitle>
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <label className="sr-only" htmlFor="buscar-cliente">
          Buscar cliente
        </label>
        <input
          id="buscar-cliente"
          name="q"
          defaultValue={q}
          placeholder="Nombre, correo o celular"
          className={`${inputClass} max-w-xs`}
        />
        <button className={buttonClass.secondary}>Buscar</button>
      </form>
      <TableWrap label="Clientes">
        <table className={tableClass} data-testid="tabla-clientes">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Nivel</th>
              <th className="text-right">Pedidos</th>
              <th className="text-right">Compras</th>
              <th>Desde</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.userId}>
                <td>
                  <Link href={`/admin/clientes/${c.userId}`} className="hover:underline">
                    <span className="block font-semibold">{c.name}</span>
                    <span className="block text-xs text-texto-suave">{c.email}</span>
                  </Link>
                </td>
                <td>
                  {c.tier ? TIER[c.tier] : "—"}
                  {c.memberNumber && (
                    <span className="block font-mono text-xs text-texto-suave">
                      {c.memberNumber}
                    </span>
                  )}
                </td>
                <td className="text-right font-mono">{c.orders}</td>
                <td className="text-right font-mono">{formatCOP(c.spentCop)}</td>
                <td className="text-xs text-texto-suave">{formatDate(c.createdAt)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="text-texto-suave">
                  No hay clientes con esa búsqueda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}
