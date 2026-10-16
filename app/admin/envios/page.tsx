import type { Metadata } from "next";
import { Suspense } from "react";
import { ShippingForm } from "@/components/admin/settings-forms";
import { AdminTitle } from "@/components/admin/ui";
import { listShippingRates } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { getStoreSettings } from "@/lib/store/settings";

export const metadata: Metadata = { title: "Envíos" };

export default function EnviosPage() {
  return (
    <Suspense fallback={<p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>}>
      <Envios />
    </Suspense>
  );
}

async function Envios() {
  await requireAdmin("/admin/envios");
  const [rates, store] = await Promise.all([listShippingRates(), getStoreSettings()]);
  return (
    <>
      <AdminTitle title="Envíos">
        Tarifas por zona (códigos DANE) y umbral de envío gratis. Los niveles Órbita y Galaxia
        siempre tienen envío gratis.
      </AdminTitle>
      <ShippingForm
        initial={{
          freeShippingFromCop: store.freeShippingFromCop,
          rates: rates.map((r) => ({
            zone: r.zone,
            label: r.label,
            priceCop: r.priceCop,
            daysMin: r.daysMin,
            daysMax: r.daysMax,
            municipalities: r.municipalities,
          })),
        }}
      />
    </>
  );
}
