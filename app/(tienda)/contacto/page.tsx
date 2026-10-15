import type { Metadata } from "next";
import { InfoPageView } from "@/components/content/info-page";
import { IconInstagram, IconWhatsApp } from "@/components/ui/icons";
import { INFO_PAGES } from "@/lib/content/pages";
import { SITE, whatsappLink } from "@/lib/site";

const page = INFO_PAGES.contacto;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: `/${page.slug}` },
};

export default function Page() {
  return (
    <InfoPageView page={page}>
      <div className="mt-10 flex flex-wrap gap-3">
        {SITE.whatsapp ? (
          <a
            href={whatsappLink("¡Hola Outspace! Tengo una pregunta.")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-14 items-center gap-3 bg-azul-cielo px-8 font-titular text-negro hover:bg-negro hover:text-blanco"
          >
            <IconWhatsApp /> Escribir por WhatsApp
          </a>
        ) : (
          <p className="font-etiqueta text-texto-suave">
            [ Configura NEXT_PUBLIC_WHATSAPP_NUMBER para activar el botón de WhatsApp ]
          </p>
        )}
        <a
          href={SITE.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-14 items-center gap-3 border-2 border-linea px-8 font-titular hover:bg-texto hover:text-fondo"
        >
          <IconInstagram /> Instagram
        </a>
      </div>
    </InfoPageView>
  );
}
