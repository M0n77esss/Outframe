import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { OrderResultView } from "@/components/checkout/order-result";
import { getSessionUser } from "@/lib/auth/session";
import { getOrderResult } from "@/lib/orders/server";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false, follow: false } };

/**
 * Vuelta de la pasarela. Muestra el estado REAL del pedido (base de datos). Lo que traiga la URL
 * (p. ej. ?id= de Wompi) no cambia nada: el pedido solo cambia por un webhook verificado.
 */
export default function ResultadoPage({ searchParams }: PageProps<"/checkout/resultado">) {
  return (
    <main id="contenido" className="pagina py-10 sm:py-14">
      <Suspense
        fallback={<p className="font-etiqueta text-texto-suave">[ Buscando tu pedido… ]</p>}
      >
        <Resultado searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Resultado({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const number = typeof sp.pedido === "string" ? sp.pedido : "";
  const token = typeof sp.t === "string" ? sp.t : null;
  const user = await getSessionUser();
  const order = await getOrderResult(number, token, user);
  if (!order) {
    return (
      <div className="grid max-w-lg gap-3">
        <h1 className="font-titular text-3xl">No encontramos ese pedido.</h1>
        <p className="text-sm text-texto-suave">
          Revisa el enlace del correo de confirmación o entra a tu cuenta para ver tus pedidos.
        </p>
      </div>
    );
  }
  return <OrderResultView order={order} token={token} signedIn={!!user} />;
}
