import type { Metadata } from "next";
import { Suspense } from "react";
import { ClubSettingsForm } from "@/components/admin/settings-forms";
import { AdminTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/guard";
import { sortedTiers } from "@/lib/loyalty/rules";
import { getLoyaltySettings } from "@/lib/loyalty/server";

export const metadata: Metadata = { title: "Club" };

export default function ClubAdminPage() {
  return (
    <Suspense fallback={<p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>}>
      <Club />
    </Suspense>
  );
}

async function Club() {
  await requireAdmin("/admin/club");
  const s = await getLoyaltySettings();
  return (
    <>
      <AdminTitle title="Outspace Club">
        Reglas del programa. Los cambios aplican desde ya en el carrito, el checkout y /club; los
        puntos ya ganados no cambian.
      </AdminTitle>
      <ClubSettingsForm
        initial={{
          copPerPoint: s.copPerPoint,
          pointValueCop: s.pointValueCop,
          maxRedeemPercent: s.maxRedeemPercent,
          tiers: sortedTiers(s).map((t) => ({
            key: t.key,
            name: t.name,
            minSpentCop: t.minSpentCop,
            multiplier: t.multiplier,
          })),
        }}
      />
    </>
  );
}
