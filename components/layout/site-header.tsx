import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { AccountButton } from "@/components/cart/account-button";
import { CartButton } from "@/components/cart/cart-button";
import { Marquee } from "@/components/motion/marquee";
import { formatCOP } from "@/lib/money";
import { NAV_PRIMARY } from "@/lib/site";
import { getPublicStoreSettings } from "@/lib/store/settings";
import { MenuButton, SearchButton } from "./header-actions";
import { NavLinks } from "./nav-links";

const avisos = (freeFromCop: number) => [
  `Envío gratis desde ${formatCOP(freeFromCop)}`,
  "100 % originales, garantizado",
  "Paga con PSE, Nequi o tarjeta",
  "Envíos a toda Colombia",
];

/** Cabecera de la tienda: cinta de avisos, logo, navegación en píldora (escritorio) y búsqueda. */
export async function SiteHeader() {
  const { freeShippingFromCop } = await getPublicStoreSettings();
  return (
    <header className="tema-oscuro sticky top-0 z-50" style={{ viewTransitionName: "cabecera" }}>
      <div className="border-b border-blanco/10 bg-azul-cielo py-1.5 text-negro">
        <Marquee
          label="Avisos"
          items={avisos(freeShippingFromCop)}
          duration={40}
          itemClassName="font-etiqueta"
          separator={<span aria-hidden="true">✦</span>}
        />
      </div>
      <div className="pagina flex h-14 items-center gap-3 sm:h-16">
        <MenuButton />
        <Link href="/" aria-label="Outspace, ir al inicio" className="shrink-0">
          <Logo variant="figura-nombre" tone="blanco" title="" className="w-24 sm:w-28" />
        </Link>
        <NavLinks items={NAV_PRIMARY.filter((i) => i.href !== "/perfumes/disenador")} />
        <div className="ml-auto flex items-center gap-2">
          <SearchButton />
          <AccountButton />
          <CartButton />
        </div>
      </div>
    </header>
  );
}
