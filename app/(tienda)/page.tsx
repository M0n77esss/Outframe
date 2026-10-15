import type { Metadata } from "next";
import {
  BestSellers,
  BrandTape,
  DropBlock,
  HomeHero,
  Lookbook,
  NewsletterSection,
  PerfumesSection,
  TrustBlock,
} from "@/components/home/home-sections";
import { PageTransition } from "@/components/motion/page-transition";
import { JsonLd } from "@/components/seo/json-ld";
import { sortProducts } from "@/lib/catalog/filters";
import { getBrands, getCatalog } from "@/lib/catalog/queries";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE.name} · Sneakers, ropa urbana y perfumes originales en Colombia` },
  description: SITE.description,
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [catalog, brands] = await Promise.all([getCatalog(), getBrands()]);
  const available = catalog.filter((p) => !p.badges.upcoming);
  const bestSellers = sortProducts(available, "mas-pedido");
  const drop = catalog
    .filter((p) => p.badges.upcoming)
    .sort((a, b) => (a.dropAt ?? "").localeCompare(b.dropAt ?? ""))[0];
  const arabes = sortProducts(
    available.filter((p) => p.category.slug === "perfumes-arabes"),
    "mas-pedido",
  );
  const disenador = sortProducts(
    available.filter((p) => p.category.slug === "perfumes-disenador"),
    "mas-pedido",
  );
  const look = [
    available.find((p) => p.category.slug === "ropa" && p.featured),
    available.find((p) => p.category.slug === "sneakers" && p.featured),
    available.find((p) => p.category.slug === "accesorios"),
    available.find((p) => p.category.kind === "perfume" && p.gender === "mujer"),
  ].filter(Boolean) as typeof available;

  return (
    <PageTransition>
      <main id="contenido">
        <JsonLd
          data={[
            {
              "@context": "https://schema.org",
              "@type": "Organization",
              name: SITE.name,
              url: SITE.url,
              logo: `${SITE.url}/brand/figura-nombre-negro.svg`,
              sameAs: [SITE.instagram, SITE.tiktok],
            },
            {
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: SITE.name,
              url: SITE.url,
              inLanguage: "es-CO",
              potentialAction: {
                "@type": "SearchAction",
                target: `${SITE.url}/buscar?q={search_term_string}`,
                "query-input": "required name=search_term_string",
              },
            },
          ]}
        />
        <HomeHero />
        <BrandTape brands={brands} />
        <BestSellers products={bestSellers} />
        <DropBlock product={drop} />
        <PerfumesSection arabes={arabes} disenador={disenador} />
        <Lookbook products={look} />
        <TrustBlock />
        <NewsletterSection />
      </main>
    </PageTransition>
  );
}
