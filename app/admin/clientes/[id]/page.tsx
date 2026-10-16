import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdjustPoints } from "@/components/admin/adjust-points";
import { AdminTitle, Card, Stat, StatusBadge } from "@/components/admin/ui";
import { formatDate, formatDateTime, ORDER_STATUS } from "@/lib/account/format";
import { getCustomer } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { placeLabel } from "@/lib/geo/colombia";
import { formatCOP, formatNumber } from "@/lib/money";

export const metadata: Metadata = { title: "Cliente" };

const TIER: Record<string, string> = { despegue: "Despegue", orbita: "Órbita", galaxia: "Galaxia" };

export default function ClientePage({ params }: PageProps<"/admin/clientes/[id]">) {
  return (
    <Suspense fallback={<p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>}>
      <Cliente params={params} />
    </Suspense>
  );
}

async function Cliente({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/clientes/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const c = await getCustomer(id);
  if (!c) notFound();
  const { profile, member, balance } = c;

  return (
    <>
      <p className="mb-2 font-etiqueta">
        <Link href="/admin/clientes" className="text-texto-suave hover:text-texto">
          ← Clientes
        </Link>
      </p>
      <AdminTitle title={profile.fullName}>
        {profile.email} · cliente desde el {formatDate(profile.createdAt)}
      </AdminTitle>
      <div className="grid gap-3 sm:grid-cols-4" data-testid="ficha-cliente">
        <Stat label="Nivel" value={member ? TIER[member.tier]! : "—"} hint={member?.memberNumber} />
        <Stat label="Compras 12 meses" value={formatCOP(member?.spentLast12mCop ?? 0)} />
        <Stat label="Puntos disponibles" value={formatNumber(Math.max(0, balance.available))} />
        <Stat label="Puntos pendientes" value={formatNumber(balance.pending)} />
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid content-start gap-6">
          <Card title={`Pedidos (${c.orders.length})`}>
            <ul className="grid gap-2 text-sm">
              {c.orders.map((o) => (
                <li
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-linea-suave pb-2"
                >
                  <Link href={`/admin/pedidos/${o.number}`} className="font-mono hover:underline">
                    {o.number}
                  </Link>
                  <span className="text-xs text-texto-suave">{formatDateTime(o.createdAt)}</span>
                  <StatusBadge status={o.status} label={ORDER_STATUS[o.status].label} />
                  <span className="font-mono">{formatCOP(o.totalCop)}</span>
                </li>
              ))}
              {c.orders.length === 0 && <li className="text-texto-suave">Sin pedidos.</li>}
            </ul>
          </Card>
          <Card title="Ajustes manuales de puntos">
            <ul className="grid gap-2 text-sm">
              {c.adjustments.map((a) => {
                const d = (a.detail ?? {}) as { puntos?: number; motivo?: string };
                return (
                  <li key={a.id} className="grid grid-cols-[8rem_1fr_auto] gap-3">
                    <span className="font-mono text-xs text-texto-suave">
                      {formatDateTime(a.createdAt)}
                    </span>
                    <span>{d.motivo}</span>
                    <span className="font-mono">
                      {d.puntos && d.puntos > 0 ? `+${d.puntos}` : d.puntos}
                    </span>
                  </li>
                );
              })}
              {c.adjustments.length === 0 && <li className="text-texto-suave">Ninguno.</li>}
            </ul>
          </Card>
        </div>
        <div className="grid content-start gap-6">
          <Card title="Ajustar puntos">
            <AdjustPoints userId={profile.userId} />
          </Card>
          <Card title="Datos">
            <dl className="grid gap-1 text-sm">
              <div>
                <dt className="inline text-texto-suave">Celular: </dt>
                <dd className="inline">{profile.phone ?? "—"}</dd>
              </div>
              <div>
                <dt className="inline text-texto-suave">Cédula: </dt>
                <dd className="inline">{profile.documentId ?? "—"}</dd>
              </div>
              <div>
                <dt className="inline text-texto-suave">Cumpleaños: </dt>
                <dd className="inline">{profile.birthday ?? "—"}</dd>
              </div>
              <div>
                <dt className="inline text-texto-suave">Tallas: </dt>
                <dd className="inline">
                  {[profile.usualSizeClothing, profile.usualSizeShoes]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </dd>
              </div>
            </dl>
            {c.addresses.length > 0 && (
              <ul className="grid gap-1 border-t border-linea-suave pt-3 text-sm">
                {c.addresses.map((a) => (
                  <li key={a.id}>
                    <strong>{a.label}</strong>: {a.addressLine},{" "}
                    {placeLabel(a.departmentCode, a.municipalityCode)}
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
