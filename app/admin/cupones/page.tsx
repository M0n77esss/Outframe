import type { Metadata } from "next";
import { Suspense } from "react";
import { CouponEditor, CouponForm } from "@/components/admin/settings-forms";
import { AdminTitle, Card, StatusBadge } from "@/components/admin/ui";
import { formatDate } from "@/lib/account/format";
import { listCoupons } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { formatCOP } from "@/lib/money";

export const metadata: Metadata = { title: "Cupones" };

export default function CuponesPage() {
  return (
    <Suspense fallback={<p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>}>
      <Cupones />
    </Suspense>
  );
}

async function Cupones() {
  await requireAdmin("/admin/cupones");
  const rows = await listCoupons();
  return (
    <>
      <AdminTitle title="Cupones">Los usos se cuentan cuando el pago se confirma.</AdminTitle>
      <Card title="Nuevo cupón">
        <CouponForm />
      </Card>
      <ul className="mt-6 grid gap-3" data-testid="lista-cupones">
        {rows.map((c) => {
          const status = c.state;
          return (
            <li key={c.id} className="grid gap-2 border border-linea-suave bg-blanco p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-lg font-bold">{c.code}</p>
                <StatusBadge
                  status={status === "Activo" ? "publicado" : "cancelado"}
                  label={status}
                />
              </div>
              <p className="text-sm">
                {c.type === "porcentaje" ? `${c.value} %` : formatCOP(c.value)} de descuento
                {c.minSubtotalCop > 0 && ` · desde ${formatCOP(c.minSubtotalCop)}`} · {c.uses}
                {c.maxUses !== null ? ` / ${c.maxUses}` : ""} usos
                {c.endsAt && ` · hasta el ${formatDate(c.endsAt)}`}
              </p>
              <CouponEditor
                coupon={{
                  id: c.id,
                  code: c.code,
                  type: c.type,
                  value: c.value,
                  minSubtotalCop: c.minSubtotalCop,
                  startsAt: c.startsAt?.toISOString() ?? null,
                  endsAt: c.endsAt?.toISOString() ?? null,
                  maxUses: c.maxUses,
                  uses: c.uses,
                  active: c.active,
                }}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}
