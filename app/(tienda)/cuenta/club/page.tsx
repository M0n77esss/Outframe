import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountHeading, AccountSkeleton } from "@/components/account/account-heading";
import { ClubTools } from "@/components/club/club-tools";
import { LoyaltyCard } from "@/components/club/loyalty-card";
import { formatDate } from "@/lib/account/format";
import { requireAccount } from "@/lib/auth/guard";
import { demoAuthEnabled } from "@/lib/auth/session";
import { memberQrSvg } from "@/lib/loyalty/qr";
import { getClubCard } from "@/lib/loyalty/server";
import { formatCOP, formatNumber } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Outspace Club" };

const TYPE_LABEL = {
  pendiente: "Pendiente",
  ganado: "Ganado",
  canjeado: "Canjeado",
  caducado: "Caducado",
  anulado: "Anulado",
  ajuste: "Ajuste",
} as const;

export default function ClubPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Club />
    </Suspense>
  );
}

async function Club() {
  const { user, profile } = await requireAccount("/cuenta/club");
  const card = await getClubCard(user.id, profile.fullName);
  const qrSvg = await memberQrSvg(card.memberNumber);
  const progress = card.progress;

  return (
    <>
      <AccountHeading tag="Outspace Club" title={<>Tu tarjeta</>}>
        1 punto por cada {formatCOP(card.settings.copPerPoint)} en productos · cada punto vale{" "}
        {formatCOP(card.settings.pointValueCop)} ·{" "}
        <Link href="/club" className="underline underline-offset-2">
          Cómo funciona
        </Link>
      </AccountHeading>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
        <div className="grid gap-4">
          <LoyaltyCard
            name={card.name}
            memberNumber={card.memberNumber}
            tierKey={card.tier.key}
            tierName={card.tier.name}
            perks={card.tier.perks}
            available={card.balance.available}
            pending={card.balance.pending}
            valueCop={formatCOP(card.balance.valueCop)}
            qrSvg={qrSvg}
            levelUp={card.levelUp}
          />
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href="/api/club/tarjeta"
              download
              className="flex h-12 items-center bg-azul-cielo px-5 font-titular text-sm text-negro hover:bg-negro hover:text-blanco"
            >
              Descargar tarjeta
            </a>
            <button
              type="button"
              disabled
              aria-describedby="wallet-pronto"
              className="h-12 border-2 border-linea-suave px-5 font-titular text-sm text-texto-suave"
            >
              Añadir a Wallet
            </button>
          </div>
          <p id="wallet-pronto" className="text-center font-etiqueta text-texto-suave">
            [ Google Wallet y Apple Wallet: muy pronto ]
          </p>
        </div>

        <div className="grid content-start gap-8">
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3" data-testid="saldo-club">
            <Stat
              label="Disponibles"
              value={formatNumber(card.balance.available)}
              testId="puntos-disponibles"
            />
            <Stat
              label="Pendientes"
              value={formatNumber(card.balance.pending)}
              testId="puntos-pendientes"
            />
            <Stat
              label="Valen"
              value={formatCOP(card.balance.valueCop)}
              className="col-span-2 sm:col-span-1"
            />
          </dl>
          {card.balance.pending > 0 && (
            <p className="-mt-5 text-xs text-texto-suave">
              Los pendientes pasan a disponibles {card.settings.pendingBusinessDays} días hábiles
              después de la entrega (fin del derecho de retracto).
            </p>
          )}
          {card.expiring && (
            <p className="border-l-4 border-azul-cielo bg-niebla px-4 py-3 text-sm text-negro">
              {formatNumber(card.expiring.points)} puntos vencen el {formatDate(card.expiring.date)}
              . ¡Úsalos!
            </p>
          )}

          <section aria-labelledby="nivel" className="grid gap-3">
            <h2 id="nivel" className="font-titular text-lg">
              Nivel {card.tier.name}
            </h2>
            {progress ? (
              <>
                <div
                  role="progressbar"
                  aria-label={`Progreso hacia ${progress.next.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress.progress * 100)}
                  className="h-3 overflow-hidden bg-tinta-100"
                >
                  <div
                    className="h-full origin-left bg-degradado-horizontal motion-ok:animate-[barra-crece_1200ms_var(--ease-out-expo)_both]"
                    style={{ transform: `scaleX(${progress.progress})` }}
                  />
                </div>
                <p className="text-sm">
                  Te faltan <strong className="font-mono">{formatCOP(progress.missingCop)}</strong>{" "}
                  en compras (últimos 12 meses) para subir a <strong>{progress.next.name}</strong>.
                </p>
              </>
            ) : (
              <p className="text-sm">
                Estás en el nivel más alto. Gracias por despegar con nosotros.
              </p>
            )}
          </section>

          {demoAuthEnabled() && <ClubTools />}

          <section aria-labelledby="movimientos" className="grid gap-3">
            <h2 id="movimientos" className="font-titular text-lg">
              Movimientos
            </h2>
            {card.movements.length === 0 ? (
              <p className="text-sm text-texto-suave">Aún no tienes movimientos.</p>
            ) : (
              <ul className="grid border-t-2 border-linea" data-testid="movimientos-club">
                {card.movements.map((m) => (
                  <li
                    key={m.id}
                    className="grid grid-cols-[1fr_auto] gap-3 border-b border-linea-suave py-3 text-sm"
                  >
                    <span className="min-w-0">
                      <span className="font-etiqueta text-texto-suave">
                        [ {TYPE_LABEL[m.type]} ]
                      </span>{" "}
                      <span className="block truncate">{m.reason}</span>
                      <span className="font-mono text-xs text-texto-suave">
                        {formatDate(m.date)}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "font-mono font-bold",
                        m.points > 0 && m.type !== "pendiente" && "text-acento-texto",
                        m.type === "pendiente" && "text-texto-suave",
                      )}
                    >
                      {m.points > 0 ? "+" : "−"}
                      {formatNumber(Math.abs(m.points))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function Stat({
  label,
  value,
  testId,
  className,
}: {
  label: string;
  value: string;
  testId?: string;
  className?: string;
}) {
  return (
    <div className={cn("grid min-w-0 gap-1 border-2 border-linea p-2.5 sm:p-3", className)}>
      <dt className="font-etiqueta text-texto-suave">{label}</dt>
      <dd className="font-titular text-[clamp(1.1rem,5vw,1.5rem)] break-words" data-testid={testId}>
        {value}
      </dd>
    </div>
  );
}
