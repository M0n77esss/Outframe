import type { Metadata } from "next";
import Link from "next/link";
import { LoyaltyCard } from "@/components/club/loyalty-card";
import { TierScroller } from "@/components/club/tier-scroller";
import { PageTransition } from "@/components/motion/page-transition";
import { Reveal } from "@/components/motion/reveal";
import { StackedHeadline } from "@/components/motion/stacked-headline";
import { Tag } from "@/components/ui/tag";
import { getPublicClubSettings } from "@/lib/loyalty/public";
import { memberQrSvg } from "@/lib/loyalty/qr";
import { sortedTiers } from "@/lib/loyalty/rules";
import { formatCOP } from "@/lib/money";

export const metadata: Metadata = {
  title: "Outspace Club",
  description:
    "El programa de puntos de OUTSPACE: 1 punto por cada $ 1.000, canjea hasta el 30 % de tu compra y sube a Órbita y Galaxia.",
  alternates: { canonical: "/club" },
};

/** Página pública del Outspace Club: reglas y los tres niveles con animación por scroll. */
export default async function ClubPublicPage() {
  const settings = await getPublicClubSettings();
  const tiers = sortedTiers(settings);
  const qr = await memberQrSvg("OUT-2026-0001");
  const rules = [
    {
      k: "Ganas",
      v: `1 punto por cada ${formatCOP(settings.copPerPoint)}`,
      d: "Pagados en productos (sin envío ni lo que pagas con puntos).",
    },
    {
      k: "Vale",
      v: `1 punto = ${formatCOP(settings.pointValueCop)}`,
      d: "Cada compra te devuelve el 1 % en puntos.",
    },
    {
      k: "Canjeas",
      v: `Hasta el ${settings.maxRedeemPercent} %`,
      d: "Del valor de los productos, con el deslizador al pagar.",
    },
    {
      k: "Se liberan",
      v: `${settings.pendingBusinessDays} días hábiles`,
      d: "Después de la entrega, cuando termina el retracto.",
    },
    {
      k: "Duran",
      v: `${settings.expiryMonths} meses`,
      d: "Desde que los ganas. Te avisamos 30 días antes.",
    },
    {
      k: "Bonos",
      v: `+${settings.bonuses.signup} al registrarte`,
      d: `Puntos dobles en tu cumpleaños y +${settings.bonuses.reviewWithPhoto} por reseña con foto.`,
    },
  ];

  return (
    <PageTransition>
      <main id="contenido">
        <section className="pagina grid grid-cols-[minmax(0,1fr)] items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr]">
          <div className="grid gap-6">
            <Tag tone="azul">Outspace Club</Tag>
            <StackedHeadline
              lines={[
                "Compra.",
                "Suma.",
                <span key="d" className="text-acento-texto">
                  Despega.
                </span>,
              ]}
              className="font-titular text-[clamp(3rem,12vw,8rem)] leading-[0.84] tracking-[-0.03em]"
            />
            <p className="max-w-md text-base">
              Cada compra te devuelve puntos para la siguiente. Sube de nivel y desbloquea envío
              gratis siempre, acceso anticipado a los drops y sorpresas.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/entrar?siguiente=%2Fcuenta%2Fclub"
                className="flex h-14 items-center bg-azul-cielo px-8 font-titular text-negro hover:bg-negro hover:text-blanco"
              >
                Unirme gratis →
              </Link>
              <Link
                href="/cuenta/club"
                className="flex h-14 items-center border-2 border-linea px-8 font-titular text-sm hover:bg-texto hover:text-fondo"
              >
                Ver mi tarjeta
              </Link>
            </div>
          </div>
          <LoyaltyCard
            name="Tu nombre aquí"
            memberNumber="OUT-2026-0001"
            tierKey="orbita"
            tierName="Órbita"
            perks={tiers[1]?.perks ?? []}
            available={2480}
            pending={320}
            valueCop={formatCOP(2480 * settings.pointValueCop)}
            qrSvg={qr}
            levelUp={false}
          />
        </section>

        <section aria-labelledby="reglas" className="pagina py-seccion">
          <h2 id="reglas" className="sr-only">
            Cómo funciona
          </h2>
          <ol className="grid gap-px border-2 border-linea bg-linea sm:grid-cols-2 lg:grid-cols-3">
            {rules.map((r, i) => (
              <Reveal
                as="li"
                key={r.k}
                className="grid content-start gap-2 bg-fondo p-6"
                delay={i * 60}
              >
                <span className="font-etiqueta text-texto-suave">
                  {String(i + 1).padStart(2, "0")} — {r.k}
                </span>
                <span className="font-titular text-2xl">{r.v}</span>
                <span className="text-sm text-texto-suave">{r.d}</span>
              </Reveal>
            ))}
          </ol>
        </section>

        <TierScroller
          tiers={tiers.map((t, i) => ({
            key: t.key,
            index: String(i + 1).padStart(2, "0"),
            name: t.name,
            from: formatCOP(t.minSpentCop),
            multiplier: `x${String(t.multiplier).replace(".", ",")}`,
            perks: t.perks,
          }))}
        />

        <section className="tema-oscuro">
          <div className="pagina grid gap-6 py-seccion">
            <p className="font-titular text-[clamp(2rem,8vw,5rem)] leading-[0.9]">
              Tu primera compra
              <br />
              <span className="text-azul-cielo">ya suma.</span>
            </p>
            <Link
              href="/tienda?orden=novedad"
              className="flex h-14 items-center justify-self-start bg-azul-cielo px-8 font-titular text-negro hover:bg-blanco"
            >
              Ver lo nuevo →
            </Link>
          </div>
        </section>
      </main>
    </PageTransition>
  );
}
