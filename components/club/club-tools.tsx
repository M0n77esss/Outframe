"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addTestPointsAction, simulateRetractoAction } from "@/app/(tienda)/cuenta/club/actions";

/** Solo en desarrollo: simula el paso del tiempo para ver los pendientes volverse disponibles. */
export function ClubTools() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  return (
    <div className="grid gap-2 border-2 border-dashed border-azul-medio p-4">
      <p className="font-etiqueta text-acento-texto">[ Solo en desarrollo ]</p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await simulateRetractoAction();
            setMessage(
              res.ok
                ? `Listo: ${res.released ?? 0} compra(s) liberada(s).`
                : (res.error ?? "No se pudo."),
            );
            router.refresh();
          })
        }
        className="h-11 justify-self-start bg-texto px-5 font-titular text-xs text-fondo hover:bg-azul-cielo hover:text-negro disabled:opacity-50"
      >
        Simular entrega + 5 días hábiles
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await addTestPointsAction();
            setMessage(res.ok ? "Sumamos 10.000 puntos de prueba." : (res.error ?? "No se pudo."));
            router.refresh();
          })
        }
        className="h-11 justify-self-start border-2 border-linea px-5 font-titular text-xs hover:bg-texto hover:text-fondo disabled:opacity-50"
      >
        Sumar 10.000 puntos de prueba
      </button>
      <p role="status" className="min-h-4 text-xs text-acento-texto">
        {message}
      </p>
    </div>
  );
}
