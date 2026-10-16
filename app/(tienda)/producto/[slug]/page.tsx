import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Countdown } from "@/components/motion/countdown";
import { PageTransition } from "@/components/motion/page-transition";
import { Reveal } from "@/components/motion/reveal";
import { OlfactoryPyramid } from "@/components/product/olfactory-pyramid";
import { OriginalSeal } from "@/components/product/original-seal";
import { ProductGallery } from "@/components/product/product-gallery";
import { EarlyAccess } from "@/components/club/early-access";
import { ProductPurchase } from "@/components/product/product-purchase";
import { productBadge, ProductTile } from "@/components/product/product-tile";
import { JsonLd } from "@/components/seo/json-ld";
import { IconTruck } from "@/components/ui/icons";
import { Price } from "@/components/ui/price";
import { Tag } from "@/components/ui/tag";
import { COLLECTIONS } from "@/lib/catalog/collections";
import { GENDER_LABELS, sortProducts } from "@/lib/catalog/filters";
import { getCatalog, getProduct } from "@/lib/catalog/queries";
import type { CatalogProduct } from "@/lib/catalog/types";
import { formatDropDate } from "@/lib/countdown";
import { TrackViewItem } from "@/components/analytics/track-view-item";
import { formatCOP } from "@/lib/money";
import { SITE } from "@/lib/site";
import { getPublicStoreSettings } from "@/lib/store/settings";

export async function generateStaticParams() {
  const catalog = await getCatalog();
  return catalog.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: "Producto no encontrado" };
  const description =
    `${p.name} original en Colombia por ${formatCOP(p.priceCop)}. ${p.description}`.slice(0, 160);
  return {
    title: p.name,
    description,
    alternates: { canonical: `/producto/${p.slug}` },
    openGraph: {
      title: `${p.name} · ${SITE.name}`,
      description,
      images: p.images.map((i) => ({ url: i.url, width: i.width, height: i.height, alt: i.alt })),
    },
  };
}

function collectionFor(p: CatalogProduct) {
  if (p.category.slug === "sneakers") return COLLECTIONS.sneakers;
  if (p.category.slug === "perfumes-arabes") return COLLECTIONS.perfumesArabes;
  if (p.category.slug === "perfumes-disenador") return COLLECTIONS.perfumesDisenador;
  return p.gender === "mujer" ? COLLECTIONS.mujer : COLLECTIONS.hombre;
}

/** "Completa el look": lo que eligió el equipo y, si falta, un producto de cada otro tipo. */
function completeTheLook(p: CatalogProduct, catalog: CatalogProduct[]): CatalogProduct[] {
  const pool = catalog.filter((x) => x.id !== p.id && !x.badges.upcoming && !x.badges.soldOut);
  const picked = p.looks
    .map((slug) => pool.find((x) => x.slug === slug))
    .filter(Boolean) as CatalogProduct[];
  const kinds = ["ropa", "sneakers", "perfume"] as const;
  for (const kind of kinds) {
    if (picked.length >= 3) break;
    if (kind === p.category.kind || picked.some((x) => x.category.kind === kind)) continue;
    const match = sortProducts(
      pool.filter(
        (x) =>
          x.category.kind === kind &&
          (x.gender === p.gender || x.gender === "unisex" || p.gender === "unisex"),
      ),
      "mas-pedido",
    )[0];
    if (match) picked.push(match);
  }
  return picked.slice(0, 3);
}

export default function ProductPage({ params }: PageProps<"/producto/[slug]">) {
  return (
    <PageTransition>
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent params={params} />
      </Suspense>
    </PageTransition>
  );
}

function ProductSkeleton() {
  return (
    <div className="pagina grid gap-10 pt-16 pb-seccion lg:grid-cols-12" aria-hidden="true">
      <div className="esqueleto aspect-[4/5] esquina-cortada lg:col-span-7" />
      <div className="grid content-start gap-4 lg:col-span-5">
        <div className="esqueleto h-4 w-24" />
        <div className="esqueleto h-12 w-4/5" />
        <div className="esqueleto h-6 w-32" />
        <div className="esqueleto mt-6 h-40" />
      </div>
    </div>
  );
}

