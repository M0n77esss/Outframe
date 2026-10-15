import { ProductArt } from "@/components/product/product-art";
import { ProductCard } from "@/components/product/product-card";
import { MagneticButton } from "@/components/motion/magnetic-button";
import { Reveal } from "@/components/motion/reveal";
import { AddToCartButton } from "@/components/ui/add-to-cart-button";
import { Button } from "@/components/ui/button";
import { ColorDots } from "@/components/ui/color-dots";
import { IndexCounter } from "@/components/ui/index-counter";
import { Price } from "@/components/ui/price";
import { Tag } from "@/components/ui/tag";
import { SectionHeading } from "./section-heading";

function ButtonRow({ dark = false }: { dark?: boolean }) {
  return (
    <div className={dark ? "tema-oscuro p-6 sm:p-8" : "p-6 ring-1 ring-linea-suave sm:p-8"}>
      <p className="font-etiqueta text-texto-suave">{dark ? "Sobre negro" : "Sobre blanco"}</p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button arrow>Comprar</Button>
        <Button variant="solido">Ver catálogo</Button>
        <Button variant="contorno">Guía de tallas</Button>
        <Button variant="pildora" aria-pressed="true">
          Hombre
        </Button>
        <Button variant="pildora" aria-pressed="false">
          Mujer
        </Button>
        <Button variant="enlace" arrow>
          Comprar ahora
        </Button>
      </div>
    </div>
  );
}

export function ButtonsSection() {
  return (
    <section aria-labelledby="botones" className="pagina py-seccion">
      <SectionHeading id="botones" index="04" kicker="Botones" title="Un clic y sales.">
        Esquinas vivas, titular en mayúsculas y flecha que avanza. La píldora es solo para filtros y
        navegación. El CTA principal es azul cielo con texto negro.
      </SectionHeading>
      <div className="mt-12 grid gap-3 lg:grid-cols-2">
        <ButtonRow />
        <ButtonRow dark />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="flex min-h-48 flex-col justify-between p-6 ring-1 ring-linea-suave sm:p-8">
          <p className="font-etiqueta text-texto-suave">Magnético · solo con ratón</p>
          <div className="grid place-items-center py-6">
            <MagneticButton>
              <Button size="lg" arrow>
                Sal de tu espacio
              </Button>
            </MagneticButton>
          </div>
        </div>
        <div className="flex min-h-48 flex-col justify-between bg-niebla p-6 text-negro sm:p-8">
          <p className="font-etiqueta">Añadir al carrito · octógono</p>
          <div className="grid place-items-center py-6">
            <AddToCartButton productName="producto de ejemplo" />
          </div>
        </div>
      </div>
    </section>
  );
}

export function TagsSection() {
  return (
    <section aria-labelledby="etiquetas" className="pagina pb-seccion">
      <SectionHeading
        id="etiquetas"
        index="05"
        kicker="Etiquetas y datos"
        title="Los detalles hablan en mono."
      >
        Space Mono en mayúsculas pequeñas, entre corchetes. Precios en COP enteros, formateados con
        es-CO. Contadores numerados para galerías y sliders.
      </SectionHeading>
      <div className="mt-12 grid gap-3 md:grid-cols-3">
        <Reveal className="grid content-start gap-4 p-6 ring-1 ring-linea-suave">
          <p className="font-etiqueta text-texto-suave">Etiquetas</p>
          <div className="flex flex-wrap gap-3">
            <Tag>Nuevo drop</Tag>
            <Tag>Últimas tallas</Tag>
            <Tag tone="azul">100 % original</Tag>
            <Tag tone="bloque">Más vendido</Tag>
            <Tag tone="invertido">Nuevo</Tag>
            <Tag dot>Envío gratis</Tag>
          </div>
        </Reveal>
        <Reveal delay={60} className="grid content-start gap-4 p-6 ring-1 ring-linea-suave">
          <p className="font-etiqueta text-texto-suave">Precios</p>
          <Price value={459900} className="text-2xl" />
          <Price value={389900} before={459900} className="text-lg" />
          <Price value={1249900} className="text-sm" />
        </Reveal>
        <Reveal delay={120} className="grid content-start gap-5 p-6 ring-1 ring-linea-suave">
          <p className="font-etiqueta text-texto-suave">Contadores y color</p>
          <IndexCounter current={1} total={7} label="imagen" />
          <IndexCounter current={4} total={7} label="imagen" />
          <IndexCounter current={7} total={7} label="imagen" />
          <ColorDots
            colors={[
              { name: "Negro", hex: "#000000" },
              { name: "Blanco", hex: "#FFFFFF" },
              { name: "Azul universitario", hex: "#7EC1E7" },
            ]}
          />
        </Reveal>
      </div>
    </section>
  );
}

export function CardsSection() {
  return (
    <section aria-labelledby="tarjetas" className="bg-tinta-50 py-seccion">
      <div className="pagina">
        <SectionHeading
          id="tarjetas"
          index="06"
          kicker="Tarjetas de producto"
          title="Producto al frente."
        >
          Panel con esquina cortada y grano, etiqueta, botón octogonal y datos en mono.
          Ilustraciones de ejemplo: en la Fase 1 van las fotos reales sobre blanco o degradado.
        </SectionHeading>
        <div className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5">
          <Reveal>
            <ProductCard
              brand="Jordan"
              name="Air Jordan 1 Mid"
              href="#tarjetas"
              price={689900}
              tag="Nuevo"
              colors={[
                { name: "Negro", hex: "#000000" },
                { name: "Azul universitario", hex: "#7EC1E7" },
              ]}
              media={<ProductArt kind="sneaker" />}
            />
          </Reveal>
          <Reveal delay={60}>
            <ProductCard
              brand="Nike"
              name="Hoodie Tech Fleece"
              href="#tarjetas"
              price={389900}
              priceBefore={459900}
              tag="Últimas tallas"
              panel="blanco"
              colors={[
                { name: "Negro", hex: "#000000" },
                { name: "Gris", hex: "#8a9199" },
              ]}
              media={<ProductArt kind="hoodie" />}
            />
          </Reveal>
          <Reveal delay={120} className="col-span-2 md:col-span-1">
            <ProductCard
              brand="Lattafa"
              name="Khamrah EDP 100 ml"
              href="#tarjetas"
              price={249900}
              tag="Más vendido"
              panel="degradado"
              media={<ProductArt kind="perfume" className="mx-auto w-2/3 md:w-full" />}
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
