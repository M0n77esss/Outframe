import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountHeading, AccountSkeleton } from "@/components/account/account-heading";
import { DeleteAccount, MarketingToggle } from "@/components/account/privacy-controls";
import { formatDate } from "@/lib/account/format";
import { getConsents } from "@/lib/account/server";
import { requireAccount } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Privacidad" };

export default function PrivacidadPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Privacidad />
    </Suspense>
  );
}

async function Privacidad() {
  const { user } = await requireAccount("/cuenta/privacidad");
  const consents = await getConsents(user.id);

  return (
    <>
      <AccountHeading tag="Privacidad · Ley 1581 de 2012" title="Tus datos, tus reglas">
        Revisa lo que autorizaste, descarga tus datos o borra tu cuenta cuando quieras.
      </AccountHeading>

      <div className="grid max-w-2xl gap-10">
        <section aria-labelledby="autorizaciones" className="grid gap-5">
          <h2 id="autorizaciones" className="font-titular text-lg">
            Autorizaciones
          </h2>
          <div className="grid gap-1 border-l-4 border-azul-cielo bg-tinta-50 px-4 py-3 text-sm">
            <p className="font-titular text-sm">Tratamiento de datos personales</p>
            {consents.datos?.granted ? (
              <p data-testid="consentimiento-datos">
                Aceptado el {formatDate(consents.datos.at)} · versión {consents.datos.version} ·{" "}
                <Link href="/tratamiento-de-datos" className="underline underline-offset-2">
                  Leer la política
                </Link>
              </p>
            ) : (
              <p>Sin aceptar.</p>
            )}
          </div>
          <MarketingToggle initial={consents.publicidad?.granted ?? false} />
          {consents.publicidad && (
            <p className="-mt-3 font-mono text-xs text-texto-suave">
              Último cambio: {formatDate(consents.publicidad.at)} · versión{" "}
              {consents.publicidad.version}
            </p>
          )}
        </section>

        <section aria-labelledby="descargar" className="grid gap-3 border-t-2 border-linea pt-8">
          <h2 id="descargar" className="font-titular text-lg">
            Descargar mis datos
          </h2>
          <p className="text-sm text-texto-suave">Un archivo con todo lo que guardamos de ti.</p>
          <a
            href="/api/cuenta/datos"
            download
            className="flex h-12 items-center justify-self-start border-2 border-linea px-6 font-titular text-sm transition-shadow hover:shadow-[4px_4px_0_0_var(--color-azul-cielo)]"
          >
            Descargar (JSON)
          </a>
        </section>

        <section aria-labelledby="borrar" className="grid gap-3 border-t-2 border-linea pt-8">
          <h2 id="borrar" className="font-titular text-lg">
            Borrar mi cuenta
          </h2>
          <DeleteAccount />
        </section>
      </div>
    </>
  );
}