async function ProductContent({ params }: { params: PageProps<"/producto/[slug]">["params"] }) {
  const { slug } = await params;
  const [p, catalog, store] = await Promise.all([
    getProduct(slug),
    getCatalog(),
    getPublicStoreSettings(),
  ]);
  if (!p) notFound();

  const collection = collectionFor(p);
  const look = completeTheLook(p, catalog);
  const related = sortProducts(
    catalog.filter(
      (x) => x.id !== p.id && x.category.slug === p.category.slug && !look.includes(x),
    ),
    "mas-pedido",
  ).slice(0, 4);
  const badge = productBadge(p);
  const url = `${SITE.url}/producto/${p.slug}`;
  const inStock = p.variants.some((v) => v.stock > 0);

  return (
    <>
      <main id="contenido">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.name,
            description: p.description,
            image: p.images.map((i) => `${SITE.url}${i.url}`),
            sku: p.variants[0]?.sku,
            brand: { "@type": "Brand", name: p.brand.name },
            category: p.category.name,
            offers: {
              "@type": "Offer",
              url,
              priceCurrency: "COP",
              price: p.priceCop,
              itemCondition: "https://schema.org/NewCondition",
              availability: p.badges.upcoming
                ? "https://schema.org/PreOrder"
                : inStock
                  ? "https://schema.org/InStock"
                  : "https://schema.org/OutOfStock",
              seller: { "@type": "Organization", name: SITE.name },
            },
          }}
        />

        <div className="pagina pt-6 pb-seccion">
          <nav aria-label="Ruta" className="font-etiqueta text-texto-suave">
            <ol className="flex flex-wrap gap-2">
              <li>
                <Link href="/" className="hover:text-texto">
                  Inicio
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href={collection.path} className="hover:text-texto">
                  {collection.title}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-texto">
                {p.name}
              </li>
            </ol>
          </nav>

          <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-7">
              <ProductGallery images={p.images} name={p.name} />
            </div>

            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-32">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link
                      href={`/tienda?marca=${p.brand.slug}`}
                      className="font-etiqueta text-acento-texto hover:underline"
                    >
                      {p.brand.name}
                    </Link>
                    <h1 className="mt-2 font-titular text-[clamp(1.75rem,5vw,2.75rem)] leading-[0.95]">
                      {p.name}
                    </h1>
                  </div>
                  <OriginalSeal className="hidden sm:grid" />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Price
                    value={p.priceCop}
                    before={p.compareAtCop ?? undefined}
                    className="text-xl"
                  />
                  {badge && (
                    <Tag tone={badge === "Próximo drop" ? "bloque" : "invertido"}>{badge}</Tag>
                  )}
                </div>
                <p className="mt-1 font-etiqueta text-texto-suave">
                  {GENDER_LABELS[p.gender]} · {p.category.name}
                </p>

                <div className="mt-8">
                  {(() => {
                    const purchase = (
                      <ProductPurchase
                        productId={p.id}
                        name={p.name}
                        kind={p.category.kind}
                        variants={p.variants}
                        whatsappNumber={SITE.whatsapp ?? null}
                        productUrl={url}
                        priceCop={p.priceCop}
                        brand={p.brand.name}
                        category={p.category.name}
                        slug={p.slug}
                      />
                    );
                    if (!(p.badges.upcoming && p.dropAt)) return purchase;
                    return (
                      <EarlyAccess
                        dropAt={p.dropAt}
                        purchase={purchase}
                        upcoming={
                          <div className="tema-oscuro grid gap-4 p-5">
                            <p className="font-etiqueta text-acento-texto">
                              [ Sale el {formatDropDate(p.dropAt)} ]
                            </p>
                            <Countdown
                              target={p.dropAt}
                              digitClassName="text-[clamp(2rem,8vw,3rem)] text-azul-cielo"
                            />
                            <Link
                              href="/#newsletter"
                              className="font-titular text-sm underline underline-offset-4"
                            >
                              Avísame cuando salga →
                            </Link>
                          </div>
                        }
                      />
                    );
                  })()}
                </div>

                <div className="mt-8 grid gap-4 border-t border-linea-suave pt-6">
                  <div className="flex items-center gap-4 sm:hidden">
                    <OriginalSeal className="size-20" />
                    <p className="text-sm text-texto-suave">
                      Original garantizado: caja, etiquetas y sello de fábrica.
                    </p>
                  </div>
                  <p className="flex items-start gap-3 text-sm">
                    <IconTruck className="mt-0.5 shrink-0" />
                    <span>
                      Envío a toda Colombia.{" "}
                      {p.priceCop >= store.freeShippingFromCop
                        ? "Este producto tiene envío gratis."
                        : `Gratis desde ${formatCOP(store.freeShippingFromCop)}.`}{" "}
                      <Link href="/envios" className="underline underline-offset-2">
                        Tiempos y costos
                      </Link>
                    </span>
                  </p>
                  <div>
                    <h2 className="font-etiqueta text-texto-suave">Descripción</h2>
                    <p className="mt-2 text-sm leading-relaxed">{p.description}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {p.perfume && (
          <div className="pagina pb-seccion">
            <OlfactoryPyramid perfume={p.perfume} />
          </div>
        )}

        {look.length > 0 && (
          <section aria-labelledby="look" className="bg-tinta-50 py-seccion">
            <div className="pagina">
              <Tag tone="azul">Ropa + sneaker + perfume</Tag>
              <h2 id="look" className="mt-4 font-titular text-display">
                Completa el look.
              </h2>
              <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5">
                {look.map((x, i) => (
                  <Reveal
                    as="li"
                    key={x.id}
                    delay={i * 70}
                    className={i === 2 ? "col-span-2 md:col-span-1" : undefined}
                  >
                    <ProductTile product={x} sizes="(min-width: 768px) 30vw, 50vw" />
                  </Reveal>
                ))}
              </ul>
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section aria-labelledby="relacionados" className="pagina py-seccion">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="relacionados" className="font-titular text-titulo">
                También te puede gustar
              </h2>
              <Link href={collection.path} className="font-etiqueta underline underline-offset-4">
                Ver {collection.title.toLowerCase()} →
              </Link>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-5">
              {related.map((x) => (
                <li key={x.id}>
                  <ProductTile product={x} sizes="(min-width: 768px) 23vw, 50vw" />
                </li>
              ))}
            </ul>
          </section>
        )}
        <TrackViewItem
          item={{
            item_id: p.slug,
            item_name: p.name,
            item_brand: p.brand.name,
            item_category: p.category.name,
            price: p.priceCop,
          }}
        />
      </main>
    </>
  );
}
