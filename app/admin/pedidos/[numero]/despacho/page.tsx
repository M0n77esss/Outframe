import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/components/admin/print-button";
import { Logo } from "@/components/brand/logo";
import { formatDateTime } from "@/lib/account/format";
import { getAdminOrder } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Orden de despacho" };

/** Orden de despacho para imprimir (bodega): productos con SKU, cantidades y dirección. */
export default function DespachoPage({ params }: PageProps<"/admin/pedidos/[numero]/despacho">) {
  return (
    <Suspense fallback={<p>Cargando…</p>}>
      <Despacho params={params} />
    </Suspense>
  );
}

async function Despacho({ params }: { params: Promise<{ numero: string }> }) {
  const { numero } = await params;
  await requireAdmin(`/admin/pedidos/${numero}/despacho`);
  const data = await getAdminOrder(decodeURIComponent(numero));
  if (!data) notFound();
  const { order, items } = data;
  const a = order.shippingAddress;
  const units = items.reduce((n, i) => n + i.quantity, 0);
  const note = data.events.find((e) => e.note?.startsWith("Galaxia:"))?.note;

  return (
    <article
      className="mx-auto grid max-w-3xl gap-6 bg-blanco p-8 text-negro print:max-w-none print:p-0"
      data-testid="orden-despacho"
    >
      <header className="flex items-start justify-between gap-6 border-b-2 border-negro pb-4">
        <div>
          <Logo variant="figura-nombre" tone="negro" title="OUTSPACE" className="w-28" />
          <p className="mt-2 font-etiqueta">[ Orden de despacho ]</p>
        </div>
        <div className="text-right">
          <p className="font-titular text-3xl">{order.number}</p>
          <p className="font-mono text-xs">{formatDateTime(order.createdAt)}</p>
        </div>
      </header>
      <section className="grid gap-1">
        <h2 className="font-etiqueta">Enviar a</h2>
        <p className="font-titular text-xl">{a.recipient}</p>
        <p className="text-lg">
          {a.addressLine}, {a.neighborhood}
        </p>
        <p className="text-lg">
          {a.municipality}, {a.department}
        </p>
        <p>Cel. {a.phone}</p>
        {a.notes && <p className="font-semibold">Indicaciones: {a.notes}</p>}
      </section>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b-2 border-negro text-left">
            <th className="py-2">✓</th>
            <th className="py-2">Producto</th>
            <th className="py-2">Variante</th>
            <th className="py-2 text-right">Cant.</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id} className="border-b border-tinta-300">
              <td className="py-3">
                <span className="inline-block size-4 border-2 border-negro" aria-hidden="true" />
              </td>
              <td className="py-3">
                <strong>{i.productName}</strong>
                <span className="block text-xs">{i.brandName}</span>
              </td>
              <td className="py-3">{i.variantLabel}</td>
              <td className="py-3 text-right font-mono text-base">{i.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="font-titular">Total de unidades: {units}</p>
      {note && <p className="border-2 border-negro p-3 font-semibold">{note}</p>}
      <p className="text-xs">
        Revisar autenticidad, etiquetas y sellos antes de empacar. 100 % originales.
      </p>
      <PrintButton />
    </article>
  );
}
