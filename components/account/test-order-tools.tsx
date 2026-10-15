"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createTestOrderAction } from "@/app/(tienda)/cuenta/actions";
import { ORDER_STATUS, ORDER_STEPS } from "@/lib/account/format";

/** Solo en desarrollo (DEMO_AUTH=true): crea pedidos de prueba para ver historial y seguimiento. */
export function TestOrderTools() {
  const router = useRouter();
  const [stage, setStage] = useState(3);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  return (
    <div className="mb-8 grid gap-3 border-2 border-dashed border-azul-medio p-4 sm:flex sm:flex-wrap sm:items-end">
      <div className="grid flex-1 gap-1.5">
        <p className="font-etiqueta text-acento-texto">
          [ Solo en desarrollo · pedidos de prueba ]
        </p>
        <label htmlFor="etapa-prueba" className="text-sm">
          Estado del pedido
        </label>
        <select
          id="etapa-prueba"
          value={stage}
          onChange={(e) => setStage(Number(e.target.value))}
          className="h-11 border-2 border-linea bg-fondo px-2 text-sm"
        >
          {ORDER_STEPS.map((s, i) => (
            <option key={s} value={i}>
              {ORDER_STATUS[s].label}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await createTestOrderAction(stage);
            setMessage(
              res.ok ? `Creamos el pedido ${res.id}.` : (res.error ?? "No se pudo crear."),
            );
            if (res.ok) router.refresh();
          })
        }
        className="h-11 bg-texto px-5 font-titular text-xs text-fondo hover:bg-azul-cielo hover:text-negro disabled:opacity-50"
      >
        {pending ? "Creando…" : "Crear pedido de prueba"}
      </button>
      <p role="status" className="text-xs text-acento-texto sm:basis-full">
        {message}
      </p>
    </div>
  );
}
