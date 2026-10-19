import Image from "next/image";
import Link from "next/link";
import { LogoTexture } from "@/components/brand/logo";
import { Countdown } from "@/components/motion/countdown";
import { LetterHeadline } from "@/components/motion/letter-headline";
import { Marquee } from "@/components/motion/marquee";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { RevealText } from "@/components/motion/reveal-text";
import { ProductTile } from "@/components/product/product-tile";
import { Button } from "@/components/ui/button";
import { IconLock, IconShield, IconTruck } from "@/components/ui/icons";
import { IndexCounter } from "@/components/ui/index-counter";
import { Price } from "@/components/ui/price";
import { Tag } from "@/components/ui/tag";
import type { Brand, CatalogProduct } from "@/lib/catalog/types";
import { formatDropDate } from "@/lib/countdown";
import { formatCOP } from "@/lib/money";
import { getPublicStoreSettings } from "@/lib/store/settings";
import { cn } from "@/lib/utils";
import { HeroGlobe } from "./hero-globe";
import { NewsletterForm } from "./newsletter-form";

/* ───────────────────────────── HERO ───────────────────────────── */

export function HomeHero() {
  return (
    <section aria-labelledby="hero-titulo" className="tema-oscuro relative isolate overflow-hidden">
      <div className="pointer-events-none absolute top-[2%] -left-[30%] -z-10 w-[160%] -rotate-6 opacity-40 md:-left-[8%] md:w-full">
        <LogoTexture name="spray-gris" alt="" preload unoptimized className="w-full" />
      </div>
      <HeroGlobe className="pointer-events-none absolute top-[16%] -right-[28%] -z-10 w-[105%] md:top-[6%] md:-right-[4%] md:w-[52%]" />

      <div className="relative pagina flex min-h-[calc(100svh-6rem)] flex-col justify-between gap-10 pt-8 pb-10 sm:pt-12">
        <div className="flex items-center justify-between gap-4">
          <Tag dot>Envíos a toda Colombia</Tag>
          <IndexCounter current={1} total={7} label="sección" className="hidden sm:flex" />
        </div>

        <div className="relative">
          <LetterHeadline
            id="hero-titulo"
            lines={[
              { text: "Sal de" },
              { text: "tu" },
              { text: "espacio", className: "text-azul-cielo" },
            ]}
            className="relative z-0 font-titular text-[clamp(3rem,15vw,16rem)] leading-[0.8] tracking-[-0.04em]"
          />
          {/* La figura salta en el hueco que deja la línea corta "TU", sin tapar letras. */}
          <div className="pointer-events-none absolute top-[28%] right-[4%] z-10 w-[30%] sm:top-[30%] sm:right-[4%] sm:w-[36%] md:top-[29%] md:right-[6%] md:w-[33%] lg:w-[30%] motion-ok:animate-[flota_7s_ease-in-out_infinite]">
            <LogoTexture
              name="figura-blanco-gris"
              alt=""
              preload
              unoptimized
              className="w-full drop-shadow-[0_30px_60px_rgb(0_0_0/0.5)]"
            />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-12 md:items-end">
          <p className="max-w-md text-base leading-relaxed text-texto-suave md:col-span-5">
            Sneakers, ropa urbana y perfumes árabes y de diseñador. Revisados uno por uno y con
            envío a cualquier rincón de Colombia. Vístete. Perfúmate. Sal.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4 md:col-span-7 md:justify-end">
            <Button asChild size="lg" arrow>
              <Link href="/tienda">Ver la tienda</Link>
            </Button>
            <Button asChild variant="enlace" size="lg">
              <Link href="/sneakers">Sneakers</Link>
            </Button>
            <Button asChild variant="enlace" size="lg">
              <Link href="/perfumes/arabes">Perfumes</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────── CINTA DE MARCAS ───────────────────────────── */

export function BrandTape({ brands }: { brands: Brand[] }) {
  return (
    <section aria-label="Marcas" className="relative overflow-hidden py-10 sm:py-16">
      <div className="-mx-[5%] -rotate-2 bg-azul-cielo py-3 text-negro sm:py-4">
        <Marquee
          label="Marcas que vendemos"
          items={brands.map((b) => (
            <Link key={b.slug} href={`/tienda?marca=${b.slug}`} className="hover:underline">
              {b.name}
            </Link>
          ))}
          duration={45}
          itemClassName="font-titular text-[clamp(2rem,7vw,5rem)] leading-none"
          separator={
            <span aria-hidden="true" className="font-titular text-[clamp(1rem,3vw,2rem)]">
              ✦
            </span>
          }
        />
      </div>
    </section>
  );
}

/* ───────────────────────────── LO MÁS PEDIDO (rejilla asimétrica, lucir) ───────────────────────────── */

/** Rejilla asimétrica (lucir): posiciones explícitas para que nada se monte. */
const ASYM = [
  {
    cls: "col-span-2 md:col-start-1 md:col-span-5 md:row-span-2 md:row-start-1",
    aspect: "3/4" as const,
    sizes: "(min-width: 768px) 40vw, 100vw",
  },
  {
    cls: "md:col-start-6 md:col-span-3 md:row-start-1 md:mt-24",
    aspect: "4/5" as const,
    sizes: "(min-width: 768px) 25vw, 50vw",
  },
  {
    cls: "md:col-start-9 md:col-span-4 md:row-start-1",
    aspect: "1/1" as const,
    sizes: "(min-width: 768px) 33vw, 50vw",
  },
  {
    cls: "md:col-start-6 md:col-span-3 md:row-start-2 md:mt-10",
    aspect: "1/1" as const,
    sizes: "(min-width: 768px) 25vw, 50vw",
  },
  {
    cls: "md:col-start-9 md:col-span-3 md:row-start-2 md:mt-28",
    aspect: "4/5" as const,
    sizes: "(min-width: 768px) 25vw, 50vw",
  },
];

export function BestSellers({ products }: { products: CatalogProduct[] }) {
  return (
    <section aria-labelledby="mas-pedido" className="pagina py-seccion">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Tag tone="azul">Ranking de la semana</Tag>
          <h2
            id="mas-pedido"
            className="mt-4 font-mono text-[clamp(2.25rem,7vw,5.5rem)] leading-[0.95] font-bold tracking-tight"
          >
            Lo más pedido
          </h2>
        </div>
        <Link
          href="/tienda?orden=mas-pedido"
          className="group/boton hidden items-center gap-3 font-mono text-[clamp(1.25rem,2.4vw,2rem)] underline decoration-2 underline-offset-[0.25em] hover:text-acento-texto md:inline-flex"
        >
          Comprar ahora
          <span aria-hidden="true" className="transition-transform group-hover/boton:translate-x-1">
            →
          </span>
        </Link>
      </div>
      <ol className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-12 md:gap-x-5">
        {products.slice(0, ASYM.length).map((p, i) => {
          const layout = ASYM[i]!;
          return (
            <Reveal as="li" key={p.id} delay={i * 70} className={cn("relative", layout.cls)}>
              <span
                aria-hidden="true"
                className="absolute -top-6 left-0 font-etiqueta text-texto-suave"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <ProductTile product={p} aspect={layout.aspect} sizes={layout.sizes} />
            </Reveal>
          );
        })}
      </ol>
      <Link
        href="/tienda?orden=mas-pedido"
        className="mt-12 inline-flex items-center gap-3 font-mono text-xl underline decoration-2 underline-offset-[0.25em] md:hidden"
      >
        Comprar ahora →
      </Link>
    </section>
  );
}

/* ───────────────────────────── DROP CON CUENTA ATRÁS (VOID) ───────────────────────────── */

export function DropBlock({ product }: { product: CatalogProduct | undefined }) {
  if (!product?.dropAt) return null;
  const image = product.images[1] ?? product.images[0];
  return (
    <section aria-labelledby="drop" className="tema-oscuro relative overflow-hidden">
      <div className="pagina grid gap-10 py-14 md:grid-cols-12 md:items-center md:py-20">
        <div className="md:col-span-5">
          <p className="font-etiqueta text-acento-texto">
            [ Próximo drop · {formatDropDate(product.dropAt)} ]
          </p>
          <h2
            id="drop"
            className="mt-4 font-titular text-[clamp(2.5rem,1.6rem+4vw,4.75rem)] leading-[0.9]"
          >
            {product.name.split(" ").slice(0, -2).join(" ")}{" "}
            <span className="text-azul-cielo">{product.name.split(" ").slice(-2).join(" ")}</span>
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-texto-suave">
            {product.description}
          </p>
          <Price value={product.priceCop} className="mt-4 text-lg" />
        </div>
        <div className="md:col-span-7">
          <Countdown
            target={product.dropAt}
            digitClassName="text-[clamp(2.25rem,9.5vw,4.5rem)] text-azul-cielo"
            done={
              <Button asChild size="lg" arrow>
                <Link href={`/producto/${product.slug}`}>¡Ya salió! Cómpralo</Link>
              </Button>
            }
          />
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button asChild variant="contorno" size="lg">
              <a href="#newsletter">Avísame cuando salga</a>
            </Button>
            <Button asChild variant="enlace" size="lg" arrow>
              <Link href={`/producto/${product.slug}`}>Ver el producto</Link>
            </Button>
          </div>
        </div>
      </div>
      {image && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-[20%] -bottom-[20%] w-[70%] opacity-20 md:right-[-8%] md:w-[38%]"
        >
          <Image
            src={image.url}
            alt=""
            width={image.width}
            height={image.height}
            sizes="40vw"
            className="rotate-6 mix-blend-screen"
          />
        </div>
      )}
    </section>
  );
}

/* ───────────────────────────── PERFUMES SOBRE EL GLOBO ───────────────────────────── */

export function PerfumesSection({
  arabes,
  disenador,
}: {
  arabes: CatalogProduct[];
  disenador: CatalogProduct[];
}) {
  const picks = [arabes[0], disenador[0], arabes[1], disenador[1]].filter(
    Boolean,
  ) as CatalogProduct[];
  return (
    <section
      aria-labelledby="perfumes"
      className="tema-oscuro grano relative isolate overflow-hidden bg-negro text-blanco"
    >
      <Parallax
        speed={0.2}
        className="pointer-events-none absolute top-[10%] left-1/2 -z-10 w-[140%] -translate-x-1/2 opacity-30 md:w-[70%]"
      >
        <LogoTexture
          name="globo-linea-blanco"
          alt=""
          sizes="(min-width: 768px) 70vw, 140vw"
          className="w-full"
        />
      </Parallax>
      <div className="pagina py-seccion">
        <div className="grid gap-6 md:grid-cols-12 md:items-end">
          <RevealText
            id="perfumes"
            as="h2"
            by="chars"
            className="font-titular text-giga text-blanco md:col-span-7"
          >
            Huele a salida.
          </RevealText>
          <div className="md:col-span-5">
            <p className="max-w-sm text-sm leading-relaxed text-texto-suave">
              Árabes con estela que dura todo el día y clásicos de diseñador. Sellados y con la
              pirámide olfativa a la vista para que elijas bien.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild variant="solido">
                <Link href="/perfumes/arabes">Perfumes árabes</Link>
              </Button>
              <Button asChild variant="solido">
                <Link href="/perfumes/disenador">De diseñador</Link>
              </Button>
            </div>
          </div>
        </div>
        <ul className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-5">
          {picks.map((p, i) => (
            <Reveal
              as="li"
              key={p.id}
              delay={i * 60}
              className="[&_.text-texto-suave]:text-negro/70"
            >
              <ProductTile product={p} sizes="(min-width: 768px) 25vw, 50vw" />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────────── LOOKBOOK EN MOSAICO (VOID) ───────────────────────────── */

export function Lookbook({ products }: { products: CatalogProduct[] }) {
  const [a, b, c, d] = products;
  const tile = (p: CatalogProduct | undefined, cls: string, img = 1) =>
    p && (
      <Link
        href={`/producto/${p.slug}`}
        className={cn("group relative block overflow-hidden", cls)}
      >
        <Image
          src={p.images[img]?.url ?? p.images[0]!.url}
          alt={p.images[img]?.alt ?? p.name}
          fill
          sizes="(min-width: 768px) 33vw, 50vw"
          className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-105"
        />
        <span className="absolute bottom-3 left-3 bg-negro px-2 py-1 font-etiqueta text-blanco">
          {p.brand.name}
        </span>
      </Link>
    );

  return (
    <section aria-labelledby="lookbook" className="tema-oscuro">
      <div className="grid grid-cols-2 md:grid-cols-12 md:grid-rows-[repeat(2,minmax(16rem,1fr))]">
        <div className="col-span-2 flex flex-col justify-between gap-8 p-6 sm:p-10 md:col-span-4 md:row-span-2">
          <Tag tone="azul">Lookbook · Calle</Tag>
          <RevealText
            id="lookbook"
            as="h2"
            className="font-titular text-[clamp(2.5rem,1.5rem+3.4vw,4.25rem)] leading-[0.9]"
          >
            Ciudad. Calle. Noche.
          </RevealText>
          <div>
            <p className="max-w-xs text-sm leading-relaxed text-texto-suave">
              Combinaciones que salen solas: un sneaker, una prenda y un perfume. Arma la tuya.
            </p>
            <Button asChild variant="contorno" className="mt-6">
              <Link href="/tienda">Arma tu look</Link>
            </Button>
          </div>
        </div>
        {tile(a, "aspect-[3/4] md:col-span-3 md:row-span-2 md:aspect-auto")}
        <div className="flex aspect-[3/4] flex-col justify-end bg-azul-cielo p-5 text-negro md:col-span-2 md:aspect-auto">
          <p className="font-etiqueta">Distintos lugares</p>
          <p className="font-titular text-xl leading-none">Misma salida</p>
        </div>
        {tile(b, "aspect-square md:col-span-3 md:aspect-auto")}
        {tile(c, "aspect-square md:col-span-3 md:aspect-auto", 0)}
        {tile(d, "aspect-square md:col-span-2 md:aspect-auto", 0)}
        {/* Cierra la rejilla de 2 columnas en móvil. */}
        <div className="grano relative isolate flex aspect-square flex-col justify-end overflow-hidden bg-degradado p-5 text-negro md:hidden">
          <p className="font-titular text-xl leading-none">Vístete. Perfúmate. Sal.</p>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────── CONFIANZA ───────────────────────────── */

const promesas = (freeFromCop: number) => [
  {
    icon: IconShield,
    title: "Calidad revisada",
    text: "Revisamos cada producto a mano antes de enviarlo: talla, estado y empaque. Lo que ves en la ficha es lo que te llega.",
    href: "/calidad",
    cta: "Cómo lo revisamos",
  },
  {
    icon: IconTruck,
    title: "Envíos a toda Colombia",
    text: `Llegamos a cualquier municipio con guía de seguimiento. Envío gratis desde ${formatCOP(freeFromCop)}.`,
    href: "/envios",
    cta: "Tiempos y costos",
  },
  {
    icon: IconLock,
    title: "Pagos seguros",
    text: "Paga con PSE, Nequi, Botón Bancolombia o tarjeta, a través de pasarelas certificadas. Nunca vemos los datos de tu tarjeta.",
    href: "/preguntas-frecuentes",
    cta: "Medios de pago",
  },
];

export async function TrustBlock() {
  const { freeShippingFromCop } = await getPublicStoreSettings();
  return (
    <section aria-labelledby="confianza" className="pagina py-seccion">
      <div className="grid gap-10 md:grid-cols-12">
        <div className="md:col-span-5">
          <Tag>Lo que te prometemos</Tag>
          <RevealText
            id="confianza"
            as="h2"
            className="mt-4 font-titular text-[clamp(2.5rem,1.2rem+5vw,5.75rem)] leading-[0.88] tracking-[-0.025em]"
          >
            Compra sin <span className="text-acento-texto">miedo.</span>
          </RevealText>
        </div>
        <ul className="grid gap-3 md:col-span-7">
          {promesas(freeShippingFromCop).map(({ icon: Icon, ...p }, i) => (
            <Reveal
              as="li"
              key={p.title}
              delay={i * 80}
              className="grid grid-cols-[auto_1fr] gap-5 border-t-2 border-linea py-6"
            >
              <span className="grid size-12 place-items-center bg-negro text-azul-cielo octagono">
                <Icon size={24} />
              </span>
              <div>
                <h3 className="font-titular text-subtitulo">{p.title}</h3>
                <p className="mt-2 max-w-prose text-sm leading-relaxed text-texto-suave">
                  {p.text}
                </p>
                <Link
                  href={p.href}
                  className="mt-3 inline-block font-etiqueta underline underline-offset-4 hover:text-acento-texto"
                >
                  {p.cta} →
                </Link>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────────── NEWSLETTER SOBRE EL GLOBO ───────────────────────────── */

export function NewsletterSection() {
  return (
    <section
      id="newsletter"
      aria-labelledby="newsletter-titulo"
      className="tema-oscuro relative isolate overflow-hidden"
    >
      <Parallax
        speed={0.15}
        className="pointer-events-none absolute -right-[40%] -bottom-[30%] -z-10 w-[130%] opacity-40 md:-right-[10%] md:w-[60%]"
      >
        <LogoTexture
          name="globo-linea-blanco"
          alt=""
          sizes="(min-width: 768px) 60vw, 130vw"
          className="w-full"
        />
      </Parallax>
      <div className="pagina grid gap-10 py-seccion md:grid-cols-12 md:items-end">
        <div className="md:col-span-6">
          <Tag tone="azul">Club de salida</Tag>
          <RevealText
            id="newsletter-titulo"
            as="h2"
            className="mt-4 font-titular text-[clamp(2.5rem,1.2rem+5vw,5.75rem)] leading-[0.88] tracking-[-0.025em]"
          >
            Entérate primero.
          </RevealText>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-texto-suave">
            Drops, restocks y descuentos antes que nadie. Un correo cuando valga la pena, nunca
            spam.
          </p>
        </div>
        <div className="md:col-span-6">
          <NewsletterForm />
        </div>
      </div>
    </section>
  );
}
