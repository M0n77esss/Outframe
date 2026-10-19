import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { IconInstagram, IconTikTok, IconWhatsApp } from "@/components/ui/icons";
import { NAV_HELP, NAV_PRIMARY, SITE, whatsappLink } from "@/lib/site";
import { CookiePreferencesButton } from "@/components/analytics/cookie-banner";

/** Footer de 4 columnas (VOID): marca, tienda, ayuda y contacto con WhatsApp e Instagram. */
export function SiteFooter() {
  const year = 2026;
  return (
    <footer className="tema-oscuro border-t border-blanco/10">
      <div className="pagina grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <Logo variant="figura-nombre" tone="blanco" className="w-36" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-texto-suave">
            Tienda multimarca en Colombia. Ropa urbana, sneakers y perfumes revisados uno por uno,
            con envío a cualquier parte del país.
          </p>
          <p className="mt-5 font-etiqueta text-acento-texto">[ Sal de tu espacio. ]</p>
        </div>

        <nav aria-label="Tienda" className="lg:col-span-2">
          <h2 className="font-etiqueta text-texto-suave">Tienda</h2>
          <ul className="mt-4 grid gap-2 text-sm">
            {NAV_PRIMARY.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-azul-cielo">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Ayuda" className="lg:col-span-3">
          <h2 className="font-etiqueta text-texto-suave">Ayuda</h2>
          <ul className="mt-4 grid gap-2 text-sm">
            {NAV_HELP.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-azul-cielo">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lg:col-span-3">
          <h2 className="font-etiqueta text-texto-suave">Hablemos</h2>
          <ul className="mt-4 grid gap-3 text-sm">
            <li>
              <a
                href={whatsappLink("¡Hola Outspace! Tengo una pregunta.")}
                className="flex items-center gap-3 hover:text-azul-cielo"
                target={SITE.whatsapp ? "_blank" : undefined}
                rel="noopener noreferrer"
              >
                <IconWhatsApp /> WhatsApp
              </a>
            </li>
            <li>
              <a
                href={SITE.instagram}
                className="flex items-center gap-3 hover:text-azul-cielo"
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconInstagram /> Instagram
              </a>
            </li>
            <li>
              <a
                href={SITE.tiktok}
                className="flex items-center gap-3 hover:text-azul-cielo"
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconTikTok /> TikTok
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-blanco/10">
        <div className="pagina flex flex-col gap-2 py-5 font-etiqueta text-texto-suave sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} Outspace · Hecho en Colombia ·{" "}
            <Link
              href="/tratamiento-de-datos"
              className="underline underline-offset-2 hover:text-azul-cielo"
            >
              Tratamiento de datos
            </Link>{" "}
            ·{" "}
            <Link
              href="/terminos-y-condiciones"
              className="underline underline-offset-2 hover:text-azul-cielo"
            >
              Términos
            </Link>{" "}
            ·{" "}
            <Link
              href="/politica-de-cookies"
              className="underline underline-offset-2 hover:text-azul-cielo"
            >
              Cookies
            </Link>{" "}
            ·{" "}
            <CookiePreferencesButton className="underline underline-offset-2 hover:text-azul-cielo" />
          </p>
          <p>Pagos seguros · PSE · Nequi · Tarjeta</p>
        </div>
      </div>
    </footer>
  );
}
