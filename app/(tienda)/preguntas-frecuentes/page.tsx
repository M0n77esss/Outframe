import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/motion/page-transition";
import { StackedHeadline } from "@/components/motion/stacked-headline";
import { JsonLd } from "@/components/seo/json-ld";
import { IconPlus } from "@/components/ui/icons";
import { Tag } from "@/components/ui/tag";
import { FAQS } from "@/lib/content/pages";

export const metadata: Metadata = {
  title: "Preguntas frecuentes",
  description:
    "Respuestas sobre autenticidad, tallas, pagos, envíos y datos personales en Outspace.",
  alternates: { canonical: "/preguntas-frecuentes" },
};

export default function Page() {
  return (
    <PageTransition>
      <main id="contenido" className="pagina py-14 sm:py-20">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQS.flatMap((g) =>
              g.items.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            ),
          }}
        />
        <nav aria-label="Ruta" className="font-etiqueta text-texto-suave">
          <Link href="/" className="hover:text-texto">
            Inicio
          </Link>{" "}
          /{" "}
          <span aria-current="page" className="text-texto">
            Preguntas frecuentes
          </span>
        </nav>
        <Tag tone="azul" className="mt-8">
          Todo lo que nos preguntan
        </Tag>
        <StackedHeadline
          lines={[
            "Preguntas",
            <span key="b" className="text-acento-texto">
              frecuentes.
            </span>,
          ]}
          className="mt-4 font-titular text-[clamp(2.5rem,9vw,7rem)] leading-[0.86] tracking-[-0.03em]"
        />
        <div className="mt-14 grid gap-14">
          {FAQS.map((group) => (
            <section
              key={group.group}
              aria-labelledby={`faq-${group.group}`}
              className="grid gap-6 md:grid-cols-12"
            >
              <h2
                id={`faq-${group.group}`}
                className="font-etiqueta text-acento-texto md:col-span-3"
              >
                [ {group.group} ]
              </h2>
              <div className="md:col-span-9">
                {group.items.map((f) => (
                  <details
                    key={f.q}
                    id={f.id}
                    className="group border-t-2 border-linea py-5 last:border-b-2"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-titular text-base sm:text-lg [&::-webkit-details-marker]:hidden">
                      {f.q}
                      <IconPlus className="shrink-0 transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none" />
                    </summary>
                    <p className="mt-4 max-w-prose text-sm leading-relaxed text-texto-suave">
                      {f.a}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </PageTransition>
  );
}
