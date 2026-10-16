import Link from "next/link";
import { Suspense } from "react";
import { PageTransition } from "@/components/motion/page-transition";
import { StackedHeadline } from "@/components/motion/stacked-headline";
import { ProductTile } from "@/components/product/product-tile";
import { Tag } from "@/components/ui/tag";
import { COLLECTIONS, type CollectionKey } from "@/lib/catalog/collections";
import { computeFacets, filterProducts, parseFilters } from "@/lib/catalog/filters";
import { getCatalog } from "@/lib/catalog/queries";
import { ActiveFilters, FilterGroups, FiltersSheet, SortSelect } from "./catalog-filters";
import { CatalogResultsFrame, CatalogShell } from "./catalog-shell";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Página de colección: cabecera estática (va en el shell prerenderizado) + resultados filtrados. */
export function CollectionPage({
  collection,
  searchParams,
}: {
  collection: CollectionKey;
  searchParams: SearchParams;
}) {
  const c = COLLECTIONS[collection];
  return (
    <PageTransition>
      <main id="contenido">
        <header className="pagina border-b border-linea-suave pt-10 pb-8 sm:pt-14">
          <nav aria-label="Ruta" className="font-etiqueta text-texto-suave">
            <ol className="flex gap-2">
              <li>
                <Link href="/" className="hover:text-texto">
                  Inicio
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-texto">
                {c.title}
              </li>
            </ol>
          </nav>
          <div className="mt-6 grid gap-6 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8">
              <Tag tone="azul">{c.kicker}</Tag>
              <StackedHeadline
                lines={[
                  c.headline[0],
                  <span key="b" className="text-acento-texto">
                    {c.headline[1]}
                  </span>,
                ]}
                className="mt-4 font-titular text-[clamp(2.75rem,10vw,8rem)] leading-[0.86] tracking-[-0.03em]"
              />
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-texto-suave md:col-span-4">
              {c.description}
            </p>
          </div>
        </header>
        <Suspense fallback={<GridSkeleton />}>
          <CollectionResults collection={collection} searchParams={searchParams} />
        </Suspense>
      </main>
    </PageTransition>
  );
}

async function CollectionResults({
  collection,
  searchParams,
}: {
  collection: CollectionKey;
  searchParams: SearchParams;
}) {
  const c = COLLECTIONS[collection];
  const [params, catalog] = await Promise.all([searchParams, getCatalog()]);
  const filters = parseFilters(params);
  const base = catalog.filter(c.match);
  const facets = computeFacets(base);
  const results = filterProducts(base, filters);
  const options = {
    perfume: c.perfume,
    genderFilter: c.genderFilter,
    categoryFilter: c.categoryFilter,
  };

  return (
    <CatalogShell filters={filters}>
      <div className="pagina grid gap-8 py-8 lg:grid-cols-12">
        <aside aria-label="Filtros" className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-32 max-h-[calc(100dvh-9rem)] overflow-y-auto pr-4">
            <FilterGroups facets={facets} options={options} />
          </div>
        </aside>
        <section aria-labelledby="titulo-productos" className="lg:col-span-9">
          <h2 id="titulo-productos" className="sr-only">
            Productos
          </h2>
          <div className="sticky top-[5.6rem] z-30 flex flex-wrap items-center justify-between gap-3 bg-fondo py-3 [box-shadow:0_0_0_100vmax_var(--fondo)] [clip-path:inset(0_-100vmax)] sm:top-[6.1rem] lg:static lg:bg-transparent lg:py-0 lg:[box-shadow:none] lg:[clip-path:none]">
            <p className="font-etiqueta" role="status">
              {results.length} {results.length === 1 ? "producto" : "productos"}
            </p>
            <div className="flex items-center gap-2">
              <FiltersSheet facets={facets} options={options} total={results.length} />
              <SortSelect />
            </div>
          </div>
          <div className="mt-4">
            <ActiveFilters facets={facets} />
          </div>
          <CatalogResultsFrame className="mt-6">
            {results.length > 0 ? (
              <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:grid-cols-3 md:gap-x-5 xl:grid-cols-3 2xl:grid-cols-4">
                {results.map((p, i) => (
                  <li key={p.id}>
                    <ProductTile
                      product={p}
                      preload={i < 2}
                      sizes="(min-width: 1280px) 22vw, (min-width: 640px) 30vw, 48vw"
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyResults />
            )}
          </CatalogResultsFrame>
        </section>
      </div>
    </CatalogShell>
  );
}

function EmptyResults() {
  return (
    <div className="grid place-items-start gap-4 border-t-2 border-linea py-16">
      <p className="font-titular text-titulo">Nada por aquí.</p>
      <p className="max-w-sm text-sm text-texto-suave">
        Ningún producto cumple todos esos filtros. Quita alguno o mira toda la tienda.
      </p>
      <Link href="/tienda" className="font-titular underline decoration-2 underline-offset-4">
        Ver toda la tienda →
      </Link>
    </div>
  );
}

export function GridSkeleton() {
  return (
    <div className="pagina py-8" aria-hidden="true">
      <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:grid-cols-3 md:gap-x-5 lg:ml-[25%]">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i}>
            <div className="esqueleto aspect-[4/5] esquina-cortada" />
            <div className="esqueleto mt-3 h-3 w-1/3" />
            <div className="esqueleto mt-2 h-4 w-2/3" />
          </li>
        ))}
      </ul>
    </div>
  );
}
