"use client";

/** Botón para imprimir la orden de despacho (no sale en la impresión). */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="h-11 justify-self-start bg-negro px-5 font-titular text-xs text-blanco print:hidden"
    >
      Imprimir
    </button>
  );
}
