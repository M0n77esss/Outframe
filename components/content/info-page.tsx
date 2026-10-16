import Link from "next/link";
import type { ReactNode } from "react";
import { LogoTexture } from "@/components/brand/logo";
import { PageTransition } from "@/components/motion/page-transition";
import { Reveal } from "@/components/motion/reveal";
import { StackedHeadline } from "@/components/motion/stacked-headline";
import { Tag } from "@/components/ui/tag";
import type { InfoPage } from "@/lib/content/pages";

/** Plantilla de páginas informativas: cabecera con titular apilado y bloques numerados. */
export function InfoPageView({ page, children }: { page: InfoPage; children?: ReactNode }) {
  return (
    <PageTransition>
      <main id="contenido">
        <header className="tema-oscuro relative isolate overflow-hidden">
          <div
            className="pointer-events-none absolute -right-[30%] -bottom-[40%] -z-10 w-[110%] opacity-30 md:-right-[5%] md:w-[45%]"
            aria-hidden="true"
          >
            <LogoTexture name="globo-linea-blanco" alt="" sizes="(min-width: 768px) 45vw, 110vw" />
          </div>
          <div className="pagina py-14 sm:py-20">
            <nav aria-label="Ruta" className="font-etiqueta text-texto-suave">
              <Link href="/" className="hover:text-texto">
                Inicio
              </Link>{" "}
              /{" "}
              <span aria-current="page" className="text-texto">
                {page.title}
              </span>
            </nav>
            <Tag tone="azul" className="mt-8">
              {page.kicker}
            </Tag>
            <StackedHeadline
              lines={[
                page.headline[0],
                <span key="b" className="text-azul-cielo">
                  {page.headline[1]}
                </span>,
              ]}
              className="mt-4 font-titular text-[clamp(2.75rem,10vw,8rem)] leading-[0.86] tracking-[-0.03em]"
            />
            <p className="mt-6 max-w-xl text-base leading-relaxed text-texto-suave">{page.intro}</p>
          </div>
        </header>
        <div className="pagina py-seccion">
          {page.legal && (
            <div
              className="mb-10 grid gap-2 border-2 border-linea p-5 shadow-dura-azul sm:max-w-2xl"
              data-testid="aviso-legal"
            >
              <p className="font-etiqueta text-acento-texto">
                Versión {page.legal.version} · actualizada el {page.legal.updated}
              </p>
              {!page.legal.reviewed && (
                <p className="text-sm">
                  <strong className="font-titular">Plantilla para revisar.</strong> Este texto es un
                  modelo: antes de vender, un abogado o contador debe revisarlo y completar los
                  datos entre corchetes ([RAZÓN SOCIAL], [NIT]…).
                </p>
              )}
            </div>
          )}
          <ol className="grid gap-3">
            {page.blocks.map((b, i) => (
              <Reveal
                as="li"
                key={b.title}
                delay={i * 60}
                className="grid gap-4 border-t-2 border-linea py-8 md:grid-cols-12"
              >
                <span className="font-etiqueta text-acento-texto md:col-span-1">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h2 className="font-titular text-subtitulo md:col-span-4">{b.title}</h2>
                <div className="grid gap-3 text-sm leading-relaxed md:col-span-7">
                  {b.body.map((t) => (
                    <p key={t}>{t}</p>
                  ))}
                </div>
              </Reveal>
            ))}
          </ol>
          {children}
        </div>
      </main>
    </PageTransition>
  );
}
