import type { Metadata } from "next";
import Image from "next/image";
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
import { formatDate } from "@/lib/account/format";
import { requireAdmin } from "@/lib/admin/guard";
import { listAdminProducts } from "@/lib/admin/products";
import { formatCOP, formatNumber } from "@/lib/money";

export const metadata: Metadata = { title: "Productos" };

export default function ProductosPage({ searchParams }: PageProps<"/admin/productos">) {
  return (
    <Suspense fallback={<p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>}>
      <Productos searchParams={searchParams} />
    </Suspense>
  );
}

async function Productos({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin("/admin/productos");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const estado = typeof sp.estado === "string" ? sp.estado : "";
  const rows = await listAdminProducts(q, estado);

  return (
    <>
      <AdminTitle
        title="Productos"
        actions={
          <Link href="/admin/productos/nuevo" className={buttonClass.primary}>
            + Nuevo producto
          </Link>
        }
      >
        {formatNumber(rows.length)} productos. Los borradores no se ven en la tienda.
      </AdminTitle>
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <label className="sr-only" htmlFor="buscar-producto">
          Buscar producto
        </label>
        <input
          id="buscar-producto"
          name="q"
          defaultValue={q}
          placeholder="Nombre, marca o enlace…"
          className={`${inputClass} max-w-xs`}
        />
        <label className="sr-only" htmlFor="estado-producto">
          Estado
        </label>
        <select
          id="estado-producto"
          name="estado"
          defaultValue={estado}
          className={`${inputClass} w-40`}
        >
          <option value="">Todos</option>
          <option value="publicado">Publicados</option>
          <option value="borrador">Borradores</option>
        </select>
        <button className={buttonClass.secondary}>Filtrar</button>
      </form>
      <TableWrap label="Productos">
        <table className={tableClass} data-testid="tabla-productos">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Estado</th>
              <th className="text-right">Precio</th>
              <th className="text-right">Stock</th>
              <th>Actualizado</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link
                    href={`/admin/productos/${p.id}`}
                    className="flex items-center gap-3 hover:underline"
                  >
                    <span className="relative size-10 shrink-0 overflow-hidden bg-tinta-50">
                      {p.image && (
                        <Image src={p.image} alt="" fill sizes="40px" className="object-cover" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="block text-xs text-texto-suave">
                        {p.brand} · {p.category} · {p.variants} variantes
                      </span>
                    </span>
                  </Link>
                </td>
                <td>
                  <StatusBadge
                    status={p.status}
                    label={p.status === "publicado" ? "Publicado" : "Borrador"}
                  />
                </td>
                <td className="text-right font-mono">{formatCOP(p.priceCop)}</td>
                <td
                  className={`text-right font-mono ${p.stock === 0 ? "font-bold text-acento-texto" : ""}`}
                >
                  {p.stock}
                </td>
                <td className="text-xs text-texto-suave">{formatDate(p.updatedAt)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="text-texto-suave">
                  No hay productos con ese filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}
