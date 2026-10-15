"use client";

import { Dialog } from "radix-ui";
import { IconClose, IconRuler } from "@/components/ui/icons";
import type { CategoryKind } from "@/lib/catalog/types";

const SNEAKERS = [
  ["35", "4,5", "22,5"],
  ["36", "5", "23"],
  ["37", "6", "23,5"],
  ["38", "6,5", "24"],
  ["39", "7", "25"],
  ["40", "7,5", "25,5"],
  ["41", "8,5", "26,5"],
  ["42", "9", "27"],
  ["43", "10", "28"],
  ["44", "10,5", "28,5"],
];

const ROPA = [
  ["XS", "82–87", "66–71"],
  ["S", "88–95", "72–79"],
  ["M", "96–103", "80–87"],
  ["L", "104–111", "88–95"],
  ["XL", "112–123", "96–107"],
];

/** Guía de tallas (contenido de ejemplo para editar). Cambia según el tipo de producto. */
export function SizeGuide({ kind }: { kind: CategoryKind }) {
  if (kind === "perfume" || kind === "accesorios") return null;
  const sneakers = kind === "sneakers";
  const rows = sneakers ? SNEAKERS : ROPA;
  const head = sneakers
    ? ["EU / CO", "US hombre", "Pie (cm)"]
    : ["Talla", "Pecho (cm)", "Cintura (cm)"];

  return (
    <Dialog.Root>
      <Dialog.Trigger className="flex items-center gap-2 font-etiqueta underline underline-offset-4 hover:text-acento-texto">
        <IconRuler size={18} /> Guía de tallas
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-negro/60" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-[100] max-h-[85dvh] overflow-y-auto bg-blanco p-6 text-negro sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-[min(36rem,92vw)] sm:-translate-x-1/2 sm:-translate-y-1/2 motion-ok:data-[state=open]:animate-[hoja-sube_420ms_var(--ease-out-expo)] sm:motion-ok:data-[state=open]:animate-[vt-fundido_200ms_ease-out]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="font-titular text-titulo">Guía de tallas</Dialog.Title>
              <Dialog.Description className="mt-2 text-sm text-tinta-500">
                {sneakers
                  ? "Mide tu pie de talón a punta, de pie y al final del día. Si estás entre dos tallas, elige la mayor."
                  : "Medidas del cuerpo, no de la prenda. Si te gusta holgado, sube una talla."}
              </Dialog.Description>
            </div>
            <Dialog.Close
              className="grid size-10 shrink-0 place-items-center"
              aria-label="Cerrar guía"
            >
              <IconClose />
            </Dialog.Close>
          </div>
          <table className="mt-6 w-full border-collapse font-mono text-sm">
            <thead>
              <tr className="border-b-2 border-negro text-left">
                {head.map((h) => (
                  <th key={h} scope="col" className="py-2 pr-4 font-etiqueta">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r[0]} className="border-b border-tinta-100">
                  {r.map((cell, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className="py-2 pr-4 text-left font-bold">
                        {cell}
                      </th>
                    ) : (
                      <td key={i} className="py-2 pr-4">
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 font-etiqueta text-tinta-500">
            [ Tabla de referencia: cada marca puede variar ]
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
