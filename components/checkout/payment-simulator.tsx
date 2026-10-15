"use client";

import { useState, useTransition } from "react";
import { simulatePayment, type SimulatedResult } from "@/app/(tienda)/checkout/actions";
import { formatCOP } from "@/lib/money";
import { cn } from "@/lib/utils";

const METHODS = [
  {
    id: "CARD",
    label: "Tarjeta",
    hint: "Wompi sandbox: 4242 4242 4242 4242 aprueba · 4111 1111 1111 1111 rechaza",
  },
  {
    id: "PSE",
    label: "PSE",
    hint: "Wompi sandbox: el banco de prueba que aprueba o el que rechaza",
  },
  { id: "NEQUI", label: "Nequi", hint: "Wompi sandbox: 3991111111 aprueba · 3992222222 rechaza" },
  {
    id: "BANCOLOMBIA_TRANSFER",
    label: "Bancolombia",
    hint: "Wompi sandbox: eliges el resultado en su página",
  },
] as const;

/** Simulador de la pasarela para pruebas locales. Se ve distinto a propósito: no es Wompi. */
export function PaymentSimulator({
  valid,
  reference,
  amountInCents,
  redirectUrl,
  email,
}: {
  valid: boolean;
  reference: string;
  amountInCents: number;
  redirectUrl: string;
  email: string;
}) {
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("CARD");
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  if (!valid) {
    return (
      <p role="alert" className="max-w-lg border-l-4 border-azul-cielo bg-niebla p-4 text-negro">
        Firma de integridad inválida: este link de pago fue alterado. (Wompi lo rechazaría igual.)
      </p>
    );
  }

  function pay(status: SimulatedResult) {
    setError("");
    start(async () => {
      const res = await simulatePayment(reference, amountInCents, status, method);
      if (!res.ok) return setError("El webhook rechazó el evento.");
      window.location.assign(redirectUrl);
    });
  }

  const current = METHODS.find((m) => m.id === method)!;
  return (
    <div className="mx-auto grid max-w-lg gap-6 border-2 border-dashed border-azul-medio p-6">
      <div className="grid gap-1">
        <p className="font-etiqueta text-acento-texto">[ Simulador de pagos · solo pruebas ]</p>
        <h1 className="font-titular text-2xl">Pago {reference}</h1>
        <p className="font-mono text-lg" data-testid="monto-simulador">
          {formatCOP(amountInCents / 100)}
        </p>
        <p className="text-sm text-texto-suave">{email}</p>
      </div>
      <div role="radiogroup" aria-label="Medio de pago" className="flex flex-wrap gap-2">
        {METHODS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={method === m.id}
            onClick={() => setMethod(m.id)}
            className={cn(
              "h-9 rounded-pildora border border-linea px-4 font-etiqueta",
              method === m.id && "bg-texto text-fondo",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-texto-suave">{current.hint}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => pay("APPROVED")}
          className="h-12 bg-azul-cielo font-titular text-sm text-negro disabled:opacity-50"
        >
          Aprobar
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => pay("DECLINED")}
          className="h-12 bg-texto font-titular text-sm text-fondo disabled:opacity-50"
        >
          Rechazar
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => pay("PENDING")}
          className="h-12 border-2 border-linea font-titular text-sm disabled:opacity-50"
        >
          Dejar pendiente
        </button>
      </div>
      <p role="alert" className="min-h-4 text-sm text-acento-texto">
        {error}
      </p>
    </div>
  );
}
