import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountSkeleton } from "@/components/account/account-heading";
import { OrderStatusTag } from "@/components/account/order-status";
import { LogoTexture } from "@/components/brand/logo";
import { Tag } from "@/components/ui/tag";
import { formatDate } from "@/lib/account/format";
import { listAddresses, listOrders, listWishlistIds } from "@/lib/account/server";
import { isAdmin } from "@/lib/admin/guard";
import { requireAccount } from "@/lib/auth/guard";
import { getClubCard } from "@/lib/loyalty/server";
import { placeLabel } from "@/lib/geo/colombia";
import { formatCOP, formatNumber } from "@/lib/money";

export const metadata: Metadata = { title: "Resumen" };

export default function CuentaPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Resumen />
    </Suspense>
  );
}

async function Resumen() {
  const { user } = await requireAccount("/cuenta");
  const [orders, addresses, wishlist, club, admin] = await Promise.all([
    listOrders(user.id),
    listAddresses(user.id),
    listWishlistIds(user.id),
    getClubCard(user.id, user.name),
    isAdmin(user),
  ]);
  const last = orders[0];
  const main = addresses.find((a) => a.isDefault);
  const first = user.name.split(" ")[0];

  return (
    <div className="grid gap-8">
      <header className="grid gap-3">
        <Tag tone="azul">Tu cuenta</Tag>
        <h1 className="font-titular text-[clamp(2.5rem,9vw,5.5rem)] leading-[0.86] tracking-[-0.03em]">
          Hola,
          <br />
          <span className="text-acento-texto">{first}.</span>
        </h1>
        <p className="font-etiqueta text-texto-suave">{user.email}</p>
        {admin && (
          <Link
            href="/admin"
            className="justify-self-start bg-negro px-4 py-2 font-titular text-xs text-blanco hover:bg-azul-cielo hover:text-negro"
          >
            Panel de administración →
          </Link>
        )}
      </header>

      <div className="grid gap-4 md:grid-cols-6">
        <section
          aria-labelledby="ultimo-pedido"
          className="grid content-between gap-6 bg-negro p-6 text-blanco esquina-cortada md:col-span-4 md:row-span-2"
        >
          <h2 id="ultimo-pedido" className="font-etiqueta text-celeste">
            [ Tu último pedido ]
          </h2>
          {last ? (
            <div className="grid gap-4">
              <p className="font-titular text-3xl sm:text-4xl">{last.number}</p>
              <div className="flex flex-wrap items-center gap-3">
                <OrderStatusTag status={last.status} dark />
                <span className="font-mono text-sm text-tinta-300">
                  {formatDate(last.createdAt)} · {formatCOP(last.totalCop)}
                </span>
              </div>
              <Link
                href={`/cuenta/pedidos/${last.number}`}
                className="justify-self-start font-titular text-sm underline decoration-2 underline-offset-[0.3em] hover:text-azul-cielo"
              >
                Seguir pedido →
              </Link>
            </div>
          ) : (
            <div className="grid gap-4">
              <p className="font-titular text-2xl sm:text-3xl">Aún no tienes pedidos.</p>
              <Link
                href="/tienda?orden=novedad"
                className="justify-self-start bg-azul-cielo px-6 py-3 font-titular text-sm text-negro hover:bg-blanco"
              >
                Ver lo nuevo →
              </Link>
            </div>
          )}
        </section>

        <SummaryCard href="/cuenta/deseos" kicker="Lista de deseos" className="md:col-span-2">
          <span className="font-titular text-5xl">{wishlist.length}</span>
          <span className="text-sm">
            {wishlist.length === 1 ? "producto guardado" : "productos guardados"}
          </span>
        </SummaryCard>
        <SummaryCard
          href="/cuenta/direcciones"
          kicker="Dirección principal"
          className="md:col-span-2"
        >
          {main ? (
            <span className="text-sm">
              <strong className="block font-titular">{main.label}</strong>
              {main.addressLine}, {placeLabel(main.departmentCode, main.municipalityCode)}
            </span>
          ) : (
            <span className="text-sm">Agrega una para pagar más rápido.</span>
          )}
        </SummaryCard>

        <section
          aria-labelledby="club"
          className="grano relative isolate grid gap-3 overflow-hidden bg-degradado p-6 text-negro md:col-span-6"
        >
          <div
            className="pointer-events-none absolute -right-8 -bottom-16 -z-10 w-48 opacity-40"
            aria-hidden="true"
          >
            <LogoTexture name="globo-negro" alt="" sizes="12rem" />
          </div>
          <h2 id="club" className="font-etiqueta">
            [ Outspace Club · Nivel {club.tier.name} ]
          </h2>
          <p className="max-w-lg font-titular text-xl sm:text-2xl">
            {formatNumber(club.balance.available)} puntos disponibles
            {club.balance.pending > 0 && ` · ${formatNumber(club.balance.pending)} pendientes`}
          </p>
          <Link
            href="/cuenta/club"
            className="justify-self-start font-titular text-sm underline decoration-2 underline-offset-[0.3em]"
          >
            Ver mi tarjeta →
          </Link>
        </section>
      </div>
    </div>
  );
}

function SummaryCard({
  href,
  kicker,
  className,
  children,
}: {
  href: string;
  kicker: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`group grid content-between gap-4 border-2 border-linea p-5 transition-shadow hover:shadow-[6px_6px_0_0_var(--color-azul-cielo)] ${className ?? ""}`}
    >
      <span className="font-etiqueta text-texto-suave">[ {kicker} ]</span>
      <span className="grid gap-1">{children}</span>
      <span
        className="font-etiqueta transition-transform group-hover:translate-x-1"
        aria-hidden="true"
      >
        →
      </span>
    </Link>
  );
}
