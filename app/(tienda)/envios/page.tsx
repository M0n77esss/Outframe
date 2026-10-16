import type { Metadata } from "next";
import { InfoPageView } from "@/components/content/info-page";
import { INFO_PAGES } from "@/lib/content/pages";
import { formatCOP } from "@/lib/money";
import { getPublicStoreSettings } from "@/lib/store/settings";

const page = INFO_PAGES.envios;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: `/${page.slug}` },
};

/** "{envioGratis}" en el texto se reemplaza por el umbral vigente (lo edita el admin en Envíos). */
export default async function Page() {
  const { freeShippingFromCop } = await getPublicStoreSettings();
  const free = formatCOP(freeShippingFromCop);
  const blocks = page.blocks.map((b) => ({
    ...b,
    body: b.body.map((t) => t.replaceAll("{envioGratis}", free)),
  }));
  return <InfoPageView page={{ ...page, blocks }} />;
}
