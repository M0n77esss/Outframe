"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { IconArrowRight, IconClose, IconSearch } from "@/components/ui/icons";
import type { SearchSuggestion } from "@/lib/catalog/search";
import { formatCOP } from "@/lib/money";

const POPULARES = ["Jordan", "Dunk", "Khamrah", "Tech Fleece", "Sauvage"];
const EMPTY: SearchSuggestion = { products: [], links: [], total: 0 };

/**
 * Búsqueda instantánea con sugerencias. Pide /api/buscar con 150 ms de espera y cancela la
 * petición anterior al seguir escribiendo. Enter lleva a la página de resultados.
 */
type SearchDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Elemento al que vuelve el foco al cerrar (el botón que lo abrió). */
  returnFocus?: () => void;
};

export function SearchDialog({ open, onOpenChange: setOpen, returnFocus }: SearchDialogProps) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchSuggestion>(EMPTY);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const listId = useId();
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      abort.current?.abort();
      return;
    }
    const timer = setTimeout(async () => {
      abort.current?.abort();
      const controller = new AbortController();
      abort.current = controller;
      setLoading(true);
      try {
        const res = await fetch(`/api/buscar?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        setResult((await res.json()) as SearchSuggestion);
      } catch {
        /* petición cancelada o sin red: se mantiene lo último */
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [query]);

  const visible = query.trim().length >= 2 ? result : EMPTY;

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setOpen(false);
    router.push(`/buscar?q=${encodeURIComponent(q)}`);
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-negro/70 backdrop-blur-sm motion-ok:data-[state=open]:animate-[vt-fundido_200ms_ease-out]" />
        <Dialog.Content
          className="fixed inset-x-0 top-0 z-[100] max-h-[100dvh] overflow-y-auto bg-blanco text-negro shadow-[0_24px_64px_-24px_rgb(0_0_0/0.5)] motion-ok:data-[state=open]:animate-[vt-fundido_200ms_ease-out]"
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            if (!returnFocus) return;
            e.preventDefault();
            returnFocus();
          }}
        >
          <div className="pagina py-5 sm:py-8">
            <div className="flex items-center justify-between">
              <Dialog.Title className="font-etiqueta text-tinta-500">
                [ Buscar en Outspace ]
              </Dialog.Title>
              <Dialog.Close
                className="grid size-10 place-items-center hover:text-azul-profundo"
                aria-label="Cerrar búsqueda"
              >
                <IconClose />
              </Dialog.Close>
            </div>
            <form
              onSubmit={submit}
              role="search"
              className="mt-3 flex items-center gap-3 border-b-2 border-negro pb-2"
            >
              <IconSearch size={28} className="shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jordan, Khamrah, hoodie…"
                aria-label="¿Qué buscas?"
                aria-controls={listId}
                autoComplete="off"
                enterKeyHint="search"
                className="w-0 min-w-0 flex-1 bg-transparent font-titular text-[clamp(1.4rem,6vw,3rem)] leading-none outline-none placeholder:text-tinta-300"
              />
              <button
                type="submit"
                className="grid size-11 shrink-0 place-items-center bg-negro text-blanco octagono hover:bg-azul-cielo hover:text-negro"
                aria-label="Ver resultados"
              >
                <IconArrowRight size={18} />
              </button>
            </form>

            <div id={listId} aria-live="polite" className="mt-6 grid gap-8 md:grid-cols-12">
              {query.trim().length < 2 ? (
                <div className="md:col-span-12">
                  <p className="font-etiqueta text-tinta-500">Lo que más buscan</p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {POPULARES.map((term) => (
                      <li key={term}>
                        <button
                          type="button"
                          onClick={() => setQuery(term)}
                          className="rounded-pildora border border-negro px-4 py-2 font-etiqueta hover:bg-negro hover:text-blanco"
                        >
                          {term}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <>
                  <div className="md:col-span-8">
                    <p className="font-etiqueta text-tinta-500">
                      {loading
                        ? "Buscando…"
                        : `${visible.total} ${visible.total === 1 ? "producto" : "productos"}`}
                    </p>
                    <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {visible.products.map((p) => (
                        <li key={p.slug}>
                          <Link
                            href={`/producto/${p.slug}`}
                            onClick={() => setOpen(false)}
                            className="group block"
                          >
                            <div className="relative aspect-[4/5] overflow-hidden bg-tinta-50 esquina-cortada">
                              <Image
                                src={p.image}
                                alt={p.imageAlt}
                                fill
                                sizes="(min-width: 640px) 20vw, 45vw"
                                className="object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                            <p className="mt-2 font-etiqueta text-tinta-500">{p.brand}</p>
                            <p className="font-titular text-xs leading-tight">{p.name}</p>
                            <p className="font-mono text-xs">{formatCOP(p.priceCop)}</p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {!loading && visible.total === 0 && (
                      <p className="mt-2 text-sm text-tinta-500">
                        Nada con “{query.trim()}”. Prueba con una marca o con otra palabra.
                      </p>
                    )}
                  </div>
                  <div className="md:col-span-4">
                    {visible.links.length > 0 && (
                      <>
                        <p className="font-etiqueta text-tinta-500">Ir a</p>
                        <ul className="mt-3 grid gap-2">
                          {visible.links.map((l) => (
                            <li key={l.href}>
                              <Link
                                href={l.href}
                                onClick={() => setOpen(false)}
                                className="flex items-center justify-between border-b border-tinta-100 py-2 font-titular text-sm hover:text-azul-profundo"
                              >
                                {l.label}
                                <span className="font-etiqueta text-tinta-500">{l.kind}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    {visible.total > visible.products.length && (
                      <button
                        type="button"
                        onClick={submit}
                        className="mt-4 font-titular text-sm underline decoration-2 underline-offset-4"
                      >
                        Ver los {visible.total} resultados →
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
